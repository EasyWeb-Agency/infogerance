import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CodeLoginForm } from '@/components/AuthForms'
import { emailReady } from '@/lib/passwordless'
import { getSessionUser, isStaffUser, safeNext } from '@/lib/session'

export const metadata: Metadata = { title: 'Connexion par code', robots: { index: false } }

type Props = { searchParams: Promise<{ suite?: string }> }

export default async function CodeLoginPage({ searchParams }: Props) {
  const sp = await searchParams
  const user = await getSessionUser()
  if (user) redirect(isStaffUser(user) ? '/admin' : safeNext(sp.suite))
  if (!emailReady()) redirect('/connexion')
  return (
    <>
      <h1>Connexion par code</h1>
      <p className="auth-lead">Recevez un code à 6 chiffres par e-mail : pas besoin de mot de passe.</p>
      <CodeLoginForm next={safeNext(sp.suite)} />
      <p className="auth-aside-link auth-back">
        <Link href="/connexion">← Se connecter avec un mot de passe</Link>
      </p>
    </>
  )
}
