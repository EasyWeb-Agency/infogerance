/**
 * Petit drapeau rond du pays d'origine d'une marque.
 * Drapeaux : flag-icons (MIT, github.com/lipis/flag-icons), copiés dans /public/flags.
 */

const ISO: Record<string, string> = {
  france: 'fr',
  allemagne: 'de',
  danemark: 'dk',
  japon: 'jp',
  suisse: 'ch',
  'coree du sud': 'kr',
  coree: 'kr',
  chine: 'cn',
  'etats-unis': 'us',
  usa: 'us',
  italie: 'it',
  espagne: 'es',
  suede: 'se',
  'royaume-uni': 'gb',
  'pays-bas': 'nl',
  belgique: 'be',
  autriche: 'at',
  canada: 'ca',
  taiwan: 'tw',
  israel: 'il',
  finlande: 'fi',
  norvege: 'no',
  pologne: 'pl',
  'republique tcheque': 'cz',
  tchequie: 'cz',
  inde: 'in',
  singapour: 'sg',
  australie: 'au',
  portugal: 'pt',
  irlande: 'ie',
  turquie: 'tr',
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

export function countryCode(country?: string | null): string | null {
  if (!country) return null
  return ISO[norm(country)] ?? null
}

/** Drapeau seul (décoratif si le nom du pays est écrit à côté). */
export function Flag({ country, size = 16, label = false }: { country?: string | null; size?: number; label?: boolean }) {
  const code = countryCode(country)
  if (!code) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="flag"
      src={`/flags/${code}.svg`}
      width={size}
      height={size}
      alt={label ? `Drapeau : ${country}` : ''}
      title={country ?? undefined}
      loading="lazy"
    />
  )
}

/** Pastille « drapeau + pays ». */
export function CountryChip({ country }: { country?: string | null }) {
  if (!country) return null
  return (
    <span className="chip-country">
      <Flag country={country} size={14} />
      {country}
    </span>
  )
}
