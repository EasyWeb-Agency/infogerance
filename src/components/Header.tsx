import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@payload-config'
import { AccountLink } from './AccountLink'
import { Icon } from './Icons'

type Item = { kind: 'article' | 'event' | 'news'; text: string; linkLabel?: string | null; url: string; startsAt?: string | null; endsAt?: string | null }

const KIND_ICON: Record<Item['kind'], string> = { article: 'book', event: 'calendar', news: 'bolt' }
const KIND_LABEL: Record<Item['kind'], string> = { article: 'Guide', event: 'Événement', news: 'Actualité' }

async function getAnnouncement(): Promise<Item | null> {
  try {
    const payload = await getPayload({ config })
    const g = (await payload.findGlobal({ slug: 'announcement', depth: 0 })) as { active?: boolean; items?: Item[] }
    if (!g?.active || !g.items?.length) return null
    const now = Date.now()
    return (
      g.items.find(
        (i) => (!i.startsAt || new Date(i.startsAt).getTime() <= now) && (!i.endsAt || new Date(i.endsAt).getTime() >= now),
      ) ?? null
    )
  } catch {
    return null
  }
}

/** Bandeau du haut : article du jour, prochain salon ou grosse actualité (géré dans l'admin). */
export async function TopBar() {
  const a = await getAnnouncement()
  const external = a?.url.startsWith('http')
  return (
    <div className="topbar">
      <div className="wrap">
        <div className="news">
          {a ? (
            <>
              <Icon name={KIND_ICON[a.kind]} />
              <span className="kind">{KIND_LABEL[a.kind]}</span>
              <strong>{a.text}</strong>
              <a href={a.url} {...(external ? { target: '_blank', rel: 'noopener' } : {})}>
                {a.linkLabel || 'En savoir plus'} →
              </a>
            </>
          ) : (
            <strong>Infogérance, maintenance informatique et cybersécurité : comparaison indépendante</strong>
          )}
        </div>
        <div className="util">
          <Link href="/a-propos">À propos</Link>
          <a href="#contact">Contact</a>
          <Link className="util-signup" href="/referencer-mon-entreprise">Inscrire mon entreprise</Link>
          <span>FR</span>
        </div>
      </div>
    </div>
  )
}

const NAV = [
  { href: '/infogerance', label: 'Infogérance' },
  { href: '/maintenance-informatique', label: 'Maintenance' },
  { href: '/cybersecurite', label: 'Cybersécurité' },
  { href: '/prestataires-informatiques', label: 'Prestataires' },
  { href: '/guides', label: 'Guides' },
]

export async function Header() {
  return (
    <header className="site">
      <div className="wrap">
        <Link className="logo" href="/" aria-label="Quel Infogérant, accueil">
          Quel Infogérant<span className="dot">.</span>
        </Link>
        <nav className="main" aria-label="Menu principal">
          {NAV.map((n) => (
            <Link key={n.href} className="mm-trigger" href={n.href}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hactions">
          <Link className="btn btn-sm hbtn-outline" href="/referencer-mon-entreprise">
            Inscrire mon entreprise
          </Link>
          <AccountLink />
          <Link className="btn btn-primary btn-sm hcta" href="/devis">
            Demander 3 devis
          </Link>
        </div>
      </div>
    </header>
  )
}
