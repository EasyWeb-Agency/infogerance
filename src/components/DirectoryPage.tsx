import { SITE_URL } from '@/lib/site-url'
import Link from 'next/link'
import { Breadcrumb } from './Breadcrumb'
import { GuideFaq } from './GuideFaq'
import { Icon } from './Icons'
import { FinalCta } from './Landing'
import { ProviderCard } from './ProviderCard'
import { DirectoryList, type DirItem } from './DirectoryList'
import { logoUrl, rel, type Category, type Provider } from '@/lib/catalog'
import { deptOf } from '@/lib/cities'
import { getSponsored, tradeLabel } from '@/lib/providers'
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
  /** Sous-services proposés dans le filtre « spécialité » (id de catégorie → nom). */
  specialties?: { value: string; label: string }[]
}) {
  const { list } = props
  const sponsored = await getSponsored(props.path)
  // Données légères pour la liste filtrable. Pertinence : fiche vérifiée ou revendiquée, étendue des services,
  // informations complètes (site, téléphone, présentation). Jamais liée à un abonnement.
  const items: DirItem[] = list.map((p) => {
    const cats = (p.categories ?? []).map((c) => rel<Category>(c)).filter(Boolean) as Category[]
    // Note Google pondérée par le nombre d'avis (moyenne bayésienne : peu d'avis = proche de 4,3).
    const rating = p.google?.rating ?? null
    const reviews = p.google?.reviews ?? 0
    const weighted = rating != null && reviews > 0 ? (rating * reviews + 4.3 * 10) / (reviews + 10) : 0
    const score =
      (p.verified ? 100 : 0) +
      (p.claimed ? 50 : 0) +
      weighted * 10 +
      Math.log10(reviews + 1) * 4 +
      Math.min(cats.length, 6) * 2 +
      (p.website ? 3 : 0) +
      (p.phone ? 2 : 0) +
      ((p.summary ?? '').length >= 120 ? 5 : 0)
    return {
      id: String(p.id),
      // Certains noms importés commencent par un emoji : on ne garde que le texte à l'affichage.
      name: p.name.replace(/^[^\p{L}\p{N}]+/u, '').trim() || p.name,
      slug: p.slug ?? '',
      href: providerHref(p),
      city: p.city ?? '',
      postcode: p.postcode ?? '',
      dept: deptOf(p.postcode) ?? '',
      logo: logoUrl(p),
      verified: Boolean(p.verified),
      trades: (p.types ?? []).map(tradeLabel).join(' · '),
      tags: cats.map((c) => c.name),
      cats: cats.map((c) => String(c.id)),
      rating,
      reviews,
      score,
    }
  })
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

      <div className="page-head is-compact">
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
                <Link className="btn btn-primary btn-sm" href={props.quoteHref}>
                  Recevoir 3 devis <Icon name="arrow" />
                </Link>
              </div>
            </div>
            {props.image ? (
              <div className="head-pic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={props.image.src} alt={props.image.alt} width={720} height={540} fetchPriority="high" />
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
              Classement par pertinence : note et nombre d’avis Google, fiches vérifiées, étendue des services, informations complètes. Aucun emplacement payant dans
              ce classement. Chaque fiche cite ses sources.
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
          <DirectoryList items={items} specialties={props.specialties ?? []} quoteHref={props.quoteHref} />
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
