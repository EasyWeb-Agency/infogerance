'use client'

import { useActionState } from 'react'
import { changePassword, requestOffer, saveAccount } from '@/app/(compte)/actions'
import { keepValues, Notice, PasswordInput } from './AuthForms'

export function OfferForm() {
  const [state, action, pending] = useActionState(requestOffer, null)
  if (state?.ok) return <Notice state={state} />
  return (
    <form action={action} className="qbody" noValidate>
      <fieldset className="qfield">
        <legend>Ce qui vous intéresse</legend>
        <div className="qoptions">
          {['Achat de demandes', 'Position sponsorisée', 'Les deux', 'Je ne sais pas encore'].map((o, i) => (
            <label key={o} className="qopt">
              <input type="radio" name="offer" value={o} defaultChecked={i === 3} />
              <span>{o}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="qinput">
        <label htmlFor="message">
          Précisions <span className="qopt-hint">facultatif</span>
        </label>
        <textarea id="message" name="message" rows={4} placeholder="Catégories et régions visées, questions…" />
      </div>
      <Notice state={state} />
      <div>
        <button className="btn btn-primary" disabled={pending}>
          {pending ? 'Envoi…' : 'Être recontacté'}
        </button>
      </div>
    </form>
  )
}

export function AccountForm({ name, jobTitle, phone, email, mailDigest = true }: { name: string; jobTitle: string; phone: string; email: string; mailDigest?: boolean }) {
  const [state, action, pending] = useActionState(saveAccount, null)
  return (
    <form onSubmit={keepValues(action)} className="qbody" noValidate>
      <div className="qrow qrow-2">
        <div className="qinput">
          <label htmlFor="name">Nom complet</label>
          <input id="name" name="name" autoComplete="name" defaultValue={name} />
        </div>
        <div className="qinput">
          <label htmlFor="jobTitle">Fonction</label>
          <input id="jobTitle" name="jobTitle" defaultValue={jobTitle} />
        </div>
      </div>
      <div className="qrow qrow-2">
        <div className="qinput">
          <label htmlFor="phone">Téléphone</label>
          <input id="phone" name="phone" type="tel" defaultValue={phone} />
        </div>
        <div className="qinput">
          <label htmlFor="email">E-mail de connexion</label>
          <input id="email" value={email} disabled />
          <p className="qhelp">Pour changer d’adresse, écrivez à l’équipe Quel Infogérant.</p>
        </div>
      </div>
      <label className="qconsent">
        <input type="checkbox" name="mailDigest" defaultChecked={mailDigest} />
        <span>Recevoir le récapitulatif quotidien des demandes à acheter et l’alerte de solde bas. Les e-mails des demandes qui vous sont attribuées partent toujours.</span>
      </label>
      <Notice state={state} />
      <div>
        <button className="btn btn-primary" disabled={pending}>
          {pending ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null)
  return (
    <form action={action} className="qbody" noValidate>
      <div className="qrow qrow-2">
        <PasswordInput name="current" label="Mot de passe actuel" autoComplete="current-password" />
        <PasswordInput name="next" label="Nouveau mot de passe" autoComplete="new-password" hint="10 caractères minimum." />
      </div>
      <Notice state={state} />
      <div>
        <button className="btn btn-secondary" disabled={pending}>
          {pending ? 'Modification…' : 'Changer le mot de passe'}
        </button>
      </div>
    </form>
  )
}
