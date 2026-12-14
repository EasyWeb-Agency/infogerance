import { cache } from 'react'
import { getServices, getServicesTree } from './catalog'
import { articleHref, getArticles, typeByValue } from './editorial'
import { categoryHref, providerHref, serviceCityHref } from './urls'
import { filterByCity, getAllProviders, getProvidersForService, providerIndexable } from './providers'
import { CITIES, MIN_PROVIDERS_PER_PAGE } from './cities'

/**
 * Pages indexables du site : source unique du sitemap.xml et du plan du site.
 * Règle : une page n'y figure que si elle est indexable (mêmes règles que ses balises robots).
 */
export type SitePage = { url: string; label: string; group: string; updatedAt?: string | null }

const STATIC: SitePage[] = [
  { url: '/', label: 'Accueil', group: 'Quel Infogérant' },
  { url: '/devis', label: 'Demander 3 devis', group: 'Quel Infogérant' },
  { url: '/referencer-mon-entreprise', label: 'Référencer mon entreprise', group: 'Quel Infogérant' },
  { url: '/tarifs', label: 'Tarifs pour les prestataires', group: 'Quel Infogérant' },
  { url: '/guides', label: 'Guides', group: 'Quel Infogérant' },
  { url: '/a-propos', label: 'À propos', group: 'Quel Infogérant' },
  { url: '/methodologie', label: 'Notre méthode de sélection', group: 'Quel Infogérant' },
  { url: '/plan-du-site', label: 'Plan du site', group: 'Quel Infogérant' },
]

export const getSitePages = cache(async (): Promise<SitePage[]> => {
  const pages: SitePage[] = [...STATIC]
  const all = await getServices()

  // Services, sous-services et pages ville : publiés seulement avec au moins 3 prestataires.
  for (const { service, children } of await getServicesTree()) {
    for (const s of [service, ...children]) {
      const list = await getProvidersForService(s, all)
      if (list.length < MIN_PROVIDERS_PER_PAGE) continue
      pages.push({ url: categoryHref(s), label: s.name, group: service.name, updatedAt: s.updatedAt })
      if (s.parent) continue
      for (const city of CITIES) {
        if (filterByCity(list, city).length >= MIN_PROVIDERS_PER_PAGE)
          pages.push({ url: serviceCityHref(s, city), label: `${s.name} à ${city.name}`, group: service.name })
      }
    }
  }

  // Fiches entreprise indexables (revendiquées et enrichies)
  for (const p of await getAllProviders()) {
    if (providerIndexable(p)) pages.push({ url: providerHref(p), label: p.name, group: 'Prestataires', updatedAt: p.updatedAt })
  }

  // Guides
  for (const a of await getArticles()) {
    if ((a.seo as { forceIndex?: string } | undefined)?.forceIndex === 'noindex') continue
    pages.push({ url: articleHref(a), label: a.title, group: typeByValue(a.type).plural, updatedAt: a.updatedAt })
  }
  return pages
})
