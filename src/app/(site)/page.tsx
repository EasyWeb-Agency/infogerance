import type { Metadata } from 'next'
import Link from 'next/link'
import { withOg } from '@/lib/og'
import { Icon } from '@/components/Icons'
import { Faq } from '@/components/Faq'
import { HeroQuoteStart } from '@/components/HeroQuoteStart'
import { HeroCarousel, type Slide } from '@/components/HeroCarousel'
import { articleHref, getArticles } from '@/lib/editorial'
import { getServicesTree } from '@/lib/catalog'
import { CITIES } from '@/lib/cities'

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

const NEEDS = [
  {
    href: '/infogerance',
    icon: 'layers',
    title: 'Infogérance',
    text: 'Confier tout ou partie de votre informatique : support, serveurs, sauvegardes, mises à jour.',
  },
  {
    href: '/maintenance-informatique',
    icon: 'wrench',
    title: 'Maintenance informatique',
    text: 'Dépannage, contrat de maintenance, intervention sur site ou à distance pour votre parc.',
  },
  {
    href: '/cybersecurite',
    icon: 'shield',
    title: 'Cybersécurité',
    text: 'Audit, protection des postes, sauvegarde hors ligne, sensibilisation des équipes.',
    accent: true,
  },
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
  const [services, guides] = await Promise.all([getServicesTree().then((t) => t.map((n) => n.service)).catch(() => []), getArticles(undefined, 3).catch(() => [])])
  const options = services.filter((s) => !s.parent && s.slug !== 'prestataires-informatiques')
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
              <span>Gratuit pour les entreprises</span>
            </p>
          </div>
        </div>
      </div>

      <section className="wrap qi-sec">
        <p className="qi-eyebrow">Comment ça marche</p>
        <ol className="qi-steps">
          {STEPS.map((s) => (
            <li key={s.n} className={s.accent ? 'is-accent' : ''}>
              <span className="qi-num">{s.n}</span>
              <div>
                <h2>{s.title}</h2>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap qi-sec">
        <p className="qi-eyebrow">Par besoin</p>
        <h2 className="qi-h2">De quoi avez-vous besoin ?</h2>
        <div className="qi-needs">
          {NEEDS.map((n) => (
            <Link key={n.href} href={n.href} className={`qi-need${n.accent ? ' is-accent' : ''}`}>
              <span className="qi-need-ic">
                <Icon name={n.icon} />
              </span>
              <h3>{n.title}</h3>
              <p>{n.text}</p>
              <span className="qi-more">
                Comparer les prestataires <Icon name="arrow" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap qi-sec">
        <p className="qi-eyebrow">Par ville</p>
        <h2 className="qi-h2">Infogérance près de chez vous</h2>
        <ul className="qi-cities">
          {CITIES.slice(0, 11).map((c) => (
            <li key={c.slug}>
              <Link href={`/infogerance/${c.slug}`}>
                <Icon name="pin" /> {c.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/prestataires-informatiques">Toutes les villes</Link>
          </li>
        </ul>
      </section>

      {guides.length > 0 && (
        <section className="wrap qi-sec">
          <p className="qi-eyebrow">Guides</p>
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
        <p className="qi-eyebrow">Questions fréquentes</p>
        <Faq items={FAQ} />
      </section>

      <section className="qi-pro">
        <div className="wrap">
          <div>
            <p className="qi-eyebrow is-light">Vous êtes prestataire informatique ?</p>
            <h2>Votre entreprise est peut-être déjà référencée.</h2>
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
