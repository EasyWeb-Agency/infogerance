import { CONTACT_EMAIL } from './contact'
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Payload } from 'payload'
import type { Prospect, ProspectionTemplate } from '@/payload-types'
import { esc, layout, p, url } from './email/layout'
import { providerHref } from './urls'

/**
 * Prospection des entreprises (référencées ou à référencer).
 * - Les adresses viennent de la fiche Quel Infogérant ou des pages publiques du site de l'entreprise (source et date gardées).
 * - Les e-mails sont écrits par l'équipe dans « Modèles d'e-mail » ; l'envoi part seulement sur clic, par petits lots.
 * - Chaque e-mail porte un lien « Ne plus recevoir » : l'entreprise passe en « Ne plus contacter » et n'est plus jamais visée.
 */

export const SEND_BATCH = 25
export const MAX_SENDS = 3

/* ---------- Désinscription ---------- */

const sign = (id: number) => createHmac('sha256', process.env.PAYLOAD_SECRET || 'qi').update(`pr:unsub:${id}`).digest('base64url').slice(0, 32)
export const prospectToken = (id: number) => `${id}.${sign(id)}`
export function prospectFromToken(token?: string | null): number | null {
  const [id, mac] = String(token ?? '').split('.')
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0 || !mac) return null
  const expected = sign(n)
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null
  return n
}
export const prospectUnsubPath = (id: number) => `/prospection/desinscription?t=${encodeURIComponent(prospectToken(id))}`

/* ---------- Rédaction ---------- */

const rel = <T,>(v: unknown) => (v && typeof v === 'object' ? (v as T) : null)

export function profileLink(pr: Prospect) {
  const v = rel<{ slug?: string | null }>(pr.provider)
  if (v?.slug) return url(providerHref({ slug: v.slug }))
  return url('/referencer-mon-entreprise')
}

function fill(text: string, pr: Prospect) {
  return text
    .replace(/\{entreprise\}/g, pr.name)
    .replace(/\{prenom\}/g, pr.contactName?.trim() || '')
    .replace(/\{lien_fiche\}/g, profileLink(pr))
    .replace(/\{lien_referencement\}/g, url('/referencer-mon-entreprise'))
}

/** Texte libre → paragraphes, liens cliquables. « Bonjour {prenom}, » devient « Bonjour, » sans prénom. */
export function renderMail(tpl: Pick<ProspectionTemplate, 'subject' | 'body'>, pr: Prospect, unsubscribe: string) {
  const body = fill(tpl.body ?? '', pr).replace(/ +,/g, ',')
  const html = body
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) =>
      p(
        esc(t)
          .replace(/\n/g, '<br>')
          .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" style="color:#111111;font-weight:600">$1</a>'),
      ),
    )
    .join('')
  return { subject: fill(tpl.subject ?? '', pr).replace(/ +,/g, ','), html: layout({ body: html, unsubscribe }) }
}

/* ---------- Qui reçoit un modèle ---------- */

export function eligibleWhere(tpl: ProspectionTemplate) {
  const and: Record<string, unknown>[] = [{ 'emails.email': { exists: true } }]
  if (tpl.audience === 'referenced') and.push({ referenced: { equals: true } })
  if (tpl.audience === 'not_referenced') and.push({ referenced: { not_equals: true } })
  if (tpl.step === 'followup') {
    const days = tpl.delayDays ?? 5
    and.push({ status: { equals: 'contacted' } })
    and.push({ lastSentAt: { less_than: new Date(Date.now() - days * 86_400_000).toISOString() } })
    and.push({ sentCount: { less_than: MAX_SENDS } })
  } else and.push({ status: { equals: 'to_contact' } })
  return { and }
}

/* ---------- Envoi (Resend, un e-mail par entreprise) ---------- */

export async function sendOne(payload: Payload, to: string, mail: { subject: string; html: string }, unsubscribe: string) {
  const key = process.env.RESEND_API_KEY
  // Adresse propre à la prospection (domaine séparé conseillé) : protège la réputation des e-mails du site.
  const from = process.env.PROSPECTION_FROM || process.env.EMAIL_FROM || 'Quel Infogérant <contact@quelinfogerant.fr>'
  const replyTo = process.env.PROSPECTION_REPLY_TO || process.env.TEAM_EMAIL || CONTACT_EMAIL
  if (!key) {
    payload.logger.info(`[prospection] (pas de clé Resend) à ${to} : ${mail.subject}`)
    return true
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: replyTo,
      subject: mail.subject,
      html: mail.html,
      headers: { 'List-Unsubscribe': `<${url(unsubscribe.replace('/prospection/desinscription', '/prospection/un-clic'))}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    }),
  })
  if (!res.ok) payload.logger.error(`[prospection] refusé par Resend (${to}) : ${res.status} ${await res.text()}`)
  return res.ok
}

/* ---------- Recherche d'adresses sur le site de l'entreprise ---------- */

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; Quel Infogérant/1.0; +https://www.quelinfogerant.fr)', Accept: 'text/html' }
const PATHS = ['', '/contact', '/contact/', '/nous-contacter', '/contactez-nous', '/mentions-legales', '/contact-us', '/impressum', '/legal', '/kontakt']
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi
const JUNK = /\.(png|jpe?g|gif|webp|svg|avif|css|js)$|^(no-?reply|do-?not-?reply|example|test|user|your|name|email|vous|prenom\.nom)@|@(example|sentry|wixpress|sentry-next|domain|email|yourdomain|votre-?domaine)\./i

export function normalizeSite(site?: string | null) {
  const s = String(site ?? '').trim()
  if (!s) return null
  try {
    const u = new URL(/^https?:\/\//.test(s) ? s : `https://${s}`)
    return `${u.protocol}//${u.host}`
  } catch {
    return null
  }
}

async function page(href: string) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetch(href, { headers: UA, redirect: 'follow', signal: ctrl.signal })
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('html')) return null
    return (await res.text()).slice(0, 2_000_000)
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

/** Adresses publiées sur le site (accueil, contact, mentions légales). Celles du domaine de l'entreprise d'abord. */
export async function findEmails(site: string) {
  const base = normalizeSite(site)
  if (!base) return []
  const host = new URL(base).host.replace(/^www\./, '')
  const found = new Map<string, string>()
  for (const path of PATHS) {
    const html = await page(base + path)
    if (!html) continue
    const text = html.replace(/&#64;|&#x40;|\[at\]|\(at\)| at /gi, '@').replace(/%40/g, '@')
    for (const m of text.match(EMAIL_RE) ?? []) {
      const e = m.toLowerCase().replace(/^mailto:/, '')
      if (!JUNK.test(e) && !found.has(e)) found.set(e, base + path)
    }
    if ([...found.keys()].some((e) => e.endsWith(`@${host}`)) && found.size >= 2) break
  }
  return [...found.entries()]
    .map(([email, source]) => ({ email, source }))
    .sort((a, b) => Number(b.email.endsWith(`@${host}`)) - Number(a.email.endsWith(`@${host}`)))
    .slice(0, 5)
}
