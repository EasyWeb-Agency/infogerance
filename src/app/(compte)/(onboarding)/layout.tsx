import Link from 'next/link'
import { Icon } from '@/components/Icons'

/** Inscription d'une entreprise : page pleine largeur, sans le panneau latéral des écrans de connexion. */
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ob">
      <header className="ob-top">
        <Link className="logo" href="/" aria-label="Quel Infogérant, retour au site">
          Quel Infogérant<span className="dot">.</span>
        </Link>
        <Link className="ob-login" href="/connexion">
          <Icon name="user" /> Déjà un compte ? Se connecter
        </Link>
      </header>
      <main className="ob-main">{children}</main>
    </div>
  )
}
