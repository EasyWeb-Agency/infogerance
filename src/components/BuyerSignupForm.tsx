'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signupBuyer, type BuyerSignupErrors } from '@/app/(compte)/actions'
import { PasswordInput } from './AuthForms'

const PREFILL_KEY = 'qi-buyer-prefill'
type Prefill = Partial<Record<'firstName' | 'lastName' | 'company' | 'jobTitle' | 'email' | 'phone' | 'leadToken', string>>

/** Inscription acheteur : coordonnées reprises de la demande de devis si elle vient d'être envoyée dans ce navigateur. */
export function BuyerSignupForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter()
  const [v, setV] = useState<Prefill>({})
  const [errors, setErrors] = useState<BuyerSignupErrors>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [startedAt] = useState(() => Date.now())

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PREFILL_KEY)
      // Lien « Suivre ma demande » de l'e-mail de confirmation : jeton signé de la demande dans l'adresse.
      const suivi = new URLSearchParams(location.search).get('suivi')
      const prefill = raw ? (JSON.parse(raw) as Prefill) : {}
      if (raw || suivi) setV({ ...prefill, ...(suivi && !prefill.leadToken ? { leadToken: suivi } : {}) })
    } catch {}
  }, [])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const get = (k: string) => String(f.get(k) ?? '')
    if (get('password') !== get('passwordConfirm')) {
      setErrors({ password: 'Les deux mots de passe ne correspondent pas.' })
      return
    }
    setPending(true)
    const res = await signupBuyer({
      firstName: get('firstName'),
      lastName: get('lastName'),
      company: get('company'),
      jobTitle: get('jobTitle'),
      email: get('email'),
      phone: get('phone'),
      password: get('password'),
      consent: f.get('consent') === 'on',
      leadToken: v.leadToken,
      website2: get('website2'),
      startedAt,
    })
    setPending(false)
    if (res.ok) {
      try {
        sessionStorage.removeItem(PREFILL_KEY)
      } catch {}
      router.push('/espace?bienvenue=1')
      router.refresh()
      return
    }
    setErrors(res.errors)
    setMessage(res.message ?? '')
  }

  const err = (k: keyof BuyerSignupErrors) =>
    errors[k] ? (
      <p className="qerr" role="alert">
        {errors[k]}
      </p>
    ) : null

  return (
    <form className="qbody" onSubmit={onSubmit} noValidate>
      {v.leadToken && <p className="notice notice-ok">Votre demande de devis sera ajoutée à votre compte.</p>}
      <div className="qrow qrow-2">
        <div className="qinput">
          <label htmlFor="firstName">Prénom</label>
          <input id="firstName" name="firstName" autoComplete="given-name" defaultValue={v.firstName} key={`fn${v.firstName}`} />
          {err('firstName')}
        </div>
        <div className="qinput">
          <label htmlFor="lastName">Nom</label>
          <input id="lastName" name="lastName" autoComplete="family-name" defaultValue={v.lastName} key={`ln${v.lastName}`} />
          {err('lastName')}
        </div>
      </div>
      {!compact && (
        <div className="qrow qrow-2">
          <div className="qinput">
            <label htmlFor="company">
              Entreprise <span className="qopt-hint">facultatif</span>
            </label>
            <input id="company" name="company" autoComplete="organization" defaultValue={v.company} key={`co${v.company}`} />
          </div>
          <div className="qinput">
            <label htmlFor="jobTitle">
              Fonction <span className="qopt-hint">facultatif</span>
            </label>
            <input id="jobTitle" name="jobTitle" autoComplete="organization-title" defaultValue={v.jobTitle} key={`jt${v.jobTitle}`} />
          </div>
        </div>
      )}
      <div className={compact ? undefined : 'qrow qrow-2'}>
        <div className="qinput">
          <label htmlFor="email">E-mail professionnel</label>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="nom@entreprise.fr" defaultValue={v.email} key={`em${v.email}`} />
          {err('email')}
        </div>
        {!compact && (
          <div className="qinput">
            <label htmlFor="phone">
              Téléphone <span className="qopt-hint">facultatif</span>
            </label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} key={`ph${v.phone}`} />
            {err('phone')}
          </div>
        )}
      </div>
      <PasswordInput name="password" label="Mot de passe" autoComplete="new-password" hint="10 caractères minimum." />
      {err('password')}
      <PasswordInput name="passwordConfirm" label="Confirmer le mot de passe" autoComplete="new-password" />
      <input type="text" name="website2" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <label className="qconsent">
        <input type="checkbox" name="consent" />
        <span>
          J’accepte que Quel Infogérant conserve mes informations pour gérer mon compte et mes demandes (voir la{' '}
          <a href="/confidentialite" target="_blank">
            politique de confidentialité
          </a>
          ).
        </span>
      </label>
      {err('consent')}
      {message && (
        <p className="notice notice-err" role="alert">
          {message}
        </p>
      )}
      <button className="btn btn-dark btn-block auth-submit" disabled={pending}>
        {pending ? 'Création…' : 'Créer mon compte'}
      </button>
    </form>
  )
}
