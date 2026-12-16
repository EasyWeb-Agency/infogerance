'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

export type Slide = { src: string; alt: string; label: string }

const DURATION = 5000

export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [cur, setCur] = useState(0)
  const [paused, setPaused] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const go = useCallback((n: number) => setCur((n + slides.length) % slides.length), [slides.length])

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Sur téléphone et tablette, pas de défilement automatique : les photos se font glisser à la main.
    const small = window.matchMedia('(max-width: 1000px)').matches
    if (paused || reduce || small) return
    timer.current = setTimeout(() => go(cur + 1), DURATION)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [cur, paused, go])

  return (
    <>
      <div className="hero-bg">
        {slides.map((s, i) => (
          <div key={s.src} className={`slide${i === cur ? ' on' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt={s.alt} loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'auto'} />
          </div>
        ))}
      </div>
      <div className={`hero-nav${paused ? ' paused' : ''}`}>
        <div className="wrap">
          <div
            className="htabs"
            role="tablist"
            style={{ ['--dur' as string]: `${DURATION}ms` }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {slides.map((s, i) => (
              <button
                key={s.label + (i === cur ? `-${cur}` : '')}
                role="tab"
                aria-selected={i === cur}
                className={i === cur ? 'on' : i < cur ? 'done' : ''}
                onClick={() => go(i)}
              >
                <span className="bar"><i /></span>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
