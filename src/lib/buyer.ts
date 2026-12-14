import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Payload } from 'payload'

/**
 * Rattachement des demandes de devis au compte acheteur.
 * Règle : une demande n'est rattachée que si l'acheteur prouve qu'elle est à lui :
 * - adresse e-mail vérifiée (connexion Google ou code reçu par e-mail) : toutes ses demandes passées à cette adresse ;
 * - jeton remis à la fin du formulaire de devis (même navigateur) : cette demande-là.
 * Une inscription par mot de passe seule ne rattache rien, sinon n'importe qui pourrait lire les demandes d'une autre adresse.
 */

const sign = (leadId: number) => createHmac('sha256', process.env.PAYLOAD_SECRET || 'qi').update(`lead:${leadId}`).digest('base64url').slice(0, 32)

export const leadToken = (leadId: number) => `${leadId}.${sign(leadId)}`

export function leadFromToken(token?: string | null): number | null {
  const [id, mac] = String(token ?? '').split('.')
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0 || !mac) return null
  const expected = sign(n)
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null
  return n
}

/** Rattache les demandes sans compte envoyées avec cette adresse (à n'appeler qu'avec une adresse vérifiée). */
export async function linkLeadsByEmail(payload: Payload, user: { id: number; email: string; role?: string | null }) {
  if (user.role !== 'buyer') return 0
  const res = await payload.find({
    collection: 'leads',
    where: { and: [{ 'contact.email': { equals: user.email.toLowerCase() } }, { buyer: { exists: false } }] },
    limit: 100,
    depth: 0,
    overrideAccess: true,
    select: { reference: true },
  })
  for (const l of res.docs) await payload.update({ collection: 'leads', id: l.id, overrideAccess: true, data: { buyer: user.id } })
  return res.docs.length
}
