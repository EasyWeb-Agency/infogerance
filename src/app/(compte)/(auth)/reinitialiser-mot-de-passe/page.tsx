import type { Metadata } from 'next'
import Link from 'next/link'
import { ResetForm } from '@/components/AuthForms'

export const metadata: Metadata = { title: 'Nouveau mot de passe' }

type Props = { searchParams: Promise<{ token?: string }> }

export default async function ResetPage({ searchParams }: Props) {
  const { token } = await searchParams
  return (
    <>
      <h1>Choisir un nouveau mot de passe</h1>
      {token ? (
        <>
          <p className="auth-lead">Il sera valable immédiatement ; vous serez connecté dans la foulée.</p>
          <ResetForm token={token} />
        </>
      ) : (
        <>
          <p className="auth-lead">Ce lien est incomplet. Ouvrez celui reçu par e-mail, ou demandez-en un nouveau.</p>
          <Link className="btn btn-primary btn-block" href="/mot-de-passe-oublie">
            Demander un nouveau lien
          </Link>
        </>
      )}
    </>
  )
}
