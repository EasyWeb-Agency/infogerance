'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { logout } from '@/app/(compte)/actions'
import { Icon } from './Icons'

export type NavItem = { href: string; label: string; icon: string; badge?: number }

export function EspaceNav({
  company,
  items,
  user,
  plan,
}: {
  company: { name: string; logo: string | null; publicHref: string | null; status: string } | null
  items: NavItem[]
  user: { name: string; initials: string }
  plan: string | null
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])

  return (
    <>
      <div className="esp-mobilebar">
        <Link className="logo" href="/espace">
          Quel Infogérant<span className="dot">.</span>
        </Link>
        <button type="button" className="icon-btn" aria-expanded={open} aria-controls="esp-side" aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOpen((v) => !v)}>
          <Icon name={open ? 'x' : 'menu'} />
        </button>
      </div>
      <aside id="esp-side" className={`esp-side${open ? ' is-open' : ''}`}>
        <Link className="logo esp-logo" href="/">
          Quel Infogérant<span className="dot">.</span>
        </Link>

        <div className="esp-company">
          <span className="esp-company-logo">
            {company?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={company.logo} alt="" />
            ) : (
              <span>{(company?.name ?? '?').slice(0, 2).toUpperCase()}</span>
            )}
          </span>
          <span className="esp-company-text">
            <b>{company?.name ?? 'Fiche en attente'}</b>
            {company?.publicHref ? (
              <Link href={company.publicHref} target="_blank" rel="noopener">
                Voir la fiche publique
              </Link>
            ) : (
              <span>
                {company
                  ? company.status === 'buyer'
                    ? 'Compte acheteur'
                    : company.status === 'published'
                      ? 'Fiche publiée'
                      : 'En cours de vérification'
                  : 'Revendication à valider'}
              </span>
            )}
          </span>
        </div>

        <nav aria-label="Votre espace">
          <ul className="esp-nav">
            {items.map((it) => {
              const active = it.href === '/espace' ? pathname === '/espace' : pathname.startsWith(it.href)
              return (
                <li key={it.href}>
                  <Link href={it.href} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
                    <Icon name={it.icon} /> {it.label}
                    {!!it.badge && <span className="esp-badge">{it.badge}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {plan && (
          <Link href="/espace/offre" className="esp-plan">
            <span>
              <b>Offre</b>
              <small>Voir les offres</small>
            </span>
            <span className="esp-plan-tag">{plan}</span>
          </Link>
        )}

        <div className="esp-user">
          <Link href="/espace/compte" className="esp-user-link">
            <span className="esp-avatar">{user.initials}</span>
            <span>{user.name}</span>
          </Link>
          <form action={logout}>
            <button className="esp-logout" aria-label="Se déconnecter" title="Se déconnecter">
              <Icon name="logout" />
            </button>
          </form>
        </div>
      </aside>
    </>
  )
}
