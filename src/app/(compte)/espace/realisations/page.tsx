import Link from 'next/link'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/Icons'
import { ProjectsList } from '@/components/ProjectsList'
import { projectChecks, projectPhotos } from '@/lib/projects'
import { getCompany, requireUser } from '@/lib/session'
import type { Provider } from '@/payload-types'

export const metadata: Metadata = { title: 'Réalisations' }

export default async function ProjectsPage() {
  const user = await requireUser('/espace/realisations')
  if (user.role === 'buyer') redirect('/espace')
  const company = await getCompany(user)
  if (company?.kind !== 'provider') redirect('/espace')
  const projects = (company.doc as Provider).projects ?? []
  const items = projects
    .filter((p) => p.id)
    .map((p) => {
      const c = projectChecks(p)
      const photo = projectPhotos(p)[0]
      return {
        rowId: p.id!,
        title: p.title,
        client: p.client ?? '',
        thumb: photo ? photo.sizes?.card?.url || photo.url! : null,
        status: (p.status === 'draft' ? 'draft' : 'published') as 'draft' | 'published',
        score: c.score,
        missing: c.missing.length,
      }
    })
  const published = items.filter((i) => i.status === 'published').length

  return (
    <div className="esp-page">
      <header className="esp-head esp-head-row">
        <div>
          <h1>Réalisations</h1>
          <p>Vos projets, tels que les acheteurs les voient sur votre fiche. Ne citez un client que s’il est d’accord.</p>
        </div>
        <span className="esp-head-actions">
          <Link className="btn btn-primary" href="/espace/realisations/nouvelle">
            <Icon name="plus" /> Ajouter une réalisation
          </Link>
        </span>
      </header>

      {items.length > 0 && (
        <dl className="pj-stats esp-card">
          <div>
            <dt>Publiées</dt>
            <dd>{published}</dd>
            <p>Visibles sur votre fiche</p>
          </div>
          <div>
            <dt>Brouillons</dt>
            <dd>{items.length - published}</dd>
            <p>Invisibles tant qu’elles ne sont pas publiées</p>
          </div>
          <div>
            <dt>Complétude moyenne</dt>
            <dd>{Math.round(items.reduce((n, i) => n + i.score, 0) / items.length)} %</dd>
            <p>Contexte, solution, résultats et photos</p>
          </div>
        </dl>
      )}

      <ProjectsList initial={items} />
    </div>
  )
}
