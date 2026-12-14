'use client'
import { useState } from 'react'

/** Bouton « Copier le code » : copie un texte dans le presse-papiers et confirme pendant 2 secondes. */
export function CopyButton({ text, label = 'Copier le code' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 2000)
        } catch {
          setDone(false)
        }
      }}
    >
      {done ? 'Code copié' : label}
    </button>
  )
}
