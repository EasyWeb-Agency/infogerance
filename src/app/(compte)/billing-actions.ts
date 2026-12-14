'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { Provider, User } from '@/payload-types'
import { buyLead, creditBalance, getBilling, grantPurchasedCredits, savedCard, stripe, stripeEnabled, isSubscribed } from '@/lib/billing'
import { companyRecipients, sendMail } from '@/lib/email/send'
import * as T from '@/lib/email/templates'
import { getClient } from '@/lib/catalog'
import { getCompany, getSessionUser } from '@/lib/session'
import { SITE_URL } from '@/lib/site-url'

export type ActionState = { ok?: string; error?: string } | null

async function requireProvider(): Promise<{ user: User; provider: Provider }> {
  const user = await getSessionUser()
  if (!user) redirect('/connexion')
  const company = await getCompany(user)
  if (company?.kind !== 'provider') redirect('/espace')
  return { user, provider: company.doc }
}

/** Fiche publiée et validée par l'équipe : condition pour acheter des demandes. */
const canBuy = (p: Provider) => p.status === 'published'

export async function buyLeadAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { provider } = await requireProvider()
  if (!canBuy(provider)) return { error: 'Votre fiche doit être validée par l’équipe Quel Infogérant avant d’acheter des demandes.' }
  if (!isSubscribed(provider)) return { error: 'L’achat de demandes est réservé aux abonnés. Découvrez l’offre Partenaire.' }
  const leadId = Number(form.get('lead'))
  if (!Number.isInteger(leadId) || leadId <= 0) return { error: 'Demande introuvable.' }
  const res = await buyLead(provider.id, leadId)
  if (!res.ok) return { error: res.error }
  revalidatePath('/espace', 'layout')
  redirect('/espace/demandes?achat=ok')
}

/** Client Stripe du prestataire, créé au premier paiement. */
async function customerFor(provider: Provider, user: User) {
  if (provider.billing?.stripeCustomerId) return provider.billing.stripeCustomerId
  const { vatMention } = await getBilling()
  const customer = await stripe().customers.create({
    name: provider.name,
    email: provider.email || user.email,
    metadata: { providerId: String(provider.id) },
    // Mention légale imprimée sur toutes les factures du client (abonnement compris), ex. franchise en base de TVA.
    ...(vatMention ? { invoice_settings: { footer: vatMention } } : {}),
  })
  const payload = await getClient()
  await payload.update({
    collection: 'providers',
    id: provider.id,
    overrideAccess: true,
    data: { billing: { ...provider.billing, stripeCustomerId: customer.id } },
  })
  return customer.id
}

/** Le prestataire a-t-il déjà acheté des crédits (pack de démarrage réservé au premier achat) ? */
async function hasBoughtCredits(providerId: number) {
  const payload = await getClient()
  const r = await payload.count({ collection: 'credits', where: { and: [{ provider: { equals: providerId } }, { kind: { equals: 'purchase' } }, { amount: { greater_than: 0 } }] }, overrideAccess: true })
  return r.totalDocs > 0
}

/** Demande de la bourse à acheter après le paiement : on y revient directement. */
const leadToBuy = (form: FormData) => {
  const n = Number(form.get('demande'))
  return Number.isInteger(n) && n > 0 ? n : null
}
const backToLead = (id: number) => `${SITE_URL}/espace/bourse?paiement=ok&demande=${id}#demande-${id}`

export async function buyCreditsAction(form: FormData) {
  const { user, provider } = await requireProvider()
  if (!stripeEnabled()) redirect('/espace/credits')
  if (!isSubscribed(provider)) redirect(`/espace/offre${leadToBuy(form) ? `?demande=${leadToBuy(form)}` : ''}`)
  const billing = await getBilling()
  const pack = (billing.packs ?? [])[Number(form.get('pack'))]
  if (!pack?.credits || !pack.priceHt) redirect('/espace/credits')
  if (pack.firstPurchaseOnly && (await hasBoughtCredits(provider.id))) redirect('/espace/credits')
  const customer = await customerFor(provider, user)
  const session = await stripe().checkout.sessions.create({
    mode: 'payment',
    customer,
    customer_update: { name: 'auto', address: 'auto' },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: Math.round(pack.priceHt * 100),
          tax_behavior: 'exclusive',
          product_data: { name: `${pack.credits} crédits Quel Infogérant` },
        },
      },
    ],
    automatic_tax: { enabled: Boolean(billing.automaticTax) },
    tax_id_collection: { enabled: true },
    invoice_creation: { enabled: true, ...(billing.vatMention ? { invoice_data: { footer: billing.vatMention } } : {}) },
    metadata: { kind: 'credits', providerId: String(provider.id), credits: String(pack.credits), priceHt: String(pack.priceHt) },
    // Carte gardée chez Stripe pour les achats suivants en un clic.
    payment_intent_data: { setup_future_usage: 'off_session' },
    success_url: leadToBuy(form) ? backToLead(leadToBuy(form)!) : `${SITE_URL}/espace/credits?paiement=ok`,
    cancel_url: `${SITE_URL}/espace/credits${leadToBuy(form) ? `?demande=${leadToBuy(form)}` : ''}`,
  })
  redirect(session.url!)
}

/**
 * Achat de crédits en un clic avec la carte déjà enregistrée chez Stripe (celle de l'abonnement) :
 * facture créée, finalisée et payée tout de suite, crédits ajoutés aussitôt.
 * Si la banque demande une validation (3D Secure), on ouvre la page de paiement de la facture Stripe.
 */
export async function buyCreditsNowAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { provider } = await requireProvider()
  if (!stripeEnabled()) return { error: 'Le paiement en ligne n’est pas encore ouvert.' }
  if (!isSubscribed(provider)) redirect(`/espace/offre${leadToBuy(form) ? `?demande=${leadToBuy(form)}` : ''}`)
  const billing = await getBilling()
  const pack = (billing.packs ?? [])[Number(form.get('pack'))]
  if (!pack?.credits || !pack.priceHt) return { error: 'Ce pack n’existe plus.' }
  if (pack.firstPurchaseOnly && (await hasBoughtCredits(provider.id))) return { error: 'Ce pack est réservé au premier achat.' }
  const card = await savedCard(provider)
  if (!card || !provider.billing?.stripeCustomerId) return { error: 'Aucune carte enregistrée : utilisez « Payer par carte ».' }

  const s = stripe()
  const meta = { kind: 'credits', providerId: String(provider.id), credits: String(pack.credits), priceHt: String(pack.priceHt) }
  let invoice
  try {
    const draft = await s.invoices.create({
      customer: provider.billing.stripeCustomerId,
      collection_method: 'charge_automatically',
      auto_advance: false,
      pending_invoice_items_behavior: 'exclude',
      default_payment_method: card.id,
      automatic_tax: { enabled: Boolean(billing.automaticTax) },
      metadata: meta,
      ...(billing.vatMention ? { footer: billing.vatMention } : {}),
    })
    await s.invoiceItems.create({
      customer: provider.billing.stripeCustomerId,
      invoice: draft.id,
      currency: 'eur',
      amount: Math.round(pack.priceHt * 100),
      tax_behavior: 'exclusive',
      description: `${pack.credits} crédits Quel Infogérant`,
    })
    invoice = await s.invoices.finalizeInvoice(draft.id!)
    invoice = await s.invoices.pay(invoice.id!)
  } catch (err) {
    const e = err as { code?: string; raw?: { invoice?: string } }
    const id = invoice?.id
    // Validation bancaire demandée : on termine le paiement sur la page sécurisée de Stripe.
    if (id && (e.code === 'invoice_payment_intent_requires_action' || e.code === 'authentication_required')) {
      const inv = await s.invoices.retrieve(id)
      if (inv.hosted_invoice_url) redirect(inv.hosted_invoice_url)
    }
    if (id) await s.invoices.voidInvoice(id).catch(() => null)
    console.error('[stripe] achat en un clic refusé', e.code)
    return { error: e.code === 'card_declined' ? 'Paiement refusé par la banque. Essayez « Payer par carte » avec une autre carte.' : 'Le paiement n’a pas abouti. Réessayez ou utilisez « Payer par carte ».' }
  }
  if (invoice.status !== 'paid') {
    if (invoice.hosted_invoice_url) redirect(invoice.hosted_invoice_url)
    return { error: 'Le paiement est en attente de validation.' }
  }
  if (await grantPurchasedCredits(provider.id, pack.credits, invoice.id!, pack.priceHt)) {
    const payload = await getClient()
    const to = await companyRecipients(payload, 'provider', provider.id)
    await sendMail(payload, to, T.creditsAdded(pack.credits, pack.priceHt, await creditBalance(provider.id), billing.vatMention)).catch(() => false)
  }
  revalidatePath('/espace', 'layout')
  const lead = leadToBuy(form)
  if (lead) redirect(`/espace/bourse?paiement=ok&demande=${lead}#demande-${lead}`)
  return { ok: `${pack.credits} crédits ajoutés. La facture vous est envoyée par e-mail.` }
}

export async function subscribeAction(form: FormData) {
  const { user, provider } = await requireProvider()
  if (!stripeEnabled()) redirect('/espace/offre')
  const billing = await getBilling()
  const plan = (billing.plans ?? []).find((p) => p.plan === form.get('plan'))
  const annual = form.get('period') === 'annual'
  const priceId = annual ? plan?.stripeAnnualPriceId : plan?.stripePriceId
  if (!plan || !priceId) redirect('/espace/offre')
  const customer = await customerFor(provider, user)
  const meta = { kind: 'plan', providerId: String(provider.id), plan: plan.plan }
  const session = await stripe().checkout.sessions.create({
    mode: 'subscription',
    customer,
    customer_update: { name: 'auto', address: 'auto' },
    line_items: [{ price: priceId, quantity: 1 }],
    automatic_tax: { enabled: Boolean(billing.automaticTax) },
    tax_id_collection: { enabled: true },
    metadata: meta,
    subscription_data: { metadata: meta },
    success_url: leadToBuy(form) ? backToLead(leadToBuy(form)!) : `${SITE_URL}/espace/offre?paiement=ok`,
    cancel_url: `${SITE_URL}/espace/offre${leadToBuy(form) ? `?demande=${leadToBuy(form)}` : ''}`,
  })
  redirect(session.url!)
}

/** Portail Stripe : factures, moyen de paiement, résiliation en autonomie. */
export async function billingPortalAction() {
  const { provider } = await requireProvider()
  if (!stripeEnabled() || !provider.billing?.stripeCustomerId) redirect('/espace/offre')
  const session = await stripe().billingPortal.sessions.create({ customer: provider.billing.stripeCustomerId, return_url: `${SITE_URL}/espace/offre` })
  redirect(session.url)
}

export async function replyToReviewAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { provider } = await requireProvider()
  const id = Number(form.get('review'))
  const reply = String(form.get('reply') ?? '').trim().slice(0, 1500)
  const payload = await getClient()
  const review = await payload.findByID({ collection: 'reviews', id, depth: 0, overrideAccess: true }).catch(() => null)
  const owner = review && (typeof review.provider === 'object' ? review.provider?.id : review.provider)
  if (!review || owner !== provider.id) return { error: 'Avis introuvable.' }
  if (reply.length > 0 && reply.length < 10) return { error: 'Votre réponse est trop courte.' }
  // La réponse est relue par l'équipe avant publication ; l'avis lui-même reste en ligne.
  await payload.update({ collection: 'reviews', id, overrideAccess: true, data: { replyDraft: reply } })
  revalidatePath('/espace/avis')
  return { ok: 'Réponse envoyée : elle sera publiée après relecture.' }
}
