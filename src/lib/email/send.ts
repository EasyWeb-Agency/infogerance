import type { Payload, PayloadRequest } from 'payload'
import type { Mail } from './templates'
import { CONTACT_EMAIL } from '../contact'

/** Adresse qui reçoit les alertes de l'équipe (nouvelles demandes, inscriptions, avis). */
export const TEAM_EMAIL = process.env.TEAM_EMAIL || CONTACT_EMAIL

/**
 * Envoie un e-mail sans jamais faire échouer l'action en cours (une demande enregistrée reste enregistrée).
 * Sans clé Resend (développement), Payload affiche l'e-mail dans la console.
 */
export async function sendMail(payload: Payload, to: string | string[] | null | undefined, mail: Mail) {
  const list = (Array.isArray(to) ? to : [to]).map((t) => (t ?? '').trim().toLowerCase()).filter((t) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t))
  const unique = [...new Set(list)]
  if (!unique.length) return false
  try {
    for (const addr of unique) {
      await payload.sendEmail({ to: addr, subject: mail.subject, html: mail.html, replyTo: mail.replyTo || CONTACT_EMAIL })
    }
    return true
  } catch (err) {
    payload.logger.error({ err, subject: mail.subject }, '[e-mail] envoi impossible')
    return false
  }
}

/** Adresses d'une entreprise : comptes rattachés, sinon e-mail de la fiche. */
export async function companyRecipients(
  payload: Payload,
  kind: 'provider',
  id: number,
  opts: { digest?: boolean; req?: PayloadRequest } = {},
) {
  const users = await payload.find({
    collection: 'users',
    where: { [kind]: { equals: id } },
    limit: 10,
    depth: 0,
    overrideAccess: true,
    select: { email: true, mailDigest: true },
    // Dans un hook, on réutilise la transaction en cours (pas de connexion supplémentaire).
    ...(opts.req ? { req: opts.req } : {}),
  })
  const emails = users.docs.filter((u) => !opts.digest || u.mailDigest !== false).map((u) => u.email)
  if (emails.length || opts.digest) return emails
  const doc = await payload
    .findByID({ collection: 'providers', id, depth: 0, overrideAccess: true, select: { email: true }, ...(opts.req ? { req: opts.req } : {}) })
    .catch(() => null)
  return doc?.email ? [doc.email] : []
}
