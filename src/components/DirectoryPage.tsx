import { SITE_URL } from '@/lib/site-url'
import Link from 'next/link'
import { Breadcrumb } from './Breadcrumb'
import { GuideFaq } from './GuideFaq'
import { Icon } from './Icons'
import { FinalCta } from './Landing'
import { ProviderCard } from './ProviderCard'
import { RegionFilter } from './RegionFilter'
import type { Provider } from '@/lib/catalog'
import { getSponsored, regionLabel } from '@/lib/providers'
import { frTypo, providerHref, withYear } from '@/lib/urls'

type Section = { title: string; body: string }
type Question = { question: string; answer: string }

/**
 * Page annuaire (modèle « pages classement prestataires ») : en-tête, annuaire filtrable par région,
 * bandeau pour les professionnels, guide, FAQ. Ordre alphabétique, aucun emplacement payant.
 */
export async function DirectoryPage(props: {
  list: Provider[]
  path: string
  crumbs: { href?: string; label: string }[]
  h1: string
  lead: string
  /** « intégrateurs », « entreprises »… pour « N … référencés ». */
  noun: string
  listTitle: string
  quoteHref: string
  image?: { src: string; alt: string }
  proTitle: string
  guide: Section[]
  faq: Question[]
  guideAnchor: string
  faqTitle: string
  final: { title: string; text: string }
  related?: { href: string; label: string }[]
  /** Bloc complémentaire affiché après l'annuaire (ex. fabricants par pays). */
  extra?: React.ReactNode
}) {
  const { list } = props
  const sponsored = await getSponsored(props.path)
  const counts = new Map<string, number>()
  for (const p of list) counts.set(p.region || 'autre', (counts.get(p.region || 'autre') ?? 0) + 1)
  const regions = [...counts.entries()]
    .map(([value, count]) => ({ value, count, label: regionLabel(value) ?? 'Non précisée' }))
    .sort((x, y) => (x.value === 'autre' ? 1 : y.value === 'autre' ? -1 : x.label.localeCompare(y.label, 'fr')))
  const updated = new Date(Math.max(0, ...list.map((p) => new Date(p.updatedAt).getTime())))
  const h1 = withYear(props.h1)

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: h1,
      itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${SITE_URL}${providerHref(p)}` })),
    },
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="page-head">
        <div className="wrap">
          <Breadcrumb items={props.crumbs} />
          <div className="head-grid">
            <div>
              <h1>{frTypo(h1)}</h1>
              <p className="meta">
                {list.length > 0 && (
                  <>
                    Mis à jour le {updated.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · {list.length}{' '}
                    {props.noun} {/^(entreprise|société)/.test(props.noun) ? 'référencées' : 'référencés'} ·{' '}
                  </>
                )}
                Sources publiques citées sur chaque fiche
              </p>
              <p className="lead">{props.lead}</p>
              <div className="head-ctas">
                <a className="btn btn-secondary btn-sm" href="#annuaire">
                  Voir l’annuaire
                </a>
                <Link className="btn btn-primary btn-sm" href={props.quoteHref}>
                  Recevoir 3 devis <Icon name="arrow" />
                </Link>
              </div>
            </div>
            {props.image ? (
              <div className="head-pic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={props.image.src} alt={props.image.alt} width={800} height={600} fetchPriority="high" />
              </div>
            ) : (
              <div className="head-pic qi-head-visual" aria-hidden="true" />
            )}
          </div>
          <nav className="anchors" aria-label="Sur cette page">
            <a href="#annuaire">Annuaire</a>
            {props.guide.length > 0 && <a href="#guide">{props.guideAnchor}</a>}
            {props.faq.length > 0 && <a href="#faq">FAQ</a>}
          </nav>
        </div>
      </div>

      <section id="annuaire" className="sec-tight">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="h2">{props.listTitle}</h2>
            <p className="sec-sub">
              Ordre alphabétique, sans emplacement payant. Chaque fiche cite ses sources (site de l’entreprise, registres publics). Les
              entreprises peuvent réclamer leur fiche pour la compléter.
            </p>
          </div>
          {sponsored.length > 0 && (
            <div className="dir-sponsored" aria-label="Emplacements sponsorisés">
              <p className="dir-sponsored-label">
                Sponsorisé{' '}
                <Link href="/tarifs" className="dir-sponsored-why">
                  Pourquoi ?
                </Link>
              </p>
              <ul className="dir-grid">
                {sponsored.map((p) => (
                  <li key={`s${p.id}`}>
                    <ProviderCard provider={p} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {regions.length > 1 ? (
            <RegionFilter regions={regions}>
              <ul className="dir-grid">
                {list.map((p) => (
                  <li key={p.id} data-region={p.region || 'autre'}>
                    <ProviderCard provider={p} />
                  </li>
                ))}
              </ul>
            </RegionFilter>
          ) : (
            <ul className="dir-grid">
              {list.map((p) => (
                <li key={p.id}>
                  <ProviderCard provider={p} />
                </li>
              ))}
            </ul>
          )}
          {list.length === 0 && <p className="muted">L’annuaire est en cours de constitution.</p>}
          {props.related && props.related.length > 0 && (
            <ul className="chips dir-related">
              {props.related.map((r) => (
                <li key={r.href}>
                  <Link href={r.href}>{r.label}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {props.extra}

      <section className="sec-tight">
        <div className="wrap">
          <div className="pro-band">
            <div>
              <h2>{props.proTitle}</h2>
              <p>Revendiquez votre fiche ou créez-la : vos réalisations, vos marques, votre zone d’intervention, et des demandes qualifiées.</p>
            </div>
            <Link className="btn btn-secondary" href="/referencer-mon-entreprise">
              Référencer mon entreprise
            </Link>
          </div>
        </div>
      </section>

      <GuideFaq guide={props.guide} faq={props.faq} eyebrow="Guide" faqTitle={props.faqTitle} />

      <FinalCta title={props.final.title} text={props.final.text} />
    </>
  )
}
