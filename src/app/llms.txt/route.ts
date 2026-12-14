import { getSitePages } from '@/lib/site-map'
import { SITE_URL } from '@/lib/site-url'

/**
 * /llms.txt : présentation du site pour les assistants d'IA (format llmstxt.org).
 * Même source que le sitemap : seules les pages indexables y figurent. Les fiches entreprise
 * sont résumées par les pages service et ville, pour garder un fichier court.
 */
export const revalidate = 3600

const SECTIONS = ['Quel Infogérant', 'Infogérance', 'Maintenance informatique', 'Cybersécurité', 'Prestataires informatiques', 'Guides d’achat']

export async function GET() {
  const pages = await getSitePages()
  const groups = new Map<string, { url: string; label: string }[]>()
  for (const p of pages) {
    if (p.group === 'Prestataires') continue
    const list = groups.get(p.group) ?? []
    list.push(p)
    groups.set(p.group, list)
  }
  const order = [...groups.keys()].sort((a, b) => {
    const ia = SECTIONS.indexOf(a)
    const ib = SECTIONS.indexOf(b)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })
  const companies = pages.filter((p) => p.group === 'Prestataires').length

  const lines = [
    '# Quel Infogérant',
    '',
    '> Quel Infogérant (quelinfogerant.fr) est un comparateur indépendant de prestataires informatiques pour les entreprises en France : infogérance, maintenance informatique et cybersécurité, par service et par ville, avec demande de 3 devis gratuite.',
    '',
    'Règles éditoriales :',
    '- Les fiches sont établies à partir de sources publiques (site de l’entreprise, registre SIRENE) ; les certifications sont vérifiées auprès des organismes.',
    '- Le classement éditorial ne dépend jamais d’un paiement ; les emplacements payants sont marqués « Sponsorisé ».',
    `- ${companies} fiches entreprise détaillées sont accessibles depuis les pages service et ville ci-dessous.`,
    `- Méthode de classement : ${SITE_URL}/methodologie`,
    `- Demande de devis gratuite auprès de prestataires : ${SITE_URL}/devis`,
    '',
  ]
  for (const g of order) {
    lines.push(`## ${g}`, '')
    for (const p of groups.get(g) ?? []) lines.push(`- [${p.label}](${SITE_URL}${p.url === '/' ? '' : p.url})`)
    lines.push('')
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
