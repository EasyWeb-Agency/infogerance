import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/Icons'
import { getSessionUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Créer un compte' }

type Props = { searchParams: Promise<{ type?: string }> }

export default async function SignupPage({ searchParams }: Props) {
  if (await getSessionUser()) redirect('/espace')
  const { type } = await searchParams

  // Sans type : on demande d'abord qui vous êtes (acheteur ou entreprise), comme sur les grands comparateurs.
  if (!type) {
    return (
      <>
        <h1>Créer votre compte</h1>
        <p className="auth-lead">
          Choisissez votre type de compte. Déjà un compte ? <Link href="/connexion">Connectez-vous</Link>.
        </p>
        <div className="auth-choices">
          <Link className="auth-create" href="/inscription/acheteur">
            <span className="auth-create-ico is-accent">
              <Icon name="search" />
            </span>
            <span className="auth-create-txt">
              <strong>Je cherche un prestataire informatique</strong>
              <span>Décrivez votre projet, suivez vos demandes de devis et notez les prestataires. Gratuit.</span>
            </span>
            <Icon name="chev-r" />
          </Link>
          <Link className="auth-create" href="/inscription/entreprise">
            <span className="auth-create-ico">
              <Icon name="building" />
            </span>
            <span className="auth-create-txt">
              <strong>Je suis un prestataire ou une marque</strong>
              <span>Créez ou revendiquez la fiche de votre entreprise et recevez des demandes de projets. Gratuit.</span>
            </span>
            <Icon name="chev-r" />
          </Link>
        </div>
      </>
    )
  }

  // Anciennes adresses (?type=entreprise | prestataire | marque) : nouveau parcours d'inscription.
  redirect(`/inscription/entreprise${type === 'marque' || type === 'prestataire' ? `?type=${type}` : ''}`)
}
