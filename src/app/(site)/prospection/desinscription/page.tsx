import type { Metadata } from 'next'
import Link from 'next/link'
import { optOutProspect } from '@/lib/prospection-actions'

export const metadata: Metadata = { title: 'Ne plus recevoir nos e-mails', robots: { index: false, follow: false } }

type Props = { searchParams: Promise<{ t?: string; etat?: string }> }

export default async function ProspectOptOutPage({ searchParams }: Props) {
  const { t, etat } = await searchParams
  return (
    <section className="sec">
      <div className="wrap" style={{ maxWidth: 640 }}>
        {etat === 'ok' ? (
          <>
            <h1>C’est noté</h1>
            <p className="lead">Vous ne recevrez plus d’e-mails de Quel Infogérant à propos de votre fiche ou du référencement de votre entreprise.</p>
            <p>
              <Link className="btn btn-secondary" href="/">
                Retour à l’accueil
              </Link>
            </p>
          </>
        ) : etat === 'invalide' ? (
          <>
            <h1>Lien expiré ou incomplet</h1>
            <p className="lead">Répondez simplement à notre e-mail en demandant à ne plus être contacté : nous le ferons à la main.</p>
          </>
        ) : (
          <>
            <h1>Ne plus recevoir nos e-mails</h1>
            <p className="lead">Quel Infogérant ne vous écrira plus au sujet de votre fiche ou du référencement de votre entreprise.</p>
            <form action={optOutProspect}>
              <input type="hidden" name="t" value={t ?? ''} />
              <button className="btn btn-primary">Ne plus être contacté</button>
            </form>
          </>
        )}
      </div>
    </section>
  )
}
