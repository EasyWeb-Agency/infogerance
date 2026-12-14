import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumb } from '@/components/Breadcrumb'
import { Faq } from '@/components/Faq'
import { Icon } from '@/components/Icons'
import { PeriodSwitch } from '@/components/PeriodSwitch'
import { getBilling } from '@/lib/billing'
import { getClient } from '@/lib/catalog'
import { withOg } from '@/lib/og'

export const revalidate = 3600

export const metadata: Metadata = withOg(
  {
    title: 'Tarifs pour les prestataires informatiques',
    description:
      'Offres Quel Infogérant pour les infogérants, sociétés de maintenance et experts en cybersécurité : fiche gratuite, abonnement, achat de demandes, positions sponsorisées.',
    alternates: { canonical: '/tarifs' },
  },
  { kicker: 'Pour les prestataires', heading: 'Tarifs Quel Infogérant' },
)

const FREE = [
  'Fiche entreprise complète, publiée après vérification',
  'Présence dans les pages de vos services et de vos villes',
  'Avis clients, publiés après relecture',
  'Vos réalisations sur votre fiche',
]

/** Ce que comprend toujours une offre payante (fonctions réellement en place sur le site). */
const PAID_BASE = [
  'Tout ce que comprend l’offre gratuite',
  'Achat des demandes de projets avec des crédits : coordonnées de l’acheteur dès l’achat',
  'Badge « Partenaire Quel Infogérant » sur votre fiche',
  'Fiche sans entreprises concurrentes affichées',
  'Factures et résiliation en autonomie depuis votre espace',
]

const FAQ = [
  {
    q: 'Y a-t-il un engagement ?',
    a:
      'Non pour l’offre Partenaire mensuelle : elle se résilie à tout moment depuis votre espace et reste active jusqu’à la fin du mois payé. L’offre annuelle est payée en une fois pour 12 mois. Les positions sponsorisées peuvent comporter une durée minimale, indiquée sur le devis.',
  },
  {
    q: 'Comment les demandes de projets sont-elles attribuées ?',
    a:
      'Chaque demande est relue par un conseiller Quel Infogérant, qui la transmet à 3 prestataires au plus, choisis selon le besoin, la taille de l’entreprise et la zone d’intervention. Certaines demandes sont aussi proposées à l’achat, anonymisées, dans votre espace : vous voyez le besoin, le budget et le département avant d’acheter.',
  },
  {
    q: 'Combien coûte une demande ?',
    a:
      'Les demandes s’achètent avec des crédits, ce qui est réservé aux abonnés. Le nombre de crédits dépend du budget annoncé par l’acheteur : plus le projet est important, plus la demande vaut de crédits. Le prix s’affiche avant l’achat, et les crédits n’expirent pas.',
  },
  {
    q: 'Une offre payante améliore-t-elle mon classement ?',
    a:
      'Non. Le classement des annuaires et des comparatifs ne dépend jamais d’une offre. Un emplacement payant est toujours présenté à part et signalé « Sponsorisé ». La vérification de l’entreprise est la même pour tous.',
  },
  {
    q: 'Comment payer ?',
    a:
      'Par carte bancaire depuis votre espace, avec une facture envoyée par e-mail. Vous pouvez aussi demander une facture et payer par virement : l’équipe Quel Infogérant crédite votre compte à réception.',
  },
]

async function count() {
  try {
    const payload = await getClient()
    const p = await payload.count({ collection: 'providers', where: { status: { equals: 'published' } } })
    return p.totalDocs
  } catch {
    return 0
  }
}

/** « 250 € HT / mois » → « 250 € HT » en gros, « / mois » en petit. */
function priceParts(label: string) {
  const i = label.indexOf('/')
  if (i < 0) return label
  return (
    <>
      {label.slice(0, i).trim()} <span>{label.slice(i)}</span>
    </>
  )
}

/** Étiquette courte pour les pastilles : « 250 € HT / mois » → « 250 €/mois », « dès 199 € HT / mois par page » → « dès 199 €/mois ». */
const short = (label: string) => label.replace(/\s*HT\s*/g, ' ').replace(/\s*\/\s*/g, '/').replace(/\s+par page$/, '').replace(/\s+/g, ' ').trim()

/** Prix annuel affiché en équivalent mensuel (« 207,50 € HT / mois ») → total facturé sur 12 mois. */
function yearTotal(monthlyLabel: string) {
  const m = monthlyLabel.replace(/\s/g, '').match(/^(\d+(?:,\d+)?)€/)
  if (!m || !/mois/.test(monthlyLabel)) return null
  return (Number(m[1].replace(',', '.')) * 12).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, minimumFractionDigits: 0 })
}

const eur = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

export default async function PricingPage() {
  const [billing, companies] = await Promise.all([getBilling(), count()])
  const plans = (billing.plans ?? []).filter((p) => p.priceLabel)
  // Prix d'une demande : prix du crédit le plus bas × prix par défaut d'une demande (seulement si les deux sont fixés).
  const creditPrices = (billing.packs ?? []).filter((p) => p.credits > 0 && p.priceHt > 0).map((p) => p.priceHt / p.credits)
  const gridValues = Object.values((billing.leadCreditsByBudget ?? {}) as Record<string, unknown>).filter((v): v is number => typeof v === 'number' && v > 0)
  const minLeadCredits = gridValues.length ? Math.min(...gridValues) : billing.defaultLeadCredits
  // Pack de démarrage exclu : le prix « dès » se calcule sur les packs ordinaires.
  const regularPrices = (billing.packs ?? []).filter((p) => p.credits > 0 && p.priceHt > 0 && !p.firstPurchaseOnly).map((p) => p.priceHt / p.credits)
  const leadFrom = (regularPrices.length ? regularPrices : creditPrices).length && minLeadCredits ? Math.round(Math.min(...(regularPrices.length ? regularPrices : creditPrices)) * minLeadCredits) : null

  const partner = plans[0]
  const hasAnnual = plans.some((p) => p.annualPriceLabel)
  const annualNote = plans.find((p) => p.annualNote)?.annualNote
  const freePlan = (
    <article className="pr-plan">
      <p className="pr-name">Présence</p>
      <p className="pr-price">
        0 € <span>/ mois</span>
      </p>
      <p className="pr-tag">Pour être référencé et recevoir vos premières demandes.</p>
      <ul className="pr-list">
        {FREE.map((f) => (
          <li key={f}>
            <Icon name="check" /> {f}
          </li>
        ))}
      </ul>
      <Link className="btn btn-secondary" href="/inscription/entreprise">
        Créer ma fiche
      </Link>
    </article>
  )
  const grid = (
    <div className={`pr-plans${plans.length > 1 ? ' is-many' : ''}`}>
      {freePlan}
      {plans.length ? (
        plans.map((p) => (
          <article key={p.id ?? p.plan} className={`pr-plan is-dark${p.highlight ? ' is-hl' : ''}`}>
            {p.highlight && <span className="pr-badge">Le plus choisi</span>}
            <p className="pr-name">{p.name || 'Partenaire'}</p>
            <p className={`pr-price${p.annualPriceLabel ? ' pp-m' : ''}`}>{priceParts(p.priceLabel)}</p>
            {p.annualPriceLabel && (
              <p className="pr-price pp-y">
                {priceParts(p.annualPriceLabel)}
              </p>
            )}
            {p.annualPriceLabel && <p className="pr-annual pp-m">ou {p.annualPriceLabel} en annuel{p.annualNote ? ` (${p.annualNote})` : ''}</p>}
            {p.annualPriceLabel && (
              <p className="pr-annual pp-y">
                {yearTotal(p.annualPriceLabel) ? `Facturé ${yearTotal(p.annualPriceLabel)} par an` : 'Facturé à l’année'}
                {p.annualNote ? ` · ${p.annualNote}` : ''}
              </p>
            )}
            <p className="pr-tag">{p.tagline || 'Plus de visibilité et les demandes tout de suite. Sans engagement.'}</p>
            <ul className="pr-list">
              {[...PAID_BASE, ...(p.monthlyCredits ? [`${p.monthlyCredits} crédits inclus chaque mois pour acheter des demandes`] : []), ...(p.features ?? []).map((f) => f.text)].map((f) => (
                <li key={f}>
                  <Icon name="check" /> {f}
                </li>
              ))}
            </ul>
            <Link className="btn btn-primary" href="/espace/offre">
              Souscrire <Icon name="arrow" />
            </Link>
          </article>
        ))
      ) : (
        <article className="pr-plan is-dark is-hl">
          <p className="pr-name">Partenaire</p>
          <p className="pr-price pr-price-sm">Tarif sur demande</p>
          <p className="pr-tag">Plus de visibilité et les demandes tout de suite. Sans engagement.</p>
          <ul className="pr-list">
            {PAID_BASE.map((f) => (
              <li key={f}>
                <Icon name="check" /> {f}
              </li>
            ))}
          </ul>
          <Link className="btn btn-primary" href="/espace/offre#recontact">
            Être recontacté <Icon name="arrow" />
          </Link>
        </article>
      )}
    </div>
  )

  return (
    <>
      <div className="page-head pr-head">
        <div className="wrap">
          <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { href: '/referencer-mon-entreprise', label: 'Référencer mon entreprise' }, { label: 'Tarifs' }]} />
          <p className="eyebrow-sm">Pour les prestataires informatiques</p>
          <h1>
            Choisissez l’offre adaptée à votre ambition<span className="dot">.</span>
          </h1>
          <p className="lead">
            {companies >= 20 ? `Rejoignez les ${companies} entreprises référencées sur Quel Infogérant. ` : ''}Commencez gratuitement, puis passez à l’offre
            Partenaire au mois, sans engagement, ou à l’année.
          </p>
        </div>
      </div>

      <section className="sec-tight">
        <div className="wrap">
          {hasAnnual ? <PeriodSwitch note={annualNote}>{grid}</PeriodSwitch> : grid}
          {billing.vatMention && <p className="pr-vat">Prix nets. {billing.vatMention}.</p>}
        </div>
      </section>

      <section className="sec-tight">
        <div className="wrap">
          <div className="pr-intro">
            <h2 className="pr-big">
              Vos acheteurs comparent avant d’appeler. Soyez là à chaque étape<span className="dot">.</span>
            </h2>
            <p>
              Un dirigeant de PME ne choisit pas son prestataire sur un seul écran. Il cherche, compare, demande conseil, vérifie les avis.
              Quel Infogérant est conçu pour être présent à chacune de ces étapes.
            </p>
          </div>
          <div className="pr-journey">
            <div className="pr-journey-top">
              <span>La démarche de votre client, en quatre écrans</span>
              <span className="pr-journey-live">Quel Infogérant présent à chaque étape</span>
            </div>
            <ol className="pr-steps">
              <li>
                <span className="pr-step-n">01</span>
                <div className="pr-mock">
                  <div className="pm-search">
                    <span className="pm-g">G</span> infogérance lyon
                  </div>
                  <p className="pm-site">
                    <span className="pm-logo">R</span> quelinfogerant.fr
                  </p>
                  <p className="pm-link">Infogérance à Lyon : comparatif des prestataires</p>
                </div>
                <h3>Il cherche</h3>
                <p>Une recherche Google. Nos pages annuaires et comparatifs sont construites pour y répondre.</p>
              </li>
              <li>
                <span className="pr-step-n">02</span>
                <div className="pr-mock">
                  <p className="pm-title">Infogérants à Lyon et alentours</p>
                  <div className="pm-row is-on">
                    <span className="pm-av">VE</span>
                    <span>
                      <b>Votre entreprise</b>
                      <small>Cobots · Palettisation · Soudure</small>
                    </span>
                    <span className="pm-tag">Partenaire</span>
                  </div>
                  <div className="pm-row">
                    <span className="pm-av is-empty" />
                    <span className="pm-bar" />
                  </div>
                </div>
                <h3>Il compare</h3>
                <p>Services, certifications, réalisations et avis, sur une fiche vérifiée par l’équipe Quel Infogérant.</p>
              </li>
              <li>
                <span className="pr-step-n">03</span>
                <div className="pr-mock">
                  <p className="pm-site">
                    <span className="pm-ai" /> Assistant IA
                  </p>
                  <p className="pm-chat">
                    Pour l’infogérance d’une PME de 20 postes près de Lyon, plusieurs prestataires sont référencés, dont <mark>Votre entreprise</mark>.
                  </p>
                  <div className="pm-chips">
                    <span>Sources</span>
                    <span>
                      <span className="pm-logo">R</span> quelinfogerant.fr
                    </span>
                  </div>
                </div>
                <h3>Il demande à l’IA</h3>
                <p>Nos pages sont structurées et sourcées : faciles à lire et à citer pour les assistants IA.</p>
              </li>
              <li>
                <span className="pr-step-n">04</span>
                <div className="pr-mock">
                  <div className="pm-search">
                    <span className="pm-g">G</span> avis votre entreprise
                  </div>
                  <p className="pm-site">
                    <span className="pm-logo">R</span> quelinfogerant.fr
                  </p>
                  <p className="pm-link">Votre entreprise : avis clients et réalisations</p>
                  <p className="pm-stars">★★★★★ <small>avis publiés après relecture</small></p>
                </div>
                <h3>Il vérifie, puis contacte</h3>
                <p>Les avis relus le rassurent. Puis il vous contacte, ou dépose son projet sur Quel Infogérant.</p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="sec-tight">
        <div className="wrap">
          <div className="pr-intro">
            <div>
              <p className="eyebrow-sm">Et ensuite</p>
              <h2 className="pr-big">
                Trois façons d’y peser<span className="dot">.</span>
              </h2>
            </div>
            <p>Combinables entre elles, avec n’importe quelle offre. Le classement, lui, ne s’achète pas.</p>
          </div>
          <div className="pr-levers">
            <article className="pr-lever is-green">
              <div className="pr-lever-top">
                <span className="pr-lever-n">1</span>
                {partner?.priceLabel && <span className="pr-lever-price">{short(partner.priceLabel)}</span>}
              </div>
              <h3>Devenir Partenaire</h3>
              <p>L’achat des demandes de projets avec des crédits (coordonnées de l’acheteur après l’achat), le badge Partenaire, une fiche sans entreprises concurrentes affichées.</p>
              <p className="pr-lever-dot">Dans votre espace : demandes reçues, factures, résiliation</p>
              <div className="pr-lever-mock">
                <div className="pm-row is-on">
                  <span className="pm-av">VE</span>
                  <span>
                    <b>Votre entreprise</b>
                    <small className="pm-ok">
                      <Icon name="shield" /> Partenaire Quel Infogérant
                    </small>
                  </span>
                </div>
              </div>
            </article>
            <article className="pr-lever is-gray">
              <div className="pr-lever-top">
                <span className="pr-lever-n">2</span>
                {billing.sponsored?.priceLabel && <span className="pr-lever-price">{short(billing.sponsored.priceLabel)}</span>}
              </div>
              <h3>Sponsoriser une page</h3>
              <p>Votre entreprise en tête de la page annuaire de votre choix (métier, région), dans un encadré signalé « Sponsorisé », à part du classement.</p>
              {billing.sponsored?.terms && <p className="pr-lever-dot">{billing.sponsored.terms}</p>}
              <div className="pr-lever-mock">
                <p className="pm-q">« infogérance Lyon »</p>
                <div className="pm-row is-dark">
                  <span className="pm-av is-green" />
                  <b>Votre entreprise</b>
                  <span className="pm-sp">Sponsorisé</span>
                </div>
                <div className="pm-row">
                  <span className="pm-av is-empty" />
                  <span className="pm-bar" />
                </div>
                <div className="pm-row">
                  <span className="pm-av is-empty" />
                  <span className="pm-bar is-short" />
                </div>
              </div>
            </article>
            <article className="pr-lever is-dark">
              <div className="pr-lever-top">
                <span className="pr-lever-n">3</span>
                <span className="pr-lever-price">{leadFrom ? `dès ${eur(leadFrom)} / demande` : 'à l’unité'}</span>
              </div>
              <h3>Acheter des demandes</h3>
              <p>Des projets relus par un conseiller Quel Infogérant, proposés anonymisés à 3 prestataires au plus. Vous voyez le besoin, le budget et le département avant d’acheter.</p>
              <p className="pr-lever-dot">Coordonnées visibles aussitôt après l’achat</p>
              <div className="pr-lever-mock">
                <div className="pm-lead">
                  <p>
                    <span className="pm-new">Exemple</span>
                  </p>
                  <b>Cobot de palettisation, Rhône (69)</b>
                  <small>Budget indiqué par l’acheteur · délai</small>
                </div>
                <div className="pm-lead is-flat">
                  <span>Autolaveuse autonome, Nord (59)</span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="sec-tight pr-flush">
        <div className="wrap">
          <div className="pr-integrity">
            <Icon name="shield" />
            <div>
              <h2 className="h3">Ce que nos offres achètent, et ce qu’elles n’achètent pas</h2>
              <p>
                Une offre achète de la visibilité clairement identifiée : un encadré « Sponsorisé », un badge « Partenaire », des demandes plus
                rapides. Elle n’achète ni une meilleure place dans le classement, ni une meilleure note, ni un avis. Une entreprise qui échoue à la
                vérification n’est pas publiée, quel que soit son budget.{' '}
                <Link href="/methodologie">Notre méthode</Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec-tight">
        <div className="wrap pr-faq">
          <h2 className="h2">Questions fréquentes</h2>
          <Faq items={FAQ} />
        </div>
      </section>

      <section className="sec-tight">
        <div className="wrap">
          <div className="pro-band">
            <div>
              <h2>Commencez gratuitement</h2>
              <p>Créez ou revendiquez la fiche de votre entreprise en quelques minutes. Vous choisirez une offre plus tard, si vous le souhaitez.</p>
            </div>
            <Link className="btn btn-primary" href="/inscription/entreprise">
              Créer ma fiche <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
