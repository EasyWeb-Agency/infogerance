import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Breadcrumb } from '@/components/Breadcrumb'
import { DirectoryList } from '@/components/DirectoryList'
import { HeroQuoteStart } from '@/components/HeroQuoteStart'
import { Icon } from '@/components/Icons'
import { getServices, getServicesTree, type Provider } from '@/lib/catalog'
import { deptOf } from '@/lib/cities'
import { DEPARTEMENTS } from '@/lib/departements'
import { toDirItems } from '@/lib/dir-items'
import { getAllProviders, getProvidersForService } from '@/lib/providers'
import { regionOfDept } from '@/lib/regions'
import { categoryHref } from '@/lib/urls'

// Page de résultats d'une recherche : jamais indexée (règle : filtres et recherches hors index).
export const metadata: Metadata = {
  title: 'Prestataires informatiques près de chez vous',
  robots: { index: false, follow: true },
}

type Props = { searchParams: Promise<{ besoin?: string; cp?: string }> }

/** Moins de 3 prestataires dans le département : on élargit à la région (règle des pages ville). */
const MIN = 3

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams
  const besoin = (sp.besoin ?? '').trim()
  const cp = (sp.cp ?? '').replace(/\D/g, '').slice(0, 5)
  const [all, tree] = await Promise.all([getServices(), getServicesTree()])
  const service = besoin && besoin !== 'autre' ? (all.find((s) => s.slug === besoin) ?? null) : null
  const dept = deptOf(cp)

  // Sans code postal : la page du service fait déjà la liste nationale.
  if (!cp && service) redirect(categoryHref(service))

  const options = tree
    .map((n) => n.service)
    .filter((s) => s.slug !== 'prestataires-informatiques')
    .map((s) => ({ value: s.slug ?? '', label: s.name }))
  const base: Provider[] = service ? await getProvidersForService(service, all) : await getAllProviders()
  const quoteHref = `/devis?${new URLSearchParams({ ...(service?.slug ? { besoin: service.slug } : {}), ...(cp ? { cp } : {}) })}`
  const what = service ? service.name : 'Prestataires informatiques'
  const whatLower = service ? service.name.charAt(0).toLowerCase() + service.name.slice(1) : ''

  // Zone : code postal exact, sinon département, sinon région, sinon toute la France.
  const pDept = (p: Provider) => deptOf(p.postcode)
  const region = regionOfDept(dept)
  const exact = base.filter((p) => (p.postcode ?? '').trim() === cp)
  const inDept = dept ? base.filter((p) => pDept(p) === dept) : []
  const inRegion = region ? base.filter((p) => regionOfDept(pDept(p)) === region) : []
  let scope: 'dept' | 'region' | 'france' = 'dept'
  let list = inDept
  if (inDept.length < MIN && inRegion.length > inDept.length) {
    scope = 'region'
    list = inRegion
  }
  if (list.length === 0) {
    scope = 'france'
    list = base
  }

  // Les plus proches d'abord (code postal exact, puis département), puis la pertinence habituelle.
  const ranked = toDirItems(list)
    .map((it) => ({ ...it, score: it.score + (cp && it.postcode === cp ? 1000 : 0) + (dept && it.dept === dept ? 500 : 0) }))
    .sort((a, b) => b.score - a.score)
  // Toute la France : on garde les 200 premiers pour une page légère.
  const items = scope === 'france' ? ranked.slice(0, 200) : ranked
  const specialties = all.filter((c) => c.id !== service?.id).map((c) => ({ value: String(c.id), label: c.name }))

  const deptName = dept ? DEPARTEMENTS[dept] : null
  const place = deptName ? `${cp} (${deptName})` : cp
  const zone =
    scope === 'dept' ? `${deptName ?? 'votre département'}${dept ? ` (${dept})` : ''}` : scope === 'region' ? (region ?? 'votre région') : 'les mieux classés en France'

  let note: string | null = null
  if (!dept) note = cp ? 'Ce code postal n’est pas reconnu : voici les prestataires de toute la France.' : null
  else if (scope === 'dept' && exact.length === 0) note = `Aucun prestataire référencé à ${cp} : voici ceux du département.`
  else if (scope === 'region')
    note = `${inDept.length === 0 ? 'Aucun prestataire' : inDept.length === 1 ? 'Un seul prestataire' : `Seulement ${inDept.length} prestataires`} référencé${inDept.length > 1 ? 's' : ''} dans le département : voici ceux de la région ${region}.`
  else if (scope === 'france') note = `Aucun prestataire référencé dans votre région pour ce besoin : voici ceux de toute la France. Un conseiller peut chercher pour vous.`

  return (
    <>
      <div className="page-head is-compact qi-search-head">
        <div className="wrap">
          <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { label: 'Recherche' }]} />
          <h1>
            {what} près de {place}
          </h1>
          <p className="meta">
            {items.length} {service ? `prestataire${items.length > 1 ? 's' : ''} en ${whatLower}` : `prestataire${items.length > 1 ? 's' : ''} informatique${items.length > 1 ? 's' : ''}`} · {zone}
          </p>
          <HeroQuoteStart options={options} besoin={service?.slug ?? (besoin === 'autre' ? 'autre' : undefined)} cp={cp} compact />
        </div>
      </div>

      <section className="sec-tight">
        <div className="wrap">
          {note && (
            <p className="qi-search-note">
              <Icon name="pin" /> {note}
            </p>
          )}
          <div className="qi-search-cta">
            <div>
              <strong>Pas le temps de comparer ?</strong>
              <span>Décrivez votre besoin en 2 minutes : un conseiller vous rappelle et sélectionne 3 prestataires près de chez vous.</span>
            </div>
            <Link className="btn btn-primary" href={quoteHref}>
              Recevoir 3 devis <Icon name="arrow" />
            </Link>
          </div>
          <DirectoryList items={items} specialties={specialties} quoteHref={quoteHref} />
        </div>
      </section>
    </>
  )
}
