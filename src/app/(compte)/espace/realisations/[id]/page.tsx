import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { ProjectEditor, type EditorValues } from '@/components/ProjectEditor'
import { getClient, rel, type Category } from '@/lib/catalog'
import { projectPhotos } from '@/lib/projects'
import { getCompany, requireUser } from '@/lib/session'
import type { Provider } from '@/payload-types'

export const metadata: Metadata = { title: 'Réalisation' }

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number))

export default async function ProjectEditPage({ params, searchParams }: Props) {
  const { id } = await params
  const user = await requireUser(`/espace/realisations/${id}`)
  if (user.role === 'buyer') redirect('/espace')
  const company = await getCompany(user)
  if (company?.kind !== 'provider') redirect('/espace')
  const projects = ((company.doc as Provider).projects ?? []).filter((p) => p.id)
  const isNew = id === 'nouvelle'
  const index = isNew ? -1 : projects.findIndex((p) => p.id === id)
  if (!isNew && index < 0) notFound()
  const pj = isNew ? null : projects[index]

  const payload = await getClient()
  const [cats, sectors] = await Promise.all([
    payload.find({ collection: 'categories', depth: 1, limit: 200, sort: 'cocoon' }),
    payload.find({ collection: 'sectors', depth: 0, limit: 100, sort: 'name' }),
  ])

  const v: EditorValues = {
    rowId: pj?.id ?? '',
    status: pj?.status === 'draft' || !pj ? 'draft' : 'published',
    title: pj?.title ?? '',
    client: pj?.client ?? '',
    clientCity: pj?.clientCity ?? '',
    duration: pj?.duration ?? '',
    categories: (pj?.categories ?? []).map(idOf),
    sector: pj?.sector ? String(idOf(pj.sector)) : '',
    result: pj?.result ?? '',
    description: pj?.description ?? '',
    challenges: pj?.challenges ?? '',
    solution: pj?.solution ?? '',
    impact: pj?.impact ?? '',
    link: pj?.link ?? '',
    photos: pj ? projectPhotos(pj).map((m) => ({ id: m.id, url: m.sizes?.card?.url || m.url! })) : [],
  }
  const href = (i: number) => (projects[i]?.id ? `/espace/realisations/${projects[i].id}` : null)

  return (
    <div className="esp-page esp-page-wide">
      <ProjectEditor
        key={v.rowId || 'nouvelle'}
        v={v}
        flash={(await searchParams).ok ?? null}
        nav={{ index: index + 1, total: projects.length, prev: index > 0 ? href(index - 1) : null, next: href(index + 1) }}
        options={{
          categories: cats.docs
            .filter((c) => c.parent)
            .map((c) => ({ id: c.id, name: c.name, family: rel<Category>(c.parent)?.name ?? '' })),
          sectors: sectors.docs.map((s) => ({ id: s.id, name: s.name })),
          mine: ((company.doc as Provider).categories ?? []).map(idOf),
        }}
      />
    </div>
  )
}
