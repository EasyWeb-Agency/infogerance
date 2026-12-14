import type { Metadata } from 'next'

/**
 * Aperçu de lien (WhatsApp, LinkedIn, Slack, iMessage…) : titre, description et image 1200 × 630
 * générée par /og pour chaque page. À appliquer à toutes les métadonnées de page.
 */
export type OgOptions = {
  /** Titre affiché sur l'image (par défaut : le title de la page, sans « | Quel Infogérant »). */
  heading?: string
  /** Surtitre sur l'image (catégorie, type de page). */
  kicker?: string
  /** Photo affichée à droite : chemin du site (/img/…, /api/media/…) ou URL Vercel Blob. */
  image?: string | null
  /** Photo détourée (fiche produit) : affichée entière sur fond blanc. */
  contain?: boolean
  type?: 'website' | 'article'
}

const titleText = (t: Metadata['title']) =>
  typeof t === 'string' ? t : t && typeof t === 'object' && 'absolute' in t ? t.absolute : t && typeof t === 'object' && 'default' in t ? t.default : undefined

export function ogImageUrl({ heading, kicker, image, contain }: OgOptions) {
  const q = new URLSearchParams()
  if (heading) q.set('t', heading)
  if (kicker) q.set('k', kicker)
  if (image) q.set('i', image)
  if (image && contain) q.set('f', 'contain')
  return `/og?${q.toString()}`
}

export function withOg(meta: Metadata, opts: OgOptions = {}): Metadata {
  const title = titleText(meta.title) ?? undefined
  const description = meta.description ?? undefined
  const canonical = meta.alternates?.canonical
  const url = typeof canonical === 'string' ? canonical : undefined
  const image = { url: ogImageUrl({ ...opts, heading: opts.heading ?? title?.replace(/\s*\|\s*Quel Infogérant$/, '') }), width: 1200, height: 630, alt: title ?? 'Quel Infogérant' }
  return {
    ...meta,
    openGraph: {
      siteName: 'Quel Infogérant',
      locale: 'fr_FR',
      type: opts.type ?? 'website',
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      ...(url ? { url } : {}),
      ...meta.openGraph,
      images: [image],
    },
    twitter: { card: 'summary_large_image', ...(title ? { title } : {}), ...(description ? { description } : {}), images: [image.url] },
  }
}

type WithImage = { image?: unknown }
/** Photo du premier robot qui en a une (pour l'aperçu d'une fiche ou d'une marque). */
export function firstImage(robots: WithImage[]) {
  for (const r of robots) {
    const m = r.image as { url?: string | null; sizes?: { card?: { url?: string | null } } } | null | undefined
    if (m && typeof m === 'object') return m.sizes?.card?.url || m.url || null
  }
  return null
}
