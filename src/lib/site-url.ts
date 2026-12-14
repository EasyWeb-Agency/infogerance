/**
 * Adresse publique du site (canoniques, sitemap, robots.txt, liens des e-mails, connexion Google).
 * Sur Vercel : le domaine définitif, quelle que soit la variable NEXT_PUBLIC_SITE_URL
 * (dont la modification dans Vercel demande un code par e-mail). En local : la variable, sinon localhost.
 */
export const PRODUCTION_URL = 'https://www.quelinfogerant.fr'

export const SITE_URL = (process.env.VERCEL ? PRODUCTION_URL : process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
