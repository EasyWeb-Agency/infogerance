'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useState } from 'react'

/** Boutons de l'envoi newsletter dans l'admin : aperçu, test à soi-même, envoi aux abonnés (avec confirmation). */
export function NewsletterActions() {
  const { id } = useDocumentInfo()
  const status = useFormFields(([fields]) => fields.status?.value as string | undefined)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!id) return <p style={{ fontSize: 13, color: '#6b7280' }}>Enregistrez l’envoi pour voir l’aperçu et l’envoyer.</p>

  const call = async (mode: 'test' | 'all') => {
    if (mode === 'all' && !window.confirm('Envoyer cette newsletter à tous les abonnés confirmés ? L’envoi ne peut pas être annulé.')) return
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch('/taches/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, mode }) })
      const d = (await res.json()) as { sent?: number; total?: number; to?: string; error?: string }
      if (!res.ok) setMsg(d.error ?? 'Erreur')
      else if (mode === 'test') setMsg(`Test envoyé à ${d.to}. Pensez à enregistrer vos modifications avant un nouveau test.`)
      else setMsg(`Envoyé à ${d.sent} abonné(s) sur ${d.total}. Rechargez la page.`)
    } catch {
      setMsg('Erreur réseau')
    }
    setBusy(false)
  }

  const btn: React.CSSProperties = { width: '100%', height: 40, borderRadius: 7, border: '1px solid #111', fontWeight: 600, cursor: 'pointer', marginBottom: 8 }
  return (
    <div style={{ marginBottom: 24 }}>
      <a href={`/taches/newsletter?id=${id}`} target="_blank" rel="noreferrer" style={{ ...btn, display: 'grid', placeItems: 'center', background: '#fff', color: '#111', textDecoration: 'none' }}>
        Voir l’aperçu
      </a>
      <button type="button" disabled={busy} onClick={() => call('test')} style={{ ...btn, background: '#fff', color: '#111' }}>
        M’envoyer un test
      </button>
      {status === 'draft' || !status ? (
        <button type="button" disabled={busy} onClick={() => call('all')} style={{ ...btn, background: '#2F6FEB', borderColor: '#2F6FEB', color: '#111' }}>
          Envoyer aux abonnés
        </button>
      ) : (
        <p style={{ fontSize: 13, color: '#6b7280' }}>Cet envoi est parti.</p>
      )}
      {msg && <p style={{ fontSize: 13, margin: '6px 0 0' }}>{msg}</p>}
    </div>
  )
}
