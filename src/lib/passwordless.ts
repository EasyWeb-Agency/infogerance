import { createHash, randomInt, timingSafeEqual } from 'node:crypto'
import { getFieldsToSign, jwtSign, type Payload } from 'payload'
import { addSessionToUser } from 'payload/shared'
import { setAuthCookie } from './session'
import { SITE_URL } from './site-url'

/**
 * Connexion sans mot de passe (code reçu par e-mail, compte Google).
 * Ouvre une session Payload exactement comme la connexion par mot de passe :
 * session enregistrée sur l'utilisateur, jeton signé avec PAYLOAD_SECRET, même cookie.
 */
export async function openSession(payload: Payload, userId: number | string) {
  const collectionConfig = payload.collections.users.config
  const user = (await payload.db.findOne({ collection: 'users', where: { id: { equals: userId } } })) as Record<string, unknown> | null
  if (!user) throw new Error('Utilisateur introuvable')
  const { sid } = await addSessionToUser({ collectionConfig, payload, req: undefined as never, user: user as never })
  const fieldsToSign = getFieldsToSign({ collectionConfig, email: String(user.email), user: user as never, ...(sid ? { sid } : {}) })
  const { token, exp } = await jwtSign({ fieldsToSign, secret: payload.secret, tokenExpiration: collectionConfig.auth.tokenExpiration })
  await setAuthCookie(token, exp)
  return user as { id: number; role?: string; email: string }
}

/* ---------- Code de connexion par e-mail ---------- */

export const CODE_TTL_MS = 10 * 60 * 1000
export const CODE_MAX_ATTEMPTS = 5
export const CODE_RESEND_MS = 60 * 1000

export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0')

/** Empreinte du code : on ne stocke jamais le code lui-même. */
export const hashCode = (code: string, userId: number | string) =>
  createHash('sha256').update(`${code}:${userId}:${process.env.PAYLOAD_SECRET ?? ''}`).digest('hex')

export function sameHash(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** Disponibilité des modes de connexion (les boutons ne s'affichent que s'ils fonctionnent). */
export const emailReady = () => Boolean(process.env.RESEND_API_KEY) || process.env.NODE_ENV !== 'production'
export const googleReady = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
export const siteUrl = () => SITE_URL
