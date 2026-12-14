import type { Metadata } from 'next'
import Link from 'next/link'
import { unsubscribeNewsletter } from '@/lib/newsletter-actions'

export const metadata: Metadata = { title: 'Désinscription', robots: { index: false, follow: false } }

type Props = { searchParams: Promise<{ t?: string; etat?: string }> }

export default async function UnsubscribePage({ searchParams }: Props) {
  const { t, etat } = await searchParams
  return (
    <section className="sec">
      <div className="wrap" style={{ maxWidth: 640 }}>
        {etat === 'ok' ? (
          <>
            <h1>Vous êtes désinscrit</h1>
            <p className="lead">Vous ne recevrez plus la newsletter de Quel Infogérant.</p>
            <p>
              <Link className="btn btn-secondary" href="/">
                Retour à l’accueil
              </Link>
            </p>
          </>
        ) : etat === 'invalide' ? (
          <>
            <h1>Lien expiré ou incomplet</h1>
            <p className="lead">Répondez simplement à la newsletter en demandant votre désinscription : nous la ferons à la main.</p>
          </>
        ) : (
          <>
            <h1>Se désinscrire de la newsletter</h1>
            <p className="lead">Vous ne recevrez plus nos envois. Les e-mails liés à vos demandes de devis ne sont pas concernés.</p>
            <form action={unsubscribeNewsletter}>
              <input type="hidden" name="t" value={t ?? ''} />
              <button className="btn btn-primary">Me désinscrire</button>
            </form>
          </>
        )}
      </div>
    </section>
  )
}
