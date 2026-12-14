import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import '../(site)/site.css'
import { Icons } from '@/components/Icons'
import { ExitIntent } from '@/components/ExitIntent'
import { SITE_URL } from '@/lib/site-url'

/** Gabarit du tunnel de demande de devis : sans menu ni pied de page, pour rester concentré sur la demande. */
export const metadata: Metadata = withOg({
  metadataBase: new URL(SITE_URL),
  title: { default: 'Demande de devis | Quel Infogérant', template: '%s | Quel Infogérant' },
}, { heading: 'Recevez gratuitement 3 devis de prestataires informatiques' })

export default function TunnelLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="tn-body">
        <Icons />
        {children}
        <ExitIntent />
      </body>
    </html>
  )
}
