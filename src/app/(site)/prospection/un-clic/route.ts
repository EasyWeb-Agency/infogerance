import { optOutByToken } from '@/lib/prospection-actions'

/** Désinscription en un clic depuis la messagerie : POST envoyé par la messagerie, sans page. */
export async function POST(req: Request) {
  const ok = await optOutByToken(new URL(req.url).searchParams.get('t') ?? '')
  return new Response(ok ? 'Désinscription enregistrée' : 'Lien invalide', { status: ok ? 200 : 400 })
}

/** Ouvert dans un navigateur : page avec bouton. */
export async function GET(req: Request) {
  const u = new URL(req.url)
  return Response.redirect(new URL(`/prospection/desinscription?t=${encodeURIComponent(u.searchParams.get('t') ?? '')}`, u.origin), 303)
}
