/** Formulaire de contact : sujets, saisie et validation (partagés client / serveur). */

export const CONTACT_SUBJECTS = [
  { value: 'projet', label: 'Parler de mon projet avec un conseiller', hint: 'Un conseiller vous rappelle', icon: 'phone', leadType: 'callback' },
  { value: 'fiche', label: 'Signaler une erreur sur une fiche', hint: 'Prestataire ou guide', icon: 'file', leadType: 'question' },
  { value: 'entreprise', label: 'Le référencement de mon entreprise', hint: 'Prestataires informatiques', icon: 'users', leadType: 'question' },
  { value: 'presse', label: 'Presse', hint: 'Demande d’information ou d’interview', icon: 'book', leadType: 'question' },
  { value: 'autre', label: 'Autre question', hint: 'Tout le reste', icon: 'mail', leadType: 'question' },
] as const

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number]['value']

export type ContactInput = {
  subject: string
  firstName: string
  lastName: string
  company: string
  email: string
  phone: string
  message: string
  consent: boolean
  sourcePage: string
  /** Champ piège (anti-spam), toujours vide pour un humain. */
  website: string
  startedAt: number
}

export type ContactErrors = Partial<Record<keyof ContactInput, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Étapes de la pop-up : 0 sujet, 1 message, 2 coordonnées. Sans étape : tout valider (serveur). */
export function validateContact(d: ContactInput, step?: 0 | 1 | 2): ContactErrors {
  const e: ContactErrors = {}
  const all = step === undefined
  if ((all || step === 0) && !CONTACT_SUBJECTS.some((s) => s.value === d.subject)) e.subject = 'Choisissez un sujet.'
  if ((all || step === 1) && d.subject !== 'projet' && d.message.trim().length < 10)
    e.message = 'Écrivez votre message (10 caractères au moins).'
  if (all || step === 2) {
    if (!d.firstName.trim()) e.firstName = 'Indiquez votre prénom.'
    if (!d.lastName.trim()) e.lastName = 'Indiquez votre nom.'
    if (!EMAIL.test(d.email.trim())) e.email = 'Indiquez une adresse e-mail valide.'
    const digits = d.phone.replace(/\D/g, '')
    if (d.subject === 'projet' && digits.length < 9) e.phone = 'Indiquez un numéro pour que le conseiller vous rappelle.'
    else if (d.phone && digits.length < 9) e.phone = 'Ce numéro semble incomplet.'
    if (!d.consent) e.consent = 'Cochez la case pour que nous puissions vous répondre.'
  }
  return e
}

/** Adresse de contact de Quel Infogérant : alertes de l'équipe, contact affiché sur le site, adresse de réponse des e-mails.
 * L'expéditeur reste une adresse du domaine vérifié chez Resend (EMAIL_FROM, ex. contact@quelinfogerant.fr). */
export const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'contact@quelinfogerant.fr'
