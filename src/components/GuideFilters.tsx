'use client'

import { useMemo, useState } from 'react'
import { Icon } from './Icons'

export type GuideItem = { key: string | number; family: string; topics: string[]; text: string; node: React.ReactNode }

/**
 * Liste des guides filtrable : thème (famille de robots), sujet (prix, location, normes…) et recherche libre.
 * Toutes les cartes sont dans le HTML ; le filtre ne fait que masquer (lisible par les moteurs sans JavaScript).
 */
export function GuideFilters({ items, families, topics }: { items: GuideItem[]; families: string[]; topics: string[] }) {
  const [family, setFamily] = useState<string | null>(null)
  const [topic, setTopic] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const shown = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean)
    return new Set(
      items
        .filter((i) => (!family || i.family === family) && (!topic || i.topics.includes(topic)) && words.every((w) => norm(i.text).includes(w)))
        .map((i) => i.key),
    )
  }, [items, family, topic, q])
  const count = (f: (i: GuideItem) => boolean) => items.filter(f).length

  return (
    <>
      <div className="gf">
        <label className="gf-search">
          <Icon name="search" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un guide (prix, cobot, location…)" aria-label="Rechercher un guide" />
        </label>
        <div className="gf-row" role="group" aria-label="Thème">
          <span className="gf-label">Thème</span>
          <button type="button" aria-pressed={!family} onClick={() => setFamily(null)}>
            Tous <small>{items.length}</small>
          </button>
          {families.map((f) => (
            <button key={f} type="button" aria-pressed={family === f} onClick={() => setFamily(family === f ? null : f)}>
              {f} <small>{count((i) => i.family === f)}</small>
            </button>
          ))}
        </div>
        <div className="gf-row" role="group" aria-label="Sujet">
          <span className="gf-label">Sujet</span>
          <button type="button" aria-pressed={!topic} onClick={() => setTopic(null)}>
            Tous
          </button>
          {topics.map((t) => (
            <button key={t} type="button" aria-pressed={topic === t} onClick={() => setTopic(topic === t ? null : t)}>
              {t} <small>{count((i) => i.topics.includes(t))}</small>
            </button>
          ))}
        </div>
        <p className="gf-count" aria-live="polite">
          {shown.size} guide{shown.size > 1 ? 's' : ''}
          {(family || topic || q) && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setFamily(null)
                setTopic(null)
                setQ('')
              }}
            >
              Effacer les filtres
            </button>
          )}
        </p>
      </div>
      <div className="rgrid rgrid-plain">
        {items.map((i) => (
          <div key={i.key} className="gf-item" hidden={!shown.has(i.key)}>
            {i.node}
          </div>
        ))}
      </div>
      {shown.size === 0 && <p className="gf-empty">Aucun guide ne correspond. Essayez un autre mot ou effacez les filtres.</p>}
    </>
  )
}
