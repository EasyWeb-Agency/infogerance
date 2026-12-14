import { unsubscribeByToken } from '@/lib/newsletter-actions'

/** Désinscription en un clic depuis la messagerie (Gmail, Apple Mail…) : POST envoyé par la messagerie, sans page. */
export async function POST(req: Request) {
  const t = new URL(req.url).searchParams.get('t') ?? ''
  const ok = await unsubscribeByToken(t)
  return new Response(ok ? 'Désinscription enregistrée' : 'Lien invalide', { status: ok ? 200 : 400 })
}

/** Ouvert dans un navigateur : page de désinscription avec bouton. */
export async function GET(req: Request) {
  const u = new URL(req.url)
  return Response.redirect(new URL(`/newsletter/desinscription?t=${encodeURIComponent(u.searchParams.get('t') ?? '')}`, u.origin), 303)
}
