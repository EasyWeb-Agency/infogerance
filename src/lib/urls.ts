/**
 * Toutes les URL du site passent par ces fonctions (arborescence SEO validée, onglet « Arborescence (infogérance) ») :
 * /infogerance · /infogerance/cloud · /infogerance/toulouse · /prestataire/{slug} · /guides/{slug} · /devis
 */
type Sluggable = { slug?: string | null }

export const providerHref = (p: Sluggable) => `/prestataire/${p.slug}`
/** Service ou sous-service : chemin calculé à l'enregistrement (champ `path`). */
export const categoryHref = (c: Sluggable & { path?: string | null }) => `/${c.path || c.slug}`
export const serviceCityHref = (service: Sluggable & { path?: string | null }, city: Sluggable) => `${categoryHref(service)}/${city.slug}`
export const QUOTE_URL = '/devis'

/** Remplace {année} par l'année en cours (titres SEO toujours à jour). */
export const withYear = (s: string) => s.replace(/\{année\}/g, String(new Date().getFullYear()))

/** Typographie française : espace insécable avant « : ; ? ! » pour éviter un signe seul en début de ligne. */
export const frTypo = (s: string) => s.replace(/ ([:;?!»])/g, ' $1')
