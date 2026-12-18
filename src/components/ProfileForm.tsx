'use client'

import { startTransition, useActionState, useEffect, useRef, useState } from 'react'
import { saveProfile } from '@/app/(compte)/actions'
import { EMPLOYEES, PROVIDER_TYPES } from '@/lib/company'
import { Notice } from './AuthForms'
import { Icon } from './Icons'
import { LANGUAGES } from '@/lib/languages'

export type ProfileOptions = {
  categories: { id: number; name: string; family: string }[]
  brands: { id: number; name: string }[]
  regions: { label: string; value: string }[]
}

export type ProfileValues = {
  kind: 'provider'
  name: string
  logo: string | null
  banner: string | null
  summary: string
  website: string
  phone: string
  email: string
  siren: string
  vat: string
  foundedYear: string
  languages: string[]
  /** Certifications vérifiées (modifiées par l'équipe) et propositions en attente. */
  certifications: { label: string; url: string }[]
  certificationRequests: { label: string; url: string }[]
  categories: number[]
  // prestataire
  types: string[]
  city: string
  postcode: string
  region: string
  serviceArea: string[]
  brands: number[]
  employees: string
  // marque
  country: string
  headquarters: string
  frenchPresence: string
}

function Section({ id, title, hint, children }: { id?: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="esp-card esp-form-sec" id={id}>
      <div className="esp-form-head">
        <h2>{title}</h2>
        {hint && <p className="muted-s">{hint}</p>}
      </div>
      <div className="qbody">{children}</div>
    </section>
  )
}

function Chips({ name, options, values }: { name: string; options: { value: string; label: string }[]; values: string[] }) {
  return (
    <div className="qoptions">
      {options.map((o) => (
        <label key={o.value} className="qopt qopt-check">
          <input type="checkbox" name={name} value={o.value} defaultChecked={values.includes(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  )
}

/** Bannière réduite dans le navigateur (2000 px de large au plus, JPEG) pour un envoi léger. */
async function shrinkBanner(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) return file
  const scale = Math.min(1, 2000 / bmp.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return new Promise((res) => canvas.toBlob((b) => res(b ?? file), 'image/jpeg', 0.84))
}

export function ProfileForm({ v, options }: { v: ProfileValues; options: ProfileOptions }) {
  const [state, action, pending] = useActionState(saveProfile, null)
  const [summary, setSummary] = useState(v.summary)
  const [preview, setPreview] = useState<string | null>(v.logo)
  const [fileName, setFileName] = useState('')
  const [banner, setBanner] = useState<string | null>(v.banner)
  const [bannerBlob, setBannerBlob] = useState<Blob | null>(null)
  const [bannerRemoved, setBannerRemoved] = useState(false)
  const [newCerts, setNewCerts] = useState(1)
  const [removedReq, setRemovedReq] = useState<number[]>([])
  // Après l'enregistrement : retour en haut de la fiche, où s'affiche le message de confirmation.
  const saved = useRef(false)
  useEffect(() => {
    if (state && saved.current) {
      saved.current = false
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
    }
  }, [state])

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (bannerBlob) fd.set('banner', bannerBlob, 'banniere.jpg')
    else if (bannerRemoved) fd.set('remove-banner', '1')
    saved.current = true
    startTransition(() => action(fd))
  }
  const families = [...new Set(options.categories.map((c) => c.family))]

  return (
    <form onSubmit={submit} className="esp-form" noValidate>
      <Notice state={state} />
      <Section title="Identité" hint="Le nom de l’entreprise est modifié par l’équipe Quel Infogérant, sur demande.">
        <div className="logo-field" id="logo">
          <span className="logo-preview">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" />
            ) : (
              <Icon name="image" />
            )}
          </span>
          <div className="qinput">
            <span className="logo-label">Logo</span>
            <label className="btn btn-secondary btn-sm logo-btn" htmlFor="logo-input">
              {fileName ? 'Changer de fichier' : preview ? 'Remplacer le logo' : 'Choisir un fichier'}
            </label>
            <input
              id="logo-input"
              className="sr-only"
              name="logo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) {
                  setPreview(URL.createObjectURL(f))
                  setFileName(f.name)
                }
              }}
            />
            {fileName && <p className="qhelp">{fileName} · enregistrez la fiche pour l’appliquer.</p>}
            <p className="qhelp">PNG, JPEG ou WebP, 2 Mo maximum. Fond transparent ou blanc de préférence.</p>
          </div>
        </div>
        <div className="qinput" id="banniere">
          <span className="logo-label">
            Bannière <span className="qopt-hint">facultatif</span>
          </span>
          <div className={`banner-preview${banner ? '' : ' is-empty'}`}>
            {banner ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={banner} alt="" />
            ) : (
              <span>
                <Icon name="image" /> Aucune bannière
              </span>
            )}
          </div>
          <div className="banner-actions">
            <label className="btn btn-secondary btn-sm logo-btn" htmlFor="banner-input">
              {banner ? 'Remplacer la bannière' : 'Ajouter une bannière'}
            </label>
            {banner && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setBanner(null)
                  setBannerBlob(null)
                  setBannerRemoved(true)
                }}
              >
                Retirer
              </button>
            )}
          </div>
          <input
            id="banner-input"
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              setBanner(URL.createObjectURL(f))
              setBannerBlob(await shrinkBanner(f))
              setBannerRemoved(false)
            }}
          />
          <p className="qhelp">
            Affichée en haut de votre fiche publique. Format large, 1600 × 400 px conseillé : une photo de vos installations ou de votre atelier. Enregistrez la fiche pour l’appliquer.
          </p>
        </div>
        <div className="qinput">
          <label htmlFor="name">Nom</label>
          <input id="name" value={v.name} disabled />
        </div>
        <div className="qinput" id="summary">
          <label htmlFor="summary-input">Présentation</label>
          <textarea
            id="summary-input"
            name="summary"
            rows={7}
            maxLength={2000}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={
              v.kind === 'provider'
                ? 'Ce que vous faites, pour quels secteurs, avec quelles marques, depuis quand. Des faits plutôt que des slogans.'
                : 'Votre gamme, vos marchés, votre présence en France.'
            }
          />
          <p className="qhelp">
            {summary.trim().length} / 2 000 caractères · 200 minimum conseillés.
          </p>
        </div>
        {v.kind === 'provider' && (
          <fieldset className="qfield">
            <legend>Métiers</legend>
            <Chips name="types" options={PROVIDER_TYPES.map((t) => ({ value: t.value, label: t.label }))} values={v.types} />
          </fieldset>
        )}
      </Section>

      <Section id="categories" title="Services" hint="Les services que vous proposez : infogérance, maintenance, cybersécurité, cloud…">
        {families.map((f) => (
          <div key={f} className="qgroup">
            <p className="qgroup-label">{f}</p>
            <Chips
              name="categories"
              options={options.categories.filter((c) => c.family === f).map((c) => ({ value: String(c.id), label: c.name }))}
              values={v.categories.map(String)}
            />
          </div>
        ))}
      </Section>

      {v.kind === 'provider' && (
        <>
          <Section id="brands" title="Marques" hint="Les marques que vous distribuez, intégrez ou entretenez.">
            {options.brands.length ? (
              <Chips name="brands" options={options.brands.map((b) => ({ value: String(b.id), label: b.name }))} values={v.brands.map(String)} />
            ) : (
              <p className="muted-s">Aucune marque au catalogue pour le moment.</p>
            )}
            <p className="qhelp">Une marque manque ? Indiquez-la dans votre présentation : la rédaction l’ajoutera au catalogue.</p>
          </Section>

          <Section id="city" title="Implantation et zone d’intervention">
            <div className="qrow qrow-3">
              <div className="qinput">
                <label htmlFor="postcode">Code postal</label>
                <input id="postcode" name="postcode" inputMode="numeric" defaultValue={v.postcode} />
              </div>
              <div className="qinput">
                <label htmlFor="city-input">Ville</label>
                <input id="city-input" name="city" defaultValue={v.city} />
              </div>
              <div className="qinput">
                <label htmlFor="region">Région</label>
                <select id="region" name="region" defaultValue={v.region}>
                  <option value="">—</option>
                  {options.regions.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <fieldset className="qfield">
              <legend>Vous intervenez</legend>
              <Chips name="serviceArea" options={[{ value: 'france', label: 'Dans toute la France' }, ...options.regions]} values={v.serviceArea} />
            </fieldset>
            <div className="qinput qinput-half">
              <label htmlFor="employees">Effectif</label>
              <select id="employees" name="employees" defaultValue={v.employees}>
                <option value="">—</option>
                {EMPLOYEES.map((e) => (
                  <option key={e} value={e}>
                    {e} salariés
                  </option>
                ))}
              </select>
            </div>
          </Section>
        </>
      )}


      <Section id="website" title="Coordonnées et identification" hint="L’e-mail et le téléphone de contact s’affichent sur la fiche ; le SIREN sert à la vérification.">
        <div className="qrow qrow-3">
          <div className="qinput">
            <label htmlFor="website-input">Site web</label>
            <input id="website-input" name="website" inputMode="url" defaultValue={v.website} />
          </div>
          <div className="qinput" id="email">
            <label htmlFor="email-input">E-mail de contact</label>
            <input id="email-input" name="email" type="email" defaultValue={v.email} />
          </div>
          <div className="qinput">
            <label htmlFor="phone">Téléphone</label>
            <input id="phone" name="phone" type="tel" defaultValue={v.phone} />
          </div>
        </div>
        <div className="qrow qrow-3" id="siren">
          <div className="qinput">
            <label htmlFor="siren-input">SIREN</label>
            <input id="siren-input" name="siren" inputMode="numeric" defaultValue={v.siren} />
          </div>
          <div className="qinput">
            <label htmlFor="vat">N° de TVA</label>
            <input id="vat" name="vat" defaultValue={v.vat} />
          </div>
          <div className="qinput">
            <label htmlFor="foundedYear">Année de création</label>
            <input id="foundedYear" name="foundedYear" inputMode="numeric" defaultValue={v.foundedYear} />
          </div>
        </div>
        <fieldset className="qinput lang-set">
          <legend>Langues parlées</legend>
          <div className="lang-chips">
            {LANGUAGES.map((l) => (
              <label key={l.value} className="lang-chip">
                <input type="checkbox" name="languages" value={l.value} defaultChecked={v.languages.includes(l.value)} />
                <span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="lang-flag" src={`/flags/${l.flag}.svg`} alt="" width={18} height={18} /> {l.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>


      <Section
        id="certifications"
        title="Certifications et labels"
        hint="ExpertCyber, PASSI, ISO 27001, partenariats éditeurs (Microsoft, Fortinet…). Chaque certification est vérifiée par l’équipe avant d’apparaître sur la fiche : indiquez un lien qui la prouve (annuaire de l’organisme, page partenaire de l’éditeur)."
      >
        {v.certifications.length > 0 && (
          <ul className="cert-list">
            {v.certifications.map((c) => (
              <li key={c.label}>
                <Icon name="check" /> <b>{c.label}</b> <span className="cert-st is-ok">Vérifiée</span>
              </li>
            ))}
          </ul>
        )}
        {v.certificationRequests.length > 0 && (
          <ul className="cert-list">
            {v.certificationRequests.map((c, i) =>
              removedReq.includes(i) ? null : (
                <li key={`${c.label}-${i}`}>
                  <b>{c.label}</b> <span className="cert-st">En attente de vérification</span>
                  <button type="button" className="cert-rm" onClick={() => setRemovedReq((r) => [...r, i])}>
                    Retirer
                  </button>
                </li>
              ),
            )}
          </ul>
        )}
        {removedReq.map((i) => (
          <input key={i} type="hidden" name="cert-remove" value={i} />
        ))}
        {Array.from({ length: newCerts }).map((_, i) => (
          <div className="qrow" key={i}>
            <div className="qinput">
              <label htmlFor={`cert-label-${i}`}>Certification</label>
              <input id={`cert-label-${i}`} name="cert-label" placeholder="Ex. ExpertCyber" maxLength={120} />
            </div>
            <div className="qinput">
              <label htmlFor={`cert-url-${i}`}>Lien de preuve</label>
              <input id={`cert-url-${i}`} name="cert-url" inputMode="url" placeholder="https://…" />
            </div>
          </div>
        ))}
        {newCerts < 5 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNewCerts((n) => n + 1)}>
            Ajouter une autre certification
          </button>
        )}
      </Section>

      <div className="esp-savebar">
        <Notice state={state} />
        <button className="btn btn-primary" disabled={pending}>
          {pending ? 'Enregistrement…' : 'Enregistrer la fiche'}
        </button>
      </div>
    </form>
  )
}
