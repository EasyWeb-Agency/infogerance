/** Options et règles partagées entre le formulaire de devis (client) et l'action serveur. */

/** Première question du formulaire : le type de besoin. `service` = slug du service enregistré sur la demande. */
export const TOPICS = [
  { value: 'infogerance', label: 'Infogérance complète', sub: 'Tout votre informatique pris en charge', service: 'infogerance', need: 'support', icon: 'layers' },
  { value: 'maintenance', label: 'Maintenance et dépannage', sub: 'Pannes, support, interventions', service: 'maintenance-informatique', need: 'support', icon: 'wrench' },
  { value: 'cybersecurite', label: 'Cybersécurité', sub: 'Audit, protection, test d’intrusion', service: 'cybersecurite', need: 'security', icon: 'shield' },
  { value: 'sauvegarde', label: 'Sauvegarde de données', sub: 'Sauvegarde, reprise après sinistre', service: 'infogerance', need: 'backup', icon: 'lock' },
  { value: 'cloud', label: 'Cloud et Microsoft 365', sub: 'Migration, messagerie, hébergement', service: 'infogerance-cloud', need: 'cloud', icon: 'globe' },
  { value: 'reseau', label: 'Réseau et téléphonie', sub: 'Wifi, câblage, standard téléphonique', service: 'infogerance-reseau', need: 'network', icon: 'phone' },
  { value: 'autre', label: 'Autre besoin', sub: 'Précisez-le en une phrase', service: 'autre', need: '', icon: 'sparkle' },
] as const

/** Sujet par défaut à partir d'un service (paramètre « besoin » de l'URL). */
export const topicFromService = (service?: string | null) =>
  TOPICS.find((t) => t.value === service)?.value ?? TOPICS.find((t) => t.service === service)?.value ?? ''

export const DESCRIPTION_MIN = 15

export const WORKSTATIONS = [
  { value: '1-5', label: '1 à 5' },
  { value: '6-20', label: '6 à 20' },
  { value: '21-50', label: '21 à 50' },
  { value: '51-200', label: '51 à 200' },
  { value: '200+', label: 'Plus de 200' },
] as const

export const NEEDS = [
  { value: 'support', label: 'Support et maintenance' },
  { value: 'backup', label: 'Sauvegarde et PRA' },
  { value: 'security', label: 'Cybersécurité' },
  { value: 'cloud', label: 'Microsoft 365 / cloud' },
  { value: 'network', label: 'Réseau et wifi' },
  { value: 'telephony', label: 'Téléphonie' },
] as const

export const SITUATION = [
  { value: 'none', label: 'Pas de prestataire informatique' },
  { value: 'switch', label: 'Je veux changer de prestataire' },
  { value: 'internal', label: 'Un informaticien en interne' },
] as const

export const TIMELINE = [
  { value: 'urgent', label: 'Urgent', sub: 'moins d’1 mois' },
  { value: '1-3m', label: '1 à 3 mois', sub: '' },
  { value: 'later', label: 'Plus tard', sub: '+ de 3 mois' },
  { value: 'research', label: 'Je compare', sub: 'pas de date' },
] as const

export const BUDGET = [
  { value: 'lt500', label: '< 500 €' },
  { value: '500-1500', label: '500 à 1 500 €' },
  { value: '1500-5000', label: '1 500 à 5 000 €' },
  { value: 'gt5000', label: '> 5 000 €' },
  { value: 'unknown', label: 'Je ne sais pas' },
] as const

export type QuoteInput = {
  /** Type de besoin choisi à la première question (voir TOPICS). */
  topic: string
  /** Slug du service (« infogerance »…) ou « autre », déduit du type de besoin. */
  service: string
  otherService: string
  postcode: string
  workstations: string
  needs: string[]
  situation: string
  timeline: string
  budget: string
  description: string
  firstName: string
  lastName: string
  company: string
  siren: string
  email: string
  phone: string
  consent: boolean
  /** Fiche prestataire d'où vient la demande (slug), le cas échéant. */
  provider: string
  sourcePage: string
  // anti-spam
  website: string
  startedAt: number
}

export type QuoteErrors = Partial<Record<keyof QuoteInput, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE = /^[+()\d\s.-]{8,20}$/
const POSTCODE = /^\d{5}$/
const has = (list: readonly { value: string }[], v: string) => list.some((o) => o.value === v)

/** Champs contrôlés à chaque étape (le serveur rejoue toutes les étapes). 0 : besoin · 1 : entreprise et projet · 2 : coordonnées. */
export const STEP_FIELDS: (keyof QuoteInput)[][] = [
  ['topic', 'otherService', 'description', 'postcode'],
  ['workstations', 'needs', 'situation', 'timeline', 'budget'],
  ['firstName', 'lastName', 'company', 'email', 'phone', 'consent'],
]

export const DESCRIPTION_MAX = 2000

/** Prénom et nom à partir du nom du compte (« Marie Dupont ») ; à défaut, la partie avant @ de l'adresse. */
export function splitName(name: string | null | undefined, email: string) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return { firstName: email.split('@')[0], lastName: '' }
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') }
}

export function validateQuote(d: QuoteInput, step?: number): QuoteErrors {
  const e: QuoteErrors = {}
  const check = (k: keyof QuoteInput) => step === undefined || STEP_FIELDS[step].includes(k)

  if (check('topic') && !has(TOPICS, d.topic)) e.topic = 'Choisissez votre besoin.'
  if (check('otherService') && d.topic === 'autre' && d.otherService.trim().length < 3) e.otherService = 'Précisez votre besoin.'
  if (check('description') && d.description.trim().length < DESCRIPTION_MIN)
    e.description = 'Décrivez votre projet en une ou deux phrases : le conseiller s’en sert pour préparer l’appel.'
  if (check('postcode') && !POSTCODE.test(d.postcode.trim())) e.postcode = 'Code postal invalide (5 chiffres).'
  if (check('workstations') && !has(WORKSTATIONS, d.workstations)) e.workstations = 'Indiquez le nombre de postes.'
  if (check('needs') && !d.needs.every((n) => has(NEEDS, n))) e.needs = 'Choix invalide.'

  if (check('situation') && !has(SITUATION, d.situation)) e.situation = 'Indiquez votre situation actuelle.'
  if (check('timeline') && !has(TIMELINE, d.timeline)) e.timeline = 'Indiquez quand vous voulez démarrer.'
  // Budget et précisions : facultatifs.
  if (check('budget') && d.budget && !has(BUDGET, d.budget)) e.budget = 'Choix invalide.'

  if (check('firstName') && !d.firstName.trim()) e.firstName = 'Indiquez votre prénom.'
  if (check('lastName') && !d.lastName.trim()) e.lastName = 'Indiquez votre nom.'
  if (check('company') && d.company.trim().length < 2) e.company = 'Indiquez le nom de votre entreprise.'
  if (check('email') && !EMAIL.test(d.email.trim())) e.email = 'Adresse e-mail invalide.'
  if (check('phone') && !PHONE.test(d.phone.trim())) e.phone = 'Numéro de téléphone invalide.'
  if (check('consent') && !d.consent) e.consent = 'Votre accord est nécessaire pour transmettre la demande.'
  return e
}

/** Libellé lisible d'une option (récapitulatif, e-mails). */
export const labelOf = (list: readonly { value: string; label: string }[], v?: string | null) => list.find((o) => o.value === v)?.label ?? ''
