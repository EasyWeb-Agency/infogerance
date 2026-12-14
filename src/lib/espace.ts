import { cache } from 'react'
import type { Lead, User } from '../payload-types'
import { getClient } from './catalog'

export type ProviderLead = {
  lead: Lead
  state: string
  sentAt: string | null
  unlockAt: string | null
  unlocked: boolean
  purchased: boolean
}

/**
 * Demandes attribuées au prestataire connecté. Lecture avec ses droits (règle : il ne voit que ses leads).
 * Coordonnées visibles seulement une fois la demande achetée avec des crédits (réservé aux abonnés).
 * Les coordonnées sont aussi filtrées côté serveur (accès au champ `contact`), pas seulement à l'affichage.
 */
export const getProviderLeads = cache(async (user: User, plan: string): Promise<ProviderLead[]> => {
  if (user.role !== 'provider' || !user.provider) return []
  const providerId = typeof user.provider === 'object' ? user.provider.id : user.provider
  const payload = await getClient()
  const res = await payload.find({ collection: 'leads', sort: '-createdAt', depth: 1, limit: 200, user, overrideAccess: false })
  const now = Date.now()
  return (res.docs as Lead[]).flatMap((lead) => {
    const a = (lead.assignments ?? []).find((x) => (typeof x.provider === 'object' ? x.provider?.id : x.provider) === providerId)
    if (!a) return []
    const unlockAt = a.unlockAt ?? null
    const unlocked = !!a.purchased
    return [{ lead, state: a.state ?? 'sent', sentAt: a.sentAt ?? lead.createdAt, unlockAt, unlocked, purchased: !!a.purchased }]
  })
})

export const initials = (name?: string | null, email?: string) =>
  ((name ?? '').trim() || email || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')

export const firstName = (name?: string | null) => (name ?? '').trim().split(/\s+/)[0] || ''
