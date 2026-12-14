import type { Category, Media, Provider, Sector } from '@/payload-types'

/** Réalisations des prestataires (modèle des cas clients de La Fabrique du Net). */

export type Project = NonNullable<Provider['projects']>[number]

export const DURATIONS = [
  { value: 'lt1', label: 'Moins d’un mois' },
  { value: '1-3', label: 'Entre 1 et 3 mois' },
  { value: '3-6', label: 'Entre 3 et 6 mois' },
  { value: '6-12', label: 'Entre 6 et 12 mois' },
  { value: 'gt12', label: 'Plus d’un an' },
] as const

export const durationLabel = (v?: string | null) => DURATIONS.find((d) => d.value === v)?.label ?? null

export const MAX_PROJECT_PHOTOS = 10

const obj = <T,>(v: unknown) => (v && typeof v === 'object' ? (v as T) : null)

/** Photos d'une réalisation, l'ancienne photo unique en premier. */
export const projectPhotos = (pj: Project) =>
  [pj.image, ...(pj.photos ?? [])].map((m) => obj<Media>(m)).filter((m): m is Media => !!m?.url)

/** Ce qu'il faut pour publier une réalisation, et ce qui l'enrichit ensuite. */
export function projectChecks(pj: Partial<Project> & { photoCount?: number }) {
  const photos = pj.photoCount ?? projectPhotos(pj as Project).length
  const required = [
    { key: 'title', label: 'Titre', done: !!pj.title?.trim() },
    { key: 'client', label: 'Client', done: !!pj.client?.trim() },
    { key: 'description', label: 'Contexte', done: (pj.description?.trim().length ?? 0) >= 80 },
    { key: 'duration', label: 'Durée', done: !!pj.duration },
    { key: 'categories', label: 'Service', done: (pj.categories?.length ?? 0) > 0 },
    { key: 'photos', label: '1 photo', done: photos > 0 },
  ]
  const optional = [
    { key: 'result', label: 'Résultat', done: !!pj.result?.trim() },
    { key: 'challenges', label: 'Défis', done: !!pj.challenges?.trim() },
    { key: 'solution', label: 'Solution', done: !!pj.solution?.trim() },
    { key: 'impact', label: 'Impact', done: !!pj.impact?.trim() },
    { key: 'sector', label: 'Secteur', done: !!pj.sector },
    { key: 'clientCity', label: 'Ville du client', done: !!pj.clientCity?.trim() },
    { key: 'morePhotos', label: '3 photos', done: photos >= 3 },
  ]
  const all = [...required, ...optional]
  const score = Math.round((all.filter((c) => c.done).length / all.length) * 100)
  return { required, optional, missing: required.filter((c) => !c.done), score, publishable: required.every((c) => c.done) }
}

/** Réalisation prête pour l'affichage public. */
export function publicProject(pj: Project, i: number) {
  const photos = projectPhotos(pj).map((m) => ({
    id: m.id,
    src: m.sizes?.card?.url || m.url!,
    full: m.url!,
    alt: m.alt || pj.title,
    width: m.width ?? null,
    height: m.height ?? null,
  }))
  const cats = (pj.categories ?? []).map((c) => obj<Category>(c)).filter((c): c is Category => !!c)
  const sector = obj<Sector>(pj.sector)
  return {
    key: pj.id ?? `p${i}`,
    anchor: `projet-${i + 1}`,
    title: pj.title,
    client: pj.client ?? null,
    clientCity: pj.clientCity ?? null,
    duration: durationLabel(pj.duration),
    sector: sector?.name ?? null,
    categories: cats.map((c) => c.name),
    result: pj.result ?? null,
    sections: [
      ['Introduction et contexte', pj.description],
      ['Défis et problématiques', pj.challenges],
      ['Solution apportée', pj.solution],
      ['Impact et résultats', pj.impact],
    ]
      .filter(([, t]) => t && t.trim())
      .map(([h, t]) => ({ heading: h as string, text: t as string })),
    link: pj.link && /^https?:\/\//.test(pj.link) ? pj.link : null,
    photos,
  }
}
export type PublicProject = ReturnType<typeof publicProject>

/** Réalisations visibles sur la fiche : publiées (les anciennes, sans état, comptent comme publiées). */
export const visibleProjects = (p: Pick<Provider, 'projects'>) =>
  (p.projects ?? []).filter((pj) => pj.status !== 'draft').map(publicProject)
