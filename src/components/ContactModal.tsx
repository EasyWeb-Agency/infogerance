'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { submitContact } from '@/lib/contact-actions'
import { CONTACT_SUBJECTS, validateContact, type ContactErrors, type ContactInput } from '@/lib/contact'
import { FounderAvatar } from './Founder'
import { Icon } from './Icons'

/**
 * Pop-up de contact en 3 étapes, montée une fois dans le layout du site.
 * S'ouvre sur tout lien `#contact` (ou `#contact-projet` pour présélectionner la demande de rappel).
 */

const STEPS = ['Sujet', 'Message', 'Coordonnées'] as const
type Step = 0 | 1 | 2

const empty = (): ContactInput => ({
  subject: '',
  firstName: '',
  lastName: '',
  company: '',
  email: '',
  phone: '',
  message: '',
  consent: false,
  sourcePage: '',
  website: '',
  startedAt: 0,
})

function Err({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null
  return (
    <p className="qerr" id={id} role="alert">
      {msg}
    </p>
  )
}

export function ContactModal() {
  const ref = useRef<HTMLDialogElement>(null)
  const [d, setD] = useState<ContactInput>(empty)
  const [step, setStep] = useState<Step>(0)
  const [errors, setErrors] = useState<ContactErrors>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  const open = useCallback((hash: string) => {
    const preset = hash.replace(/^#contact-?/, '')
    const known = CONTACT_SUBJECTS.some((s) => s.value === preset)
    setD({ ...empty(), subject: known ? preset : '', startedAt: Date.now(), sourcePage: location.pathname })
    setStep(known ? 1 : 0)
    setErrors({})
    setMessage('')
    setSent(false)
    ref.current?.showModal()
    document.body.classList.add('mm-lock')
  }, [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="#contact"]')
      if (!a) return
      e.preventDefault()
      open(a.getAttribute('href') ?? '')
    }
    document.addEventListener('click', onClick)
    // Arrivée par /contact (redirection) ou par un lien partagé avec #contact.
    if (location.hash.startsWith('#contact')) {
      open(location.hash)
      history.replaceState(null, '', location.pathname + location.search)
    }
    return () => document.removeEventListener('click', onClick)
  }, [open])

  const close = () => ref.current?.close()

  const set = <K extends keyof ContactInput>(k: K, v: ContactInput[K]) => {
    setD((cur) => ({ ...cur, [k]: v }))
    if (errors[k]) setErrors((cur) => ({ ...cur, [k]: undefined }))
  }
  const field = (k: keyof ContactInput) => ({
    id: `cm-${k}`,
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `cm-err-${k}` : undefined,
  })

  const subject = CONTACT_SUBJECTS.find((s) => s.value === d.subject)
  const isProject = d.subject === 'projet'

  const check = (s: Step, data = d) => {
    const e = validateContact(data, s)
    setErrors(e)
    const first = Object.keys(e)[0]
    if (first) document.getElementById(`cm-${first}`)?.focus()
    return !first
  }

  const goTo = (s: Step) => {
    setStep(s)
    setErrors({})
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('.cm-body input:not([type=radio]), .cm-body textarea')?.focus())
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (step < 2) {
      if (check(step)) goTo((step + 1) as Step)
      return
    }
    if (!check(2)) return
    setPending(true)
    setMessage('')
    const res = await submitContact(d)
    setPending(false)
    if (res.ok) {
      try {
        sessionStorage.setItem('qi-lead-sent', '1')
      } catch {}
      return setSent(true)
    }
    if (res.errors) {
      setErrors(res.errors)
      if (res.errors.subject) setStep(0)
      else if (res.errors.message) setStep(1)
    }
    if (res.message) setMessage(res.message)
  }

  return (
    <dialog
      ref={ref}
      className="cm"
      aria-labelledby="cm-title"
      onClose={() => document.body.classList.remove('mm-lock')}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="cm-panel">
        <div className="cm-head">
          <FounderAvatar size={44} />
          <div className="cm-head-txt">
            <p className="cm-eyebrow">{sent ? 'Contact' : `Étape ${step + 1} sur 3 · ${STEPS[step]}`}</p>
            <h2 id="cm-title">{sent ? 'Message reçu' : 'Contacter Quel Infogérant'}</h2>
          </div>
          <button type="button" className="cm-close" onClick={close} aria-label="Fermer">
            <Icon name="x" />
          </button>
        </div>
        {!sent && (
          <div className="cm-progress" aria-hidden="true">
            <span style={{ width: `${((step + 1) / 3) * 100}%` }} />
          </div>
        )}

        {sent ? (
          <div className="cm-done" role="status">
            <span className="cm-done-ico">
              <Icon name="check" />
            </span>
            <p>
              {isProject
                ? 'Un conseiller Quel Infogérant vous rappelle au numéro indiqué pour parler de votre projet.'
                : 'L’équipe Quel Infogérant vous répond par e-mail.'}
            </p>
            <button type="button" className="btn btn-secondary" onClick={close}>
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <div className="qhp" aria-hidden="true">
              <label>
                Site web
                <input tabIndex={-1} autoComplete="off" value={d.website} onChange={(e) => set('website', e.target.value)} />
              </label>
            </div>

            <div className="cm-body">
              {step === 0 && (
                <fieldset className="qfield">
                  <legend>Votre demande concerne</legend>
                  <div className="cm-subjects">
                    {CONTACT_SUBJECTS.map((s, i) => (
                      <label key={s.value} className="cm-subject">
                        <input
                          type="radio"
                          name="cm-subject"
                          id={i === 0 ? 'cm-subject' : undefined}
                          value={s.value}
                          checked={d.subject === s.value}
                          onChange={() => {
                            const next = { ...d, subject: s.value }
                            setD(next)
                            goTo(1)
                          }}
                        />
                        <span>
                          <Icon name={s.icon} />
                          <span>
                            <strong>{s.label}</strong>
                            <small>{s.hint}</small>
                          </span>
                          <Icon name="arrow" />
                        </span>
                      </label>
                    ))}
                  </div>
                  <Err id="cm-err-subject" msg={errors.subject} />
                </fieldset>
              )}

              {step === 1 && (
                <>
                  <p className="cm-recap">
                    <Icon name={subject?.icon ?? 'mail'} /> {subject?.label}
                  </p>
                  {d.subject === 'entreprise' && (
                    <p className="notice notice-info">
                      Pour créer ou revendiquer la fiche de votre entreprise, passez directement par{' '}
                      <Link className="link" href="/referencer-mon-entreprise" onClick={close}>
                        Référencer mon entreprise
                      </Link>
                      .
                    </p>
                  )}
                  {isProject && (
                    <p className="notice notice-info">
                      Projet déjà défini ? La{' '}
                      <Link className="link" href="/devis" onClick={close}>
                        demande de devis
                      </Link>{' '}
                      le transmet à 3 prestataires au plus.
                    </p>
                  )}
                  <div className="qinput">
                    <label htmlFor="cm-message">
                      {isProject ? 'Votre projet en quelques mots' : 'Votre message'}{' '}
                      {isProject && <span className="qopt-hint">facultatif</span>}
                    </label>
                    <textarea
                      {...field('message')}
                      rows={6}
                      maxLength={3000}
                      value={d.message}
                      onChange={(e) => set('message', e.target.value)}
                      placeholder={
                        isProject
                          ? 'Votre besoin, le nombre de postes, votre ville.'
                          : d.subject === 'fiche'
                            ? 'La fiche concernée (lien ou nom), l’information erronée et la bonne valeur, avec sa source si possible.'
                            : ''
                      }
                    />
                    <Err id="cm-err-message" msg={errors.message} />
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="qrow qrow-2">
                    <div className="qinput">
                      <label htmlFor="cm-firstName">Prénom</label>
                      <input {...field('firstName')} autoComplete="given-name" value={d.firstName} onChange={(e) => set('firstName', e.target.value)} />
                      <Err id="cm-err-firstName" msg={errors.firstName} />
                    </div>
                    <div className="qinput">
                      <label htmlFor="cm-lastName">Nom</label>
                      <input {...field('lastName')} autoComplete="family-name" value={d.lastName} onChange={(e) => set('lastName', e.target.value)} />
                      <Err id="cm-err-lastName" msg={errors.lastName} />
                    </div>
                  </div>
                  <div className="qinput">
                    <label htmlFor="cm-email">E-mail</label>
                    <input {...field('email')} type="email" autoComplete="email" value={d.email} onChange={(e) => set('email', e.target.value)} />
                    <Err id="cm-err-email" msg={errors.email} />
                  </div>
                  <div className="qrow qrow-2">
                    <div className="qinput">
                      <label htmlFor="cm-phone">
                        Téléphone {!isProject && <span className="qopt-hint">facultatif</span>}
                      </label>
                      <input {...field('phone')} type="tel" autoComplete="tel" value={d.phone} onChange={(e) => set('phone', e.target.value)} />
                      <Err id="cm-err-phone" msg={errors.phone} />
                    </div>
                    <div className="qinput">
                      <label htmlFor="cm-company">
                        Entreprise <span className="qopt-hint">facultatif</span>
                      </label>
                      <input {...field('company')} autoComplete="organization" value={d.company} onChange={(e) => set('company', e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="qconsent">
                      <input type="checkbox" {...field('consent')} checked={d.consent} onChange={(e) => set('consent', e.target.checked)} />
                      <span>
                        J’accepte que Quel Infogérant utilise ces informations pour répondre à ma demande. Voir la{' '}
                        <Link href="/confidentialite" target="_blank">
                          politique de confidentialité
                        </Link>
                        .
                      </span>
                    </label>
                    <Err id="cm-err-consent" msg={errors.consent} />
                  </div>
                  {message && (
                    <p className="notice notice-err" role="alert">
                      {message}
                    </p>
                  )}
                </>
              )}
            </div>

            {step > 0 && (
              <div className="cm-foot">
                <button type="button" className="btn btn-secondary" onClick={() => goTo((step - 1) as Step)}>
                  Retour
                </button>
                <button className="btn btn-primary" disabled={pending}>
                  {step === 1 ? (
                    <>
                      Continuer <Icon name="arrow" />
                    </>
                  ) : pending ? (
                    'Envoi…'
                  ) : isProject ? (
                    'Être rappelé'
                  ) : (
                    'Envoyer'
                  )}
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </dialog>
  )
}
