import type { Metadata } from 'next'
import Link from 'next/link'
import { ForgotForm } from '@/components/AuthForms'

export const metadata: Metadata = { title: 'Mot de passe oublié' }

export default function ForgotPage() {
  return (
    <>
      <h1>Mot de passe oublié</h1>
      <p className="auth-lead">Indiquez l’e-mail de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe.</p>
      <ForgotForm />
      <p className="auth-aside-link auth-back">
        <Link href="/connexion">← Retour à la connexion</Link>
      </p>
    </>
  )
}
