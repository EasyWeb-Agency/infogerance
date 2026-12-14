'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { submitQuote } from '@/app/(tunnel)/devis/actions'
import {
  BUDGET,
  NEEDS,
  SITUATION,
  STEP_FIELDS,
  TIMELINE,
  WORKSTATIONS,
  labelOf,
  validateQuote,
  type QuoteErrors,
  type QuoteInput,
} from '@/lib/quote'
import { Icon } from './Icons'

export type QuoteAccount = { firstName: string; lastName: string; email: string; phone: string; company: string }
export type QuoteService = { value: string; label: string }

const DRAFT_KEY = 'qi-devis-brouillon'
const SENT_KEY = 'qi-lead-sent'
const STEP_NAMES = ['Votre besoin', 'Votre projet', 'Vos coordonnées']

function Err({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null
  return (
    <p className="qerr" id={id} role="alert">
      {msg}
    </p>
  )
}

/** Tuiles à choix unique (radio) ou multiple (cases à cocher), accessibles au clavier. */
function Tiles(props: {
  name: string
  legend: string
  options: readonly { value: string; label: string; sub?: string }[]
  value: string | string[]
  onChange: (v: string) => void
  multiple?: boolean
  cols?: number
  error?: string
}) {
  const selected = (v: string) => (Array.isArray(props.value) ? props.value.includes(v) : props.value === v)
  return (
    <fieldset className="qi-q" aria-describedby={props.error ? `${props.name}-err` : undefined}>
      <legend>{props.legend}</legend>
      <div className={props.multiple ? 'qi-checks' : 'qi-tiles'} style={props.cols ? ({ '--cols': props.cols } as React.CSSProperties) : undefined}>
        {props.options.map((o) => (
          <label key={o.value} className={selected(o.value) ? 'is-on' : ''}>
            <input
              type={props.multiple ? 'checkbox' : 'radio'}
              name={props.name}
              value={o.value}
              checked={selected(o.value)}
              onChange={() => props.onChange(o.value)}
            />
            {props.multiple && <span className="qi-box" aria-hidden="true" />}
            <span>
              {o.label}
              {o.sub ? <small>{o.sub}</small> : null}
            </span>
          </label>
        ))}
      </div>
      <Err id={`${props.name}-err`} msg={props.error} />
    </fieldset>
  )
}

export function QuoteFunnel({
  services,
  initial,
  account = null,
}: {
  services: QuoteService[]
  initial: { service?: string; postcode?: string; provider?: { slug: string; name: string } | null }
  account?: QuoteAccount | null
}) {
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<QuoteErrors>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [done, setDone] = useState<{ reference: string; token?: string; linked?: boolean } | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const [d, setD] = useState<QuoteInput>(() => ({
    service: initial.service || services[0]?.value || 'infogerance',
    otherService: '',
    postcode: initial.postcode || '',
    workstations: '',
    needs: [],
    situation: '',
    timeline: '',
    budget: '',
    description: '',
    firstName: account?.firstName ?? '',
    lastName: account?.lastName ?? '',
    company: account?.company ?? '',
    siren: '',
    email: account?.email ?? '',
    phone: account?.phone ?? '',
    consent: false,
    provider: initial.provider?.slug ?? '',
    sourcePage: '',
    website: '',
    startedAt: 0,
  }))

  // Brouillon : on reprend une demande commencée dans le même onglet.
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') as Partial<QuoteInput>
      setD((x) => ({
        ...x,
        ...draft,
        service: initial.service || draft.service || x.service,
        postcode: initial.postcode || draft.postcode || x.postcode,
        sourcePage: document.referrer || window.location.href,
        startedAt: Date.now(),
      }))
    } catch {
      setD((x) => ({ ...x, startedAt: Date.now() }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    try {
      const { consent: _c, website: _w, startedAt: _s, ...rest } = d
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(rest))
    } catch {}
  }, [d])

  const set = <K extends keyof QuoteInput>(k: K, v: QuoteInput[K]) => {
    setD((x) => ({ ...x, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const toggleNeed = (v: string) => set('needs', d.needs.includes(v) ? d.needs.filter((n) => n !== v) : [...d.needs, v])
  const scrollTop = () => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const next = () => {
    const e = validateQuote(d, step)
    if (account) for (const k of ['firstName', 'lastName', 'email'] as const) delete e[k]
    setErrors(e)
    if (Object.keys(e).length) return
    setStep((s) => s + 1)
    scrollTop()
  }

  const send = async () => {
    const e = validateQuote(d, 2)
    if (account) for (const k of ['firstName', 'lastName', 'email'] as const) delete e[k]
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    setMessage(null)
    const res = await submitQuote(d)
    setBusy(false)
    if (!res.ok) {
      if (res.errors) {
        setErrors(res.errors)
        const first = STEP_FIELDS.findIndex((f) => f.some((k) => res.errors?.[k]))
        if (first >= 0) setStep(first)
      }
      setMessage(res.message ?? 'Vérifiez les champs signalés.')
      return
    }
    try {
      sessionStorage.setItem(SENT_KEY, '1')
      sessionStorage.removeItem(DRAFT_KEY)
    } catch {}
    setDone({ reference: res.reference, token: res.token, linked: res.linked })
    scrollTop()
  }

  const serviceLabel = d.service === 'autre' ? d.otherService || 'Autre besoin' : labelOf(services, d.service)

  return (
    <div className="qi-funnel" ref={top}>
      <header className="qi-fhead">
        <Link className="logo" href="/" aria-label="Quel Infogérant, accueil">
          Quel Infogérant<span className="dot">.</span>
        </Link>
        <span>Gratuit · Sans engagement</span>
      </header>

      <div className="qi-fcard">
        {done ? (
          <div className="qi-done">
            <h1>Demande envoyée{d.firstName ? `, merci ${d.firstName}` : ''} !</h1>
            <p className="qi-muted">
              Référence {done.reference}. Un récapitulatif part à {d.email}.
            </p>
            <div className="qi-recap">
              <span className="qi-recap-ic" aria-hidden="true">
                <Icon name="check" />
              </span>
              <span>
                <b>
                  {serviceLabel} · {labelOf(WORKSTATIONS, d.workstations)} postes · {d.postcode}
                </b>
                <br />
                Démarrage : {labelOf(TIMELINE, d.timeline).toLowerCase()}
              </span>
            </div>
            <h2>La suite</h2>
            <ol className="qi-next">
              <li>
                <span>1</span>
                <div>
                  <b>Un conseiller vous appelle sous 24 h ouvrées</b>
                  <p>Il valide votre besoin en 5 minutes.</p>
                </div>
              </li>
              <li>
                <span>2</span>
                <div>
                  <b>On sélectionne 3 prestataires</b>
                  <p>Proches de chez vous, adaptés à votre taille.</p>
                </div>
              </li>
              <li className="is-accent">
                <span>3</span>
                <div>
                  <b>Vous recevez leurs devis</b>
                  <p>Vous comparez et vous choisissez, sans engagement.</p>
                </div>
              </li>
            </ol>
            {done.token && (
              <div className="qi-follow">
                <div>
                  <strong>Suivez votre demande.</strong>
                  <span>Créez votre compte gratuit : vous verrez les prestataires qui reçoivent votre demande et pourrez les noter.</span>
                </div>
                <Link
                  className="btn btn-secondary btn-sm"
                  href="/inscription/acheteur"
                  onClick={() => {
                    try {
                      sessionStorage.setItem(
                        'qi-buyer-prefill',
                        JSON.stringify({ firstName: d.firstName, lastName: d.lastName, company: d.company, email: d.email, phone: d.phone, leadToken: done.token }),
                      )
                    } catch {}
                  }}
                >
                  Créer mon compte
                </Link>
              </div>
            )}
            <Link className="link" href="/guides">
              Lire nos guides pour bien choisir son prestataire <Icon name="arrow" />
            </Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (step < 2) next()
              else void send()
            }}
            noValidate
          >
            <div className="qi-progress">
              <div>
                <span>Étape {step + 1} sur 3</span>
                <span>{STEP_NAMES[step]}</span>
              </div>
              <div className="qi-bar">
                <i style={{ width: `${((step + 1) / 3) * 100}%` }} />
              </div>
            </div>

            {initial.provider && step === 0 && (
              <p className="qi-from">
                Demande envoyée depuis la fiche de <b>{initial.provider.name}</b> : nous la prenons en compte dans la sélection.
              </p>
            )}

            {step === 0 && (
              <>
                <div>
                  <h1>Parlez-nous de votre entreprise</h1>
                  <p className="qi-muted">2 minutes suffisent. Vous pouvez modifier vos réponses à tout moment.</p>
                </div>
                <div className="qi-row">
                  <label className="qi-field">
                    <span>Votre besoin</span>
                    <select value={d.service} onChange={(e) => set('service', e.target.value)}>
                      {services.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                      <option value="autre">Autre besoin informatique</option>
                    </select>
                    <Err id="service-err" msg={errors.service} />
                  </label>
                  <label className="qi-field">
                    <span>Code postal</span>
                    <input
                      value={d.postcode}
                      onChange={(e) => set('postcode', e.target.value.replace(/\D/g, '').slice(0, 5))}
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="Ex : 31000"
                      aria-invalid={!!errors.postcode}
                    />
                    <Err id="postcode-err" msg={errors.postcode} />
                  </label>
                </div>
                {d.service === 'autre' && (
                  <label className="qi-field">
                    <span>Précisez votre besoin</span>
                    <input value={d.otherService} onChange={(e) => set('otherService', e.target.value)} placeholder="Ex : migration Microsoft 365" />
                    <Err id="otherService-err" msg={errors.otherService} />
                  </label>
                )}
                <Tiles
                  name="workstations"
                  legend="Combien de postes informatiques ?"
                  options={WORKSTATIONS}
                  value={d.workstations}
                  onChange={(v) => set('workstations', v)}
                  cols={5}
                  error={errors.workstations}
                />
                <Tiles
                  name="needs"
                  legend="Quelles prestations vous intéressent ? (facultatif)"
                  options={NEEDS}
                  value={d.needs}
                  onChange={toggleNeed}
                  multiple
                  cols={2}
                  error={errors.needs}
                />
              </>
            )}

            {step === 1 && (
              <>
                <div>
                  <h1>Où en êtes-vous ?</h1>
                  <p className="qi-muted">Ces réponses permettent de vous orienter vers les bons prestataires.</p>
                </div>
                <Tiles name="situation" legend="Votre situation actuelle" options={SITUATION} value={d.situation} onChange={(v) => set('situation', v)} error={errors.situation} />
                <Tiles name="timeline" legend="Quand voulez-vous démarrer ?" options={TIMELINE} value={d.timeline} onChange={(v) => set('timeline', v)} cols={4} error={errors.timeline} />
                <Tiles name="budget" legend="Budget mensuel envisagé (facultatif)" options={BUDGET} value={d.budget} onChange={(v) => set('budget', d.budget === v ? '' : v)} cols={5} error={errors.budget} />
                <label className="qi-field">
                  <span>Précisions (facultatif)</span>
                  <textarea
                    rows={3}
                    value={d.description}
                    onChange={(e) => set('description', e.target.value)}
                    placeholder="Ex : 2 sites, serveur à remplacer, incident récent…"
                  />
                </label>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <h1>Où envoyer vos devis ?</h1>
                  <p className="qi-muted">Vos coordonnées ne sont transmises qu’à 3 prestataires au maximum.</p>
                </div>
                {!account && (
                  <div className="qi-row">
                    <label className="qi-field">
                      <span>Prénom</span>
                      <input value={d.firstName} onChange={(e) => set('firstName', e.target.value)} autoComplete="given-name" />
                      <Err id="firstName-err" msg={errors.firstName} />
                    </label>
                    <label className="qi-field">
                      <span>Nom</span>
                      <input value={d.lastName} onChange={(e) => set('lastName', e.target.value)} autoComplete="family-name" />
                      <Err id="lastName-err" msg={errors.lastName} />
                    </label>
                  </div>
                )}
                <label className="qi-field">
                  <span>Entreprise</span>
                  <input value={d.company} onChange={(e) => set('company', e.target.value)} autoComplete="organization" />
                  <Err id="company-err" msg={errors.company} />
                </label>
                <div className="qi-row">
                  {!account && (
                    <label className="qi-field">
                      <span>E-mail professionnel</span>
                      <input type="email" value={d.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />
                      <Err id="email-err" msg={errors.email} />
                    </label>
                  )}
                  <label className="qi-field">
                    <span>Téléphone</span>
                    <input type="tel" value={d.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" />
                    <Err id="phone-err" msg={errors.phone} />
                  </label>
                </div>
                <div className="qhp" aria-hidden="true">
                  <label>
                    Site web
                    <input tabIndex={-1} autoComplete="off" value={d.website} onChange={(e) => set('website', e.target.value)} />
                  </label>
                </div>
                <label className="qi-consent">
                  <input type="checkbox" checked={d.consent} onChange={(e) => set('consent', e.target.checked)} />
                  <span>
                    J’accepte d’être contacté(e) par Quel Infogérant et par 3 prestataires au maximum au sujet de ma demande.{' '}
                    <Link href="/confidentialite">Confidentialité</Link>
                  </span>
                </label>
                <Err id="consent-err" msg={errors.consent} />
              </>
            )}

            {message && (
              <p className="qerr" role="alert">
                {message}
              </p>
            )}

            <div className="qi-actions">
              {step > 0 ? (
                <button type="button" className="qi-back" onClick={() => setStep((s) => s - 1)}>
                  ← Retour
                </button>
              ) : (
                <span />
              )}
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {step < 2 ? 'Continuer →' : busy ? 'Envoi…' : 'Recevoir mes 3 devis'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
