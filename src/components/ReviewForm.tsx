'use client'

import { useState } from 'react'
import { submitReview, type ReviewErrors } from '@/lib/review-actions'
import { Icon } from './Icons'

/** Formulaire public d'avis sur un prestataire. L'avis est relu par l'équipe avant publication. */
export function ReviewForm({ providerId, providerName }: { providerId: number; providerName: string }) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [errors, setErrors] = useState<ReviewErrors>({})
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)
  const [startedAt] = useState(() => Date.now())

  if (sent)
    return (
      <p className="rv-sent" role="status">
        <Icon name="check" /> Merci. Votre avis sera publié après relecture par l’équipe Quel Infogérant.
      </p>
    )
  if (!open)
    return (
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>
        Donner mon avis
      </button>
    )

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setPending(true)
    const res = await submitReview({
      provider: providerId,
      rating,
      title: String(f.get('title') ?? ''),
      body: String(f.get('body') ?? ''),
      authorName: String(f.get('authorName') ?? ''),
      authorCompany: String(f.get('authorCompany') ?? ''),
      authorEmail: String(f.get('authorEmail') ?? ''),
      consent: f.get('consent') === 'on',
      website: String(f.get('website') ?? ''),
      startedAt,
    })
    setPending(false)
    if (res.ok) setSent(true)
    else {
      setErrors(res.errors ?? {})
      setMessage(res.message ?? '')
    }
  }

  const err = (k: keyof ReviewErrors) =>
    errors[k] ? (
      <p className="qerr" role="alert">
        {errors[k]}
      </p>
    ) : null

  return (
    <form className="rv-form qbody" onSubmit={onSubmit} noValidate>
      <fieldset className="qfield">
        <legend>Votre note pour {providerName}</legend>
        <div className="rv-stars-input" role="radiogroup" aria-label="Note sur 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} sur 5`}
              className={n <= rating ? 'on' : ''}
              onClick={() => setRating(n)}
            >
              <Icon name="star" />
            </button>
          ))}
        </div>
        {err('rating')}
      </fieldset>
      <div className="qinput">
        <label htmlFor="rv-title">Titre</label>
        <input id="rv-title" name="title" maxLength={120} placeholder="Ex. Intégration d’un cobot de palettisation" />
        {err('title')}
      </div>
      <div className="qinput">
        <label htmlFor="rv-body">Votre expérience</label>
        <textarea id="rv-body" name="body" rows={5} maxLength={3000} placeholder="Le projet, l’accompagnement, le respect des délais, le suivi après l’installation…" />
        {err('body')}
      </div>
      <div className="qrow qrow-2">
        <div className="qinput">
          <label htmlFor="rv-name">Nom</label>
          <input id="rv-name" name="authorName" autoComplete="name" />
          {err('authorName')}
        </div>
        <div className="qinput">
          <label htmlFor="rv-company">
            Entreprise <span className="qopt-hint">facultatif</span>
          </label>
          <input id="rv-company" name="authorCompany" autoComplete="organization" />
        </div>
      </div>
      <div className="qinput">
        <label htmlFor="rv-email">
          E-mail professionnel <span className="qopt-hint">non publié, pour vérifier l’avis</span>
        </label>
        <input id="rv-email" name="authorEmail" type="email" autoComplete="email" />
        {err('authorEmail')}
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <label className="qconsent">
        <input type="checkbox" name="consent" />
        <span>Je certifie avoir travaillé avec cette entreprise et j’accepte que mon nom, mon entreprise et mon avis soient publiés.</span>
      </label>
      {err('consent')}
      {message && (
        <p className="qerr" role="alert">
          {message}
        </p>
      )}
      <div>
        <button className="btn btn-primary" disabled={pending}>
          {pending ? 'Envoi…' : 'Envoyer mon avis'}
        </button>
      </div>
    </form>
  )
}

export function Stars({ value, label }: { value: number; label?: string }) {
  const full = Math.round(value)
  return (
    <span className="rv-stars" role="img" aria-label={label ?? `${value.toFixed(1).replace('.', ',')} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} className={`i${n <= full ? ' on' : ''}`} aria-hidden="true">
          <use href="#i-star" />
        </svg>
      ))}
    </span>
  )
}
