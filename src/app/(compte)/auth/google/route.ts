import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { googleReady, siteUrl } from '@/lib/passwordless'
import { safeNext } from '@/lib/session'

/** Départ de la connexion Google : jeton anti-falsification en cookie, puis redirection vers Google. */
export async function GET(req: NextRequest) {
  if (!googleReady()) return NextResponse.redirect(new URL('/connexion', siteUrl()))
  const state = randomBytes(24).toString('hex')
  const jar = await cookies()
  const opts = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: 600 }
  jar.set('qi-oauth-state', state, opts)
  jar.set('qi-oauth-next', safeNext(req.nextUrl.searchParams.get('suite')), opts)
  // Depuis l'inscription acheteur : le compte est créé au retour s'il n'existe pas encore.
  if (req.nextUrl.searchParams.get('inscription') === 'acheteur') jar.set('qi-oauth-signup', 'buyer', opts)
  else jar.delete('qi-oauth-signup')
  // Jeton signé de la demande (« Suivre ma demande ») : rattachement au retour.
  const suivi = req.nextUrl.searchParams.get('suivi')
  if (suivi && suivi.length < 200) jar.set('qi-oauth-lead', suivi, opts)
  else jar.delete('qi-oauth-lead')
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${siteUrl()}/auth/google/retour`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  }).toString()
  return NextResponse.redirect(url)
}
