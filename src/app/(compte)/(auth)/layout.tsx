import Link from 'next/link'
import { Icon } from '@/components/Icons'

/** Écrans de connexion et d'inscription : formulaire à gauche, rappel de l'offre à droite. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-main">
        <Link className="logo" href="/" aria-label="Quel Infogérant, retour au site">
          Quel Infogérant<span className="dot">.</span>
        </Link>
        <div className="auth-body">{children}</div>
        <p className="auth-foot">
          <Link href="/">← Retour au site</Link>
          <span>·</span>
          <Link href="/confidentialite">Confidentialité</Link>
        </p>
      </div>
      <aside className="auth-side" aria-label="L’espace Quel Infogérant">
        <div className="auth-side-inner">
          <p className="eyebrow-sm">Votre espace Quel Infogérant</p>
          <h2>Entreprises et prestataires : un seul espace pour vos demandes informatiques.</h2>
          <ul>
            <li>
              <Icon name="search" /> Acheteurs : suivez vos demandes de devis et les prestataires qui les reçoivent.
            </li>
            <li>
              <Icon name="file" /> Prestataires et marques : une fiche complète et des demandes de projets ciblées.
            </li>
            <li>
              <Icon name="shield" /> Un classement éditorial qui ne dépend jamais de l’offre souscrite.
            </li>
          </ul>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="qi-head-visual" style={{ height: '100%' }} />
      </aside>
    </div>
  )
}
