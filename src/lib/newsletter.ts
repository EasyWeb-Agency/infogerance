import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Payload } from 'payload'
import type { Article, Media, Newsletter } from '@/payload-types'
import { articleHref, eventHref, formatRange, typeByValue, type Event } from './editorial'
import { esc, h, layout, p, url } from './email/layout'
import type { Mail } from './email/templates'

/* ---------- Jetons signés (confirmation, désinscription) ---------- */

const sign = (kind: string, id: number) => createHmac('sha256', process.env.PAYLOAD_SECRET || 'qi').update(`nl:${kind}:${id}`).digest('base64url').slice(0, 32)

export const subscriberToken = (kind: 'confirm' | 'unsub', id: number) => `${id}.${sign(kind, id)}`

export function subscriberFromToken(kind: 'confirm' | 'unsub', token?: string | null): number | null {
  const [id, mac] = String(token ?? '').split('.')
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0 || !mac) return null
  const expected = sign(kind, n)
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null
  return n
}

export const unsubscribePath = (id: number) => `/newsletter/desinscription?t=${encodeURIComponent(subscriberToken('unsub', id))}`

/* ---------- E-mails ---------- */

const FONT = "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif"
const TITLE = "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif"

export const confirmSubscription = (id: number): Mail => ({
  subject: 'Confirmez votre inscription à la newsletter Quel Infogérant',
  html: layout({
    preheader: 'Un clic pour recevoir nos guides et comparatifs.',
    body:
      h('Confirmez votre inscription') +
      p('Vous avez demandé à recevoir la newsletter de Quel Infogérant : nouveaux guides sur l’infogérance, la maintenance et la cybersécurité.') +
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px"><tr><td style="border-radius:7px;background:#2F6FEB"><a href="${esc(url(`/newsletter/confirmer?t=${encodeURIComponent(subscriberToken('confirm', id))}`))}" style="display:inline-block;padding:12px 20px;font:600 15px/1.2 ${FONT};color:#111111;text-decoration:none">Confirmer mon inscription</a></td></tr></table>` +
      p('Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail : vous ne recevrez rien.'),
  }),
})

const imgOf = (m: unknown) => {
  const media = m && typeof m === 'object' ? (m as Media) : null
  const src = media?.sizes?.card?.url || media?.url
  return src ? url(src) : null
}

function articleBlock(a: Article) {
  const href = url(articleHref(a))
  const img = imgOf(a.cover)
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;border:1px solid #e7e9eb;border-radius:6px">
${img ? `<tr><td><a href="${esc(href)}"><img src="${esc(img)}" alt="" width="536" style="display:block;width:100%;max-width:536px;height:auto;border-radius:6px 6px 0 0"></a></td></tr>` : ''}
<tr><td style="padding:16px 18px 18px">
<p style="margin:0 0 6px;font:600 12px/1.4 ${FONT};color:#6b7280;text-transform:uppercase;letter-spacing:.05em">${esc(typeByValue(a.type).label)}</p>
<a href="${esc(href)}" style="font:800 19px/1.3 ${TITLE};color:#111111;text-decoration:none">${esc(a.title)}</a>
<p style="margin:8px 0 12px;font:14px/1.6 ${FONT};color:#262626">${esc(a.excerpt)}</p>
<a href="${esc(href)}" style="font:600 14px/1.4 ${FONT};color:#111111;text-decoration:underline;text-decoration-color:#2F6FEB">Lire l’article →</a>
</td></tr></table>`
}

/** Article secondaire : vignette à gauche, texte à droite (plus court à lire). */
function articleRow(a: Article) {
  const href = url(articleHref(a))
  const img = imgOf(a.cover)
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px"><tr>
${img ? `<td valign="top" width="150" style="width:150px;padding-right:16px"><a href="${esc(href)}"><img src="${esc(img)}" alt="" width="150" style="display:block;width:150px;height:auto;border-radius:6px"></a></td>` : ''}
<td valign="top">
<p style="margin:0 0 4px;font:600 11px/1.4 ${FONT};color:#6b7280;text-transform:uppercase;letter-spacing:.05em">${esc(typeByValue(a.type).label)}</p>
<a href="${esc(href)}" style="font:800 16px/1.3 ${TITLE};color:#111111;text-decoration:none">${esc(a.title)}</a>
<p style="margin:6px 0 0;font:13px/1.5 ${FONT};color:#262626">${esc(a.excerpt.length > 150 ? `${a.excerpt.slice(0, 147).trimEnd()}…` : a.excerpt)}</p>
</td></tr></table>`
}

function eventsBlock(events: Event[]) {
  if (!events.length) return ''
  return (
    `<p style="margin:8px 0 10px;font:800 17px/1.3 ${TITLE};color:#111111">Salons à venir</p>` +
    events
      .map(
        (e) =>
          `<p style="margin:0 0 10px;font:14px/1.6 ${FONT};color:#262626"><a href="${esc(url(eventHref(e)))}" style="color:#111111;font-weight:600">${esc(e.name)}</a><br><span style="color:#6b7280">${esc(formatRange(e.startDate, e.endDate))}${e.city ? ` · ${esc(e.city)}` : ''}</span></p>`,
      )
      .join('')
  )
}

/** Contenu d'un envoi (articles publiés seulement), avec le lien de désinscription propre à chaque abonné. */
export function issueMail(issue: Newsletter, articles: Article[], events: Event[], unsubscribe: string): Mail {
  const intro = (issue.intro ?? '')
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => p(esc(t).replace(/\n/g, '<br>')))
    .join('')
  return {
    subject: issue.subject || 'La newsletter Quel Infogérant',
    html: layout({
      preheader: issue.preheader || articles[0]?.title || '',
      body:
        intro +
        articles.map((a, i) => (i === 0 ? articleBlock(a) : articleRow(a))).join('') +
        eventsBlock(events) +
        p(`Besoin d’un prestataire informatique ? <a href="${esc(url('/devis'))}" style="color:#111111;font-weight:600">Décrivez votre besoin</a> : un conseiller Quel Infogérant vous met en relation avec des prestataires adaptés, gratuitement.`),
      unsubscribe,
    }),
  }
}

/** Charge un envoi avec ses articles publiés et ses salons. */
export async function loadIssue(payload: Payload, id: number) {
  const issue = (await payload.findByID({ collection: 'newsletters', id, depth: 2, overrideAccess: true })) as Newsletter
  const articles = ((issue.articles ?? []) as (Article | number)[]).filter((a): a is Article => typeof a === 'object' && a.status === 'published')
  const events: Event[] = []
  return { issue, articles, events }
}

/* ---------- Envoi via l'API Resend (lots de 100, en-têtes de désinscription en un clic) ---------- */

type Outgoing = { to: string; subject: string; html: string; unsubscribe: string }

export async function sendBatch(payload: Payload, mails: Outgoing[]) {
  const key = process.env.RESEND_API_KEY
  // Adresse propre à la newsletter (sous-domaine conseillé), sinon celle du site.
  const from = process.env.NEWSLETTER_FROM || process.env.EMAIL_FROM || 'Quel Infogérant <bonjour@quelinfogerant.fr>'
  let sent = 0
  for (let i = 0; i < mails.length; i += 100) {
    const chunk = mails.slice(i, i + 100)
    if (!key) {
      for (const m of chunk) payload.logger.info(`[newsletter] (pas de clé Resend) à ${m.to} : ${m.subject}`)
      sent += chunk.length
      continue
    }
    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(
        chunk.map((m) => ({
          from,
          to: [m.to],
          subject: m.subject,
          html: m.html,
          headers: { 'List-Unsubscribe': `<${url(m.unsubscribe.replace('/newsletter/desinscription', '/newsletter/un-clic'))}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
        })),
      ),
    })
    if (!res.ok) {
      payload.logger.error(`[newsletter] lot refusé par Resend : ${res.status} ${await res.text()}`)
      break
    }
    sent += chunk.length
    if (i + 100 < mails.length) await new Promise((r) => setTimeout(r, 600))
  }
  return sent
}
