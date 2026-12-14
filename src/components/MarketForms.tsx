'use client'

import { useActionState, useState } from 'react'
import { buyCreditsNowAction, buyLeadAction, replyToReviewAction } from '@/app/(compte)/billing-actions'

export function BuyLeadButton({ leadId, price, disabled, reason }: { leadId: number; price: number; disabled?: boolean; reason?: string }) {
  const [state, action, pending] = useActionState(buyLeadAction, null)
  if (state?.ok) return <p className="esp-ok" role="status">{state.ok}</p>
  return (
    <form action={action} className="mk-buy">
      <input type="hidden" name="lead" value={leadId} />
      <button className="btn btn-primary btn-sm" disabled={pending || disabled} title={disabled ? reason : undefined}>
        {pending ? 'Achat…' : `Acheter · ${price} crédit${price > 1 ? 's' : ''}`}
      </button>
      {disabled && reason && <span className="muted-s">{reason}</span>}
      {state?.error && (
        <p className="qerr" role="alert">
          {state.error}
        </p>
      )}
    </form>
  )
}

export function ReplyForm({ reviewId, draft }: { reviewId: number; draft?: string | null }) {
  const [state, action, pending] = useActionState(replyToReviewAction, null)
  return (
    <form action={action} className="qbody esp-reply">
      <input type="hidden" name="review" value={reviewId} />
      <div className="qinput">
        <label htmlFor={`reply-${reviewId}`}>Votre réponse publique</label>
        <textarea id={`reply-${reviewId}`} name="reply" rows={3} maxLength={1500} defaultValue={draft ?? ''} />
      </div>
      {state?.error && (
        <p className="qerr" role="alert">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="esp-ok" role="status">
          {state.ok}
        </p>
      )}
      <div>
        <button className="btn btn-secondary btn-sm" disabled={pending}>
          {pending ? 'Envoi…' : 'Envoyer ma réponse'}
        </button>
      </div>
    </form>
  )
}

/** Achat de crédits en un clic avec la carte enregistrée : un premier clic affiche le montant et la carte, le second paie. */
export function BuyCreditsNowButton({ pack, label, card, demande }: { pack: number; label: string; card: string; demande?: number | null }) {
  const [state, action, pending] = useActionState(buyCreditsNowAction, null)
  const [confirm, setConfirm] = useState(false)
  if (state?.ok) return <p className="esp-ok" role="status">{state.ok}</p>
  return (
    <form action={action} className="mk-now">
      <input type="hidden" name="pack" value={pack} />
      {demande && <input type="hidden" name="demande" value={demande} />}
      {confirm ? (
        <>
          <p className="muted-s">
            Payer {label} avec la carte {card} ?
          </p>
          <span className="mk-now-btns">
            <button className="btn btn-primary btn-sm" disabled={pending}>
              {pending ? 'Paiement…' : 'Confirmer le paiement'}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={() => setConfirm(false)}>
              Annuler
            </button>
          </span>
        </>
      ) : (
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setConfirm(true)}>
          Acheter
        </button>
      )}
      {state?.error && (
        <p className="qerr" role="alert">
          {state.error}
        </p>
      )}
    </form>
  )
}
