import type Stripe from 'stripe'
import { getBilling, stripe } from '@/lib/billing'
import { getClient } from '@/lib/catalog'
import { creditBalance, grantPurchasedCredits } from '@/lib/billing'
import { companyRecipients, sendMail } from '@/lib/email/send'
import * as T from '@/lib/email/templates'

export const dynamic = 'force-dynamic'

/**
 * Webhook Stripe (à déclarer dans Stripe : https://www.quelinfogerant.fr/webhooks/stripe).
 * - checkout.session.completed : crédits achetés, ou abonnement souscrit
 * - customer.subscription.updated / deleted : offre du prestataire suivant l'état de l'abonnement
 * - invoice.paid : crédits mensuels inclus dans l'abonnement (x12 pour un abonnement annuel)
 * - invoice.payment_failed : abonnement signalé en défaut de paiement (bandeau dans l'espace, Stripe relance seul)
 * Chaque événement est idempotent (référence Stripe enregistrée sur le mouvement de crédits).
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!process.env.STRIPE_SECRET_KEY || !secret) return new Response('Stripe non configuré', { status: 503 })
  let event: Stripe.Event
  try {
    event = stripe().webhooks.constructEvent(await req.text(), req.headers.get('stripe-signature') ?? '', secret)
  } catch {
    return new Response('Signature invalide', { status: 400 })
  }
  try {
    await handle(event)
  } catch (err) {
    console.error('[stripe] traitement impossible', event.type, err)
    return new Response('Erreur', { status: 500 })
  }
  return Response.json({ received: true })
}

const PLANS = ['pro', 'premium', 'exclusive'] as const
type Plan = (typeof PLANS)[number]

async function addCredits(providerId: number, amount: number, reference: string, label: string, amountPaidHt?: number) {
  const payload = await getClient()
  const exists = await payload.count({ collection: 'credits', where: { reference: { equals: reference } }, overrideAccess: true })
  if (exists.totalDocs) return false
  await payload.create({ collection: 'credits', overrideAccess: true, data: { provider: providerId, amount, kind: 'purchase', reference, label, amountPaidHt } })
  return true
}

/** E-mail au prestataire, sans jamais faire échouer le webhook. */
async function mail(providerId: number, m: T.Mail) {
  const payload = await getClient()
  await sendMail(payload, await companyRecipients(payload, 'provider', providerId), m).catch(() => false)
}

async function setPlan(providerId: number, plan: Plan | 'free', sub: { id?: string; status?: string }) {
  const payload = await getClient()
  const p = await payload.findByID({ collection: 'providers', id: providerId, depth: 0, overrideAccess: true }).catch(() => null)
  if (!p) return null
  await payload.update({
    collection: 'providers',
    id: providerId,
    overrideAccess: true,
    data: { plan, billing: { ...p.billing, subscriptionId: sub.id ?? p.billing?.subscriptionId, subscriptionStatus: sub.status ?? p.billing?.subscriptionStatus } },
  })
  return p.plan ?? 'free'
}

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object
      const providerId = Number(s.metadata?.providerId)
      if (!providerId) return
      if (s.metadata?.kind === 'credits' && s.payment_status === 'paid') {
        const credits = Number(s.metadata.credits)
        const priceHt = Number(s.metadata.priceHt) || undefined
        if (credits > 0 && (await addCredits(providerId, credits, s.id, `Achat de ${credits} crédits`, priceHt))) {
          const billing = await getBilling()
          await mail(providerId, T.creditsAdded(credits, priceHt ?? (s.amount_total ? s.amount_total / 100 : null), await creditBalance(providerId), billing.vatMention))
        }
      }
      if (s.metadata?.kind === 'plan' && PLANS.includes(s.metadata.plan as Plan)) {
        const before = await setPlan(providerId, s.metadata.plan as Plan, { id: typeof s.subscription === 'string' ? s.subscription : s.subscription?.id, status: 'active' })
        if (before === 'free') await mail(providerId, T.planActivated())
      }
      return
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object
      const providerId = Number(sub.metadata?.providerId)
      const plan = sub.metadata?.plan as Plan
      if (!providerId || !PLANS.includes(plan)) return
      // Actif ou en période d'essai : l'offre est ouverte. Impayé prolongé, résilié : retour à l'offre gratuite.
      const live = ['active', 'trialing', 'past_due'].includes(sub.status) && event.type !== 'customer.subscription.deleted'
      await setPlan(providerId, live ? plan : 'free', { id: sub.id, status: event.type === 'customer.subscription.deleted' ? 'canceled' : sub.status })
      // Résiliation programmée (fin de période) ou immédiate : un seul e-mail.
      const prev = (event.data as { previous_attributes?: { cancel_at_period_end?: boolean } }).previous_attributes
      const s2 = sub as Stripe.Subscription & { current_period_end?: number }
      if (event.type === 'customer.subscription.updated' && sub.cancel_at_period_end && prev?.cancel_at_period_end === false) {
        const end = sub.cancel_at ?? s2.current_period_end
        await mail(providerId, T.planEnding(end ? new Date(end * 1000).toISOString() : null))
      }
      if (event.type === 'customer.subscription.deleted' && !sub.cancel_at_period_end) await mail(providerId, T.planEnding(null))
      return
    }
    case 'invoice.paid': {
      const inv = event.data.object as Stripe.Invoice & { subscription_details?: { metadata?: Record<string, string> } }
      // Achat de crédits en un clic, payé après validation bancaire (sinon déjà crédité par l'action, même référence).
      if (inv.metadata?.kind === 'credits') {
        const pid = Number(inv.metadata.providerId)
        const credits = Number(inv.metadata.credits)
        const priceHt = Number(inv.metadata.priceHt) || undefined
        if (pid && credits > 0 && (await grantPurchasedCredits(pid, credits, inv.id!, priceHt))) {
          const billing = await getBilling()
          await mail(pid, T.creditsAdded(credits, priceHt ?? null, await creditBalance(pid), billing.vatMention))
        }
        return
      }
      const meta = inv.subscription_details?.metadata ?? {}
      const providerId = Number(meta.providerId)
      if (!providerId || !PLANS.includes(meta.plan as Plan)) return
      const billing = await getBilling()
      const monthly = (billing.plans ?? []).find((p) => p.plan === meta.plan)?.monthlyCredits ?? 0
      // Abonnement annuel : les crédits de 12 mois sont versés à la facture annuelle.
      const line = inv.lines?.data?.[0] as { price?: { recurring?: { interval?: string } } } | undefined
      const credits = monthly * (line?.price?.recurring?.interval === 'year' ? 12 : 1)
      if (credits > 0) await addCredits(providerId, credits, inv.id ?? `invoice-${event.id}`, `Crédits inclus dans l’abonnement (+${credits})`)
      return
    }
    case 'invoice.payment_failed': {
      const inv = event.data.object as Stripe.Invoice & { subscription_details?: { metadata?: Record<string, string> } }
      const meta = inv.subscription_details?.metadata ?? {}
      const providerId = Number(meta.providerId)
      if (!providerId || !PLANS.includes(meta.plan as Plan)) return
      // L'offre reste ouverte pendant les relances automatiques de Stripe ; customer.subscription.updated/deleted tranche ensuite.
      await setPlan(providerId, meta.plan as Plan, { status: 'past_due' })
      const due = inv.amount_due ? `${(inv.amount_due / 100).toLocaleString('fr-FR')} €` : null
      await mail(providerId, T.paymentFailed(due))
      return
    }
  }
}
