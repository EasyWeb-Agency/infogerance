import type { Metadata } from 'next'
import '../(site)/site.css'
import './compte.css'
import { Icons } from '@/components/Icons'
import { SITE_URL } from '@/lib/site-url'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Espace entreprise', template: '%s | Quel Infogérant' },
  robots: { index: false, follow: false },
}

/** Espace des marques et prestataires (connexion, inscription, tableau de bord). Jamais indexé. */
export default function CompteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@700;800&display=swap"
        />
      </head>
      <body className="compte">
        <Icons />
        {children}
      </body>
    </html>
  )
}
