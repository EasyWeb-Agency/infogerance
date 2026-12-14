import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Provider, User } from '../payload-types'
import { getClient } from './catalog'

export const AUTH_COOKIE = 'payload-token'

export type Company = { kind: 'provider'; doc: Provider }

/**
 * Utilisateur connecté (cookie Payload), ou null.
 * Payload refuse le cookie quand le navigateur signale une navigation venue d'un autre site (Sec-Fetch-Site: cross-site) :
 * retour de Google, lien d'un e-mail dans Gmail, retour de paiement Stripe. Ici on ne fait que lire la session pour afficher
 * une page ; les écritures passent par des actions serveur, que Next.js protège déjà (contrôle de l'origine). On transmet donc
 * le seul cookie, comme une navigation interne.
 */
export const getSessionUser = cache(async (): Promise<User | null> => {
  const payload = await getClient()
  try {
    const cookie = (await headers()).get('cookie') ?? ''
    const { user } = await payload.auth({ headers: new Headers({ cookie, 'Sec-Fetch-Site': 'same-origin' }) })
    return (user as User | null) ?? null
  } catch {
    return null
  }
})

const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number | null | undefined))

/** Fiche gérée par le compte (rattachée par l'équipe ou créée à l'inscription). */
export const getCompany = cache(async (user: User): Promise<Company | null> => {
  const payload = await getClient()
  if (user.role === 'provider' && user.provider) {
    const doc = await payload.findByID({ collection: 'providers', id: idOf(user.provider)!, depth: 1, overrideAccess: true }).catch(() => null)
    return doc ? { kind: 'provider', doc: doc as Provider } : null
  }
  return null
})

/** Pages de l'espace : redirige vers la connexion si besoin. */
export async function requireUser(next = '/espace') {
  const user = await getSessionUser()
  if (!user) redirect(`/connexion?suite=${encodeURIComponent(next)}`)
  return user
}

export async function setAuthCookie(token: string, exp?: number) {
  ;(await cookies()).set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: exp ? new Date(exp * 1000) : undefined,
  })
}

export async function clearAuthCookie() {
  ;(await cookies()).delete(AUTH_COOKIE)
}

/** Les comptes de l'équipe vont dans l'admin, pas dans l'espace entreprise. */
export const isStaffUser = (u: User | null) => !!u && (u.role === 'admin' || u.role === 'editor')

/** Évite les redirections ouvertes : seulement un chemin interne. */
export const safeNext = (next?: string | null) => (next && next.startsWith('/') && !next.startsWith('//') ? next : '/espace')
