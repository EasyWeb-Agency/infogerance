import type { Payload } from 'payload'
import type { Prospect, ProspectionTemplate } from '@/payload-types'
import { getClient } from '@/lib/catalog'
import { eligibleWhere, findEmails, normalizeSite, prospectUnsubPath, renderMail, SEND_BATCH, sendOne } from '@/lib/prospection'
import { getSessionUser, isStaffUser } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const today = () => new Date().toISOString()

/** Aperçu d'un modèle pour une entreprise (équipe seulement) : /taches/prospection?template=1&prospect=2 */
export async function GET(req: Request) {
  if (!isStaffUser(await getSessionUser())) return new Response('Non autorisé', { status: 401 })
  const q = new URL(req.url).searchParams
  const payload = await getClient()
  const tpl = (await payload.findByID({ collection: 'prospection-templates', id: Number(q.get('template')), depth: 0, overrideAccess: true }).catch(() => null)) as ProspectionTemplate | null
  if (!tpl) return new Response('Modèle introuvable', { status: 404 })
  const pr = q.get('prospect') ? await loadProspect(payload, Number(q.get('prospect'))) : await sample(payload, tpl)
  return new Response(renderMail(tpl, pr, '/prospection/desinscription').html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' } })
}

const loadProspect = async (payload: Payload, id: number) => (await payload.findByID({ collection: 'prospects', id, depth: 1, overrideAccess: true })) as Prospect

/** Entreprise d'exemple pour l'aperçu et le test : la première concernée, sinon une fiche fictive signalée comme telle. */
async function sample(payload: Payload, tpl: ProspectionTemplate): Promise<Prospect> {
  const first = (await payload.find({ collection: 'prospects', where: eligibleWhere(tpl) as never, limit: 1, depth: 1, overrideAccess: true })).docs[0]
  return (first as Prospect) ?? ({ id: 0, name: 'Entreprise exemple', contactName: 'Camille' } as Prospect)
}

async function deliver(payload: Payload, tpl: ProspectionTemplate, pr: Prospect) {
  const to = pr.emails?.[0]?.email
  if (!to || pr.status === 'optout') return false
  const unsub = prospectUnsubPath(pr.id)
  const ok = await sendOne(payload, to, renderMail(tpl, pr, unsub), unsub)
  if (!ok) return false
  await payload.update({
    collection: 'prospects',
    id: pr.id,
    overrideAccess: true,
    data: {
      status: tpl.step === 'followup' ? 'followed' : pr.status === 'to_contact' || pr.status === 'no_email' ? 'contacted' : pr.status,
      lastSentAt: today(),
      sentCount: (pr.sentCount ?? 0) + 1,
      history: [...(pr.history ?? []).map(({ sentAt, template, to: t }) => ({ sentAt, template, to: t })), { sentAt: today(), template: tpl.name, to }],
    },
  })
  return true
}

async function scrape(payload: Payload, pr: Prospect) {
  const site = normalizeSite(pr.website)
  if (!site) return 0
  const found = await findEmails(site)
  const known = new Set((pr.emails ?? []).map((e) => e.email))
  const fresh = found.filter((f) => !known.has(f.email)).map((f) => ({ email: f.email, source: f.source, foundAt: today() }))
  await payload.update({
    collection: 'prospects',
    id: pr.id,
    overrideAccess: true,
    data: { scrapedAt: today(), emails: [...(pr.emails ?? []).map(({ email, source, foundAt }) => ({ email, source, foundAt })), ...fresh] },
  })
  return fresh.length
}

/** Crée une fiche de prospection pour chaque marque et prestataire publiés qui n'en ont pas. */
async function importReferenced(payload: Payload) {
  const existing = await payload.find({ collection: 'prospects', limit: 5000, depth: 0, overrideAccess: true, pagination: false, select: { provider: true } })
  const haveP = new Set(existing.docs.map((d) => d.provider).filter(Boolean))
  let created = 0
  for (const collection of ['providers'] as const) {
    const { docs } = await payload.find({
      collection,
      where: { status: { equals: 'published' } },
      limit: 5000,
      depth: 0,
      overrideAccess: true,
      pagination: false,
      select: { name: true, website: true, email: true, claimed: true },
    })
    for (const d of docs) {
      if (haveP.has(d.id)) continue
      const email = (d as { email?: string | null }).email
      await payload.create({
        collection: 'prospects',
        overrideAccess: true,
        data: {
          name: d.name,
          kind: 'provider',
          website: (d as { website?: string | null }).website ?? undefined,
          provider: d.id,
          emails: email ? [{ email, source: 'Fiche Quel Infogérant', foundAt: today() }] : [],
          status: (d as { claimed?: boolean }).claimed ? 'client' : email ? 'to_contact' : 'no_email',
        },
      })
      created++
    }
  }
  return created
}

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!isStaffUser(user) || !user) return Response.json({ error: 'Non autorisé' }, { status: 401 })
  const body = (await req.json().catch(() => ({}))) as { action?: string; template?: number; prospect?: number }
  const payload = await getClient()

  if (body.action === 'import') return Response.json({ created: await importReferenced(payload) })

  if (body.action === 'scrape') {
    if (body.prospect) return Response.json({ found: await scrape(payload, await loadProspect(payload, body.prospect)), done: 1 })
    const { docs, totalDocs } = await payload.find({
      collection: 'prospects',
      where: { and: [{ website: { exists: true } }, { website: { not_equals: '' } }, { scrapedAt: { exists: false } }, { status: { equals: 'no_email' } }] },
      limit: 6,
      depth: 0,
      overrideAccess: true,
    })
    const found = await Promise.all(docs.map((d) => scrape(payload, d as Prospect)))
    return Response.json({ done: docs.length, found: found.filter((n) => n > 0).length, left: totalDocs - docs.length })
  }

  const tpl = body.template
    ? ((await payload.findByID({ collection: 'prospection-templates', id: body.template, depth: 0, overrideAccess: true }).catch(() => null)) as ProspectionTemplate | null)
    : null
  if (!tpl) return Response.json({ error: 'Modèle introuvable' }, { status: 404 })

  if (body.action === 'count') return Response.json({ count: (await payload.count({ collection: 'prospects', where: eligibleWhere(tpl) as never, overrideAccess: true })).totalDocs })

  if (body.action === 'test') {
    const pr = body.prospect ? await loadProspect(payload, body.prospect) : await sample(payload, tpl)
    const m = renderMail(tpl, pr, '/prospection/desinscription')
    const ok = await sendOne(payload, user.email, { subject: `[Test] ${m.subject}`, html: m.html }, '/prospection/desinscription')
    return Response.json({ ok, to: user.email, example: pr.name })
  }

  if (body.action === 'send') {
    if (body.prospect) {
      const pr = await loadProspect(payload, body.prospect)
      if (pr.status === 'optout') return Response.json({ error: 'Cette entreprise a demandé à ne plus être contactée.' }, { status: 409 })
      return Response.json({ sent: (await deliver(payload, tpl, pr)) ? 1 : 0, total: 1 })
    }
    const { docs, totalDocs } = await payload.find({ collection: 'prospects', where: eligibleWhere(tpl) as never, limit: SEND_BATCH, depth: 1, overrideAccess: true, sort: 'createdAt' })
    let sent = 0
    for (const pr of docs as Prospect[]) {
      if (await deliver(payload, tpl, pr)) sent++
      await new Promise((r) => setTimeout(r, 300))
    }
    return Response.json({ sent, total: docs.length, left: totalDocs - sent })
  }

  return Response.json({ error: 'Action inconnue' }, { status: 400 })
}
