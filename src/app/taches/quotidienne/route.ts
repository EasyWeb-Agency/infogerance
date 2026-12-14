import type { Lead } from '@/payload-types'
import { leadToken } from '@/lib/buyer'
import { getClient } from '@/lib/catalog'
import { providerLines } from '@/lib/email/hooks'
import { sendMail } from '@/lib/email/send'
import * as T from '@/lib/email/templates'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Tâche quotidienne (Vercel Cron, 7 h UTC, voir vercel.json). Protégée par CRON_SECRET (Vercel l'envoie dans l'en-tête Authorization).
 * 1. Relance acheteur 7 jours après la transmission : « avez-vous été contacté ? »
 * 2. Demande d'avis 30 jours après la transmission
 * 3. (supprimé) Ouverture automatique des coordonnées à 48 h
 * 4. Récapitulatif des demandes ouvertes à l'achat depuis la veille, par prestataire concerné
 * 5. Suppression des inscriptions newsletter non confirmées depuis 3 mois
 */
const DAY = 24 * 3600 * 1000
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number | null | undefined))
const CLOSED = ['spam', 'lost']


export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Non autorisé', { status: 401 })
  const payload = await getClient()
  const now = Date.now()
  const iso = (t: number) => new Date(t).toISOString()
  const done = { relances: 0, avis: 0, deblocages: 0, recapitulatifs: 0 }
  const quiet = { skipEmails: true }

  // 1. Relance J+7
  const toRemind = await payload.find({
    collection: 'leads',
    where: {
      and: [
        { 'followUp.sentAt': { less_than_equal: iso(now - 7 * DAY) } },
        { 'followUp.sentAt': { greater_than: iso(now - 20 * DAY) } },
        { 'followUp.reminderSentAt': { exists: false } },
        { status: { not_in: CLOSED } },
      ],
    },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  for (const l of toRemind.docs as Lead[]) {
    if (!l.contact?.email) continue
    const t = encodeURIComponent(leadToken(l.id))
    if (await sendMail(payload, l.contact.email, T.followUpContacted(l, `/demande/suivi?t=${t}&r=oui`, `/demande/suivi?t=${t}&r=non`))) done.relances++
    await payload.update({ collection: 'leads', id: l.id, overrideAccess: true, context: quiet, data: { followUp: { ...l.followUp, reminderSentAt: iso(now) } } })
  }

  // 2. Demande d'avis J+30 (pas si l'acheteur a dit ne pas avoir été contacté)
  const toReview = await payload.find({
    collection: 'leads',
    where: {
      and: [
        { 'followUp.sentAt': { less_than_equal: iso(now - 30 * DAY) } },
        { 'followUp.sentAt': { greater_than: iso(now - 60 * DAY) } },
        { 'followUp.reviewAskSentAt': { exists: false } },
        { 'followUp.contacted': { not_equals: 'no' } },
        { status: { not_in: CLOSED } },
      ],
    },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  for (const l of toReview.docs as Lead[]) {
    if (!l.contact?.email) continue
    const ids = (l.assignments ?? []).map((a) => idOf(a.provider)).filter((x): x is number => !!x)
    const lines = await providerLines(payload, ids)
    if (lines.length && (await sendMail(payload, l.contact.email, T.askReview(l, lines)))) done.avis++
    await payload.update({ collection: 'leads', id: l.id, overrideAccess: true, context: quiet, data: { followUp: { ...l.followUp, reviewAskSentAt: iso(now) } } })
  }

  // 3. (supprimé le 02/12/2026) : plus d'ouverture automatique des coordonnées à 48 h, l'achat est réservé aux abonnés.

  // 4. (remplacé le 03/12/2026) : chaque demande mise en bourse part tout de suite par e-mail aux entreprises concernées (hook des demandes).

  // 5. Newsletter : inscriptions jamais confirmées supprimées après 3 mois (engagement de la politique de confidentialité)
  await payload
    .delete({ collection: 'subscribers', where: { and: [{ status: { equals: 'pending' } }, { createdAt: { less_than: iso(now - 90 * DAY) } }] }, overrideAccess: true })
    .catch(() => null)

  payload.logger.info(done, '[tâche quotidienne] e-mails')
  return Response.json(done)
}
