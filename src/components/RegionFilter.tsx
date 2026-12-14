'use client'
import { useState, type ReactNode } from 'react'

/** Filtre par région de l'annuaire : les cartes sont rendues côté serveur (toutes présentes pour Google), le filtre ne fait que masquer. */
export function RegionFilter({ regions, children }: { regions: { value: string; label: string; count: number }[]; children: ReactNode }) {
  const [sel, setSel] = useState('')
  const total = regions.reduce((n, r) => n + r.count, 0)
  return (
    <>
      <div className="dir-regions" role="group" aria-label="Filtrer par région">
        <button type="button" aria-pressed={sel === ''} onClick={() => setSel('')}>
          Toutes les régions <span>{total}</span>
        </button>
        {regions.map((r) => (
          <button key={r.value} type="button" aria-pressed={sel === r.value} onClick={() => setSel(r.value)}>
            {r.label} <span>{r.count}</span>
          </button>
        ))}
      </div>
      <div className="dir-filtered" data-filter={sel || undefined}>
        {sel && <style>{`.dir-filtered[data-filter="${sel}"] li[data-region]:not([data-region="${sel}"]){display:none}`}</style>}
        {children}
      </div>
    </>
  )
}
