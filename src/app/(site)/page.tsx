import type { Metadata } from 'next'
import Link from 'next/link'
import { withOg } from '@/lib/og'
import { Icon } from '@/components/Icons'
import { Faq } from '@/components/Faq'
import { HeroQuoteStart } from '@/components/HeroQuoteStart'
import { HeroCarousel, type Slide } from '@/components/HeroCarousel'
import { articleHref, getArticles } from '@/lib/editorial'
import { getServicesTree } from '@/lib/catalog'
import { CITIES, MIN_PROVIDERS_PER_PAGE } from '@/lib/cities'
import { filterByCity, getAllProviders } from '@/lib/providers'
import { categoryHref, providerHref } from '@/lib/urls'

export const revalidate = 3600

export const metadata: Metadata = withOg(
  {
    title: { absolute: 'Infogérance, maintenance informatique et cybersécurité : 3 devis gratuits | Quel Infogérant' },
    description:
      'Trouvez le bon expert en infogérance, maintenance informatique et cybersécurité. Décrivez votre besoin et recevez gratuitement 3 devis de prestataires vérifiés.',
    alternates: { canonical: '/' },
  },
  { heading: 'Trouvez le bon expert en infogérance et cybersécurité.' },
)

/** Photos du carrousel (public/img/hero-*.jpg), une par service. */
const SLIDES: Slide[] = [
  { src: '/img/hero-infogerance.jpg', alt: 'Technicien informatique au travail dans les bureaux d’une PME', label: 'Infogérance' },
  { src: '/img/hero-maintenance.jpg', alt: 'Intervention de maintenance sur un poste de travail', label: 'Maintenance' },
  { src: '/img/hero-cybersecurite.jpg', alt: 'Surveillance de la sécurité informatique sur plusieurs écrans', label: 'Cybersécurité' },
  { src: '/img/hero-cloud.jpg', alt: 'Baie de serveurs dans un centre de données', label: 'Cloud' },
  { src: '/img/hero-reseau.jpg', alt: 'Câblage réseau et switch dans une baie informatique', label: 'Réseau' },
]

const STEPS = [
  { n: '1', title: 'Décrivez votre besoin', text: 'Nombre de postes, services, ville : 2 minutes suffisent.' },
  { n: '2', title: 'Un conseiller vous rappelle', text: 'Il précise votre projet et sélectionne les prestataires adaptés.' },
  { n: '3', title: 'Recevez jusqu’à 3 devis', text: 'Comparez, échangez, choisissez. Sans engagement.', accent: true },
]

const FAQ = [
  {
    q: 'Le service est-il vraiment gratuit pour mon entreprise ?',
    a: 'Oui. Décrire votre besoin, être rappelé et recevoir les devis ne vous coûte rien et ne vous engage à rien. Ce sont les prestataires qui paient pour être mis en relation.',
  },
  {
    q: 'Comment les prestataires sont-ils choisis ?',
    a: 'Selon votre besoin, votre taille et votre localisation : services proposés, zone d’intervention, certifications publiées et avis. Le classement ne dépend jamais d’un abonnement payé par le prestataire.',
  },
  {
    q: 'Combien de prestataires vont me contacter ?',
    a: 'Trois au maximum. Vos coordonnées ne sont transmises qu’aux prestataires retenus pour votre demande.',
  },
  {
    q: 'Quelle différence entre infogérance et maintenance informatique ?',
    a: 'La maintenance couvre surtout le dépannage et l’entretien du matériel. L’infogérance va plus loin : le prestataire prend en charge le fonctionnement de votre informatique au quotidien (supervision, sauvegardes, sécurité, support), en général pour un forfait mensuel par poste.',
  },
]

export default async function Home() {
  const [tree, providers, guides] = await Promise.all([
    getServicesTree().catch(() => []),
    getAllProviders().catch(() => []),
    getArticles(undefined, 3).catch(() => []),
  ])
  const options = tree.map((n) => n.service).filter((s) => s.slug !== 'prestataires-informatiques')
  const total = providers.length
  // Chiffres réels : prestataires publiés, villes qui ont une page (au moins 3 prestataires).
  const byCity = CITIES.map((city) => ({ city, all: filterByCity(providers, city) }))
  const cityPages = byCity.filter((c) => c.all.length >= MIN_PROVIDERS_PER_PAGE).length
  // Les 4 plus grandes villes ; dans chaque ville, 5 prestataires pris dans l'ordre alphabétique (aucun classement payant).
  const near = byCity
    .filter((c) => c.all.length >= MIN_PROVIDERS_PER_PAGE)
    .sort((a, b) => b.all.length - a.all.length)
    .slice(0, 4)
    .map((c) => ({ city: c.city, count: c.all.length, list: c.all.slice(0, 5) }))
  return (
    <>
      <div className="hero qi-home-hero" aria-roledescription="carrousel" aria-label="Services comparés sur Quel Infogérant">
        <HeroCarousel slides={SLIDES} />
        <div className="wrap">
          <div className="copy">
            <h1>
              Trouvez le bon expert en infogérance et cybersécurité<span className="dot">.</span>
            </h1>
            <p className="lead">Recevez gratuitement 3 devis de prestataires vérifiés, en quelques minutes.</p>
            <HeroQuoteStart options={options.map((s) => ({ value: s.slug ?? '', label: s.name }))} />
            <p className="qi-trust">
              <Icon name="shield" />
              <span>Comparaison indépendante</span>
              <span className="sep">•</span>
              <span>Prestataires vérifiés</span>
              <span className="sep">•</span>
              <span>Gratuit</span>
            </p>
          </div>
        </div>
      </div>

      <section className="qi-facts" aria-label="Quel Infogérant en chiffres">
        <div className="wrap">
          <p>
            <b>{total.toLocaleString('fr-FR')}</b> prestataires informatiques référencés
          </p>
          <p>
            <b>{cityPages}</b> villes avec au moins 3 prestataires
          </p>
          <p>
            <b>3</b> devis au maximum, sans engagement
          </p>
          <p>
            <b>24 h</b> pour être rappelé par un conseiller
          </p>
        </div>
      </section>

      <section className="wrap qi-sec">
        <div className="qi-sec-head">
          <h2 className="qi-h2">Prestataires près de chez vous</h2>
          <Link className="qi-more" href="/prestataires-informatiques">
            Tout l’annuaire <Icon name="arrow" />
          </Link>
        </div>
        <div className="qi-near">
          {near.map(({ city, count, list }) => (
            <div key={city.slug} className="qi-near-col">
              <h3>
                <Link href={`/prestataires-informatiques/${city.slug}`}>
                  {city.name} <span>{count}</span>
                </Link>
              </h3>
              <ul>
                {list.map((p) => (
                  <li key={p.id}>
                    <Link href={providerHref(p)}>{p.name}</Link>
                    <span>{p.city}</span>
                  </li>
                ))}
              </ul>
              <Link className="qi-near-all" href={`/prestataires-informatiques/${city.slug}`}>
                Voir les {count} prestataires
              </Link>
            </div>
          ))}
        </div>
        <p className="qi-near-cities">
          Autres villes :{' '}
          {CITIES.filter((c) => !near.some((n) => n.city.slug === c.slug)).map((c, i) => (
            <span key={c.slug}>
              {i > 0 && ' · '}
              <Link href={`/prestataires-informatiques/${c.slug}`}>{c.name}</Link>
            </span>
          ))}
        </p>
      </section>

      <section className="wrap qi-sec">
        <h2 className="qi-h2">Comparer par besoin</h2>
        <div className="qi-dir">
          {tree.map(({ service, children }) => (
            <div key={service.id}>
              <h3>
                <Link href={categoryHref(service)}>{service.name}</Link>
              </h3>
              <ul>
                {children.map((c) => (
                  <li key={c.id}>
                    <Link href={categoryHref(c)}>{c.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap qi-sec">
        <div className="qi-how">
          <h2 className="qi-h2">Comment ça marche</h2>
          <ol>
            {STEPS.map((s) => (
              <li key={s.n}>
                <b>
                  {s.n}. {s.title}
                </b>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
          <Link className="btn btn-primary" href="/devis">
            Demander 3 devis <Icon name="arrow" />
          </Link>
        </div>
      </section>

      {guides.length > 0 && (
        <section className="wrap qi-sec">
          <h2 className="qi-h2">Bien choisir son prestataire</h2>
          <ul className="qi-guides">
            {guides.map((g) => (
              <li key={g.id}>
                <Link href={articleHref(g)}>
                  <h3>{g.title}</h3>
                  {g.excerpt && <p>{g.excerpt}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap qi-sec">
        <h2 className="qi-h2">Questions fréquentes</h2>
        <Faq items={FAQ} />
      </section>

      <section className="qi-pro">
        <div className="wrap">
          <div>
            <h2>Prestataire informatique ? Votre entreprise est peut-être déjà référencée.</h2>
            <p>Réclamez votre fiche gratuitement : complétez vos services, vos certifications et recevez des demandes qualifiées.</p>
          </div>
          <Link className="btn qi-btn-orange" href="/referencer-mon-entreprise">
            Réclamer ma fiche <Icon name="arrow" />
          </Link>
        </div>
      </section>
    </>
  )
}
