'use client'

import { useState } from 'react'
import { Icon } from './Icons'

/**
 * Vidéo YouTube « légère » : vignette et bouton, le lecteur (youtube-nocookie) ne se charge qu'au clic.
 * Rien n'est envoyé à YouTube avant que le visiteur lance la vidéo.
 */
export function YouTubeLite({ id, title, channel }: { id: string; title: string; channel: string }) {
  const [play, setPlay] = useState(false)
  return (
    <figure className="yt">
      <div className="yt-frame">
        {play ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button type="button" className="yt-btn" onClick={() => setPlay(true)} aria-label={`Lire la vidéo : ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`} alt="" loading="lazy" />
            <span className="yt-play">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <figcaption>
        <b>{title}</b>
        <span>
          Vidéo : {channel} · <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`} target="_blank" rel="noopener nofollow">voir sur YouTube <Icon name="external" /></a>
        </span>
      </figcaption>
    </figure>
  )
}
