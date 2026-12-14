'use client'
import { useActionState } from 'react'
import { subscribeNewsletter, type SubscribeState } from '@/lib/newsletter-actions'
import { Icon } from './Icons'

export function NewsletterForm({ source = 'pied de page' }: { source?: string }) {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribeNewsletter, {})
  if (state.ok) return <div className="ok">Merci. Un e-mail de confirmation vient de partir : cliquez sur le lien pour valider votre inscription.</div>
  return (
    <>
      <form id="nl" action={action}>
        <label htmlFor="nl-email" className="sr-only">Adresse e-mail</label>
        <input id="nl-email" name="email" type="email" required placeholder="Votre adresse e-mail" autoComplete="email" />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
        <input type="hidden" name="source" value={source} />
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? 'Envoi…' : 'S’abonner'} <Icon name="arrow" />
        </button>
      </form>
      {state.error && <div className="ok" role="alert">{state.error}</div>}
      <p className="nl-legal">Désinscription en un clic dans chaque envoi. <a href="/confidentialite">Confidentialité</a></p>
    </>
  )
}
