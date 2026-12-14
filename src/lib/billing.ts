import Stripe from 'stripe'
import type { Billing, Lead, Provider } from '../payload-types'
import { getClient } from './catalog'
import { FRENCH_REGIONS, slugify } from './fields'

/* ---------- Stripe (facultatif : sans clé, l'achat en ligne est masqué) ---------- */

export const stripeEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY)
let client: Stripe | null = null
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY manquante')
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY)
  return client
}

export async function getBilling(): Promise<Billing> {
  const payload = await getClient()
  return payload.findGlobal({ slug: 'billing', depth: 0 })
}

/** Règle Quel Infogérant : l'offre gratuite sert à être référencé ; acheter une demande (et en voir les coordonnées) est réservé aux abonnés. */
export const isSubscribed = (p: { plan?: string | null }) => !!p.plan && p.plan !== 'free'

/* ---------- Crédits ---------- */

export async function creditBalance(providerId: number) {
  const payload = await getClient()
  const res = await payload.find({
    collection: 'credits',
    where: { provider: { equals: providerId } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { amount: true },
  })
  return res.docs.reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
}

export async function creditHistory(providerId: number) {
  const payload = await getClient()
  const res = await payload.find({
    collection: 'credits',
    where: { provider: { equals: providerId } },
    sort: '-createdAt',
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })
  return res.docs
}

/* ---------- Bourse aux demandes ---------- */

const DEPT_REGION: Record<string, string> = {}
const REGIONS: [string, string][] = [
  ['Auvergne-Rhône-Alpes', '01 03 07 15 26 38 42 43 63 69 73 74'],
  ['Bourgogne-Franche-Comté', '21 25 39 58 70 71 89 90'],
  ['Bretagne', '22 29 35 56'],
  ['Centre-Val de Loire', '18 28 36 37 41 45'],
  ['Corse', '20 2A 2B'],
  ['Grand Est', '08 10 51 52 54 55 57 67 68 88'],
  ['Hauts-de-France', '02 59 60 62 80'],
  ['Île-de-France', '75 77 78 91 92 93 94 95'],
  ['Normandie', '14 27 50 61 76'],
  ['Nouvelle-Aquitaine', '16 17 19 23 24 33 40 47 64 79 86 87'],
  ['Occitanie', '09 11 12 30 31 32 34 46 48 65 66 81 82'],
  ['Pays de la Loire', '44 49 53 72 85'],
  ["Provence-Alpes-Côte d'Azur", '04 05 06 13 83 84'],
]
for (const [label, depts] of REGIONS) for (const d of depts.split(' ')) DEPT_REGION[d] = slugify(label)

/** Département (2 premiers chiffres du code postal) et région, sans rien de plus précis. */
export function placeOf(postcode?: string | null) {
  const pc = (postcode ?? '').replace(/\s/g, '')
  if (!/^\d{5}$/.test(pc)) return { dept: null, region: null }
  const dept = pc.startsWith('97') ? pc.slice(0, 3) : pc.slice(0, 2)
  return { dept, region: DEPT_REGION[dept] ?? null }
}
export const regionName = (v?: string | null) => FRENCH_REGIONS.find((r) => r.value === v)?.label ?? null

const idOf = (v: unknown) => (typeof v === 'object' && v ? (v as { id: number }).id : (v as number | null | undefined))

export type MarketLead = {
  lead: Lead
  price: number | null
  buyers: number
  maxBuyers: number
  dept: string | null
  region: string | null
  matchCategory: boolean
  matchRegion: boolean
  mine: boolean
}

/**
 * Une demande correspond-elle à un prestataire ? Service coché sur sa fiche,
 * et zone d'intervention (ou région du siège) qui couvre le code postal du site.
 */
export function marketMatch(lead: Lead, provider: Pick<Provider, 'categories' | 'serviceArea' | 'region'>) {
  const p = lead.project ?? {}
  const cats = new Set((provider.categories ?? []).map(idOf))
  const areas = new Set([...(provider.serviceArea ?? []), provider.region].filter(Boolean) as string[])
  const { region } = placeOf(p.postcode)
  return {
    category: !!p.category && cats.has(idOf(p.category)),
    region: areas.has('france') || (!!region && areas.has(region)),
  }
}

/**
 * Demandes ouvertes à l'achat, vues par un prestataire. Lecture côté serveur sans les coordonnées
 * (sélection explicite des champs) : rien d'identifiant ne quitte le serveur avant l'achat.
 */
export async function marketLeads(provider: Provider): Promise<MarketLead[]> {
  const payload = await getClient()
  const billing = await getBilling()
  const now = new Date().toISOString()
  const res = await payload.find({
    collection: 'leads',
    where: {
      and: [
        { 'marketplace.open': { equals: true } },
        { status: { not_in: ['spam', 'lost', 'won'] } },
        { or: [{ 'marketplace.closesAt': { exists: false } }, { 'marketplace.closesAt': { greater_than: now } }] },
      ],
    },
    sort: '-createdAt',
    limit: 100,
    depth: 1,
    overrideAccess: true,
    select: { reference: true, type: true, status: true, project: true, marketplace: true, assignments: true, createdAt: true },
  })
  return (res.docs as Lead[]).map((lead) => {
    const p = lead.project ?? {}
    const { dept, region } = placeOf(p.postcode)
    const assigned = lead.assignments ?? []
    const match = marketMatch(lead, provider)
    return {
      lead: { ...lead, contact: undefined, company: undefined, project: { ...p, postcode: undefined } } as Lead,
      price: leadPrice(lead, billing),
      buyers: assigned.length,
      maxBuyers: lead.marketplace?.maxBuyers ?? 3,
      dept,
      region,
      matchCategory: match.category,
      matchRegion: match.region,
      mine: assigned.some((a) => idOf(a.provider) === provider.id),
    }
  })
}

const SIZE_KEY: Record<string, string> = { '1-5': 's1_5', '6-20': 's6_20', '21-50': 's21_50', '51-200': 's51_200', '200+': 's200p', unknown: 'unknown' }

/** Prix d'une demande en crédits : prix fixé sur la demande, sinon grille par nombre de postes, sinon prix par défaut. */
export function leadPrice(lead: Lead, billing: Awaited<ReturnType<typeof getBilling>>): number | null {
  if (lead.marketplace?.priceCredits) return lead.marketplace.priceCredits
  const key = SIZE_KEY[(lead.project as { workstations?: string } | undefined)?.workstations ?? 'unknown']
  const grid = (billing.leadCreditsByBudget ?? {}) as Record<string, number | null | undefined>
  return (key && grid[key]) || billing.defaultLeadCredits || null
}

export type BuyResult = { ok: true } | { ok: false; error: string }

/**
 * Achat d'une demande avec des crédits : vérifie l'ouverture, la place restante et le solde,
 * débite, puis attribue la demande au prestataire avec les coordonnées débloquées tout de suite.
 * Une relecture finale annule l'achat si d'autres prestataires ont pris la dernière place au même moment.
 */
export async function buyLead(providerId: number, leadId: number): Promise<BuyResult> {
  const payload = await getClient()
  const billing = await getBilling()
  const lead = (await payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true }).catch(() => null)) as Lead | null
  // Demande attribuée par un conseiller, pas encore achetée : on débite et on débloque les coordonnées.
  const own = lead?.assignments?.find((a) => idOf(a.provider) === providerId)
  if (lead && own && !own.purchased) return buyAssigned(providerId, lead, billing)
  if (!lead || !lead.marketplace?.open || ['spam', 'lost', 'won'].includes(lead.status ?? ''))
    return { ok: false, error: 'Cette demande n’est plus proposée.' }
  if (lead.marketplace.closesAt && new Date(lead.marketplace.closesAt).getTime() < Date.now()) return { ok: false, error: 'Cette demande est fermée.' }
  const max = lead.marketplace.maxBuyers ?? 3
  const assigned = lead.assignments ?? []
  if (assigned.some((a) => idOf(a.provider) === providerId)) return { ok: false, error: 'Vous avez déjà cette demande.' }
  if (assigned.length >= max) return { ok: false, error: 'Les places pour cette demande sont déjà prises.' }
  const price = leadPrice(lead, billing)
  if (!price) return { ok: false, error: 'Le prix de cette demande n’est pas encore fixé.' }
  if ((await creditBalance(providerId)) < price) return { ok: false, error: 'Crédits insuffisants.' }

  const now = new Date().toISOString()
  const spend = await payload.create({
    collection: 'credits',
    overrideAccess: true,
    data: { provider: providerId, amount: -price, kind: 'spend', lead: leadId, label: `Demande ${lead.reference} (−${price})` },
  })
  const entry = { provider: providerId, state: 'sent' as const, sentAt: now, unlockAt: now, purchased: true, pricePaid: price }
  await payload.update({
    collection: 'leads',
    id: leadId,
    overrideAccess: true,
    data: { assignments: [...assigned.map((a) => ({ ...a, provider: idOf(a.provider) as number })), entry] },
  })

  // Relecture : si plus de prestataires que de places (achats simultanés), on annule cet achat.
  const after = (await payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true })) as Lead
  const list = after.assignments ?? []
  const rank = list.findIndex((a) => idOf(a.provider) === providerId)
  if (rank >= max) {
    await payload.update({
      collection: 'leads',
      id: leadId,
      overrideAccess: true,
      data: { assignments: list.filter((_, i) => i !== rank).map((a) => ({ ...a, provider: idOf(a.provider) as number })) },
    })
    await payload.create({
      collection: 'credits',
      overrideAccess: true,
      data: { provider: providerId, amount: price, kind: 'refund', lead: leadId, label: `Remboursement ${lead.reference} (+${price})`, reference: String(spend.id) },
    })
    return { ok: false, error: 'Un autre prestataire a pris la dernière place au même moment. Vos crédits sont rendus.' }
  }
  if (list.length >= max) await payload.update({ collection: 'leads', id: leadId, overrideAccess: true, data: { marketplace: { ...after.marketplace, open: false } } })
  await mailAfterPurchase(providerId, after, price).catch((err) => console.error('[e-mail] achat de demande', err))
  return { ok: true }
}

async function buyAssigned(providerId: number, lead: Lead, billing: Billing): Promise<BuyResult> {
  if (['spam', 'lost'].includes(lead.status ?? '')) return { ok: false, error: 'Cette demande n’est plus active.' }
  const price = leadPrice(lead, billing)
  if (!price) return { ok: false, error: 'Le prix de cette demande n’est pas encore fixé.' }
  if ((await creditBalance(providerId)) < price) return { ok: false, error: 'Crédits insuffisants.' }
  const payload = await getClient()
  await payload.create({
    collection: 'credits',
    overrideAccess: true,
    data: { provider: providerId, amount: -price, kind: 'spend', lead: lead.id, label: `Demande ${lead.reference} (−${price})` },
  })
  const now = new Date().toISOString()
  await payload.update({
    collection: 'leads',
    id: lead.id,
    overrideAccess: true,
    data: {
      assignments: (lead.assignments ?? []).map((a) =>
        idOf(a.provider) === providerId ? { ...a, provider: providerId, purchased: true, pricePaid: price, unlockAt: now } : { ...a, provider: idOf(a.provider) as number },
      ),
    },
  })
  const after = (await payload.findByID({ collection: 'leads', id: lead.id, depth: 0, overrideAccess: true })) as Lead
  await mailAfterPurchase(providerId, after, price).catch((err) => console.error('[e-mail] achat de demande', err))
  return { ok: true }
}

/** Seuil du rappel « solde bas » : moins qu'une demande à 20-50 k€ (au plus un rappel par mois). */
const LOW_CREDITS_GAP_MS = 30 * 24 * 3600 * 1000

async function mailAfterPurchase(providerId: number, lead: Lead, spent: number) {
  const payload = await getClient()
  const { companyRecipients, sendMail } = await import('./email/send')
  const T = await import('./email/templates')
  const balance = await creditBalance(providerId)
  await sendMail(payload, await companyRecipients(payload, 'provider', providerId), T.leadPurchased(lead, spent, balance))
  const billing = await getBilling()
  const threshold = (billing.leadCreditsByBudget as { s6_20?: number | null } | undefined)?.s6_20 ?? 50
  if (balance >= threshold) return
  const p = await payload.findByID({ collection: 'providers', id: providerId, depth: 0, overrideAccess: true, select: { lowCreditsMailAt: true } })
  if (p.lowCreditsMailAt && Date.now() - new Date(p.lowCreditsMailAt).getTime() < LOW_CREDITS_GAP_MS) return
  const sent = await sendMail(payload, await companyRecipients(payload, 'provider', providerId, { digest: true }), T.lowCredits(balance))
  if (sent) await payload.update({ collection: 'providers', id: providerId, overrideAccess: true, data: { lowCreditsMailAt: new Date().toISOString() }, context: { skipEmails: true } })
}

/* ---------- Avis ---------- */

export async function providerRating(providerId: number) {
  const payload = await getClient()
  const res = await payload.find({
    collection: 'reviews',
    where: { and: [{ provider: { equals: providerId } }, { status: { equals: 'published' } }] },
    sort: '-createdAt',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })
  const count = res.docs.length
  const average = count ? res.docs.reduce((s, r) => s + r.rating, 0) / count : null
  return { reviews: res.docs, count, average }
}

/* ---------- Carte enregistrée (achat de crédits en un clic) ---------- */

export type SavedCard = { id: string; brand: string; last4: string; expMonth: number; expYear: number }

const toCard = (pm: Stripe.PaymentMethod | string | null | undefined): SavedCard | null => {
  if (!pm || typeof pm === 'string' || !pm.card) return null
  return { id: pm.id, brand: pm.card.brand, last4: pm.card.last4, expMonth: pm.card.exp_month, expYear: pm.card.exp_year }
}

/**
 * Carte enregistrée chez Stripe pour ce prestataire : celle de l'abonnement, sinon celle du client, sinon la dernière carte.
 * Rien n'est stocké chez Quel Infogérant : seule la référence Stripe circule, jamais le numéro.
 */
export async function savedCard(provider: Provider): Promise<SavedCard | null> {
  const customer = provider.billing?.stripeCustomerId
  if (!stripeEnabled() || !customer) return null
  try {
    const subId = provider.billing?.subscriptionId
    if (subId) {
      const sub = await stripe().subscriptions.retrieve(subId, { expand: ['default_payment_method'] })
      const c = toCard(sub.default_payment_method as Stripe.PaymentMethod | null)
      if (c) return c
    }
    const cust = await stripe().customers.retrieve(customer, { expand: ['invoice_settings.default_payment_method'] })
    if (!cust.deleted) {
      const c = toCard(cust.invoice_settings?.default_payment_method as Stripe.PaymentMethod | null)
      if (c) return c
    }
    const list = await stripe().paymentMethods.list({ customer, type: 'card', limit: 1 })
    return toCard(list.data[0])
  } catch {
    return null
  }
}

/** Crédits achetés, une seule fois par référence Stripe (paiement immédiat et webhook peuvent arriver tous les deux). */
export async function grantPurchasedCredits(providerId: number, credits: number, reference: string, amountPaidHt?: number) {
  const payload = await getClient()
  const exists = await payload.count({ collection: 'credits', where: { reference: { equals: reference } }, overrideAccess: true })
  if (exists.totalDocs) return false
  await payload.create({
    collection: 'credits',
    overrideAccess: true,
    data: { provider: providerId, amount: credits, kind: 'purchase', reference, label: `Achat de ${credits} crédits`, amountPaidHt },
  })
  return true
}
