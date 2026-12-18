import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, Payload } from 'payload'
import type { Lead, Provider, Review, User } from '../../payload-types'
import { leadToken } from '../buyer'
import { companyRecipients, sendMail, TEAM_EMAIL } from './send'
import * as T from './templates'

/**
 * Déclencheurs des e-mails (catalogue validé le 30/11/2026).
 * Les hooks ne bloquent jamais l'enregistrement : un e-mail qui échoue est journalisé, la donnée reste enregistrée.
 * `req.context.skipEmails` coupe les envois (seed, scripts, migrations).
 */

const UNLOCK_DELAY_MS = 48 * 3600 * 1000
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number | null | undefined))
const skip = (ctx: Record<string, unknown> | undefined) => !!ctx?.skipEmails || process.env.SEED_SAFE === '1'

const TRADES: Record<string, string> = {
  integrator: 'Intégrateur',
  distributor: 'Distributeur',
  rental: 'Location',
  maintenance: 'Maintenance',
  engineering: 'Bureau d’études',
  training: 'Formation',
}

export async function providerLines(payload: Payload, ids: number[]): Promise<T.ProviderLine[]> {
  if (!ids.length) return []
  const res = await payload.find({
    collection: 'providers',
    where: { id: { in: ids } },
    depth: 0,
    limit: ids.length,
    overrideAccess: true,
    select: { name: true, slug: true, city: true, types: true },
  })
  return res.docs.map((p) => {
    const t = (p as { types?: string[] | null }).types?.[0]
    return { name: p.name, slug: p.slug ?? '', city: (p as { city?: string | null }).city, trade: (t && TRADES[t]) || 'Prestataire' }
  })
}

/* ---------------- Demandes ---------------- */

/** Dates d'envoi et de déblocage posées automatiquement, ouverture à la bourse horodatée. */
export const leadBeforeChange: CollectionBeforeChangeHook<Lead> = ({ data, originalDoc, operation }) => {
  const now = new Date()
  // Règle d'Alexis (03/12/2026) : toute demande de devis part directement en bourse, sans attendre la relecture.
  if (operation === 'create' && data.type === 'quote' && data.marketplace?.open === undefined) {
    data.marketplace = { maxBuyers: 3, ...(data.marketplace ?? {}), open: true }
  }
  if (Array.isArray(data.assignments)) {
    data.assignments = data.assignments.map((a) => {
      const sentAt = a.sentAt ?? now.toISOString()
      return { ...a, sentAt, unlockAt: a.unlockAt ?? new Date(new Date(sentAt).getTime() + UNLOCK_DELAY_MS).toISOString() }
    })
  }
  if (data.marketplace?.open && !originalDoc?.marketplace?.open) data.marketplace = { ...data.marketplace, openedAt: now.toISOString() }
  if (data.status === 'sent' && originalDoc?.status !== 'sent' && !originalDoc?.followUp?.sentAt) {
    data.followUp = { ...(data.followUp ?? originalDoc?.followUp ?? {}), sentAt: now.toISOString() }
  }
  return data
}

export const leadAfterChange: CollectionAfterChangeHook<Lead> = async ({ doc, previousDoc, operation, req, context }) => {
  if (skip(context)) return doc
  const payload = req.payload
  const email = doc.contact?.email

  if (operation === 'create') {
    await sendMail(payload, TEAM_EMAIL, T.teamNewLead(doc))
    if (email && doc.type === 'quote') await sendMail(payload, email, T.quoteReceived(doc, `/inscription/acheteur?suivi=${encodeURIComponent(leadToken(doc.id))}`))
    if (email && doc.type === 'callback') await sendMail(payload, email, T.callbackReceived(doc))
    if (doc.marketplace?.open) await notifyMarket(payload, doc)
    return doc
  }

  // Nouveaux prestataires attribués par l'équipe (les achats en bourse ont leur propre e-mail, envoyé par buyLead).
  const before = new Set((previousDoc?.assignments ?? []).map((a) => idOf(a.provider)))
  const added = (doc.assignments ?? []).filter((a) => !before.has(idOf(a.provider)) && !a.purchased)
  for (const a of added) {
    const pid = idOf(a.provider)
    if (!pid) continue
    const provider = await payload.findByID({ collection: 'providers', id: pid, depth: 0, overrideAccess: true, select: { plan: true } }).catch(() => null)
    const to = await companyRecipients(payload, 'provider', pid)
    const { getBilling, isSubscribed, leadPrice } = await import('../billing')
    const price = leadPrice(doc, await getBilling())
    await sendMail(payload, to, T.leadAssigned(doc, isSubscribed(provider ?? {}), price))
  }

  // Mise en bourse : e-mail immédiat à toutes les entreprises concernées (catégorie + zone), abonnées ou non.
  if (doc.marketplace?.open && !previousDoc?.marketplace?.open && !['spam', 'lost', 'won'].includes(doc.status ?? '')) {
    await notifyMarket(payload, doc)
  }

  // Demande transmise : l'acheteur reçoit la liste des prestataires.
  if (doc.status === 'sent' && previousDoc?.status !== 'sent' && email) {
    const ids = (doc.assignments ?? []).map((a) => idOf(a.provider)).filter((x): x is number => !!x)
    const lines = await providerLines(payload, ids)
    if (lines.length) await sendMail(payload, email, T.leadSentToProviders(doc, lines))
  }
  return doc
}

/**
 * Alerte bourse : chaque prestataire publié reçoit la demande (règle du 03/12/2026, toutes les demandes, toutes les entreprises),
 * qu'il soit abonné ou non (le message diffère). Comptes Quel Infogérant uniquement, sauf ceux qui ont coupé les alertes.
 */
async function notifyMarket(payload: Payload, lead: Lead) {
  const { getBilling, isSubscribed, leadPrice, marketMatch } = await import('../billing')
  const price = leadPrice(lead, await getBilling())
  const already = new Set((lead.assignments ?? []).map((a) => idOf(a.provider)))
  const providers = await payload.find({
    collection: 'providers',
    where: { status: { equals: 'published' } },
    limit: 2000,
    depth: 0,
    overrideAccess: true,
    select: { categories: true, serviceArea: true, region: true, plan: true },
  })
  let sent = 0
  for (const p of providers.docs as Provider[]) {
    if (already.has(p.id)) continue
    // Toutes les entreprises publiées reçoivent la demande ; le message signale si elle correspond à leur fiche.
    const m = marketMatch(lead, p)
    const to = await companyRecipients(payload, 'provider', p.id, { digest: true })
    if (to.length && (await sendMail(payload, to, T.leadOnMarket(lead, isSubscribed(p), price, m.category || m.region)))) sent++
  }
  payload.logger.info({ lead: lead.reference, sent }, '[bourse] alertes envoyées')
}

/* ---------------- Comptes ---------------- */

export const userAfterChange: CollectionAfterChangeHook<User> = async ({ doc, operation, req, context }) => {
  if (operation !== 'create' || skip(context)) return doc
  const payload = req.payload
  const first = doc.name?.split(' ')[0]
  if (doc.role === 'buyer') {
    await sendMail(payload, doc.email, T.welcomeBuyer(first))
    return doc
  }
  if (doc.role === 'provider') {
    const kind = doc.role
    const id = idOf(doc.provider)
    if (!id) return doc
    const company = await payload
      .findByID({ collection: 'providers', id, depth: 0, overrideAccess: true, select: { name: true } })
      .catch(() => null)
    const name = company?.name ?? 'votre entreprise'
    await sendMail(payload, doc.email, T.companySignupReceived(first, name))
    await sendMail(payload, TEAM_EMAIL, T.teamCompanySignup(kind, id, name, doc.email))
  }
  return doc
}

/* ---------------- Fiches entreprise ---------------- */

function companyHook(kind: 'provider'): CollectionAfterChangeHook<Provider> {
  return async ({ doc, previousDoc, operation, req, context }) => {
    if (operation !== 'update' || skip(context)) return doc
    const payload = req.payload
    const published = doc.status === 'published' && previousDoc?.status === 'draft' && doc.claimed
    const correction = (doc.correctionRequest ?? '').trim()
    const correctionChanged = correction && correction !== (previousDoc?.correctionRequest ?? '').trim()
    if (!published && !correctionChanged) return doc
    const to = await companyRecipients(payload, kind, doc.id, { req })
    if (published) {
      const path = kind === 'provider' ? `/prestataire/${doc.slug}` : `/marques/${doc.slug}`
      await sendMail(payload, to, T.companyPublished(doc.name, path, kind === 'provider'))
    }
    if (correctionChanged) await sendMail(payload, to, T.companyCorrection(doc.name, correction))
    return doc
  }
}
export const providerAfterChange = companyHook('provider') as CollectionAfterChangeHook<Provider>

/* ---------------- Avis ---------------- */

export const reviewAfterChange: CollectionAfterChangeHook<Review> = async ({ doc, previousDoc, operation, req, context }) => {
  if (skip(context)) return doc
  const payload = req.payload
  const pid = idOf(doc.provider)
  const provider = pid
    ? await payload.findByID({ collection: 'providers', id: pid, depth: 0, overrideAccess: true, select: { name: true, slug: true } }).catch(() => null)
    : null
  const providerName = provider?.name ?? 'un prestataire'

  if (operation === 'create') {
    await sendMail(payload, TEAM_EMAIL, T.teamReview(doc.id, providerName, doc.rating, doc.title, doc.body))
    return doc
  }
  if (doc.status === 'published' && previousDoc?.status !== 'published' && provider) {
    if (doc.authorEmail) await sendMail(payload, doc.authorEmail, T.reviewPublished(doc.authorName, provider.name, provider.slug ?? ''))
    await sendMail(payload, await companyRecipients(payload, 'provider', provider.id), T.newReview(provider.name, doc.rating, doc.title, doc.body, [doc.authorName, doc.authorCompany].filter(Boolean).join(', ')))
  }
  const draft = (doc.replyDraft ?? '').trim()
  if (draft && draft !== (previousDoc?.replyDraft ?? '').trim()) {
    await sendMail(payload, TEAM_EMAIL, T.teamReview(doc.id, providerName, doc.rating, doc.title, draft, true))
  }
  return doc
}
