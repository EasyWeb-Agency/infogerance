import Link from 'next/link'
import { Icon } from './Icons'
import { rel, type Category, type Provider } from '@/lib/catalog'
import { regionLabel, tradeLabel } from '@/lib/providers'
import { providerHref } from '@/lib/urls'

/** Carte d'annuaire : identité, lieu, métiers, services et certifications. Même rendu quelle que soit l'offre. */
export function ProviderCard({ provider: p }: { provider: Provider }) {
  const place = [p.city, regionLabel(p.region)].filter(Boolean).join(', ')
  const apps = (p.categories ?? []).map((a) => rel<Category>(a)?.name).filter(Boolean) as string[]
  const certified = (p.certifications?.length ?? 0) > 0
  return (
    <article className="dcard">
      <div className="dcard-top">
        <h4>
          <Link href={providerHref(p)}>{p.name}</Link>
        </h4>
        {p.verified && (
          <span className="chip-verified">
            <Icon name="check" /> Vérifiée
          </span>
        )}
      </div>
      {place && (
        <p className="dcard-place">
          <Icon name="pin" /> {place}
        </p>
      )}
      <p className="dcard-trades">{(p.types ?? []).map(tradeLabel).join(' · ')}</p>
      {certified && (
        <p className="dcard-cert">
          <Icon name="award" /> {p.certifications![0].label}
        </p>
      )}
      {apps.length > 0 && (
        <ul className="tags">
          {apps.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
      <Link className="link dcard-more" href={providerHref(p)}>
        Voir la fiche <Icon name="arrow" />
      </Link>
    </article>
  )
}
