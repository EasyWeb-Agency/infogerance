import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import { Breadcrumb } from '@/components/Breadcrumb'
import { ArticleCard, EmptyState } from '@/components/Editorial'
import { FinalCta } from '@/components/Landing'
import { getArticles } from '@/lib/editorial'

export const revalidate = 3600

export const metadata: Metadata = withOg({
  title: 'Guides : infogérance, maintenance informatique et cybersécurité',
  description:
    'Prix de l’infogérance, contrat de maintenance, audit de cybersécurité, NIS 2 : nos guides pour choisir et piloter son prestataire informatique.',
  alternates: { canonical: '/guides' },
})

export default async function GuidesHub() {
  const articles = await getArticles(undefined, 60).catch(() => [])
  const [featured, ...rest] = articles
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { label: 'Guides' }]} />
          <h1>Guides</h1>
          <p className="lead">Choisir un infogérant, comprendre les prix, sécuriser son entreprise : des guides écrits pour les dirigeants de PME.</p>
        </div>
      </div>
      <section className="sec-tight">
        <div className="wrap">
          {featured ? (
            <div className="rgrid">
              <ArticleCard article={featured} featured />
              {rest.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          ) : (
            <EmptyState title="Les premiers guides arrivent" text="Prix de l’infogérance, contrat de maintenance, audit de cybersécurité : publication en cours." />
          )}
        </div>
      </section>
      <FinalCta
        title="Besoin d’un prestataire informatique ?"
        text="Décrivez votre besoin : un conseiller vous rappelle et vous propose jusqu’à 3 prestataires adaptés."
      />
    </>
  )
}
