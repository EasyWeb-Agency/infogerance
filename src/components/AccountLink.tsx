'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

type Me = { name: string; initials: string; image: string | null; href: string }

// Une seule requête par page, même si le lien apparaît dans l'en-tête et dans le menu mobile.
let request: Promise<Me | null> | null = null
const loadMe = () =>
  (request ??= fetch('/espace/moi', { credentials: 'same-origin', cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : { user: null }))
    .then((j: { user: Me | null }) => j.user)
    .catch(() => null))

/** « Connexion », ou le profil (logo ou initiales + nom) quand on est connecté. Les pages étant en cache, on le demande au navigateur. */
export function AccountLink({ variant = 'header' }: { variant?: 'header' | 'mobile' }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    loadMe().then((u) => live && setMe(u))
    return () => {
      live = false
    }
  }, [])

  if (!me) {
    return (
      <Link className={variant === 'header' ? 'hlink' : 'btn btn-secondary'} href="/connexion">
        Connexion
      </Link>
    )
  }
  return (
    <Link className={variant === 'header' ? 'hprofile' : 'btn btn-secondary hprofile-m'} href={me.href} title="Mon espace">
      <span className="hprofile-av" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {me.image ? <img src={me.image} alt="" /> : me.initials}
      </span>
      <span className="hprofile-name">{me.name}</span>
    </Link>
  )
}
