import type { Metadata } from 'next'
import Link from 'next/link'
import { answerFollowUp } from './actions'

export const metadata: Metadata = { title: 'Suivi de votre demande', robots: { index: false, follow: false } }

type Props = { searchParams: Promise<{ t?: string; r?: string; etat?: string }> }

/** Lien de la relance J+7 : l'acheteur confirme d'un clic (pas d'enregistrement à la simple ouverture du lien). */
export default async function FollowUpPage({ searchParams }: Props) {
  const { t, r, etat } = await searchParams
  const done =
    etat === 'oui'
      ? { title: 'Merci, c’est noté', text: 'Bonne suite avec les prestataires. Dans quelques semaines, nous vous demanderons votre avis sur eux.' }
      : etat === 'non'
        ? { title: 'Merci, nous relançons les prestataires', text: 'Un conseiller Quel Infogérant reprend votre demande et revient vers vous rapidement.' }
        : etat === 'invalide'
          ? { title: 'Lien expiré ou incomplet', text: 'Répondez directement à notre e-mail : nous traiterons votre réponse.' }
          : null
  return (
    <section className="sec">
      <div className="wrap" style={{ maxWidth: 640 }}>
        {done ? (
          <>
            <h1>{done.title}</h1>
            <p className="lead">{done.text}</p>
            <p>
              <Link className="btn btn-secondary" href="/">
                Retour à l’accueil
              </Link>
            </p>
          </>
        ) : (
          <>
            <h1>Avez-vous été contacté ?</h1>
            <p className="lead">Confirmez votre réponse : les prestataires à qui nous avons transmis votre projet vous ont-ils contacté ?</p>
            <form action={answerFollowUp} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input type="hidden" name="t" value={t ?? ''} />
              <button className={`btn ${r === 'non' ? 'btn-secondary' : 'btn-primary'}`} name="r" value="oui">
                Oui, j’ai été contacté
              </button>
              <button className={`btn ${r === 'non' ? 'btn-primary' : 'btn-secondary'}`} name="r" value="non">
                Non, pas encore
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  )
}
