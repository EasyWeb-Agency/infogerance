import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Génération des pages au build : un seul processus, pour ne pas saturer le pooler Supabase (mode session, plan gratuit).
  // cpus : génération des pages au build en un seul processus. bodySizeLimit : le logo envoyé à l'inscription (2 Mo au plus) dépassait la limite de 1 Mo des actions serveur ; 4 Mo pour les photos des réalisations (Vercel refuse au-delà de 4,5 Mo).
  experimental: { cpus: 1, serverActions: { bodySizeLimit: '4mb' } },
  staticPageGenerationTimeout: 180,
  images: { formats: ['image/avif', 'image/webp'] },
  // Polices des images de partage (/og) : lues sur disque, à embarquer dans la fonction.
  outputFileTracingIncludes: { '/og': ['./src/assets/fonts/**'] },
  // Le contact est une pop-up : l'ancienne adresse l'ouvre depuis l'accueil.
  async redirects() {
    return [
      // Ancienne page Cookies (signalée en 404 par la Search Console) : les cookies sont décrits dans la page Confidentialité.
      { source: '/cookies', destination: '/confidentialite', permanent: true },
      { source: '/contact', destination: '/#contact', permanent: false },
      // Variantes de domaine → domaine principal (une seule version du site pour Google).
      { source: '/:path*', has: [{ type: 'host', value: 'quelinfogerant.com' }], destination: 'https://www.quelinfogerant.fr/:path*', permanent: true },
      { source: '/:path*', has: [{ type: 'host', value: 'www.quelinfogerant.com' }], destination: 'https://www.quelinfogerant.fr/:path*', permanent: true },
      { source: '/demande-de-devis', destination: '/devis', permanent: true },
    ]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
