'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { btn, note, primary, task } from './adminUi'

type Tpl = { id: number; name: string }

/** Fiche d'une entreprise : recherche d'adresses sur son site, envoi d'un modèle à cette seule entreprise. */
export function ProspectActions() {
  const { id } = useDocumentInfo()
  const status = useFormFields(([f]) => f.status?.value as string | undefined)
  const [tpls, setTpls] = useState<Tpl[]>([])
  const [tpl, setTpl] = useState<number | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/api/prospection-templates?limit=100&depth=0&select[name]=true&sort=name')
      .then((r) => r.json())
      .then((d: { docs?: Tpl[] }) => {
        setTpls(d.docs ?? [])
        if (d.docs?.[0]) setTpl(d.docs[0].id)
      })
      .catch(() => {})
  }, [])

  if (!id) return <p style={note}>Enregistrez la fiche pour chercher ses e-mails et lui écrire.</p>

  const scrape = async () => {
    setBusy(true)
    const d = await task<{ found: number }>({ action: 'scrape', prospect: id })
    setMsg(d.error ?? (d.found ? `${d.found} adresse(s) trouvée(s). Rechargez la page.` : 'Aucune nouvelle adresse sur le site.'))
    setBusy(false)
  }
  const run = async (action: 'test' | 'send') => {
    if (!tpl) return
    if (action === 'send' && !window.confirm('Envoyer cet e-mail à cette entreprise ?')) return
    setBusy(true)
    const d = await task<{ sent?: number; to?: string }>({ action, template: tpl, prospect: id })
    setMsg(d.error ?? (action === 'test' ? `Test envoyé à ${d.to}.` : d.sent ? 'E-mail envoyé. Rechargez la page.' : 'Pas d’adresse e-mail : rien n’est parti.'))
    setBusy(false)
  }

  return (
    <div style={{ marginBottom: 24 }}>
      <button type="button" disabled={busy} onClick={scrape} style={btn}>
        Chercher les e-mails sur son site
      </button>
      {status === 'optout' ? (
        <p style={note}>Cette entreprise a demandé à ne plus être contactée.</p>
      ) : tpls.length ? (
        <>
          <select value={tpl ?? ''} onChange={(e) => setTpl(Number(e.target.value))} style={{ ...btn, fontWeight: 400 }}>
            {tpls.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <a href={`/taches/prospection?template=${tpl}&prospect=${id}`} target="_blank" rel="noreferrer" style={{ ...btn, display: 'grid', placeItems: 'center', textDecoration: 'none' }}>
            Voir l’aperçu
          </a>
          <button type="button" disabled={busy} onClick={() => run('test')} style={btn}>
            M’envoyer un test
          </button>
          <button type="button" disabled={busy} onClick={() => run('send')} style={primary}>
            Envoyer à cette entreprise
          </button>
        </>
      ) : (
        <p style={note}>
          Écrivez d’abord un <a href="/admin/collections/prospection-templates/create">modèle d’e-mail</a>.
        </p>
      )}
      {msg && <p style={{ ...note, color: '#111' }}>{msg}</p>}
    </div>
  )
}
