import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Category, Sector, Provider, Media } from '@/payload-types'

export const getClient = cache(async () => getPayload({ config }))

export type { Category, Sector, Provider, Media }

export const rel = <T,>(v: unknown): T | null => (v && typeof v === 'object' ? (v as T) : null)

/** URL du logo d'une entreprise (champ `logo`), ou null. */
export const logoUrl = (b: { logo?: unknown }) => {
  const m = rel<Media>(b.logo)
  return m?.sizes?.card?.url || m?.url || null
}

/**
 * Services (collection `categories`) : 4 pages hub à la racine (/infogerance, /maintenance-informatique,
 * /cybersecurite, /prestataires-informatiques) et leurs sous-services (/infogerance/cloud).
 */
export const getServices = cache(async () => {
  const payload = await getClient()
  const res = await payload.find({ collection: 'categories', depth: 0, limit: 500, sort: 'name' })
  return res.docs as Category[]
})

export type ServiceNode = { service: Category; children: Category[] }

/** Hubs dans l'ordre du menu, avec leurs sous-services. */
export const HUB_ORDER = ['infogerance', 'maintenance-informatique', 'cybersecurite', 'prestataires-informatiques']

export const getServicesTree = cache(async (): Promise<ServiceNode[]> => {
  const all = await getServices()
  const rank = (c: Category) => {
    const i = HUB_ORDER.indexOf(c.slug ?? '')
    return i < 0 ? 99 : i
  }
  const hubs = all.filter((c) => !c.parent).sort((a, b) => rank(a) - rank(b))
  return hubs.map((service) => ({
    service,
    children: all.filter((c) => (typeof c.parent === 'object' ? c.parent?.id : c.parent) === service.id),
  }))
})

export const getServiceByPath = cache(async (path: string) => {
  const payload = await getClient()
  const res = await payload.find({ collection: 'categories', where: { path: { equals: path } }, depth: 1, limit: 1 })
  return (res.docs[0] as Category | undefined) ?? null
})
