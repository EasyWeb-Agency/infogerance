import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site-url'

/** robots.txt : tout le site public, sauf l'admin, l'API, l'espace entreprise et les pages de compte. */
export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL
  return {
    rules: [
      {
        userAgent: '*',
        // Les photos sont servies par /api/media/ : à laisser ouvert pour Google Images et les résultats enrichis.
        allow: ['/', '/api/media/'],
        disallow: ['/admin', '/api/', '/espace', '/connexion', '/auth/', '/inscription', '/mot-de-passe-oublie', '/reinitialiser-mot-de-passe', '/prospection/', '/taches/', '/apercu-fiche'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  }
}
