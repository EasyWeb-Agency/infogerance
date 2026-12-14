import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/AuthForms'
import { GoogleButton } from '@/components/GoogleButton'
import { Icon } from '@/components/Icons'
import { SignupModal } from '@/components/SignupModal'
import { googleReady } from '@/lib/passwordless'
import { getSessionUser, isStaffUser, safeNext } from '@/lib/session'

export const metadata: Metadata = { title: 'Connexion' }

type Props = { searchParams: Promise<{ suite?: string; deconnecte?: string; google?: string }> }

const GOOGLE_MSG: Record<string, string> = {
  inconnu: 'Aucun compte Quel Infogérant n’utilise cette adresse Google. Vous cherchez un prestataire ? Créez votre compte entreprise en un clic, avec Google. Vous êtes une entreprise ? Créez votre fiche.',
  'non-verifie': 'Cette adresse Google n’est pas vérifiée par Google. Utilisez votre mot de passe ou un code par e-mail.',
  annule: 'Connexion Google annulée.',
  'compte-equipe': 'Cette adresse Google est celle d’un compte de l’équipe Quel Infogérant : elle ne peut pas servir de compte acheteur. Utilisez une autre adresse, ou connectez-vous à l’administration.',
  erreur: 'La connexion Google n’a pas abouti. Réessayez ou utilisez une autre méthode.',
  indisponible: 'La connexion Google n’est pas encore disponible.',
}

export default async function LoginPage({ searchParams }: Props) {
  const sp = await searchParams
  const next = safeNext(sp.suite)
  const user = await getSessionUser()
  if (user) redirect(isStaffUser(user) ? '/admin' : safeNext(sp.suite))
  return (
    <>
      <h1>Connectez-vous</h1>
      <p className="auth-lead">Retrouvez votre espace Quel Infogérant en quelques secondes.</p>
      {sp.deconnecte && (
        <p className="notice notice-ok" role="status">
          Vous êtes déconnecté.
        </p>
      )}
      {sp.google && GOOGLE_MSG[sp.google] && (
        <p className="notice notice-err" role="alert">
          {GOOGLE_MSG[sp.google]}
        </p>
      )}
      <LoginForm next={next} />
      <p className="auth-or">
        <span>ou</span>
      </p>
      {googleReady() && (
        <div className="auth-alt">
          {googleReady() && (
            <GoogleButton href={`/auth/google?suite=${encodeURIComponent(next)}`} label="Se connecter avec Google" />
          )}
        </div>
      )}
      <SignupModal
        google={googleReady()}
        trigger={
          <>
            <span className="auth-create-ico">
              <Icon name="sparkle" />
            </span>
            <span className="auth-create-txt">
              <strong>Créer un compte</strong>
              <span>Entreprise ou prestataire informatique</span>
            </span>
            <Icon name="chev-r" />
          </>
        }
      />
    </>
  )
}
