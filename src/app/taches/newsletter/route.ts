import { getClient } from '@/lib/catalog'
import { issueMail, loadIssue, sendBatch, unsubscribePath } from '@/lib/newsletter'
import { getSessionUser, isStaffUser } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Aperçu d'un envoi (équipe seulement) : /taches/newsletter?id=12 */
export async function GET(req: Request) {
  const user = await getSessionUser()
  if (!isStaffUser(user)) return new Response('Non autorisé', { status: 401 })
  const id = Number(new URL(req.url).searchParams.get('id'))
  if (!id) return new Response('Envoi introuvable', { status: 404 })
  const payload = await getClient()
  const { issue, articles, events } = await loadIssue(payload, id)
  const mail = issueMail(issue, articles, events, '/newsletter/desinscription')
  return new Response(mail.html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' } })
}

/**
 * Envoi (équipe seulement). { id, mode: 'test' } : à l'adresse de la personne connectée.
 * { id, mode: 'all' } : à tous les abonnés confirmés, une seule fois (statut « Envoi en cours » puis « Envoyé »).
 */
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!isStaffUser(user) || !user) return Response.json({ error: 'Non autorisé' }, { status: 401 })
  const { id, mode } = (await req.json().catch(() => ({}))) as { id?: number; mode?: string }
  if (!id) return Response.json({ error: 'Envoi introuvable' }, { status: 404 })
  const payload = await getClient()
  const { issue, articles, events } = await loadIssue(payload, id)
  if (!articles.length && !(issue.intro ?? '').trim()) return Response.json({ error: 'Ajoutez au moins un article publié ou une introduction.' }, { status: 400 })

  if (mode === 'test') {
    const m = issueMail(issue, articles, events, '/newsletter/desinscription')
    const sent = await sendBatch(payload, [{ to: user.email, subject: `[Test] ${m.subject}`, html: m.html, unsubscribe: '/newsletter/desinscription' }])
    return Response.json({ sent, to: user.email })
  }

  if (issue.status !== 'draft') return Response.json({ error: 'Cet envoi est déjà parti.' }, { status: 409 })
  await payload.update({ collection: 'newsletters', id, overrideAccess: true, data: { status: 'sending' } })
  const subs = await payload.find({
    collection: 'subscribers',
    where: { status: { equals: 'confirmed' } },
    limit: 5000,
    depth: 0,
    overrideAccess: true,
    select: { email: true },
  })
  const mails = subs.docs.map((s) => {
    const unsub = unsubscribePath(s.id)
    const m = issueMail(issue, articles, events, unsub)
    return { to: s.email, subject: m.subject, html: m.html, unsubscribe: unsub }
  })
  const sent = await sendBatch(payload, mails)
  await payload.update({
    collection: 'newsletters',
    id,
    overrideAccess: true,
    data: sent || !mails.length ? { status: 'sent', sentAt: new Date().toISOString(), sentCount: sent } : { status: 'draft' },
  })
  return Response.json({ sent, total: mails.length })
}
