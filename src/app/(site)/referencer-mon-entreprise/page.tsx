import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import Link from 'next/link'
import { Faq } from '@/components/Faq'
import { FixedCta } from '@/components/FixedCta'
import { Icon } from '@/components/Icons'
import { TRADES } from '@/lib/providers'

export const metadata: Metadata = withOg({
  title: 'Référencer son entreprise informatique sur Quel Infogérant',
  description:
    'Infogérant, maintenance informatique, cybersécurité : réclamez gratuitement la fiche de votre entreprise et recevez des demandes de PME qualifiées par téléphone.',
  alternates: { canonical: '/referencer-mon-entreprise' },
}, { kicker: 'Prestataires informatiques' })

const STEPS = [
  { icon: 'file', title: 'Vous créez votre compte', text: 'Services, certifications, zone d’intervention : quelques minutes pour décrire l’entreprise.' },
  { icon: 'shield', title: 'L’équipe Quel Infogérant vérifie', text: 'Contrôle du SIREN et de l’interlocuteur avant la publication de la fiche. Même vérification pour tous.' },
  { icon: 'inbox', title: 'Vous recevez des projets', text: 'Des demandes qualifiées par téléphone (taille, budget, délai), attribuées selon vos services et votre zone.' },
]

const PROMISES = [
  { title: 'Un classement qui ne s’achète pas', text: 'Le classement éditorial ne dépend jamais de l’offre souscrite. Les emplacements payants sont signalés « Sponsorisé ».' },
  { title: 'Des projets relus', text: 'Chaque demande est relue par un conseiller Quel Infogérant avant d’être transmise, à 3 prestataires au plus.' },
  { title: 'Des données sourcées', text: 'Les certifications affichées sont vérifiées auprès des organismes qui les délivrent. Rien n’est inventé.' },
]

const FAQ = [
  {
    q: 'Le référencement est-il gratuit ?',
    a: 'Oui. La fiche et sa publication sont gratuites : votre entreprise est référencée dans les pages de ses métiers, marques et régions. Pour acheter les demandes de projets qui vous intéressent et voir les coordonnées des entreprises, il faut l’offre Partenaire.',
  },
  {
    q: 'Mon entreprise est déjà sur Quel Infogérant, que faire ?',
    a: 'Lors de l’inscription, saisissez son nom : si la fiche existe, vous pouvez la revendiquer. L’équipe Quel Infogérant vérifie que vous représentez l’entreprise avant de vous en confier la gestion.',
  },
  {
    q: 'Puis-je payer pour être mieux classé ?',
    a: 'Non. Le classement éditorial suit des critères identiques pour tous. Une offre payante peut donner un emplacement sponsorisé, toujours signalé comme tel, à côté du classement.',
  },
  {
    q: 'Comment les demandes sont-elles attribuées ?',
    a: 'Un conseiller Quel Infogérant relit chaque projet, puis le transmet à 3 prestataires au plus, choisis selon le besoin, la taille de l’entreprise et la zone d’intervention. Plus votre fiche est précise, plus les demandes reçues sont justes.',
  },
  {
    q: 'Quelles entreprises acceptez-vous ?',
    a: 'Les infogérants, les sociétés de maintenance et de dépannage informatique, les prestataires en cybersécurité, cloud, réseau et téléphonie qui travaillent pour des entreprises et des collectivités.',
  },
]

export default function ListCompanyPage() {
  return (
    <>
      <div className="page-head lhero lhero-center">
        <div className="wrap">
          <h1>Recevez des demandes de PME qui cherchent un prestataire informatique.</h1>
          <p className="lead">
            Sur Quel Infogérant, les dirigeants de PME comparent les infogérants, les sociétés de maintenance et les experts en
            cybersécurité. Votre entreprise est peut-être déjà référencée : réclamez votre fiche et recevez des demandes qualifiées.
          </p>
          <div className="head-ctas" id="lhero-cta">
            <Link className="btn btn-primary" href="/inscription/entreprise">
              Réclamer ou créer ma fiche <Icon name="arrow" />
            </Link>
            <Link className="btn btn-secondary" href="/connexion">
              J’ai déjà un compte
            </Link>
          </div>
          <ul className="lhero-proof">
            <li>
              <Icon name="check" /> Gratuit
            </li>
            <li>
              <Icon name="check" /> Fiche vérifiée par l’équipe
            </li>
            <li>
              <Icon name="check" /> Classement indépendant de l’offre
            </li>
          </ul>
        </div>
      </div>

      <FixedCta href="/inscription/entreprise" label="Réclamer ou créer ma fiche" watch="lhero-cta" />

      <section className="sec-tight">
        <div className="wrap">
          <h2 className="h2">Pour qui</h2>
          <div className="who-grid">
            <div className="who-card">
              <span className="trade-ico">
                <Icon name="users" />
              </span>
              <h3>Les prestataires informatiques</h3>
              <ul className="who-trades">
                {TRADES.map((t) => (
                  <li key={t.value}>
                    <Icon name="check" /> {t.name}
                  </li>
                ))}
              </ul>
              <Link className="link" href="/inscription/entreprise?type=prestataire">
                Inscrire mon entreprise <Icon name="arrow" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="sec-tight sec-gray">
        <div className="wrap">
          <h2 className="h2">Comment ça marche</h2>
          <ol className="how">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="how-num">{i + 1}</span>
                <h3>
                  <Icon name={s.icon} /> {s.title}
                </h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>


      <section className="sec-tight">
        <div className="wrap">
          <h2 className="h2">Gratuit, et des options pour aller plus loin</h2>
          <div className="esp-plans">
            <div className="esp-card esp-plan-card">
              <p className="eyebrow-sm">Gratuit</p>
              <h3>Être référencé</h3>
              <ul className="esp-list">
                <li>
                  <Icon name="check" /> Fiche entreprise complète
                </li>
                <li>
                  <Icon name="check" /> Présence dans les pages de vos métiers, marques et régions
                </li>
                <li>
                  <Icon name="check" /> Avis clients et réalisations sur votre fiche
                </li>
                <li>
                  <Icon name="check" /> Sans engagement, sans carte bancaire
                </li>
              </ul>
              <Link className="btn btn-primary" href="/inscription/entreprise">
                Créer ma fiche <Icon name="arrow" />
              </Link>
            </div>
            <div className="esp-card esp-plan-card is-dark">
              <p className="eyebrow-sm">Offres payantes</p>
              <h3>Être vu en premier</h3>
              <ul className="esp-list">
                <li>
                  <Icon name="check" /> Achat des demandes avec des crédits, coordonnées de l’acheteur après l’achat
                </li>
                <li>
                  <Icon name="check" /> Position sponsorisée en tête des pages classement de vos catégories, marquée « Sponsorisé »
                </li>
              </ul>
              <Link className="btn btn-primary btn-sm" href="/tarifs">
                Voir les tarifs <Icon name="arrow" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="sec-tight sec-gray">
        <div className="wrap">
          <h2 className="h2">Nos engagements</h2>
          <div className="promise-grid">
            {PROMISES.map((p) => (
              <div key={p.title} className="promise">
                <Icon name="shield" />
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec-tight">
        <div className="wrap narrow">
          <h2 className="h2">Questions fréquentes</h2>
          <Faq items={FAQ} />
        </div>
      </section>

      <section className="sec-tight">
        <div className="wrap">
          <div className="final-cta">
            <div>
              <h2>Votre fiche en quelques minutes</h2>
              <p>Décrivez votre entreprise : l’équipe Quel Infogérant la vérifie puis la publie.</p>
            </div>
            <div className="final-cta-btns">
              <Link className="btn btn-primary" href="/inscription/entreprise">
                Réclamer ou créer ma fiche <Icon name="arrow" />
              </Link>
              <Link className="btn btn-secondary" href="/connexion">
                Me connecter
              </Link>
            </div>
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }),
        }}
      />
    </>
  )
}
