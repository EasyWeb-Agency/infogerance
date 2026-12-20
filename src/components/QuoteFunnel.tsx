'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { submitQuote } from '@/app/(tunnel)/devis/actions'
import {
  BUDGET,
  NEEDS,
  TOPICS,
  DESCRIPTION_MIN,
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
const STEP_NAMES = ['Votre besoin', 'Votre entreprise', 'Vos coordonnées']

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
  emailOn = true,
}: {
  services: QuoteService[]
  initial: { topic?: string; postcode?: string; provider?: { slug: string; name: string } | null }
  account?: QuoteAccount | null
  /** Faux tant que l'envoi d'e-mails (Resend) n'est pas configuré : on n'annonce pas de récapitulatif. */
  emailOn?: boolean
}) {
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<QuoteErrors>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [done, setDone] = useState<{ reference: string; token?: string; linked?: boolean } | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const [d, setD] = useState<QuoteInput>(() => ({
    topic: initial.topic || '',
    service: TOPICS.find((t) => t.value === initial.topic)?.service ?? '',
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
        topic: initial.topic || draft.topic || x.topic,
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

  const pickTopic = (v: string) => {
    const t = TOPICS.find((x) => x.value === v)
    setD((x) => ({ ...x, topic: v, service: t?.service ?? '' }))
    setErrors((e) => ({ ...e, topic: undefined }))
  }
  const serviceLabel =
    d.topic === 'autre' ? d.otherService || 'Autre besoin' : labelOf(TOPICS, d.topic) || labelOf(services, d.service) || 'Besoin informatique'

  return (
    <div className="qi-funnel" ref={top}>
      <header className="qi-fhead">
        <Link className="logo" href="/" aria-label="Quel Infogérant, accueil">
          Quel Infogérant<span className="dot">.</span>
        </Link>
        <span>Gratuit · Sans engagement</span>
      </header>

      <div className={done ? 'qi-fgrid is-done' : 'qi-fgrid'}>
      <div className="qi-fcard">
        {done ? (
          <div className="qi-done">
            <h1>Demande envoyée{d.firstName ? `, merci ${d.firstName}` : ''} !</h1>
            <p className="qi-muted">
              Référence {done.reference}.{' '}
              {emailOn ? `Un récapitulatif part à ${d.email}.` : `Un conseiller vous recontacte à ${d.email} ou au ${d.phone}.`}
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
                  <h1>Quel est votre besoin ?</h1>
                  <p className="qi-muted">2 minutes suffisent. Un conseiller relit chaque demande avant de la transmettre.</p>
                </div>
                <fieldset className="qi-q" aria-describedby={errors.topic ? 'topic-err' : undefined}>
                  <legend>Vous cherchez un prestataire pour…</legend>
                  <div className="qi-topics">
                    {TOPICS.map((t) => (
                      <label key={t.value} className={d.topic === t.value ? 'is-on' : ''}>
                        <input type="radio" name="topic" value={t.value} checked={d.topic === t.value} onChange={() => pickTopic(t.value)} />
                        <span className="ic" aria-hidden="true">
                          <Icon name={t.icon} />
                        </span>
                        <span>
                          <b>{t.label}</b>
                          <small>{t.sub}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                  <Err id="topic-err" msg={errors.topic} />
                </fieldset>
                {d.topic === 'autre' && (
                  <label className="qi-field">
                    <span>Précisez votre besoin</span>
                    <input value={d.otherService} onChange={(e) => set('otherService', e.target.value)} placeholder="Ex : déménagement de bureaux, nouveau logiciel métier" />
                    <Err id="otherService-err" msg={errors.otherService} />
                  </label>
                )}
                <label className="qi-field">
                  <span>Décrivez votre projet en quelques lignes</span>
                  <textarea
                    rows={4}
                    value={d.description}
                    onChange={(e) => set('description', e.target.value)}
                    placeholder="Ex : cabinet de 12 personnes, notre prestataire ne répond plus, nous voulons une sauvegarde fiable et un support réactif."
                    aria-invalid={!!errors.description}
                  />
                  <small className="qi-count">
                    {d.description.trim().length < DESCRIPTION_MIN ? `Encore ${DESCRIPTION_MIN - d.description.trim().length} caractères au moins` : 'Merci, c’est parfait.'}
                  </small>
                  <Err id="description-err" msg={errors.description} />
                </label>
                <label className="qi-field qi-field-cp">
                  <span>Code postal de votre entreprise</span>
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
              </>
            )}

            {step === 1 && (
              <>
                <div>
                  <h1>Votre entreprise et votre projet</h1>
                  <p className="qi-muted">Ces réponses permettent de choisir des prestataires adaptés à votre taille.</p>
                </div>
                <Tiles
                  name="workstations"
                  legend="Combien de postes informatiques ?"
                  options={WORKSTATIONS}
                  value={d.workstations}
                  onChange={(v) => set('workstations', v)}
                  cols={5}
                  error={errors.workstations}
                />
                <Tiles name="situation" legend="Votre situation actuelle" options={SITUATION} value={d.situation} onChange={(v) => set('situation', v)} error={errors.situation} />
                <Tiles name="timeline" legend="Quand voulez-vous démarrer ?" options={TIMELINE} value={d.timeline} onChange={(v) => set('timeline', v)} cols={4} error={errors.timeline} />
                <Tiles
                  name="needs"
                  legend="Autres prestations utiles (facultatif)"
                  options={NEEDS}
                  value={d.needs}
                  onChange={toggleNeed}
                  multiple
                  cols={2}
                  error={errors.needs}
                />
                <Tiles name="budget" legend="Budget mensuel envisagé (facultatif)" options={BUDGET} value={d.budget} onChange={(v) => set('budget', d.budget === v ? '' : v)} cols={5} error={errors.budget} />
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <h1>Où envoyer vos devis ?</h1>
                  <p className="qi-muted">Vos coordonnées ne sont transmises qu’à 3 prestataires au maximum.</p>
                </div>
                {account && (
                  <div className="qi-account">
                    <Icon name="user" />
                    <span>
                      Demande au nom de{' '}
                      <b>
                        {d.firstName} {d.lastName}
                      </b>{' '}
                      · <b>{d.email}</b>
                      <small>Adresse de votre compte : c’est là que vous recevrez les réponses.</small>
                    </span>
                  </div>
                )}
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
      {!done && (
        <aside className="qi-faside" aria-label="Comment ça marche">
          <h2>
            <Icon name="clock" /> Comment ça marche
          </h2>
          <ol>
            {[
              ['Votre besoin', 'Le type de prestation et votre projet en quelques lignes.'],
              ['Votre entreprise', 'Nombre de postes, situation actuelle, délai.'],
              ['Vos coordonnées', 'Transmises à 3 prestataires au plus.'],
              ['Un conseiller vous rappelle', 'Sous 24 h ouvrées, puis vous recevez jusqu’à 3 devis.'],
            ].map(([t, p], i) => (
              <li key={t} className={i === step ? 'is-now' : i < step ? 'is-done' : ''}>
                <span className="n">{i < step ? <Icon name="check" /> : i + 1}</span>
                <div>
                  <b>{t}</b>
                  <p>{p}</p>
                </div>
              </li>
            ))}
          </ol>
          <ul className="qi-faside-trust">
            <li>
              <Icon name="shield" /> <span><b>Gratuit</b>, sans engagement</span>
            </li>
            <li>
              <Icon name="users" /> <span>Chaque demande est <b>relue par un conseiller</b></span>
            </li>
            <li>
              <Icon name="lock" /> <span>Coordonnées transmises à <b>3 prestataires au plus</b></span>
            </li>
          </ul>
        </aside>
      )}
      </div>
    </div>
  )
}
