import Link from 'next/link'
import type { ReactNode } from 'react'
import { Breadcrumb } from './Breadcrumb'
import { FounderSign } from './Founder'
import { Icon } from './Icons'

/**
 * Blocs communs des pages hub (modèle « page d'atterrissage » de La Fabrique du Net) :
 * promesse + double parcours (accompagné / autonome), méthode, appel final.
 * Aucun chiffre ni preuve sociale tant qu'ils ne sont pas réels.
 */

export const BRIEF_HREF = '/devis'

export function LandingHero({
  crumb,
  title,
  lead,
  exploreHref,
  exploreLabel,
  briefLabel = 'Déposer mon projet',
  briefHref = BRIEF_HREF,
  image,
  imagePos = 'center',
  center = false,
  children,
}: {
  /** Première section simple et centrée, sans photo (comme « Inscrire mon entreprise »). */
  center?: boolean
  image?: string
  imagePos?: string
  crumb: string
  title: ReactNode
  lead: string
  exploreHref: string
  exploreLabel: string
  briefLabel?: string
  briefHref?: string
  children?: ReactNode
}) {
  return (
    <div className={center ? 'page-head lhero lhero-center' : 'page-head lhero'}>
      <div className="wrap">
        <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { label: crumb }]} />
        <div className={image && !center ? 'lhero-grid' : undefined}>
        <div className="lhero-copy">
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        <div className="head-ctas">
          <Link className="btn btn-primary" href={briefHref}>
            {briefLabel} <Icon name="arrow" />
          </Link>
          <a className="btn btn-secondary" href={exploreHref}>
            {exploreLabel}
          </a>
        </div>
        <ul className="lhero-proof">
          <li>
            <Icon name="check" /> Gratuit et sans engagement
          </li>
          <li>
            <Icon name="check" /> Un conseiller Quel Infogérant relit chaque demande
          </li>
          <li>
            <Icon name="check" /> Comparaison indépendante
          </li>
        </ul>
        {children}
        </div>
        {image && (
          <div className="lhero-pic">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" style={{ objectPosition: imagePos }} />
          </div>
        )}
        </div>
      </div>
    </div>
  )
}

export function MethodSection({
  autonomousHref,
  autonomousLabel,
  guidedImage = '',
  autonomousImage = '',
}: {
  autonomousHref: string
  autonomousLabel: string
  guidedImage?: string
  autonomousImage?: string
}) {
  const steps = [
    { icon: 'file', title: 'Vous décrivez votre projet', text: 'Quelques questions : nombre de postes, services, ville, délai. 2 minutes suffisent.' },
    { icon: 'phone', title: 'Un conseiller vous rappelle', text: 'Il précise le besoin avec vous : situation actuelle, urgence, sécurité, budget.' },
    { icon: 'users', title: 'Vous recevez jusqu’à 3 prestataires', text: 'Choisis selon votre besoin, votre taille et votre ville. Vous comparez les offres, sans obligation.' },
  ]
  const selfSteps = [
    { icon: 'search', title: 'Vous parcourez les services', text: 'Infogérance, maintenance, cybersécurité : chaque service a sa liste de prestataires et son guide.' },
    { icon: 'chart', title: 'Vous comparez les prestataires', text: 'Services, zone d’intervention, certifications : mêmes critères pour tous.' },
    { icon: 'file', title: 'Vous demandez un devis', text: 'Directement depuis la fiche du prestataire choisi.' },
  ]
  return (
    <section className="sec-tight method" id="methode">
      <div className="wrap">
        <h2 className="h2">Deux façons de trouver</h2>
        <div className="method-grid">
          <div className="method-card is-main">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="method-pic" src={guidedImage} alt="" loading="lazy" />
            <span className="tag">Accompagné</span>
            <h3>Laissez-nous chercher pour vous</h3>
            <ol className="steps">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <span className="num">{i + 1}</span>
                  <div>
                    <strong>
                      <Icon name={s.icon} /> {s.title}
                    </strong>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link className="btn btn-primary" href={BRIEF_HREF}>
              Déposer mon projet <Icon name="arrow" />
            </Link>
          </div>
          <div className="method-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="method-pic" src={autonomousImage} alt="" loading="lazy" />
            <span className="tag">En autonomie</span>
            <h3>Comparez par vous-même</h3>
            <ol className="steps">
              {selfSteps.map((s, i) => (
                <li key={s.title}>
                  <span className="num is-light">{i + 1}</span>
                  <div>
                    <strong>
                      <Icon name={s.icon} /> {s.title}
                    </strong>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link className="btn btn-secondary" href={autonomousHref}>
              {autonomousLabel} <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export function FinalCta({ title, text }: { title: string; text: string }) {
  return (
    <section className="sec-tight">
      <div className="wrap">
        <div className="final-cta">
          <div>
            <h2>{title}</h2>
            <p>{text}</p>
            <FounderSign text="Fondateur de Quel Infogérant · on vous répond" />
          </div>
          <div className="final-cta-btns">
            <Link className="btn btn-primary" href={BRIEF_HREF}>
              Déposer mon projet <Icon name="arrow" />
            </Link>
            <a className="btn btn-secondary" href="#contact-projet">
              Parler à un conseiller
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
