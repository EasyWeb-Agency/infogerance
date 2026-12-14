'use client'

import Link from 'next/link'
import { startTransition, useActionState, useState } from 'react'
import { forgotPassword, login, requestLoginCode, resetPassword, verifyLoginCode, type CodeState, type FormState } from '@/app/(compte)/actions'
import { Icon } from './Icons'

export function Notice({ state }: { state: FormState }) {
  if (!state) return null
  if (state.error)
    return (
      <p className="notice notice-err" role="alert">
        {state.error}
      </p>
    )
  if (state.ok)
    return (
      <p className="notice notice-ok" role="status">
        <Icon name="check" /> {state.ok}
      </p>
    )
  return null
}

export function PasswordInput({
  name,
  label,
  autoComplete,
  hint,
  aside,
}: {
  name: string
  label: string
  autoComplete: string
  hint?: string
  /** Lien affiché à droite du libellé (ex. « Mot de passe oublié ? »). */
  aside?: React.ReactNode
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="qinput">
      <div className="pwd-head">
        <label htmlFor={name}>{label}</label>
        {aside}
      </div>
      <div className="pwd">
        <input id={name} name={name} type={show ? 'text' : 'password'} autoComplete={autoComplete} required />
        <button
          type="button"
          className="pwd-toggle"
          onClick={() => setShow((v) => !v)}
          aria-pressed={show}
          aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        >
          <Icon name={show ? 'eye-off' : 'eye'} />
        </button>
      </div>
      {hint && <p className="qhelp">{hint}</p>}
    </div>
  )
}

export function LoginForm({ next, email = '' }: { next: string; email?: string }) {
  const [state, action, pending] = useActionState(login, null)
  // Champ contrôlé : React vide le formulaire après l'action, l'e-mail doit rester en cas d'erreur.
  const [value, setValue] = useState(email)
  return (
    <form action={action} className="auth-form" noValidate>
      <input type="hidden" name="suite" value={next} />
      <div className="qinput">
        <label htmlFor="email">E-mail professionnel</label>
        <input id="email" name="email" type="email" autoComplete="email" value={value} onChange={(e) => setValue(e.target.value)} required autoFocus />
      </div>
      <PasswordInput
        name="password"
        label="Mot de passe"
        autoComplete="current-password"
        aside={
          <Link className="pwd-forgot" href="/mot-de-passe-oublie">
            Mot de passe oublié ?
          </Link>
        }
      />
      <Notice state={state} />
      <button className="btn btn-dark btn-block auth-submit" disabled={pending}>
        {pending ? 'Connexion…' : 'Se connecter'}
      </button>
    </form>
  )
}

/** Connexion par code : 1) adresse e-mail, 2) code à 6 chiffres reçu par e-mail. */
export function CodeLoginForm({ next }: { next: string }) {
  const [sent, request, sending] = useActionState(requestLoginCode, null)
  const [checked, verify, verifying] = useActionState(verifyLoginCode, null)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const state: CodeState = checked ?? sent
  if (state?.step !== 'code')
    return (
      <form action={request} className="auth-form" noValidate>
        <div className="qinput">
          <label htmlFor="email">E-mail professionnel</label>
          <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </div>
        {state?.error && (
          <p className="notice notice-err" role="alert">
            {state.error}
          </p>
        )}
        <button className="btn btn-dark btn-block auth-submit" disabled={sending}>
          {sending ? 'Envoi…' : 'Recevoir le code'}
        </button>
      </form>
    )
  return (
    <form action={verify} className="auth-form" noValidate>
      <input type="hidden" name="email" value={state.email} />
      <input type="hidden" name="suite" value={next} />
      {sent?.info && (
        <p className="notice notice-ok" role="status">
          <Icon name="mail" /> {sent.info}
        </p>
      )}
      <div className="qinput">
        <label htmlFor="code">Code à 6 chiffres</label>
        <input
          id="code"
          name="code"
          className="code-input"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="••••••"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          required
          autoFocus
        />
      </div>
      {checked?.error && (
        <p className="notice notice-err" role="alert">
          {checked.error}
        </p>
      )}
      <button className="btn btn-dark btn-block auth-submit" disabled={verifying}>
        {verifying ? 'Vérification…' : 'Se connecter'}
      </button>
    </form>
  )
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPassword, null)
  if (state?.ok) return <Notice state={state} />
  return (
    <form action={action} className="auth-form" noValidate>
      <div className="qinput">
        <label htmlFor="email">E-mail du compte</label>
        <input id="email" name="email" type="email" autoComplete="email" required autoFocus />
      </div>
      <Notice state={state} />
      <button className="btn btn-primary btn-block" disabled={pending}>
        {pending ? 'Envoi…' : 'Recevoir le lien'}
      </button>
    </form>
  )
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, null)
  return (
    <form action={action} className="auth-form" noValidate>
      <input type="hidden" name="token" value={token} />
      <PasswordInput name="password" label="Nouveau mot de passe" autoComplete="new-password" hint="10 caractères minimum." />
      <PasswordInput name="confirm" label="Confirmez le mot de passe" autoComplete="new-password" />
      <Notice state={state} />
      <button className="btn btn-primary btn-block" disabled={pending}>
        {pending ? 'Enregistrement…' : 'Enregistrer et me connecter'}
      </button>
    </form>
  )
}

/**
 * Envoi sans remise à zéro : `<form action>` vide les champs après l'action (React 19),
 * ce qui ferait disparaître une saisie qu'on vient d'enregistrer.
 */
export const keepValues = (dispatch: (fd: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  const fd = new FormData(e.currentTarget)
  startTransition(() => dispatch(fd))
}
