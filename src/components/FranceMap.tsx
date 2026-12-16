import Link from 'next/link'
import { CITY_XY, FRANCE_PATH, FRANCE_VIEWBOX } from '@/lib/france-map'
import { Icon } from './Icons'
import { PostcodeLookup } from './PostcodeLookup'

/** Côté de l'étiquette (droite, gauche, haut, bas) pour éviter les chevauchements dans le sud. */
const LABEL: Record<string, 'r' | 'l' | 't' | 'b'> = {
  strasbourg: 'l',
  toulouse: 'l',
  montpellier: 'b',
  avignon: 't',
  marseille: 'b',
  nice: 'r',
}

export type MapCity = { slug: string; name: string; count: number; href: string; depts: string[] }

/**
 * Carte de France des villes qui ont une page (au moins 3 prestataires), avec le classement à côté.
 * Taille du point = nombre réel de prestataires de l'agglomération.
 */
export function FranceMap({ cities }: { cities: MapCity[] }) {
  const ranked = [...cities].sort((a, b) => b.count - a.count)
  const max = Math.max(1, ...ranked.map((c) => c.count))
  const r = (n: number) => 7 + 15 * Math.sqrt(n / max)
  return (
    <div className="qi-map">
      <div className="qi-map-svg">
        <svg viewBox={FRANCE_VIEWBOX} role="img" aria-label="Carte des villes couvertes par Quel Infogérant">
          <path className="land" d={FRANCE_PATH} />
          {ranked
            .slice()
            .reverse()
            .map((c) => {
              const xy = CITY_XY[c.slug]
              if (!xy) return null
              const rad = r(c.count)
              const lb = LABEL[c.slug] ?? 'r'
              const lx = lb === 'l' ? xy[0] - rad - 8 : lb === 'r' ? xy[0] + rad + 8 : xy[0]
              const ly = lb === 't' ? xy[1] - rad - 8 : lb === 'b' ? xy[1] + rad + 19 : xy[1] + 6
              const anchor = lb === 'l' ? 'end' : lb === 'r' ? 'start' : 'middle'
              return (
                <Link key={c.slug} href={c.href} className="city">
                  <circle className="halo" cx={xy[0]} cy={xy[1]} r={rad + 6} />
                  <circle className="dot" cx={xy[0]} cy={xy[1]} r={rad} />
                  <text x={lx} y={ly} textAnchor={anchor}>
                    {c.name}
                  </text>
                  <title>{`${c.name} : ${c.count} prestataires`}</title>
                </Link>
              )
            })}
        </svg>
      </div>
      <div className="qi-map-list">
        <h3>Villes les mieux couvertes</h3>
        <ol>
          {ranked.map((c, i) => (
            <li key={c.slug}>
              <Link href={c.href}>
                <span className="rk">{i + 1}</span>
                <span className="nm">{c.name}</span>
                <span className="ct">{c.count} prestataires</span>
                <Icon name="arrow" />
              </Link>
            </li>
          ))}
        </ol>
        <PostcodeLookup cities={ranked.map(({ slug, name, depts }) => ({ slug, name, depts }))} />
      </div>
    </div>
  )
}
