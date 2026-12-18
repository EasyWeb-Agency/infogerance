import type { Company } from './session'

export const PLAN_LABEL: Record<string, string> = { free: 'Gratuit', pro: 'Pro', premium: 'Premium', exclusive: 'Exclusif' }

export const PROVIDER_TYPES = [
  { value: 'msp', label: 'Infogérant' },
  { value: 'maintenance', label: 'Maintenance / dépannage informatique' },
  { value: 'cyber', label: 'Cybersécurité' },
  { value: 'cloud', label: 'Cloud et hébergement' },
  { value: 'telecom', label: 'Réseau et téléphonie' },
  { value: 'integrator', label: 'Intégrateur / revendeur IT' },
] as const

export const EMPLOYEES = ['1-9', '10-49', '50-249', '250+'] as const

export type Check = { key: string; label: string; done: boolean; href: string; weight: number }

const filled = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && String(v).trim() !== '')

/**
 * Complétude de la fiche, calculée sur ce qui est réellement renseigné.
 * Sert au tableau de bord (pas un score de visibilité inventé).
 */
/** Réalisations publiées (les brouillons ne comptent pas). */
function publishedProjects(v: unknown) {
  return Array.isArray(v) ? v.filter((p) => !p || typeof p !== 'object' || (p as { status?: string }).status !== 'draft').length : 0
}

export function companyChecks(c: Company, opts: { reviews?: number } = {}): Check[] {
  const d = c.doc as unknown as Record<string, unknown>
  const summary = String(d.summary ?? '')
  const common: Check[] = [
    { key: 'logo', label: 'Ajouter votre logo', done: filled(d.logo), href: '/espace/fiche#logo', weight: 10 },
    { key: 'summary', label: 'Présenter l’entreprise (200 caractères ou plus)', done: summary.trim().length >= 200, href: '/espace/fiche#summary', weight: 20 },
    { key: 'website', label: 'Indiquer votre site web', done: filled(d.website), href: '/espace/fiche#website', weight: 10 },
    { key: 'contact', label: 'Renseigner un e-mail et un téléphone de contact', done: filled(d.email) && filled(d.phone), href: '/espace/fiche#email', weight: 10 },
    { key: 'siren', label: 'Indiquer votre SIREN (vérification)', done: filled(d.siren), href: '/espace/fiche#siren', weight: 10 },
    { key: 'categories', label: 'Choisir vos services (infogérance, cybersécurité…)', done: filled(d.categories), href: '/espace/fiche#categories', weight: 15 },
  ]
  return [
    ...common,
    { key: 'place', label: 'Indiquer votre ville et votre zone d’intervention', done: filled(d.city) && filled(d.serviceArea), href: '/espace/fiche#city', weight: 10 },
    {
      key: 'certifications',
      label: 'Indiquer vos certifications (ExpertCyber, partenaires éditeurs…)',
      done: filled(d.certifications) || filled(d.certificationRequests),
      href: '/espace/fiche#certifications',
      weight: 5,
    },
    {
      key: 'projects',
      label: 'Ajouter au moins 2 réalisations publiées',
      done: publishedProjects(d.projects) >= 2,
      href: '/espace/realisations',
      weight: 10,
    },
    { key: 'reviews', label: 'Obtenir au moins un avis client', done: (opts.reviews ?? 0) >= 1, href: '/espace/avis', weight: 10 },
  ]
}

export function completeness(checks: Check[]) {
  const total = checks.reduce((s, c) => s + c.weight, 0)
  const done = checks.filter((c) => c.done).reduce((s, c) => s + c.weight, 0)
  return Math.round((done / total) * 100)
}

/** Lien public de la fiche, seulement quand la page existe et que la fiche est publiée. */
export function publicHref(c: Company) {
  if (c.doc.status !== 'published') return null
  return `/prestataire/${c.doc.slug}`
}

/** Aperçu de la fiche telle que les visiteurs la voient, publiée ou non (prestataires) ; page marque publiée sinon. */
export const PREVIEW_HREF = '/apercu-fiche'
