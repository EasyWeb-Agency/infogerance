import type { MetadataRoute } from 'next'
import { getSitePages } from '@/lib/site-map'
import { SITE_URL } from '@/lib/site-url'

/** sitemap.xml : uniquement les pages indexables (voir src/lib/site-map.ts). */
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL
  return (await getSitePages()).map((p) => ({
    url: `${base}${p.url === '/' ? '' : p.url}`,
    lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
  }))
}
