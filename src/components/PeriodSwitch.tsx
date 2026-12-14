'use client'

import { useState, type ReactNode } from 'react'

/** Bascule mensuel / annuel de la page Tarifs : les prix des deux périodes sont rendus, le CSS affiche ceux de la période choisie. */
export function PeriodSwitch({ note, children }: { note?: string | null; children: ReactNode }) {
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly')
  return (
    <div className="pr-period" data-period={period}>
      <div className="pr-switch" role="radiogroup" aria-label="Période de facturation">
        <button type="button" role="radio" aria-checked={period === 'monthly'} onClick={() => setPeriod('monthly')}>
          Mensuel
        </button>
        <button type="button" role="radio" aria-checked={period === 'annual'} onClick={() => setPeriod('annual')}>
          Annuel{note ? <span className="pr-switch-note">{note}</span> : null}
        </button>
      </div>
      {children}
    </div>
  )
}
