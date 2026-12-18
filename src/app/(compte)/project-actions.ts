'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getClient } from '@/lib/catalog'
import { normalizeUrl } from '@/lib/signup'
import { DURATIONS, MAX_PROJECT_PHOTOS, projectChecks, type Project } from '@/lib/projects'
import { getCompany, getSessionUser } from '@/lib/session'
import type { Provider } from '@/payload-types'

/** Réalisations éditées depuis l'espace : une par page, puis l'ordre et les suppressions depuis la liste. */

export type ProjectState = { error?: string; ok?: string; missing?: string[] } | null

const clip = (v: unknown, n = 200) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
const idOf = (m: unknown) => (m && typeof m === 'object' ? (m as { id: number }).id : (m as number | null | undefined)) ?? null
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

async function requireProvider() {
  const user = await getSessionUser()
  if (!user) redirect('/connexion?suite=/espace/realisations')
  const company = await getCompany(user)
  if (company?.kind !== 'provider') redirect('/espace')
  const payload = await getClient()
  // Lecture brute (relations en identifiants) pour réécrire la liste sans rien perdre.
  const provider = (await payload.findByID({ collection: 'providers', id: company.doc.id, depth: 0, overrideAccess: true })) as Provider
  return { user, provider, payload }
}

/** Ligne prête à réenregistrer (relations ramenées à leurs identifiants). */
const raw = (pj: Project) => ({
  ...pj,
  image: idOf(pj.image),
  photos: (pj.photos ?? []).map(idOf).filter((x): x is number => !!x),
  categories: (pj.categories ?? []).map(idOf).filter((x): x is number => !!x),
  sector: idOf(pj.sector),
})

function revalidate(slug?: string | null) {
  revalidatePath('/espace', 'layout')
  if (slug) revalidatePath(`/prestataire/${slug}`)
}

export async function saveProject(_: ProjectState, form: FormData): Promise<ProjectState> {
  const { user, provider, payload } = await requireProvider()
  const rowId = clip(form.get('rowId'), 60)
  const list = provider.projects ?? []
  const index = rowId ? list.findIndex((p) => p.id === rowId) : -1
  if (rowId && index < 0) return { error: 'Cette réalisation n’existe plus.' }
  if (!rowId && list.length >= 30) return { error: '30 réalisations au plus.' }
  const prev = index >= 0 ? raw(list[index]) : null

  // Photos gardées : uniquement celles déjà rattachées à cette fiche (jamais le média d'une autre entreprise).
  const owned = new Set(list.flatMap((p) => [idOf(p.image), ...(p.photos ?? []).map(idOf)]).filter((x): x is number => typeof x === 'number'))
  const photos = String(form.get('keep') ?? '')
    .split(',')
    .map(Number)
    .filter((n) => owned.has(n))
  const title = clip(form.get('title'), 140)
  for (const file of form.getAll('photo')) {
    if (photos.length >= MAX_PROJECT_PHOTOS) break
    if (!(file && typeof file === 'object' && 'size' in file) || !file.size) continue
    if (!IMAGE_TYPES.includes(file.type) || file.size > 2 * 1024 * 1024) continue
    // En production sans stockage d'images (Vercel Blob), on ignore la photo plutôt que de faire échouer l'enregistrement.
    if (process.env.VERCEL && !process.env.BLOB_READ_WRITE_TOKEN && !process.env.S3_BUCKET) break
    try {
      const media = await payload.create({
        collection: 'media',
        data: { alt: `${title || 'Réalisation'} – ${provider.name}`, credit: provider.name },
        file: { data: Buffer.from(await file.arrayBuffer()), mimetype: file.type, name: `realisation-${provider.slug}-${Date.now()}-${photos.length}.jpg`, size: file.size },
        overrideAccess: true,
      })
      photos.push(media.id)
    } catch (err) {
      payload.logger.error({ err }, 'Réalisation : photo non enregistrée')
    }
  }

  const allowedCats = new Set((await payload.find({ collection: 'categories', limit: 300, depth: 0, select: { name: true } })).docs.map((c) => c.id))
  const sectorId = Number(form.get('sector')) || null
  const duration = clip(form.get('duration'), 10)
  const link = normalizeUrl(clip(form.get('link'), 300))
  const row = {
    ...(prev ?? {}),
    title,
    client: clip(form.get('client'), 120) || null,
    clientCity: clip(form.get('clientCity'), 80) || null,
    duration: DURATIONS.some((d) => d.value === duration) ? (duration as Project['duration']) : null,
    categories: form.getAll('categories').map(Number).filter((n) => allowedCats.has(n)).slice(0, 6),
    sector: sectorId,
    result: clip(form.get('result'), 300) || null,
    description: clip(form.get('description'), 4000) || null,
    challenges: clip(form.get('challenges'), 4000) || null,
    solution: clip(form.get('solution'), 4000) || null,
    impact: clip(form.get('impact'), 4000) || null,
    link: link || null,
    image: null,
    photos,
  }
  if (!row.title) return { error: 'Donnez un titre à la réalisation.' }

  const publish = form.get('intent') === 'publish'
  const unpublish = form.get('intent') === 'draft'
  const checks = projectChecks({ ...row, photoCount: photos.length } as never)
  if (publish && !checks.publishable) return { error: 'Il manque des éléments pour publier.', missing: checks.missing.map((c) => c.label) }
  // Une réalisation publiée qui perd un élément requis repasse en brouillon plutôt que de s'afficher incomplète.
  // Exception : celles publiées avant ces exigences (03/12/2026) restent en ligne tant que l'entreprise ne les retire pas.
  const wasPublished = !!prev && prev.status !== 'draft'
  const legacy = wasPublished && !projectChecks(list[index]).publishable
  const status: 'draft' | 'published' = publish
    ? 'published'
    : unpublish
      ? 'draft'
      : wasPublished && (checks.publishable || legacy)
        ? 'published'
        : 'draft'

  const next = list.map(raw)
  if (index >= 0) next[index] = { ...row, status, id: rowId }
  else next.push({ ...row, status } as never)

  try {
    const doc = await payload.update({ collection: 'providers', id: provider.id, data: { projects: next as never }, user, overrideAccess: false, depth: 0 })
    revalidate(provider.slug)
    if (!rowId) {
      const created = doc.projects?.[doc.projects.length - 1]?.id
      if (created) redirect(`/espace/realisations/${created}?ok=${status}`)
    }
  } catch (err) {
    if (err && typeof err === 'object' && 'digest' in err) throw err // redirection Next
    payload.logger.error({ err }, 'Espace : réalisation non enregistrée')
    return { error: 'La réalisation n’a pas pu être enregistrée.' }
  }
  if (publish) return { ok: 'Réalisation publiée : elle est visible sur votre fiche.' }
  if (status === 'draft' && prev?.status === 'published' && !unpublish)
    return { ok: 'Enregistrée en brouillon : un élément requis manque, elle n’est plus visible sur votre fiche.', missing: checks.missing.map((c) => c.label) }
  return { ok: status === 'published' ? 'Modifications enregistrées et visibles sur votre fiche.' : 'Brouillon enregistré.' }
}

/** Ordre des réalisations et suppressions, depuis la liste. */
export async function saveProjectOrder(_: ProjectState, form: FormData): Promise<ProjectState> {
  const { user, provider, payload } = await requireProvider()
  const order = form.getAll('rowId').map(String)
  const byId = new Map((provider.projects ?? []).map((p) => [p.id ?? '', raw(p)]))
  const next = order.map((id) => byId.get(id)).filter(Boolean)
  try {
    await payload.update({ collection: 'providers', id: provider.id, data: { projects: next as never }, user, overrideAccess: false })
  } catch (err) {
    payload.logger.error({ err }, 'Espace : ordre des réalisations non enregistré')
    return { error: 'L’ordre n’a pas pu être enregistré.' }
  }
  revalidate(provider.slug)
  return { ok: 'Ordre enregistré.' }
}
