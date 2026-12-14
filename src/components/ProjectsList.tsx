'use client'

import Link from 'next/link'
import { startTransition, useActionState, useEffect, useState } from 'react'
import { saveProjectOrder } from '@/app/(compte)/project-actions'
import { Notice } from './AuthForms'
import { Icon } from './Icons'

export type ProjectItem = { rowId: string; title: string; client: string; thumb: string | null; status: 'draft' | 'published'; score: number; missing: number }

/** Liste des réalisations de l'espace : ordre de la fiche publique (glisser ou flèches), suppression, accès à l'éditeur. */
export function ProjectsList({ initial }: { initial: ProjectItem[] }) {
  const [state, action, pending] = useActionState(saveProjectOrder, null)
  const [rows, setRows] = useState(initial)
  const [dragId, setDragId] = useState<string | null>(null)
  const signature = initial.map((r) => `${r.rowId}:${r.status}:${r.score}`).join('|')
  useEffect(() => {
    setRows(initial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])
  const dirty = rows.map((r) => r.rowId).join() !== initial.map((r) => r.rowId).join()

  const move = (from: number, to: number) =>
    setRows((cur) => {
      if (to < 0 || to >= cur.length || from === to) return cur
      const next = [...cur]
      const [r] = next.splice(from, 1)
      next.splice(to, 0, r)
      return next
    })

  const save = () => {
    const fd = new FormData()
    rows.forEach((r) => fd.append('rowId', r.rowId))
    startTransition(() => action(fd))
  }

  if (!rows.length && !initial.length)
    return (
      <section className="esp-card pj-empty">
        <Icon name="image" />
        <h2>Aucune réalisation pour l’instant</h2>
        <p className="muted-s">
          Les acheteurs regardent d’abord les projets menés. Ajoutez votre premier cas client : le contexte, la solution, les photos.
        </p>
        <Link className="btn btn-primary" href="/espace/realisations/nouvelle">
          <Icon name="plus" /> Ajouter une réalisation
        </Link>
      </section>
    )

  return (
    <div className="pj-listwrap">
      {rows.length > 1 && <p className="muted-s pj-order-help">L’ordre ci-dessous est celui de votre fiche publique. Glissez une carte ou utilisez les flèches.</p>}
      <ol className="pj-list">
        {rows.map((r, i) => (
          <li
            key={r.rowId}
            className={`esp-card pj-card${dragId === r.rowId ? ' is-drag' : ''}`}
            onDragOver={(e) => dragId && e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const from = rows.findIndex((x) => x.rowId === dragId)
              if (from >= 0) move(from, i)
              setDragId(null)
            }}
          >
            <div className="pj-card-head">
              <span
                className="pj-grip"
                draggable
                onDragStart={(e) => {
                  setDragId(r.rowId)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDragEnd={() => setDragId(null)}
                title="Glisser pour déplacer"
                aria-hidden="true"
              >
                <Icon name="grip" />
              </span>
              <Link className="pj-thumb" href={`/espace/realisations/${r.rowId}`} tabIndex={-1} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.thumb ? <img src={r.thumb} alt="" /> : <Icon name="image" />}
              </Link>
              <span className="pj-card-txt">
                <Link href={`/espace/realisations/${r.rowId}`}>
                  <strong>{r.title}</strong>
                </Link>
                <span>{r.client || 'Client à renseigner'}</span>
              </span>
              <span className="pj-score" title={`Cas client complet à ${r.score} %`}>
                <span className="pj-bar">
                  <span style={{ width: `${r.score}%` }} />
                </span>
                {r.score} %
              </span>
              <span className={`pj-status is-${r.status}`}>{r.status === 'published' ? 'Publiée' : r.missing ? 'Brouillon' : 'Prête à publier'}</span>
              <span className="pj-card-actions">
                <button type="button" className="esp-iconbtn pj-move" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Monter « ${r.title} »`}>
                  <Icon name="up" />
                </button>
                <button type="button" className="esp-iconbtn pj-move" disabled={i === rows.length - 1} onClick={() => move(i, i + 1)} aria-label={`Descendre « ${r.title} »`}>
                  <Icon name="down" />
                </button>
                <Link className="btn btn-secondary btn-sm" href={`/espace/realisations/${r.rowId}`}>
                  <Icon name="pencil" /> Modifier
                </Link>
                <button
                  type="button"
                  className="esp-iconbtn"
                  onClick={() => {
                    if (window.confirm(`Supprimer « ${r.title} » ? Enregistrez ensuite pour confirmer.`)) setRows((cur) => cur.filter((x) => x.rowId !== r.rowId))
                  }}
                  aria-label={`Supprimer « ${r.title} »`}
                >
                  <Icon name="trash" />
                </button>
              </span>
            </div>
          </li>
        ))}
      </ol>
      {(dirty || state) && (
        <div className="esp-savebar">
          <Notice state={state} />
          {dirty && (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setRows(initial)} disabled={pending}>
                Annuler
              </button>
              <button type="button" className="btn btn-primary" onClick={save} disabled={pending}>
                {pending ? 'Enregistrement…' : 'Enregistrer l’ordre'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
