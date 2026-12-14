'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PublicProject } from '@/lib/projects'
import { Icon } from './Icons'
import { PlainText } from './PlainText'

/**
 * Réalisations d'une fiche entreprise : cartes, puis fenêtre de détail (photos, contexte, solution, résultats),
 * avec précédent / suivant. Tout le détail est dans le HTML (fenêtres fermées) : lisible par Google sans clic.
 */
export function ProjectPortfolio({ projects, company, quoteHref }: { projects: PublicProject[]; company: string; quoteHref: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const [photo, setPhoto] = useState(0)
  const refs = useRef<(HTMLDialogElement | null)[]>([])

  const show = useCallback((i: number | null) => {
    refs.current.forEach((d, j) => {
      if (!d) return
      if (j === i && !d.open) d.showModal()
      if (j !== i && d.open) d.close()
    })
    setOpen(i)
    setPhoto(0)
    const hash = i === null ? '' : `#${projects[i].anchor}`
    history.replaceState(null, '', `${location.pathname}${location.search}${hash}`)
  }, [projects])

  // Lien direct vers une réalisation (#projet-2) : la fenêtre s'ouvre.
  useEffect(() => {
    const i = projects.findIndex((p) => `#${p.anchor}` === location.hash)
    if (i >= 0) show(i)
  }, [projects, show])

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && open < projects.length - 1) show(open + 1)
      if (e.key === 'ArrowLeft' && open > 0) show(open - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, projects.length, show])

  return (
    <>
      <ul className="pf-grid">
        {projects.map((p, i) => (
          <li key={p.key} className="pf-card">
            <button type="button" className="pf-hit" onClick={() => show(i)} aria-haspopup="dialog" aria-label={`Voir la réalisation « ${p.title} »`} />
            <div className="pf-img">
              {p.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.photos[0].src} alt={p.photos[0].alt} loading="lazy" />
              ) : (
                <Icon name="image" />
              )}
              {p.photos.length > 1 && (
                <span className="pf-count">
                  <Icon name="image" /> {p.photos.length}
                </span>
              )}
            </div>
            <div className="pf-body">
              {p.client && (
                <p className="pf-client">
                  <Icon name="building" /> {p.client}
                </p>
              )}
              <h3>{p.title}</h3>
              {(p.result || p.sections[0]) && <p className="pf-excerpt">{p.result || p.sections[0].text}</p>}
              {p.duration && (
                <p className="pf-meta">
                  <Icon name="calendar" /> {p.duration}
                </p>
              )}
              {p.categories.length > 0 && (
                <ul className="pf-tags">
                  {p.categories.slice(0, 2).map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                  {p.categories.length > 2 && <li>+{p.categories.length - 2}</li>}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ul>

      {projects.map((p, i) => (
        <dialog
          key={p.key}
          id={p.anchor}
          ref={(el) => {
            refs.current[i] = el
          }}
          className="pf-dialog"
          aria-labelledby={`${p.anchor}-t`}
          onClose={() => open === i && show(null)}
          onClick={(e) => e.target === e.currentTarget && show(null)}
        >
          <div className="pf-dlg">
            <div className="pf-dlg-scroll">
              <header className="pf-dlg-head">
                {p.client && (
                  <p className="pf-client">
                    <Icon name="building" />
                    <span>
                      <b>{p.client}</b>
                      {p.clientCity && <span>{p.clientCity}</span>}
                    </span>
                  </p>
                )}
                <button type="button" className="pf-close" onClick={() => show(null)} aria-label="Fermer">
                  <Icon name="x" />
                </button>
              </header>
              <h2 id={`${p.anchor}-t`}>{p.title}</h2>
              <p className="pf-dlg-meta">
                {p.duration && (
                  <span>
                    <Icon name="calendar" /> {p.duration}
                  </span>
                )}
                {p.sector && (
                  <span>
                    <Icon name="tag" /> {p.sector}
                  </span>
                )}
                {p.categories.length > 0 && (
                  <span>
                    <Icon name="bot" /> {p.categories.join(', ')}
                  </span>
                )}
              </p>

              {p.photos.length > 0 && (
                <div className="pf-gallery">
                  <div className="pf-main-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.photos[open === i ? photo : 0]?.full} alt={p.photos[open === i ? photo : 0]?.alt} loading="lazy" />
                    {p.photos.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="pf-nav is-prev"
                          aria-label="Photo précédente"
                          onClick={() => setPhoto((x) => (x - 1 + p.photos.length) % p.photos.length)}
                        >
                          <Icon name="back" />
                        </button>
                        <button type="button" className="pf-nav is-next" aria-label="Photo suivante" onClick={() => setPhoto((x) => (x + 1) % p.photos.length)}>
                          <Icon name="chev-r" />
                        </button>
                      </>
                    )}
                  </div>
                  {p.photos.length > 1 && (
                    <ul className="pf-thumbs">
                      {p.photos.map((ph, j) => (
                        <li key={ph.id}>
                          <button type="button" aria-pressed={open === i && photo === j} onClick={() => setPhoto(j)} aria-label={`Photo ${j + 1}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={ph.src} alt="" loading="lazy" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {p.result && (
                <div className="pf-result">
                  <span>Résultat</span>
                  <p>{p.result}</p>
                </div>
              )}
              {p.sections.map((s) => (
                <div key={s.heading} className="pf-sec">
                  <h3>{s.heading}</h3>
                  <PlainText text={s.text} />
                </div>
              ))}
              {p.link && (
                <p className="pf-link">
                  <a href={p.link} target="_blank" rel="noopener nofollow">
                    Voir le projet <Icon name="external" />
                  </a>
                </p>
              )}
            </div>
            <footer className="pf-dlg-foot">
              <span className="pf-pager">
                <button type="button" disabled={i === 0} onClick={() => show(i - 1)}>
                  <Icon name="back" /> Précédent
                </button>
                <span>
                  {i + 1} / {projects.length}
                </span>
                <button type="button" disabled={i === projects.length - 1} onClick={() => show(i + 1)}>
                  Suivant <Icon name="chev-r" />
                </button>
              </span>
              <span className="pf-cta">
                <span>Un projet proche du vôtre ?</span>
                <Link className="btn btn-primary btn-sm" href={quoteHref} onClick={() => show(null)}>
                  Contacter {company}
                </Link>
              </span>
            </footer>
          </div>
        </dialog>
      ))}
    </>
  )
}
