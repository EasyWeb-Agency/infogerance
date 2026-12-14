import type { Metadata } from 'next'
import Link from 'next/link'
import { confirmNewsletter } from '@/lib/newsletter-actions'

export const metadata: Metadata = { title: 'Newsletter', robots: { index: false, follow: false } }

type Props = { searchParams: Promise<{ t?: string; etat?: string }> }

/** Lien de l'e-mail de confirmation : l'inscription est validée par un clic sur le bouton (pas à la simple ouverture du lien). */
export default async function ConfirmPage({ searchParams }: Props) {
  const { t, etat } = await searchParams
  return (
    <section className="sec">
      <div className="wrap" style={{ maxWidth: 640 }}>
        {etat === 'ok' ? (
          <>
            <h1>Inscription confirmée</h1>
            <p className="lead">Merci. Vous recevrez nos nouveaux guides, comparatifs et salons. Chaque envoi contient un lien pour vous désinscrire.</p>
            <p>
              <Link className="btn btn-secondary" href="/ressources">
                Lire nos guides
              </Link>
            </p>
          </>
        ) : etat === 'invalide' ? (
          <>
            <h1>Lien expiré ou incomplet</h1>
            <p className="lead">Inscrivez-vous de nouveau depuis le bas de n’importe quelle page du site.</p>
          </>
        ) : (
          <>
            <h1>Confirmez votre inscription</h1>
            <p className="lead">Un clic pour recevoir la newsletter de Quel Infogérant : guides sur l’infogérance, la maintenance et la cybersécurité.</p>
            <form action={confirmNewsletter}>
              <input type="hidden" name="t" value={t ?? ''} />
              <button className="btn btn-primary">Confirmer mon inscription</button>
            </form>
          </>
        )}
      </div>
    </section>
  )
}
