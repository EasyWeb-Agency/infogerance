/** Inscription d'une entreprise : types et validation partagés entre le formulaire et l'action serveur. */

export type SignupKind = 'provider'

export type SignupInput = {
  kind: SignupKind | ''
  /** Fiche existante revendiquée (sinon : création d'une nouvelle fiche). */
  claimId: number | null
  /** Étape « Mon entreprise » */
  companyName: string
  website: string
  foundedYear: string
  employees: string
  /** Langues parlées (codes de src/lib/languages.ts) */
  languages: string[]
  summary: string
  siren: string
  city: string
  postcode: string
  country: string
  authority: boolean
  /** Étape « Services » */
  types: string[]
  categories: number[]
  brands: number[]
  serviceArea: string[]
  /** Étape « Mon compte » */
  firstName: string
  lastName: string
  jobTitle: string
  email: string
  phone: string
  password: string
  passwordConfirm: string
  consent: boolean
  website2: string // pot de miel
  startedAt: number
}

export type SignupErrors = Partial<Record<keyof SignupInput, string>>

export const SIGNUP_STEPS = ['Rechercher', 'Mon entreprise', 'Services', 'Mon compte'] as const
export type SignupStep = 0 | 1 | 2 | 3

export const MIN_PASSWORD = 10
export const SUMMARY_MIN = 200
export const SUMMARY_MAX = 600

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const FREE_MAIL = /@(gmail|hotmail|outlook|live|yahoo|icloud|orange|free|sfr|laposte|wanadoo)\./i

export const isFreeMail = (email: string) => FREE_MAIL.test(email)

/** Champs de chaque étape (pour revenir à la bonne étape quand le serveur signale une erreur). */
export const STEP_OF_FIELD: Partial<Record<keyof SignupInput, SignupStep>> = {
  kind: 0,
  companyName: 1,
  website: 1,
  foundedYear: 1,
  employees: 1,
  summary: 1,
  siren: 1,
  city: 1,
  postcode: 1,
  country: 1,
  authority: 1,
  types: 2,
  categories: 2,
  serviceArea: 2,
}

export function validateSignup(d: SignupInput, step?: SignupStep): SignupErrors {
  const e: SignupErrors = {}
  const all = step === undefined
  if (all || step === 0) {
    if (!d.kind) e.kind = 'Indiquez si vous êtes un prestataire ou une marque.'
    if (!d.claimId && d.companyName.trim().length < 2) e.companyName = 'Tapez le nom de votre entreprise.'
  }
  if (all || step === 1) {
    if (!d.claimId) {
      if (d.companyName.trim().length < 2) e.companyName = 'Indiquez le nom de l’entreprise.'
      if (!/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i.test(d.website.trim())) e.website = 'Indiquez l’adresse du site, par exemple monentreprise.fr.'
      const y = Number(d.foundedYear)
      if (d.foundedYear.trim() && (!Number.isInteger(y) || y < 1800 || y > new Date().getFullYear())) e.foundedYear = 'Année invalide.'
      const len = d.summary.trim().length
      if (len < SUMMARY_MIN) e.summary = `Présentez l’entreprise en ${SUMMARY_MIN} caractères au moins (${len} pour l’instant).`
      else if (len > SUMMARY_MAX) e.summary = `${SUMMARY_MAX} caractères au plus.`
      if (d.siren.trim() && !/^\d{9}$/.test(d.siren.replace(/\s/g, ''))) e.siren = 'Le SIREN compte 9 chiffres.'
      if (d.kind === 'provider' && !/^\d{5}$/.test(d.postcode.trim())) e.postcode = 'Code postal à 5 chiffres.'
      if (d.kind === 'provider' && d.city.trim().length < 2) e.city = 'Indiquez la ville.'
    }
    if (!d.authority) e.authority = 'Confirmez que vous représentez cette entreprise.'
  }
  if ((all || step === 2) && !d.claimId) {
    if (d.kind === 'provider' && !d.types.length) e.types = 'Choisissez au moins un métier.'
    if (!d.categories.length) e.categories = 'Choisissez au moins un service.'
    if (d.kind === 'provider' && !d.serviceArea.length) e.serviceArea = 'Indiquez votre zone d’intervention.'
  }
  if (all || step === 3) {
    if (!d.firstName.trim()) e.firstName = 'Indiquez votre prénom.'
    if (!d.lastName.trim()) e.lastName = 'Indiquez votre nom.'
    if (!d.jobTitle.trim()) e.jobTitle = 'Indiquez votre fonction.'
    if (!EMAIL.test(d.email.trim())) e.email = 'Adresse e-mail invalide.'
    if (d.phone.replace(/[^\d]/g, '').length < 9) e.phone = 'Numéro de téléphone invalide.'
    if (d.password.length < MIN_PASSWORD) e.password = `Au moins ${MIN_PASSWORD} caractères.`
    else if (d.password !== d.passwordConfirm) e.passwordConfirm = 'Les deux mots de passe ne correspondent pas.'
    if (!d.consent) e.consent = 'Acceptez les conditions pour créer le compte.'
  }
  return e
}

export const normalizeUrl = (u: string) => {
  const t = u.trim()
  return !t ? '' : /^https?:\/\//i.test(t) ? t : `https://${t}`
}
