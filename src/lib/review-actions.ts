'use server'

import { getClient } from '@/lib/catalog'
import { getSessionUser } from '@/lib/session'

export type ReviewInput = {
  provider: number
  rating: number
  title: string
  body: string
  authorName: string
  authorCompany: string
  authorEmail: string
  consent: boolean
  website: string
  startedAt: number
}
export type ReviewErrors = Partial<Record<keyof ReviewInput, string>>
export type ReviewResult = { ok: true } | { ok: false; errors?: ReviewErrors; message?: string }

const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.trim().slice(0, n) : '')

/** Avis déposé depuis une fiche prestataire : toujours « À modérer », publié après relecture par l'équipe. */
export async function submitReview(raw: ReviewInput): Promise<ReviewResult> {
  // Anti-spam : champ piège rempli ou formulaire envoyé en moins de 5 secondes.
  if (raw.website || !raw.startedAt || Date.now() - raw.startedAt < 5000) return { ok: true }
  const d = {
    rating: Math.round(Number(raw.rating)),
    title: clip(raw.title, 120),
    body: clip(raw.body, 3000),
    authorName: clip(raw.authorName, 80),
    authorCompany: clip(raw.authorCompany, 120),
    authorEmail: clip(raw.authorEmail, 160).toLowerCase(),
  }
  const errors: ReviewErrors = {}
  if (!(d.rating >= 1 && d.rating <= 5)) errors.rating = 'Choisissez une note de 1 à 5.'
  if (d.title.length < 3) errors.title = 'Donnez un titre à votre avis.'
  if (d.body.length < 40) errors.body = 'Décrivez votre expérience en quelques phrases (40 caractères au moins).'
  if (d.authorName.length < 2) errors.authorName = 'Indiquez votre nom.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.authorEmail)) errors.authorEmail = 'Adresse e-mail invalide.'
  if (raw.consent !== true) errors.consent = 'Cochez la case pour envoyer votre avis.'
  if (Object.keys(errors).length) return { ok: false, errors }

  try {
    const payload = await getClient()
    const provider = await payload.findByID({ collection: 'providers', id: Number(raw.provider), depth: 0, overrideAccess: true }).catch(() => null)
    if (!provider || provider.status !== 'published') return { ok: false, message: 'Entreprise introuvable.' }
    // Acheteur connecté dont une demande a été transmise à ce prestataire : l'avis est relié à la demande (l'équipe peut le marquer « Client vérifié »).
    const session = await getSessionUser()
    const lead =
      session?.role === 'buyer'
        ? (
            await payload.find({
              collection: 'leads',
              where: { and: [{ buyer: { equals: session.id } }, { 'assignments.provider': { equals: provider.id } }] },
              limit: 1,
              depth: 0,
              overrideAccess: true,
              select: { reference: true },
            })
          ).docs[0]
        : undefined
    await payload.create({ collection: 'reviews', overrideAccess: true, data: { ...d, provider: provider.id, status: 'pending', lead: lead?.id } })
    return { ok: true }
  } catch (err) {
    console.error('[avis] enregistrement impossible', err)
    return { ok: false, message: 'L’avis n’a pas pu être enregistré. Réessayez dans un instant.' }
  }
}
