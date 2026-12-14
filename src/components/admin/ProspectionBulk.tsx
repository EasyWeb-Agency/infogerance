'use client'

import { useRef, useState } from 'react'
import { btn, note, primary, task } from './adminUi'

/** Haut de la liste « Entreprises à prospecter » : import des fiches Quel Infogérant et recherche d'adresses sur les sites. */
export function ProspectionBulk() {
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const stop = useRef(false)

  const importAll = async () => {
    setBusy(true)
    setMsg('Import en cours…')
    const d = await task<{ created: number }>({ action: 'import' })
    setMsg(d.error ?? `${d.created} entreprise(s) ajoutée(s). Rechargez la page.`)
    setBusy(false)
  }

  const scrapeAll = async () => {
    setBusy(true)
    stop.current = false
    let done = 0
    let found = 0
    for (;;) {
      const d = await task<{ done: number; found: number; left: number }>({ action: 'scrape' })
      if (d.error) {
        setMsg(d.error)
        break
      }
      done += d.done
      found += d.found
      setMsg(`${done} site(s) parcouru(s), adresse trouvée pour ${found}. Reste ${d.left}.`)
      if (!d.left || !d.done || stop.current) break
    }
    setMsg((m) => `${m ?? ''} Terminé : rechargez la page.`)
    setBusy(false)
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start', margin: '0 0 20px', padding: 16, border: '1px solid #e7e9eb', borderRadius: 6 }}>
      <div style={{ flex: '1 1 260px' }}>
        <button type="button" disabled={busy} onClick={importAll} style={{ ...primary, marginBottom: 4 }}>
          Importer les entreprises référencées
        </button>
        <p style={note}>Ajoute les marques et prestataires publiés qui ne sont pas encore dans la liste.</p>
      </div>
      <div style={{ flex: '1 1 260px' }}>
        {busy ? (
          <button type="button" onClick={() => (stop.current = true)} style={{ ...btn, marginBottom: 4 }}>
            Arrêter après ce lot
          </button>
        ) : (
          <button type="button" onClick={scrapeAll} style={{ ...btn, marginBottom: 4 }}>
            Chercher les e-mails sur les sites
          </button>
        )}
        <p style={note}>Parcourt l’accueil, la page contact et les mentions légales des entreprises « Sans e-mail ». Chaque adresse garde sa page d’origine.</p>
      </div>
      <div style={{ flex: '1 1 260px', fontSize: 13, color: '#262626' }}>
        <strong>Envoyer :</strong> ouvrez <a href="/admin/collections/prospection-templates">Modèles d’e-mail</a>, écrivez le texte, testez, puis envoyez par lots de 25.
      </div>
      {msg && <p style={{ ...note, flexBasis: '100%', color: '#111' }}>{msg}</p>}
    </div>
  )
}
