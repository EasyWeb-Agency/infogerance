import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import './site.css'
import { Header, TopBar } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Icons } from '@/components/Icons'
import { ContactModal } from '@/components/ContactModal'
import { ExitIntent } from '@/components/ExitIntent'
import { SITE_URL } from '@/lib/site-url'

export const metadata: Metadata = withOg({
  metadataBase: new URL(SITE_URL),
  title: { default: 'Quel Infogérant – Comparez les prestataires informatiques', template: '%s | Quel Infogérant' },
  description:
    'Trouvez le bon expert en infogérance, maintenance informatique et cybersécurité. Recevez gratuitement 3 devis de prestataires vérifiés.',
}, { heading: 'Trouvez le bon expert en infogérance et cybersécurité.' })

export default function SiteLayout({ children }: { children: React.ReactNode }) {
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
      <body>
        <Icons />
        <TopBar />
        <Header />
        <main>{children}</main>
        <Footer />
        <ContactModal />
        <ExitIntent />
      </body>
    </html>
  )
}
