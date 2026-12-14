import type { Metadata } from 'next'
import { logout } from '@/app/(compte)/actions'
import { AccountForm, PasswordForm } from '@/components/EspaceForms'
import { Icon } from '@/components/Icons'
import { requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Mon compte' }

export default async function AccountPage() {
  const user = await requireUser('/espace/compte')
  return (
    <div className="esp-page">
      <header className="esp-head">
        <h1>Mon compte</h1>
        <p>Vos informations de connexion et de contact. Elles ne s’affichent pas sur la fiche publique.</p>
      </header>
      <section className="esp-card esp-form-sec">
        <div className="esp-form-head">
          <h2>Vos informations</h2>
        </div>
        <AccountForm name={user.name ?? ''} jobTitle={user.jobTitle ?? ''} phone={user.phone ?? ''} email={user.email} mailDigest={user.mailDigest !== false} />
      </section>
      <section className="esp-card esp-form-sec">
        <div className="esp-form-head">
          <h2>Mot de passe</h2>
        </div>
        <PasswordForm />
      </section>
      <form action={logout}>
        <button className="btn btn-secondary">
          <Icon name="logout" /> Se déconnecter
        </button>
      </form>
    </div>
  )
}
