import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getServiceByPath, getServices, type Category } from './catalog'
import { cityBySlug, CITIES, MIN_PROVIDERS_PER_PAGE, type City } from './cities'
import { filterByCity, getProvidersForService } from './providers'
import { categoryHref, QUOTE_URL, serviceCityHref, withYear } from './urls'

/** Nom du service en minuscule dans une phrase (« l’infogérance », « la cybersécurité »). */
const lower = (s: Category) => s.name.charAt(0).toLowerCase() + s.name.slice(1)

export type ServicePageData = Awaited<ReturnType<typeof loadServicePage>>

/** Page service (hub ou sous-service) ou page service × ville. `null` si la page n'existe pas. */
export async function loadServicePage(serviceSlug: string, segment?: string) {
  const all = await getServices()
  const hub = await getServiceByPath(serviceSlug)
  if (!hub || hub.parent) return null
  const sub = segment ? await getServiceByPath(`${serviceSlug}/${segment}`) : null
  const city: City | null = segment && !sub ? cityBySlug(segment) : null
  if (segment && !sub && !city) return null
  const service = sub ?? hub
  const base = await getProvidersForService(service, all)
  const list = city ? filterByCity(base, city) : base
  const path = city ? serviceCityHref(hub, city) : categoryHref(service)
  const h1 = city
    ? `${hub.name} à ${city.name} : comparatif des prestataires`
    : withYear(service.seo?.h1 || `${service.name} : comparez les prestataires`)
  const cityLinks = city
    ? []
    : CITIES.filter((c) => filterByCity(base, c).length >= MIN_PROVIDERS_PER_PAGE).map((c) => ({ href: serviceCityHref(hub, c), label: `${hub.name} à ${c.name}` }))
  const subLinks = all
    .filter((c) => (typeof c.parent === 'object' ? c.parent?.id : c.parent) === hub.id && c.id !== service.id)
    .map((c) => ({ href: categoryHref(c), label: c.name }))
  return { hub, service, city, list, path, h1, cityLinks, subLinks, enough: list.length >= MIN_PROVIDERS_PER_PAGE }
}

export async function requireServicePage(serviceSlug: string, segment?: string) {
  const data = await loadServicePage(serviceSlug, segment)
  // Règle de publication : une page ville n'existe qu'avec au moins 3 prestataires.
  if (!data || (data.city && !data.enough)) notFound()
  return data
}

export function serviceMetadata(d: NonNullable<ServicePageData>): Metadata {
  const { service, hub, city, list } = d
  const title = city
    ? `${hub.name} à ${city.name} : ${list.length} prestataires comparés`
    : withYear(service.seo?.title || `${service.name} : comparatif des prestataires`)
  const description = city
    ? `Comparez ${list.length} prestataires en ${lower(hub)} à ${city.name} et alentours. Décrivez votre besoin et recevez gratuitement 3 devis.`
    : service.seo?.description || `Comparez les prestataires en ${lower(service)} : services, zone d’intervention, certifications. Recevez gratuitement 3 devis.`
  return {
    title,
    description,
    alternates: { canonical: d.path },
    robots: d.enough ? undefined : { index: false, follow: true },
  }
}

export function serviceDirectoryProps(d: NonNullable<ServicePageData>) {
  const { service, hub, city, list } = d
  const where = city ? ` à ${city.name}` : ''
  const lead = city
    ? `${list.length} prestataires en ${lower(hub)} référencés à ${city.name} et dans son agglomération. Décrivez votre besoin : un conseiller vous rappelle et vous présente les 3 plus adaptés.`
    : service.intro ||
      `Les prestataires en ${lower(service)} référencés sur Quel Infogérant, classés par ordre alphabétique. Décrivez votre besoin : un conseiller vous rappelle et vous présente les 3 plus adaptés.`
  const crumbs = [
    { href: '/', label: 'Accueil' },
    ...(service.id !== hub.id || city ? [{ href: categoryHref(hub), label: hub.name }] : []),
    { label: city ? city.name : service.name },
  ]
  const guide = city ? [] : (service.guideSections ?? []).map((g) => ({ title: g.title, body: g.body }))
  const faq = city
    ? [
        {
          question: `Combien de prestataires en ${lower(hub)} à ${city.name} sont référencés ?`,
          answer: `${list.length} prestataires sont référencés à ${city.name} et dans son agglomération sur Quel Infogérant.`,
        },
        {
          question: `Comment recevoir des devis de prestataires à ${city.name} ?`,
          answer: `Décrivez votre besoin dans le formulaire de devis (2 minutes). Un conseiller vous rappelle, puis transmet votre demande à 3 prestataires au plus. C’est gratuit et sans engagement.`,
        },
      ]
    : (service.faq ?? []).map((f) => ({ question: f.question, answer: f.answer }))
  return {
    list,
    path: d.path,
    crumbs,
    h1: d.h1,
    lead,
    noun: 'prestataires',
    listTitle: `Prestataires en ${lower(service)}${where}`,
    quoteHref: `${QUOTE_URL}?besoin=${encodeURIComponent(hub.slug ?? '')}`,
    proTitle: `Vous êtes prestataire en ${lower(service)}${where} ?`,
    guide,
    faq,
    guideAnchor: 'Guide',
    faqTitle: `Questions fréquentes : ${lower(service)}${where}`,
    final: {
      title: `Besoin d’un prestataire en ${lower(hub)}${where} ?`,
      text: 'Décrivez votre besoin : un conseiller vous rappelle et vous propose jusqu’à 3 prestataires adaptés. Gratuit et sans engagement.',
    },
    related: [...d.subLinks, ...d.cityLinks].slice(0, 16),
  }
}
