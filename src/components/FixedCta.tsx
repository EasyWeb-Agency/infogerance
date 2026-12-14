'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Icon } from './Icons'

/** Bouton d'action fixé en bas à droite, affiché une fois le bouton du haut de page dépassé (élément `watch`). */
export function FixedCta({ href, label, watch }: { href: string; label: string; watch: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const el = document.getElementById(watch)
    if (!el) return setShow(true)
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [watch])
  return (
    <Link className={`fixed-cta btn btn-primary${show ? ' on' : ''}`} href={href} aria-hidden={!show} tabIndex={show ? 0 : -1}>
      {label} <Icon name="arrow" />
    </Link>
  )
}
