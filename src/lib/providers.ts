import { cache } from 'react'
import { getClient, type Category, type Provider } from './catalog'
import { FRENCH_REGIONS } from './fields'
import { inCity, type City } from './cities'

/** Métiers des prestataires (valeurs de `providers.types`). */
export const TRADES = [
  { value: 'msp', name: 'Infogérants', singular: 'Infogérance' },
  { value: 'maintenance', name: 'Maintenance et dépannage informatique', singular: 'Maintenance informatique' },
  { value: 'cyber', name: 'Cybersécurité', singular: 'Cybersécurité' },
  { value: 'cloud', name: 'Cloud et hébergement', singular: 'Cloud et hébergement' },
  { value: 'telecom', name: 'Réseau et téléphonie', singular: 'Réseau et téléphonie' },
  { value: 'integrator', name: 'Intégrateurs et revendeurs IT', singular: 'Intégrateur IT' },
] as const

export const tradeLabel = (v: string) => TRADES.find((t) => t.value === v)?.singular ?? v
export const regionLabel = (v?: string | null) => FRENCH_REGIONS.find((r) => r.value === v)?.label ?? null

/** Toutes les entreprises publiées, ordre alphabétique (aucun classement payant). */
export const getAllProviders = cache(async () => {
  const payload = await getClient()
  const res = await payload.find({ collection: 'providers', where: { status: { equals: 'published' } }, depth: 1, limit: 10000, sort: 'name' })
  return res.docs as Provider[]
})

const ids = (list: Provider['categories']) =>
  new Set((list ?? []).map((c) => (typeof c === 'object' && c ? c.id : c)))

/**
 * Prestataires d'un service. Le hub « prestataires-informatiques » regroupe tout l'annuaire ;
 * un hub inclut les prestataires rattachés à l'un de ses sous-services.
 */
export async function getProvidersForService(service: Category, all?: Category[]) {
  const providers = await getAllProviders()
  if (service.slug === 'prestataires-informatiques') return providers
  // Page « cible » (PME, cabinets comptables…) : liste du service parent.
  if (service.inheritProviders && service.parent) {
    const parent = typeof service.parent === 'object' ? service.parent : (all ?? []).find((c) => c.id === service.parent)
    if (parent) return getProvidersForService(parent as Category, all)
  }
  const wanted = new Set<number>([service.id])
  for (const c of all ?? []) if ((typeof c.parent === 'object' ? c.parent?.id : c.parent) === service.id) wanted.add(c.id)
  return providers.filter((p) => [...ids(p.categories)].some((id) => wanted.has(id as number)))
}

export const filterByCity = (list: Provider[], city: City) => list.filter((p) => inCity(city, p.postcode))

export const getProvider = cache(async (slug: string) => {
  const payload = await getClient()
  const res = await payload.find({
    collection: 'providers',
    where: { slug: { equals: slug }, status: { equals: 'published' } },
    depth: 1,
    limit: 1,
  })
  return (res.docs[0] as Provider | undefined) ?? null
})

/**
 * Une fiche entreprise n'est indexée que si elle a du fond : fiche revendiquée (ou vérifiée) et enrichie.
 * Les fiches créées à partir de sources publiques restent visibles mais en noindex : ce sont les pages
 * service et ville qui portent les mots-clés. L'équipe peut forcer l'indexation (champ SEO).
 */
export const providerIndexable = (p: Provider) => {
  const force = p.seo?.forceIndex ?? 'auto'
  if (force !== 'auto') return force === 'index'
  return Boolean(p.claimed || p.verified) && (p.summary?.length ?? 0) >= 300
}

/** Entreprises sponsorisées sur une page, en cours de validité (3 au plus). Affichées à part, marquées « Sponsorisé ». */
export const getSponsored = cache(async (path: string): Promise<Provider[]> => {
  try {
    const payload = await getClient()
    const now = new Date().toISOString()
    const res = await payload.find({
      collection: 'sponsorships',
      where: { and: [{ pagePath: { equals: path } }, { startsAt: { less_than_equal: now } }, { endsAt: { greater_than: now } }] },
      depth: 2,
      limit: 3,
      overrideAccess: true,
    })
    return res.docs.map((s) => s.provider).filter((p): p is Provider => typeof p === 'object' && !!p && p.status === 'published')
  } catch {
    return []
  }
})
