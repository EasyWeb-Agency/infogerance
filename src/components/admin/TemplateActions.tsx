'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { btn, note, primary, task } from './adminUi'

/** Modèle d'e-mail : nombre d'entreprises concernées, aperçu, test à soi-même, envoi par lots de 25. */
export function TemplateActions() {
  const { id } = useDocumentInfo()
  const [count, setCount] = useState<number | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    task<{ count: number }>({ action: 'count', template: id }).then((d) => setCount(d.error ? null : d.count))
  }, [id, msg])

  if (!id) return <p style={note}>Enregistrez le modèle pour voir l’aperçu, le tester et l’envoyer.</p>

  const test = async () => {
    setBusy(true)
    const d = await task<{ to: string; example: string }>({ action: 'test', template: id })
    setMsg(d.error ?? `Test envoyé à ${d.to} (exemple : ${d.example}). Enregistrez vos modifications avant un nouveau test.`)
    setBusy(false)
  }
  const send = async () => {
    const n = Math.min(count ?? 0, 25)
    if (!n || !window.confirm(`Envoyer cet e-mail à ${n} entreprise(s) ? L’envoi ne peut pas être annulé.`)) return
    setBusy(true)
    const d = await task<{ sent: number; total: number; left: number }>({ action: 'send', template: id })
    setMsg(d.error ?? `Envoyé à ${d.sent} entreprise(s) sur ${d.total}. Reste ${d.left}.`)
    setBusy(false)
  }

  return (
    <div style={{ marginBottom: 24 }}>
      <p style={{ fontSize: 14, margin: '0 0 10px' }}>
        <strong>{count ?? '…'}</strong> entreprise(s) concernée(s) maintenant.
      </p>
      <a href={`/taches/prospection?template=${id}`} target="_blank" rel="noreferrer" style={{ ...btn, display: 'grid', placeItems: 'center', textDecoration: 'none' }}>
        Voir l’aperçu
      </a>
      <button type="button" disabled={busy} onClick={test} style={btn}>
        M’envoyer un test
      </button>
      <button type="button" disabled={busy || !count} onClick={send} style={primary}>
        Envoyer aux {Math.min(count ?? 0, 25)} suivantes
      </button>
      <p style={note}>Par lots de 25 pour protéger la réputation de l’adresse d’envoi. Les entreprises « Ne plus contacter » ne reçoivent jamais rien.</p>
      {msg && <p style={{ ...note, color: '#111' }}>{msg}</p>}
    </div>
  )
}
