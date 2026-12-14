import Link from 'next/link'
import { SITE_URL } from '@/lib/site-url'

/** Fil d'Ariane visible + données structurées BreadcrumbList (adresses absolues, dernier élément = page courante). */
export function Breadcrumb({ items }: { items: { href?: string; label: string }[] }) {
  const abs = (href: string) => (href.startsWith('http') ? href : `${SITE_URL}${href}`)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.label,
      ...(it.href && i < items.length - 1 ? { item: abs(it.href) } : {}),
    })),
  }
  return (
    <nav className="crumbs" aria-label="Fil d'Ariane">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ol>
        {items.map((it, i) => (
          <li key={i}>
            {it.href && i < items.length - 1 ? <Link href={it.href}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
