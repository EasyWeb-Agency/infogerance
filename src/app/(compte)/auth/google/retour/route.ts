import { randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { getClient } from '@/lib/catalog'
import { googleReady, openSession, siteUrl } from '@/lib/passwordless'
import { leadFromToken, linkLeadsByEmail } from '@/lib/buyer'
import { isStaffUser, safeNext } from '@/lib/session'

const back = (q: string) => NextResponse.redirect(new URL(`/connexion?google=${q}`, siteUrl()))

/**
 * Retour de Google : vérifie le jeton anti-falsification, échange le code contre l'identité,
 * puis ouvre la session du compte Quel Infogérant qui a la même adresse e-mail vérifiée.
 * Seul un compte acheteur peut être créé ici (depuis l'inscription acheteur) : les entreprises passent par le formulaire d'inscription.
 */
export async function GET(req: NextRequest) {
  if (!googleReady()) return back('indisponible')
  const jar = await cookies()
  const expected = jar.get('qi-oauth-state')?.value ?? ''
  const next = safeNext(jar.get('qi-oauth-next')?.value)
  const signupBuyer = jar.get('qi-oauth-signup')?.value === 'buyer'
  const leadId = leadFromToken(jar.get('qi-oauth-lead')?.value)
  jar.delete('qi-oauth-lead')
  jar.delete('qi-oauth-state')
  jar.delete('qi-oauth-next')
  jar.delete('qi-oauth-signup')

  const sp = req.nextUrl.searchParams
  const state = sp.get('state') ?? ''
  const code = sp.get('code')
  if (sp.get('error')) return back('annule')
  if (!code || !expected || state.length !== expected.length || !timingSafeEqual(Buffer.from(state), Buffer.from(expected))) return back('erreur')

  let email = ''
  let fullName = ''
  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${siteUrl()}/auth/google/retour`,
        grant_type: 'authorization_code',
      }),
    })
    const data = (await res.json()) as { id_token?: string }
    if (!res.ok || !data.id_token) return back('erreur')
    // Jeton reçu directement de Google (TLS, échange serveur à serveur) : on contrôle émetteur, destinataire, échéance et e-mail vérifié.
    const claims = JSON.parse(Buffer.from(data.id_token.split('.')[1], 'base64url').toString('utf8')) as {
      iss?: string
      aud?: string
      exp?: number
      email?: string
      email_verified?: boolean
      name?: string
    }
    const okIssuer = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com'
    if (!okIssuer || claims.aud !== process.env.GOOGLE_CLIENT_ID || !claims.exp || claims.exp * 1000 < Date.now()) return back('erreur')
    if (!claims.email || claims.email_verified !== true) return back('non-verifie')
    email = claims.email.toLowerCase()
    fullName = (claims.name ?? '').slice(0, 120)
  } catch {
    return back('erreur')
  }

  const payload = await getClient()
  let user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  let created = false
  // Inscription acheteur avec l'adresse d'un compte de l'équipe Quel Infogérant : on n'ouvre pas l'admin par surprise.
  if (user && signupBuyer && isStaffUser(user as never)) return back('compte-equipe')
  if (!user && signupBuyer) {
    user = await payload.create({
      collection: 'users',
      overrideAccess: true,
      // Mot de passe aléatoire jamais communiqué : connexion par Google, par code ou après « mot de passe oublié ».
      data: { email, name: fullName || email.split('@')[0], role: 'buyer', password: randomBytes(24).toString('base64url') },
    })
    created = true
  }
  if (!user) return back('inconnu')
  const signedIn = await openSession(payload, user.id)
  // Adresse vérifiée par Google : on rattache les demandes de devis envoyées avec cette adresse.
  await linkLeadsByEmail(payload, signedIn).catch(() => 0)
  // Demande suivie depuis la fin du tunnel (jeton signé) : rattachée même si l'adresse Google est différente.
  if (leadId && signedIn.role === 'buyer') {
    const lead = await payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true, select: { buyer: true } }).catch(() => null)
    if (lead && !lead.buyer) await payload.update({ collection: 'leads', id: leadId, overrideAccess: true, context: { skipEmails: true }, data: { buyer: signedIn.id } }).catch(() => null)
  }
  return NextResponse.redirect(new URL(isStaffUser(signedIn as never) ? '/admin' : created ? '/espace?bienvenue=1' : next, siteUrl()))
}
