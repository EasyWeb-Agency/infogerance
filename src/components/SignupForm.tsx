'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { findExistingCompany, searchCompanies, signup, type ExistingCompany, type SignupResult } from '@/app/(compte)/actions'
import { EMPLOYEES, PROVIDER_TYPES } from '@/lib/company'
import { FRENCH_REGIONS } from '@/lib/fields'
import {
  isFreeMail,
  SIGNUP_STEPS,
  STEP_OF_FIELD,
  SUMMARY_MAX,
  SUMMARY_MIN,
  validateSignup,
  type SignupErrors,
  type SignupInput,
  type SignupKind,
  type SignupStep,
} from '@/lib/signup'
import { Icon } from './Icons'
import { LANGUAGES } from '@/lib/languages'

export type Option = { id: number; name: string; group?: string }

const EMPTY: SignupInput = {
  kind: '',
  claimId: null,
  companyName: '',
  website: '',
  foundedYear: '',
  employees: '',
  languages: [],
  summary: '',
  siren: '',
  city: '',
  postcode: '',
  country: '',
  authority: false,
  types: [],
  categories: [],
  brands: [],
  serviceArea: [],
  firstName: '',
  lastName: '',
  jobTitle: '',
  email: '',
  phone: '',
  password: '',
  passwordConfirm: '',
  consent: false,
  website2: '',
  startedAt: 0,
}

function Err({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null
  return (
    <p className="qerr" id={id} role="alert">
      {msg}
    </p>
  )
}

/**
 * Inscription d'une entreprise en 4 étapes (modèle des grands comparateurs) :
 * 1. Rechercher la fiche (revendiquer) ou la créer ; 2. Mon entreprise ; 3. Services ; 4. Mon compte.
 * Une revendication saute l'étape Services : la fiche existe déjà, l'équipe vérifie le demandeur.
 */
export function SignupForm({
  kind,
  categories,
  brands,
  initialQuery = '',
}: {
  kind: SignupKind
  categories: Option[]
  brands: Option[]
  /** Nom de la fiche à revendiquer, venu du bouton « C’est votre entreprise ? » d’une fiche publique. */
  initialQuery?: string
}) {
  const router = useRouter()
  const [d, setD] = useState<SignupInput>({ ...EMPTY, kind })
  const [step, setStep] = useState<SignupStep>(0)
  const [errors, setErrors] = useState<SignupErrors>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<ExistingCompany[] | null>(null)
  const [logo, setLogo] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [brandFilter, setBrandFilter] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const headRef = useRef<HTMLHeadingElement>(null)
  const noun = 'entreprise'

  useEffect(() => setD((v) => ({ ...v, startedAt: Date.now() })), [])

  // Recherche des fiches existantes (3 caractères au moins), avec un court délai pendant la frappe.
  useEffect(() => {
    const q = query.trim()
    if (q.length < 3) return setResults(null)
    const t = setTimeout(() => {
      searchCompanies(kind, q)
        .then(setResults)
        .catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(t)
  }, [query, kind])

  const set = <K extends keyof SignupInput>(k: K, v: SignupInput[K]) => {
    setD((cur) => ({ ...cur, [k]: v }))
    if (errors[k]) setErrors((cur) => ({ ...cur, [k]: undefined }))
  }
  const toggle = <K extends 'types' | 'serviceArea'>(k: K, v: string) =>
    set(k, (d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v]) as SignupInput[K])
  const toggleId = (k: 'categories' | 'brands', id: number) => set(k, d[k].includes(id) ? d[k].filter((x) => x !== id) : [...d[k], id])

  const field = (k: keyof SignupInput) => ({
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `err-${k}` : undefined,
  })

  const focusFirstError = (e: SignupErrors) => {
    const first = Object.keys(e)[0]
    if (!first) return
    requestAnimationFrame(() => {
      const el = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)
      el?.focus()
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
  }

  const goStep = (s: SignupStep) => {
    setStep(s)
    setMessage('')
    requestAnimationFrame(() => {
      headRef.current?.focus()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  const pick = (c: ExistingCompany) => {
    setD((cur) => ({ ...cur, claimId: c.id, companyName: c.name }))
    setErrors({})
    goStep(1)
  }
  const createNew = () => {
    setD((cur) => ({ ...cur, claimId: null, companyName: query.trim() }))
    setErrors({})
    goStep(1)
  }

  const next = async () => {
    const e = validateSignup(d, step)
    setErrors(e)
    if (Object.keys(e).length) return focusFirstError(e)
    if (step === 1 && !d.claimId) {
      setPending(true)
      const found = await findExistingCompany(kind, d.companyName).catch(() => null)
      setPending(false)
      if (found) {
        setQuery(d.companyName)
        setResults([found])
        setMessage(`Une fiche « ${found.name} » existe déjà : revendiquez-la plutôt que d’en créer une seconde.`)
        return goStep(0)
      }
    }
    goStep(step === 1 && d.claimId ? 3 : ((step + 1) as SignupStep))
  }

  const back = () => goStep(step === 3 && d.claimId ? 1 : ((step - 1) as SignupStep))

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (step < 3) return next()
    const e = validateSignup(d)
    setErrors(e)
    if (Object.keys(e).length) {
      const s = Math.min(...Object.keys(e).map((k) => STEP_OF_FIELD[k as keyof SignupInput] ?? 3)) as SignupStep
      if (s !== step) goStep(s)
      return focusFirstError(e)
    }
    setPending(true)
    setMessage('')
    const res: SignupResult = await signup(d, logo).catch((err: unknown) => ({
      ok: false as const,
      errors: {},
      // Mise en ligne d'une nouvelle version pendant que la page était ouverte : il faut la recharger.
      message: /Server Action|fetch/i.test(String((err as Error)?.message ?? err))
        ? 'Le site vient d’être mis à jour pendant votre inscription. Rechargez la page, puis réessayez : votre compte n’a pas été créé.'
        : `La connexion au serveur a échoué. Réessayez dans un instant. (Détail : ${String((err as Error)?.message ?? err).slice(0, 160)})`,
    }))
    if (res.ok) {
      router.push('/espace?bienvenue=1')
      router.refresh()
      return
    }
    setPending(false)
    if (res.existing) {
      setQuery(res.existing.name)
      setResults([res.existing])
      setMessage(`Une fiche « ${res.existing.name} » existe déjà : revendiquez-la.`)
      return goStep(0)
    }
    setErrors(res.errors)
    if (res.message) setMessage(res.message)
    const s = Math.min(3, ...Object.keys(res.errors).map((k) => STEP_OF_FIELD[k as keyof SignupInput] ?? 3)) as SignupStep
    if (s !== step) goStep(s)
    focusFirstError(res.errors)
  }

  const groups = useMemo(() => {
    const m = new Map<string, Option[]>()
    for (const c of categories) m.set(c.group ?? 'Autres', [...(m.get(c.group ?? 'Autres') ?? []), c])
    return [...m.entries()]
  }, [categories])
  const shownBrands = brands.filter((b) => !brandFilter.trim() || b.name.toLowerCase().includes(brandFilter.trim().toLowerCase()) || d.brands.includes(b.id))
  const visibleSteps = d.claimId ? [0, 1, 3] : [0, 1, 2, 3]

  return (
    <form ref={formRef} className="ob-form" onSubmit={submit} noValidate>
      <ol className="ob-steps" aria-label="Étapes">
        {visibleSteps.map((i, n) => (
          <li key={i} className={i === step ? 'is-current' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
            <span className="ob-step-num">{i < step ? <Icon name="check" /> : n + 1}</span> {i === 1 ? `Mon ${noun}` : SIGNUP_STEPS[i]}
          </li>
        ))}
      </ol>

      <div className="ob-card">
        <div className="qhp" aria-hidden="true">
          <label>
            Site <input tabIndex={-1} autoComplete="off" value={d.website2} onChange={(e) => set('website2', e.target.value)} />
          </label>
        </div>

        {step === 0 && (
          <section>
            <h2 ref={headRef} tabIndex={-1}>
              Trouvez votre {noun}
            </h2>
            <p className="ob-sub">
              Cherchez si votre {noun} est déjà référencée sur Quel Infogérant. Sélectionnez-la pour la revendiquer, ou créez-la si elle n’apparaît pas.
            </p>
            <div className="ob-search">
              <Icon name="search" />
              <input
                name="companyName"
                autoComplete="organization"
                autoFocus
                placeholder={`Rechercher votre ${noun} par son nom…`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                {...field('companyName')}
              />
              {query && (
                <button type="button" className="ob-search-x" aria-label="Effacer" onClick={() => setQuery('')}>
                  <Icon name="x" />
                </button>
              )}
            </div>
            <div className="ob-results" aria-live="polite">
              {query.trim().length < 3 ? (
                <p className="ob-hint">Tapez au moins 3 caractères pour rechercher…</p>
              ) : results === null ? (
                <p className="ob-hint">Recherche…</p>
              ) : (
                <>
                  {results.length === 0 && (
                    <p className="ob-empty">
                      Aucune {noun} ne correspond à « <b>{query.trim()}</b> »
                    </p>
                  )}
                  {results.map((r) => (
                    <button key={r.id} type="button" className="ob-result" onClick={() => pick(r)}>
                      <span className="ob-result-ico">{r.name.slice(0, 2).toUpperCase()}</span>
                      <span>
                        <b>{r.name}</b>
                        <small>
                          {r.city ? `${r.city} · ` : ''}
                          {r.claimed ? 'Déjà gérée : l’équipe vérifiera votre demande' : 'Revendiquer cette fiche'}
                        </small>
                      </span>
                      <Icon name="arrow" />
                    </button>
                  ))}
                  <button type="button" className="ob-result is-new" onClick={createNew}>
                    <span className="ob-result-ico">
                      <Icon name="plus" />
                    </span>
                    <span>
                      <b>Créer une nouvelle fiche</b>
                      <small>« {query.trim()} »</small>
                    </span>
                  </button>
                </>
              )}
            </div>
            <Err id="err-companyName" msg={errors.companyName || errors.kind} />
          </section>
        )}

        {step === 1 && (
          <section>
            <h2 ref={headRef} tabIndex={-1}>
              {d.claimId ? `Revendiquer ${d.companyName}` : `Votre ${noun}`}
            </h2>
            {d.claimId ? (
              <p className="ob-sub">
                La fiche <b>{d.companyName}</b> existe déjà sur Quel Infogérant. Après la création de votre compte, l’équipe Quel Infogérant vérifie que vous représentez
                l’entreprise (e-mail, fonction, SIREN), puis vous en confie la gestion.{' '}
                <button type="button" className="linkbtn" onClick={() => goStep(0)}>
                  Ce n’est pas la bonne fiche ?
                </button>
              </p>
            ) : (
              <>
                <p className="ob-sub">Ces informations apparaîtront sur votre fiche publique Quel Infogérant, après vérification par l’équipe.</p>

                <div className="ob-block">
                  <h3>
                    <Icon name="image" /> Identité visuelle
                  </h3>
                  <div className="ob-logo">
                    <span className="ob-logo-preview">
                      {logoPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logoPreview} alt="" />
                      ) : (
                        <Icon name="image" />
                      )}
                    </span>
                    <div>
                      <label className="btn btn-secondary btn-sm" htmlFor="ob-logo">
                        {logo ? 'Changer le logo' : 'Ajouter le logo'}
                      </label>
                      <input
                        id="ob-logo"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="visually-hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null
                          if (f && f.size > 2 * 1024 * 1024) {
                            setMessage('Logo trop lourd : 2 Mo au plus. Choisissez une image plus légère.')
                            e.target.value = ''
                            return
                          }
                          setLogo(f)
                          setLogoPreview(f ? URL.createObjectURL(f) : null)
                        }}
                      />
                      <p className="qhelp">PNG, JPEG ou WebP, carré de préférence, 2 Mo au plus. Facultatif, ajoutable plus tard.</p>
                    </div>
                  </div>
                </div>

                <div className="ob-block">
                  <h3>
                    <Icon name="building" /> Présentation
                  </h3>
                  <div className="qrow qrow-2">
                    <div className="qinput">
                      <label htmlFor="companyName">Nom de l’{noun}</label>
                      <input id="companyName" name="companyName" autoComplete="organization" value={d.companyName} onChange={(e) => set('companyName', e.target.value)} {...field('companyName')} />
                      <Err id="err-companyName" msg={errors.companyName} />
                    </div>
                    <div className="qinput">
                      <label htmlFor="website">Site internet</label>
                      <input id="website" name="website" inputMode="url" placeholder="exemple.fr" value={d.website} onChange={(e) => set('website', e.target.value)} {...field('website')} />
                      <Err id="err-website" msg={errors.website} />
                    </div>
                  </div>
                  <div className="qrow qrow-2">
                    <div className="qinput">
                      <label htmlFor="foundedYear">
                        Année de création <span className="qopt-hint">facultatif</span>
                      </label>
                      <input id="foundedYear" name="foundedYear" inputMode="numeric" maxLength={4} value={d.foundedYear} onChange={(e) => set('foundedYear', e.target.value)} {...field('foundedYear')} />
                      <Err id="err-foundedYear" msg={errors.foundedYear} />
                    </div>
                    {kind === 'provider' ? (
                      <div className="qinput">
                        <label htmlFor="employees">
                          Effectif <span className="qopt-hint">facultatif</span>
                        </label>
                        <select id="employees" name="employees" value={d.employees} onChange={(e) => set('employees', e.target.value)}>
                          <option value="">Choisir</option>
                          {EMPLOYEES.map((x) => (
                            <option key={x} value={x}>
                              {x} personnes
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="qinput">
                        <label htmlFor="siren">
                          SIREN <span className="qopt-hint">si entreprise française</span>
                        </label>
                        <input id="siren" name="siren" inputMode="numeric" value={d.siren} onChange={(e) => set('siren', e.target.value)} {...field('siren')} />
                        <Err id="err-siren" msg={errors.siren} />
                      </div>
                    )}
                  </div>
                  <fieldset className="qinput lang-set">
                    <legend>
                      Langues parlées <span className="qopt-hint">facultatif</span>
                    </legend>
                    <div className="lang-chips">
                      {LANGUAGES.map((l) => (
                        <label key={l.value} className="lang-chip">
                          <input
                            type="checkbox"
                            checked={d.languages.includes(l.value)}
                            onChange={(e) => set('languages', e.target.checked ? [...d.languages, l.value] : d.languages.filter((x) => x !== l.value))}
                          />
                          <span>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img className="lang-flag" src={`/flags/${l.flag}.svg`} alt="" width={18} height={18} /> {l.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="qinput">
                    <div className="ob-label-row">
                      <label htmlFor="summary">Présentation</label>
                      <span className={`ob-count${d.summary.trim().length >= SUMMARY_MIN ? ' is-ok' : ''}`}>
                        {d.summary.trim().length} / {SUMMARY_MIN} min.
                      </span>
                    </div>
                    <textarea
                      id="summary"
                      name="summary"
                      rows={5}
                      maxLength={SUMMARY_MAX}
                      placeholder={
                        kind === 'provider'
                          ? 'Vos services, vos certifications, vos clients types, votre zone d’intervention…'
                          : ''
                      }
                      value={d.summary}
                      onChange={(e) => set('summary', e.target.value)}
                      {...field('summary')}
                    />
                    <Err id="err-summary" msg={errors.summary} />
                  </div>
                </div>

                <div className="ob-block">
                  <h3>
                    <Icon name="pin" /> Localisation
                  </h3>
                  {kind === 'provider' ? (
                    <div className="qrow qrow-3">
                      <div className="qinput">
                        <label htmlFor="postcode">Code postal</label>
                        <input id="postcode" name="postcode" inputMode="numeric" autoComplete="postal-code" value={d.postcode} onChange={(e) => set('postcode', e.target.value)} {...field('postcode')} />
                        <Err id="err-postcode" msg={errors.postcode} />
                      </div>
                      <div className="qinput">
                        <label htmlFor="city">Ville</label>
                        <input id="city" name="city" autoComplete="address-level2" value={d.city} onChange={(e) => set('city', e.target.value)} {...field('city')} />
                        <Err id="err-city" msg={errors.city} />
                      </div>
                      <div className="qinput">
                        <label htmlFor="siren">
                          SIREN <span className="qopt-hint">facultatif</span>
                        </label>
                        <input id="siren" name="siren" inputMode="numeric" value={d.siren} onChange={(e) => set('siren', e.target.value)} {...field('siren')} />
                        <Err id="err-siren" msg={errors.siren} />
                      </div>
                    </div>
                  ) : (
                    <div className="qinput">
                      <label htmlFor="country">Pays du siège</label>
                      <input id="country" name="country" autoComplete="country-name" value={d.country} onChange={(e) => set('country', e.target.value)} {...field('country')} />
                      <Err id="err-country" msg={errors.country} />
                    </div>
                  )}
                </div>
              </>
            )}

            <label className="ob-authority">
              <input type="checkbox" name="authority" checked={d.authority} onChange={(e) => set('authority', e.target.checked)} {...field('authority')} />
              <span>
                <b>Je confirme représenter cette {noun}.</b>
                <small>Je certifie l’exactitude des informations fournies et avoir le droit de représenter l’{noun} sur Quel Infogérant.</small>
              </span>
            </label>
            <Err id="err-authority" msg={errors.authority} />
          </section>
        )}

        {step === 2 && (
          <section>
            <h2 ref={headRef} tabIndex={-1}>
              Vos services
            </h2>
            <p className="ob-sub">
              {kind === 'provider'
                ? 'Ce que vous faites et où : ces choix décident des pages où votre fiche apparaît et des demandes que vous recevez.'
                : ''}
            </p>

            {kind === 'provider' && (
              <fieldset className="qfield ob-block">
                <legend>Vos métiers</legend>
                <div className="qoptions">
                  {PROVIDER_TYPES.map((t) => (
                    <label key={t.value} className="qopt qopt-check">
                      <input type="checkbox" name="types" checked={d.types.includes(t.value)} onChange={() => toggle('types', t.value)} />
                      <span>{t.label}</span>
                    </label>
                  ))}
                </div>
                <Err id="err-types" msg={errors.types} />
              </fieldset>
            )}

            <fieldset className="qfield ob-block">
              <legend>Vos services</legend>
              {groups.map(([g, list]) => (
                <div key={g} className="ob-group">
                  <p className="ob-group-title">{g}</p>
                  <div className="qoptions">
                    {list.map((c) => (
                      <label key={c.id} className="qopt qopt-check">
                        <input type="checkbox" name="categories" checked={d.categories.includes(c.id)} onChange={() => toggleId('categories', c.id)} />
                        <span>{c.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <Err id="err-categories" msg={errors.categories} />
            </fieldset>

            {kind === 'provider' && (
              <>
                <fieldset className="qfield ob-block">
                  <legend>
                    Marques que vous distribuez ou intégrez <span className="qopt-hint">facultatif</span>
                  </legend>
                  <div className="ob-search ob-search-sm">
                    <Icon name="search" />
                    <input placeholder="Filtrer les marques…" value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} />
                  </div>
                  <div className="qoptions ob-brands">
                    {shownBrands.map((b) => (
                      <label key={b.id} className="qopt qopt-check">
                        <input type="checkbox" name="brands" checked={d.brands.includes(b.id)} onChange={() => toggleId('brands', b.id)} />
                        <span>{b.name}</span>
                      </label>
                    ))}
                  </div>
                  <p className="qhelp">Une marque manque ? Ajoutez-la plus tard depuis votre espace : l’équipe Quel Infogérant la référence.</p>
                </fieldset>

                <fieldset className="qfield ob-block">
                  <legend>Zone d’intervention</legend>
                  <div className="qoptions">
                    {[{ value: 'france', label: 'France entière' }, ...FRENCH_REGIONS].map((r) => (
                      <label key={r.value} className="qopt qopt-check">
                        <input type="checkbox" name="serviceArea" checked={d.serviceArea.includes(r.value)} onChange={() => toggle('serviceArea', r.value)} />
                        <span>{r.label}</span>
                      </label>
                    ))}
                  </div>
                  <Err id="err-serviceArea" msg={errors.serviceArea} />
                </fieldset>
              </>
            )}
          </section>
        )}

        {step === 3 && (
          <section>
            <h2 ref={headRef} tabIndex={-1}>
              Votre compte
            </h2>
            <p className="ob-sub">Vous gérerez la fiche et recevrez les demandes avec ces identifiants.</p>
            <div className="qrow qrow-2">
              <div className="qinput">
                <label htmlFor="firstName">Prénom</label>
                <input id="firstName" name="firstName" autoComplete="given-name" value={d.firstName} onChange={(e) => set('firstName', e.target.value)} {...field('firstName')} />
                <Err id="err-firstName" msg={errors.firstName} />
              </div>
              <div className="qinput">
                <label htmlFor="lastName">Nom</label>
                <input id="lastName" name="lastName" autoComplete="family-name" value={d.lastName} onChange={(e) => set('lastName', e.target.value)} {...field('lastName')} />
                <Err id="err-lastName" msg={errors.lastName} />
              </div>
            </div>
            <div className="qrow qrow-2">
              <div className="qinput">
                <label htmlFor="jobTitle">Fonction</label>
                <input id="jobTitle" name="jobTitle" autoComplete="organization-title" placeholder="Dirigeant, responsable commercial…" value={d.jobTitle} onChange={(e) => set('jobTitle', e.target.value)} {...field('jobTitle')} />
                <Err id="err-jobTitle" msg={errors.jobTitle} />
              </div>
              <div className="qinput">
                <label htmlFor="phone">Téléphone professionnel</label>
                <input id="phone" name="phone" type="tel" autoComplete="tel" value={d.phone} onChange={(e) => set('phone', e.target.value)} {...field('phone')} />
                <Err id="err-phone" msg={errors.phone} />
              </div>
            </div>
            <div className="qinput">
              <label htmlFor="email">E-mail professionnel</label>
              <input id="email" name="email" type="email" autoComplete="email" placeholder="nom@entreprise.fr" value={d.email} onChange={(e) => set('email', e.target.value)} {...field('email')} />
              {isFreeMail(d.email) && !errors.email && <p className="qhelp">Une adresse au nom de l’entreprise accélère la vérification.</p>}
              <Err id="err-email" msg={errors.email} />
            </div>
            <div className="qrow qrow-2">
              <div className="qinput">
                <label htmlFor="password">Mot de passe</label>
                <div className="pwd">
                  <input id="password" name="password" type={showPwd ? 'text' : 'password'} autoComplete="new-password" value={d.password} onChange={(e) => set('password', e.target.value)} {...field('password')} />
                  <button type="button" className="pwd-toggle" onClick={() => setShowPwd((v) => !v)} aria-pressed={showPwd} aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                    <Icon name={showPwd ? 'eye-off' : 'eye'} />
                  </button>
                </div>
                {!errors.password && <p className="qhelp">10 caractères minimum.</p>}
                <Err id="err-password" msg={errors.password} />
              </div>
              <div className="qinput">
                <label htmlFor="passwordConfirm">Confirmer le mot de passe</label>
                <input id="passwordConfirm" name="passwordConfirm" type={showPwd ? 'text' : 'password'} autoComplete="new-password" value={d.passwordConfirm} onChange={(e) => set('passwordConfirm', e.target.value)} {...field('passwordConfirm')} />
                <Err id="err-passwordConfirm" msg={errors.passwordConfirm} />
              </div>
            </div>
            <label className="qconsent">
              <input type="checkbox" name="consent" checked={d.consent} onChange={(e) => set('consent', e.target.checked)} {...field('consent')} />
              <span>
                J’accepte les{' '}
                <Link href="/mentions-legales" target="_blank">
                  mentions légales
                </Link>{' '}
                et la{' '}
                <Link href="/confidentialite" target="_blank">
                  politique de confidentialité
                </Link>
                , et que Quel Infogérant vérifie les informations de l’entreprise.
              </span>
            </label>
            <Err id="err-consent" msg={errors.consent} />
          </section>
        )}

        {message && (
          <p className="notice notice-err" role="alert">
            {message}
          </p>
        )}

        {step > 0 && (
          <div className="ob-actions">
            <button type="button" className="ob-back" onClick={back} disabled={pending}>
              <Icon name="back" /> Retour
            </button>
            <button className="btn btn-dark" disabled={pending}>
              {pending ? 'Patientez…' : step === 3 ? 'Créer mon compte' : 'Étape suivante'} {!pending && <Icon name="arrow" />}
            </button>
          </div>
        )}
      </div>
      <p className="ob-foot">Vos données servent uniquement à gérer votre fiche et votre compte.</p>
    </form>
  )
}
