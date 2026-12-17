'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { DEPARTEMENTS } from '@/lib/departements'
import { Icon } from './Icons'
import { GoogleRating } from './GoogleRating'

export type DirItem = {
  id: string
  name: string
  slug: string
  href: string
  city: string
  postcode: string
  dept: string
  logo: string | null
  verified: boolean
  trades: string
  tags: string[]
  cats: string[]
  rating: number | null
  reviews: number
  /** Pertinence : fiche vérifiée ou revendiquée, étendue des services, informations complètes. Jamais liée à l'offre payante. */
  score: number
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

const initials = (name: string) =>
  name
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

const PAGE = 20

/** Annuaire classé et filtrable (ville ou code postal, département, spécialité, tri). Rendu côté serveur pour les 20 premiers. */
export function DirectoryList({
  items,
  specialties,
  quoteHref,
}: {
  items: DirItem[]
  specialties: { value: string; label: string }[]
  quoteHref: string
}) {
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('')
  const [spec, setSpec] = useState('')
  const [sort, setSort] = useState<'pertinence' | 'rating' | 'az'>('pertinence')
  const [shown, setShown] = useState(PAGE)

  const depts = useMemo(() => {
    const m = new Map<string, number>()
    for (const it of items) if (it.dept) m.set(it.dept, (m.get(it.dept) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'fr', { numeric: true }))
  }, [items])

  const specs = useMemo(() => specialties.filter((s) => items.some((it) => it.cats.includes(s.value))), [specialties, items])

  const list = useMemo(() => {
    const nq = norm(q)
    const digits = /^\d+$/.test(nq)
    const out = items.filter((it) => {
      if (dept && it.dept !== dept) return false
      if (spec && !it.cats.includes(spec)) return false
      if (nq) {
        if (digits) return it.postcode.startsWith(nq)
        return norm(it.city).includes(nq) || norm(it.name).includes(nq)
      }
      return true
    })
    const byRating = (a: DirItem, b: DirItem) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviews - a.reviews
    return out.sort(
      (a, b) =>
        (sort === 'pertinence' ? b.score - a.score : sort === 'rating' ? byRating(a, b) : 0) || a.name.localeCompare(b.name, 'fr'),
    )
  }, [items, q, dept, spec, sort])

  const reset = () => {
    setQ('')
    setDept('')
    setSpec('')
    setShown(PAGE)
  }
  const filtered = Boolean(q || dept || spec)

  return (
    <div className="dl">
      <div className="dl-bar" role="search">
        <label className="dl-field dl-q">
          <Icon name="pin" />
          <span className="sr-only">Ville ou code postal</span>
          <input
            type="search"
            placeholder="Ville ou code postal"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setShown(PAGE)
            }}
          />
        </label>
        <label className="dl-field">
          <Icon name="globe" />
          <span className="sr-only">Département</span>
          <select
            value={dept}
            onChange={(e) => {
              setDept(e.target.value)
              setShown(PAGE)
            }}
          >
            <option value="">Tous les départements</option>
            {depts.map(([d, n]) => (
              <option key={d} value={d}>
                {d} · {DEPARTEMENTS[d] ?? d} ({n})
              </option>
            ))}
          </select>
        </label>
        {specs.length > 0 && (
          <label className="dl-field">
            <Icon name="layers" />
            <span className="sr-only">Spécialité</span>
            <select
              value={spec}
              onChange={(e) => {
                setSpec(e.target.value)
                setShown(PAGE)
              }}
            >
              <option value="">Toutes les spécialités</option>
              {specs.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="dl-count" aria-live="polite">
          <b>{list.length}</b> prestataire{list.length > 1 ? 's' : ''}
        </p>
        <label className="dl-field dl-sort">
          <span className="sr-only">Trier par</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as 'pertinence' | 'rating' | 'az')}>
            <option value="pertinence">Trier : pertinence</option>
            <option value="rating">Trier : note Google</option>
            <option value="az">Trier : nom (A à Z)</option>
          </select>
        </label>
      </div>

      {filtered && (
        <p className="dl-reset">
          <button type="button" onClick={reset}>
            <Icon name="x" /> Effacer les filtres
          </button>
        </p>
      )}

      {list.length === 0 ? (
        <div className="dl-empty">
          <p>Aucun prestataire ne correspond à ces filtres.</p>
          <p>
            Décrivez votre besoin : un conseiller cherche des prestataires près de chez vous.{' '}
            <Link href={quoteHref}>
              Demander 3 devis <Icon name="arrow" />
            </Link>
          </p>
        </div>
      ) : (
        <ol className="dl-list">
          {list.slice(0, shown).map((it, i) => (
            <li key={it.id} className="dl-row">
              <span className="dl-rank" aria-label={`Rang ${i + 1}`}>
                {i + 1}
              </span>
              <span className="dl-logo" aria-hidden="true">
                {it.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.logo} alt="" width={64} height={64} loading="lazy" />
                ) : (
                  initials(it.name)
                )}
              </span>
              <div className="dl-main">
                <h3>
                  <Link href={it.href}>{it.name}</Link>
                  {it.verified && (
                    <span className="chip-verified">
                      <Icon name="check" /> Vérifiée
                    </span>
                  )}
                </h3>
                <p className="dl-place">
                  {(it.city || it.dept) && (
                    <span>
                      <Icon name="pin" /> {it.city}
                      {it.dept && DEPARTEMENTS[it.dept] ? ` (${DEPARTEMENTS[it.dept]})` : ''}
                    </span>
                  )}
                  {it.rating != null && it.reviews > 0 && <GoogleRating rating={it.rating} reviews={it.reviews} />}
                </p>
                {it.tags.length > 0 && (
                  <ul className="dl-tags">
                    {it.tags.slice(0, 4).map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                    {it.tags.length > 4 && <li className="more">+{it.tags.length - 4}</li>}
                  </ul>
                )}
              </div>
              <div className="dl-act">
                <Link className="btn btn-primary btn-sm" href={`${quoteHref}${quoteHref.includes('?') ? '&' : '?'}prestataire=${encodeURIComponent(it.slug)}`}>
                  Demander un devis
                </Link>
                <Link className="dl-more" href={it.href}>
                  Voir la fiche <Icon name="arrow" />
                </Link>
              </div>
            </li>
          ))}
        </ol>
      )}

      {list.length > shown && (
        <div className="dl-next">
          <button type="button" className="btn btn-secondary" onClick={() => setShown((n) => n + PAGE)}>
            Voir {Math.min(PAGE, list.length - shown)} prestataires de plus
          </button>
          <span>
            {shown} sur {list.length}
          </span>
        </div>
      )}
    </div>
  )
}
