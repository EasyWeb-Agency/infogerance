/**
 * Villes des pages « service × ville » (arborescence P1 / P2).
 * Une page ville regroupe les prestataires de l'agglomération (départements listés) et n'est publiée
 * que si elle compte au moins MIN_PROVIDERS_PER_PAGE prestataires (règle de publication validée).
 */
export type City = { slug: string; name: string; depts: string[]; article?: string }

export const CITIES: City[] = [
  { slug: 'paris', name: 'Paris', depts: ['75', '92', '93', '94'] },
  { slug: 'lyon', name: 'Lyon', depts: ['69'] },
  { slug: 'marseille', name: 'Marseille', depts: ['13'] },
  { slug: 'toulouse', name: 'Toulouse', depts: ['31'] },
  { slug: 'nantes', name: 'Nantes', depts: ['44'] },
  { slug: 'bordeaux', name: 'Bordeaux', depts: ['33'] },
  { slug: 'lille', name: 'Lille', depts: ['59'] },
  { slug: 'rennes', name: 'Rennes', depts: ['35'] },
  { slug: 'montpellier', name: 'Montpellier', depts: ['34'] },
  { slug: 'strasbourg', name: 'Strasbourg', depts: ['67'] },
  { slug: 'nice', name: 'Nice', depts: ['06'] },
  { slug: 'avignon', name: 'Avignon', depts: ['84'] },
]

export const MIN_PROVIDERS_PER_PAGE = 3

export const cityBySlug = (slug: string) => CITIES.find((c) => c.slug === slug) ?? null

/** Département d'un code postal français (Corse : 2A/2B ramenés à 20). */
export const deptOf = (postcode?: string | null) => {
  const pc = (postcode ?? '').trim()
  if (!/^\d{5}$/.test(pc)) return null
  return pc.startsWith('97') ? pc.slice(0, 3) : pc.slice(0, 2)
}

export const inCity = (city: City, postcode?: string | null) => {
  const d = deptOf(postcode)
  return d ? city.depts.includes(d) : false
}
