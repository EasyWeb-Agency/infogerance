import type React from 'react'

/** Styles communs des boutons d'action dans l'admin (charte Quel Infogérant : rayon 7 px, vert en accent). */
export const btn: React.CSSProperties = { width: '100%', minHeight: 40, padding: '8px 12px', borderRadius: 7, border: '1px solid #111', fontWeight: 600, cursor: 'pointer', marginBottom: 8, background: '#fff', color: '#111' }
export const primary: React.CSSProperties = { ...btn, background: '#2F6FEB', borderColor: '#2F6FEB' }
export const note: React.CSSProperties = { fontSize: 13, color: '#6b7280', margin: '6px 0 0' }

export async function task<T>(body: Record<string, unknown>): Promise<T & { error?: string }> {
  try {
    const res = await fetch('/taches/prospection', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return (await res.json()) as T & { error?: string }
  } catch {
    return { error: 'Erreur réseau' } as T & { error?: string }
  }
}
