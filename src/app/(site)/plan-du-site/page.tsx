import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import Link from 'next/link'
import { Breadcrumb } from '@/components/Breadcrumb'
import { getSitePages } from '@/lib/site-map'

export const revalidate = 3600

export const metadata: Metadata = withOg({
  title: 'Plan du site',
  description: 'Toutes les pages de Quel Infogérant : services, villes, prestataires informatiques et guides.',
  alternates: { canonical: '/plan-du-site' },
})

export default async function SitemapPage() {
  const pages = await getSitePages()
  const groups = [...new Set(pages.map((p) => p.group))]
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { label: 'Plan du site' }]} />
          <h1>Plan du site</h1>
        </div>
      </div>
      <section className="sec-tight">
        <div className="wrap sitemap-grid">
          {groups.map((g) => (
            <div key={g}>
              <h2>{g}</h2>
              <ul>
                {pages
                  .filter((p) => p.group === g)
                  .map((p) => (
                    <li key={p.url}>
                      <Link href={p.url}>{p.label}</Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
