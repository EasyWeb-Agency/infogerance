'use client'

import Link from 'next/link'
import { startTransition, useActionState, useEffect, useMemo, useRef, useState } from 'react'
import { saveProject } from '@/app/(compte)/project-actions'
import { DURATIONS, MAX_PROJECT_PHOTOS, projectChecks } from '@/lib/projects'
import { Icon } from './Icons'

export type EditorValues = {
  rowId: string
  status: 'draft' | 'published'
  title: string
  client: string
  clientCity: string
  duration: string
  categories: number[]
  sector: string
  result: string
  description: string
  challenges: string
  solution: string
  impact: string
  link: string
  photos: { id: number; url: string }[]
}
export type EditorOptions = {
  categories: { id: number; name: string; family: string }[]
  /** Types de robot cochés sur la fiche de l'entreprise : proposés en premier. */
  mine: number[]
  sectors: { id: number; name: string }[]
}

type NewPhoto = { key: string; blob: Blob; preview: string }
const MAX_UPLOAD = 3.8 * 1024 * 1024
let seq = 0

/** Photo réduite dans le navigateur (1600 px, JPEG) : envoi rapide, même depuis un téléphone. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) return file
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return new Promise((res) => canvas.toBlob((b) => res(b ?? file), 'image/jpeg', 0.82))
}

function CatOption({ c, checked, onChange }: { c: { id: number; name: string }; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="qopt qopt-check">
      <input type="checkbox" name="categories" value={c.id} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{c.name}</span>
    </label>
  )
}

const SECTIONS = [
  { key: 'description', label: 'Introduction et contexte', hint: 'Requis. Qui est le client, ce qu’il fabrique, ce qu’il voulait obtenir.', required: true },
  { key: 'challenges', label: 'Défis et problématiques', hint: 'Les contraintes : cadence, place disponible, sécurité, pièces variées, délais…' },
  { key: 'solution', label: 'Solution apportée', hint: 'Ce que vous avez mis en place : infogérance, migration, sécurisation, sauvegarde…' },
  { key: 'impact', label: 'Impact et résultats', hint: 'Ce qui a changé : cadence, pénibilité, qualité, retour sur investissement. Seulement des chiffres que le client confirme.' },
] as const

export function ProjectEditor({
  v,
  options,
  nav,
  flash,
}: {
  v: EditorValues
  options: EditorOptions
  nav: { index: number; total: number; prev: string | null; next: string | null }
  flash?: string | null
}) {
  const [state, action, pending] = useActionState(saveProject, null)
  const [d, setD] = useState(v)
  const [added, setAdded] = useState<NewPhoto[]>([])
  const [note, setNote] = useState<string | null>(null)
  const [openSec, setOpenSec] = useState<Set<string>>(() => new Set(SECTIONS.filter((s) => v[s.key]).map((s) => s.key).concat('description')))
  const formRef = useRef<HTMLFormElement>(null)

  // Après enregistrement, la page est relue : on repart des valeurs du serveur (photos envoyées comprises).
  const signature = JSON.stringify([v.status, v.photos.map((p) => p.id)])
  useEffect(() => {
    setD(v)
    setAdded([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])

  const set = <K extends keyof EditorValues>(k: K, val: EditorValues[K]) => setD((x) => ({ ...x, [k]: val }))
  const photoCount = d.photos.length + added.length
  const checks = useMemo(
    () =>
      projectChecks({
        title: d.title,
        client: d.client,
        clientCity: d.clientCity,
        description: d.description,
        challenges: d.challenges,
        solution: d.solution,
        impact: d.impact,
        result: d.result,
        duration: (d.duration || null) as never,
        categories: d.categories,
        sector: d.sector ? Number(d.sector) : null,
        photoCount,
      }),
    [d, photoCount],
  )
  const families = [...new Set(options.categories.map((c) => c.family))]
  const isNew = !v.rowId

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const room = MAX_PROJECT_PHOTOS - photoCount
    const picked = [...files].filter((f) => f.type.startsWith('image/')).slice(0, Math.max(0, room))
    if (files.length > picked.length) setNote(`${MAX_PROJECT_PHOTOS} photos au plus par réalisation.`)
    const ready = await Promise.all(picked.map(async (f) => ({ key: `${f.name}-${++seq}`, blob: await shrink(f), preview: URL.createObjectURL(f) })))
    setAdded((cur) => [...cur, ...ready])
  }

  const submit = (intent: 'save' | 'publish' | 'draft') => {
    const form = formRef.current
    if (!form) return
    const fd = new FormData(form)
    fd.set('intent', intent)
    fd.set('keep', d.photos.map((p) => p.id).join(','))
    let bytes = 0
    for (const p of added) {
      bytes += p.blob.size
      fd.append('photo', p.blob, 'photo.jpg')
    }
    if (bytes > MAX_UPLOAD) return setNote('Trop de nouvelles photos d’un coup : enregistrez-en une partie, puis ajoutez les suivantes.')
    setNote(null)
    startTransition(() => action(fd))
  }

  const cover = d.photos[0]?.url ?? added[0]?.preview
  const msg = note ?? state?.error ?? null
  const ok = state?.ok ?? (flash === 'published' ? 'Réalisation publiée : elle est visible sur votre fiche.' : flash === 'draft' ? 'Brouillon enregistré.' : null)

  return (
    <div className="pe">
      <div className="pe-top">
        <nav className="pe-crumb" aria-label="Fil d’Ariane">
          <Link href="/espace/realisations">Réalisations</Link> <Icon name="chev-r" /> <span>{d.title || 'Nouvelle réalisation'}</span>
        </nav>
        {!isNew && (
          <span className="pe-pager">
            {nav.index} sur {nav.total}
            {nav.prev ? (
              <Link className="esp-iconbtn" href={nav.prev} aria-label="Réalisation précédente">
                <Icon name="back" />
              </Link>
            ) : (
              <span className="esp-iconbtn is-off" aria-hidden="true">
                <Icon name="back" />
              </span>
            )}
            {nav.next ? (
              <Link className="esp-iconbtn" href={nav.next} aria-label="Réalisation suivante">
                <Icon name="chev-r" />
              </Link>
            ) : (
              <span className="esp-iconbtn is-off" aria-hidden="true">
                <Icon name="chev-r" />
              </span>
            )}
          </span>
        )}
      </div>

      <header className="pe-head">
        <span className={`pj-status is-${v.status}`}>{isNew ? 'Nouvelle' : v.status === 'published' ? 'Publiée' : 'Brouillon'}</span>
        <h1>{d.title || 'Nouvelle réalisation'}</h1>
        <p className="muted-s">
          {v.status === 'published' ? 'Visible sur votre fiche publique.' : 'Pas encore publiée : les acheteurs ne la voient pas.'}
        </p>
      </header>

      <div className="pe-grid">
        <form ref={formRef} className="pe-main esp-card" onSubmit={(e) => (e.preventDefault(), submit('save'))} noValidate>
          <input type="hidden" name="rowId" value={v.rowId} />
          <p className="pe-eyebrow">Ce que les acheteurs verront une fois publiée</p>

          {/* Photos */}
          <div className={`pe-cover${cover ? '' : ' is-empty'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cover ? <img src={cover} alt="" /> : <span><Icon name="image" /> Photo principale du projet</span>}
          </div>
          <ul className="pj-photos pe-photos">
            {d.photos.map((p, i) => (
              <li key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" />
                {i === 0 && <span className="pe-badge">Principale</span>}
                <button type="button" aria-label="Retirer la photo" onClick={() => set('photos', d.photos.filter((y) => y.id !== p.id))}>
                  <Icon name="x" />
                </button>
              </li>
            ))}
            {added.map((p, i) => (
              <li key={p.key}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" />
                {i === 0 && !d.photos.length && <span className="pe-badge">Principale</span>}
                <button type="button" aria-label="Retirer la photo" onClick={() => setAdded((cur) => cur.filter((y) => y.key !== p.key))}>
                  <Icon name="x" />
                </button>
              </li>
            ))}
            {photoCount < MAX_PROJECT_PHOTOS && (
              <li className="pj-add">
                <label htmlFor="pe-photos">
                  <Icon name="plus" />
                  <span>Ajouter</span>
                </label>
                <input
                  id="pe-photos"
                  className="sr-only"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={(e) => {
                    addFiles(e.target.files)
                    e.target.value = ''
                  }}
                />
              </li>
            )}
          </ul>
          <p className="qhelp">
            {photoCount}/{MAX_PROJECT_PHOTOS} photos. Le chantier, l’équipe, le résultat. Elles sont réduites avant l’envoi.
          </p>

          {/* Identité */}
          <div className="qrow qrow-2">
            <div className="qinput">
              <label htmlFor="pe-client">
                <Icon name="building" /> Client
              </label>
              <input id="pe-client" name="client" value={d.client} onChange={(e) => set('client', e.target.value)} placeholder="Nom du client, ou « PME agroalimentaire »" />
            </div>
            <div className="qinput">
              <label htmlFor="pe-city">
                <Icon name="pin" /> Ville du client <span className="qopt-hint">facultatif</span>
              </label>
              <input id="pe-city" name="clientCity" value={d.clientCity} onChange={(e) => set('clientCity', e.target.value)} placeholder="Lyon" />
            </div>
          </div>
          <div className="qinput">
            <label htmlFor="pe-title">Titre</label>
            <input
              id="pe-title"
              name="title"
              className="pe-title-input"
              value={d.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Palettiser 12 références de cartons en fin de ligne avec un cobot"
              maxLength={140}
            />
          </div>
          <div className="qrow qrow-2">
            <div className="qinput">
              <label htmlFor="pe-duration">
                <Icon name="calendar" /> Durée du projet
              </label>
              <select id="pe-duration" name="duration" value={d.duration} onChange={(e) => set('duration', e.target.value)}>
                <option value="">À renseigner</option>
                {DURATIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="qinput">
              <label htmlFor="pe-sector">
                <Icon name="tag" /> Secteur du client <span className="qopt-hint">facultatif</span>
              </label>
              <select id="pe-sector" name="sector" value={d.sector} onChange={(e) => set('sector', e.target.value)}>
                <option value="">À renseigner</option>
                {options.sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <fieldset className="qinput pe-cats">
            <legend>
              <Icon name="layers" /> Services
            </legend>
            <div className="qoptions">
              {options.categories
                .filter((c) => options.mine.includes(c.id) || d.categories.includes(c.id))
                .map((c) => (
                  <CatOption key={c.id} c={c} checked={d.categories.includes(c.id)} onChange={(on) => set('categories', on ? [...d.categories, c.id] : d.categories.filter((x) => x !== c.id))} />
                ))}
            </div>
            <details className="pe-allcats">
              <summary>Autres services</summary>
              {families.map((f) => {
                const list = options.categories.filter((c) => c.family === f && !options.mine.includes(c.id) && !d.categories.includes(c.id))
                return list.length ? (
                  <div key={f} className="pe-family">
                    <span>{f}</span>
                    <div className="qoptions">
                      {list.map((c) => (
                        <CatOption key={c.id} c={c} checked={false} onChange={(on) => on && set('categories', [...d.categories, c.id])} />
                      ))}
                    </div>
                  </div>
                ) : null
              })}
            </details>
          </fieldset>

          {/* Contenu */}
          <div className="qinput pe-result">
            <label htmlFor="pe-result">
              Résultat en une phrase <span className="qopt-hint">facultatif, affiché en tête</span>
            </label>
            <textarea id="pe-result" name="result" rows={2} maxLength={300} value={d.result} onChange={(e) => set('result', e.target.value)} placeholder="La cellule tourne en 2 équipes depuis mars, sans opérateur au poste de palettisation." />
          </div>

          {SECTIONS.map((s) =>
            openSec.has(s.key) ? (
              <div key={s.key} className="qinput pe-sec">
                <label htmlFor={`pe-${s.key}`}>
                  {s.label} {!('required' in s) && <span className="qopt-hint">facultatif</span>}
                </label>
                <textarea id={`pe-${s.key}`} name={s.key} rows={s.key === 'description' ? 6 : 5} value={d[s.key]} onChange={(e) => set(s.key, e.target.value)} placeholder={s.hint} />
                {s.key === 'description' && d.description.trim().length < 80 && (
                  <p className="qhelp">{80 - d.description.trim().length} caractères de plus pour publier.</p>
                )}
              </div>
            ) : (
              <input key={s.key} type="hidden" name={s.key} value={d[s.key]} />
            ),
          )}
          {SECTIONS.some((s) => !openSec.has(s.key)) && (
            <p className="pe-more">
              <span className="muted-s">Rubriques facultatives :</span>
              {SECTIONS.filter((s) => !openSec.has(s.key)).map((s) => (
                <button key={s.key} type="button" className="pe-chip" onClick={() => setOpenSec((cur) => new Set(cur).add(s.key))}>
                  <Icon name="plus" /> {s.label}
                </button>
              ))}
            </p>
          )}
          <p className="qhelp">Mise en forme : une ligne vide crée un paragraphe, un « - » en début de ligne crée une liste.</p>

          <div className="qinput">
            <label htmlFor="pe-link">
              <Icon name="external" /> Lien vers le projet <span className="qopt-hint">facultatif : vidéo, article, page client</span>
            </label>
            <input id="pe-link" name="link" value={d.link} onChange={(e) => set('link', e.target.value)} placeholder="https://" />
          </div>
        </form>

        <aside className="pe-side">
          <section className="esp-card pe-box">
            <p className={`pe-state is-${v.status}`}>
              <span aria-hidden="true" /> {v.status === 'published' ? 'Publiée, visible sur votre fiche' : 'Brouillon, invisible sur votre fiche'}
            </p>
          </section>
          <section className="esp-card pe-box">
            <p className="pe-score-line">
              <b>Cas client complet à {checks.score} %</b>
            </p>
            <span className="pj-bar pe-bar">
              <span style={{ width: `${checks.score}%` }} />
            </span>
          </section>
          <section className="esp-card pe-box">
            <p className="pe-eyebrow">Prochaine étape</p>
            {v.status === 'published' ? (
              <>
                <button type="button" className="btn btn-primary pe-btn" disabled={pending} onClick={() => submit('save')}>
                  {pending ? 'Enregistrement…' : 'Enregistrer les modifications'}
                </button>
                <button type="button" className="btn btn-secondary btn-sm pe-btn" disabled={pending} onClick={() => submit('draft')}>
                  Repasser en brouillon
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-primary pe-btn" disabled={pending || !checks.publishable} onClick={() => submit('publish')}>
                  <Icon name="check" /> Publier la réalisation
                </button>
                <p className="muted-s pe-right">
                  {checks.publishable ? 'Tout est prêt.' : `Encore ${checks.missing.length} élément${checks.missing.length > 1 ? 's' : ''} requis`}
                </p>
                {!checks.publishable && (
                  <p className="pe-missing">
                    <span className="muted-s">Pour publier :</span>
                    {checks.missing.map((m) => (
                      <span key={m.key} className="pe-chip is-req">
                        <Icon name="plus" /> {m.label}
                      </span>
                    ))}
                  </p>
                )}
                <button type="button" className="btn btn-secondary btn-sm pe-btn" disabled={pending} onClick={() => submit('save')}>
                  {pending ? 'Enregistrement…' : 'Enregistrer le brouillon'}
                </button>
              </>
            )}
            {msg && (
              <p className="qerr" role="alert">
                {msg}
                {state?.missing?.length ? ` Manque : ${state.missing.join(', ')}.` : ''}
              </p>
            )}
            {ok && !msg && (
              <p className="esp-ok" role="status">
                {ok}
              </p>
            )}
          </section>
          <section className="esp-card pe-box">
            <p className="pe-eyebrow">Pour aller plus loin</p>
            <ul className="pe-checks">
              {checks.optional.map((c) => (
                <li key={c.key} className={c.done ? 'is-done' : ''}>
                  <Icon name={c.done ? 'check' : 'plus'} /> {c.label}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
