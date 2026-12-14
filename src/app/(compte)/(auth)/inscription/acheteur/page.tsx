import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BuyerSignupForm } from '@/components/BuyerSignupForm'
import { BuyerGoogleButton } from '@/components/BuyerGoogleButton'
import { googleReady } from '@/lib/passwordless'
import { getSessionUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Créer un compte acheteur' }

export default async function BuyerSignupPage() {
  if (await getSessionUser()) redirect('/espace')
  return (
    <>
      <h1>Créer un compte acheteur</h1>
      <p className="auth-lead">
        Gratuit. Suivez vos demandes de devis, retrouvez les prestataires qui les reçoivent et donnez votre avis. Déjà un compte ?{' '}
        <Link href="/connexion">Connectez-vous</Link>.
      </p>
      {googleReady() && (
        <>
          <div className="auth-alt">
            <BuyerGoogleButton />
          </div>
          <p className="auth-or">
            <span>ou avec votre e-mail</span>
          </p>
        </>
      )}
      <BuyerSignupForm />
      <p className="auth-aside-link">
        Vous êtes un prestataire ou une marque ? <Link href="/inscription/entreprise">Référencez votre entreprise</Link>.
      </p>
    </>
  )
}
