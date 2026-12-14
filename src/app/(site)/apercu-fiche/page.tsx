import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ProviderProfile } from '@/components/ProviderProfile'
import { getCompany, isStaffUser, requireUser } from '@/lib/session'
import type { Provider } from '@/payload-types'

/** Aperçu de la fiche publique par l'entreprise elle-même, publiée ou non. Jamais indexé. */
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Aperçu de ma fiche', robots: { index: false, follow: false } }

export default async function PreviewPage() {
  const user = await requireUser('/apercu-fiche')
  if (isStaffUser(user)) redirect('/admin')
  const company = await getCompany(user)
  if (!company) redirect('/espace')
  if (company.kind === 'provider') return <ProviderProfile p={company.doc as Provider} preview />
  if (company.doc.status === 'published') redirect(`/marques/${company.doc.slug}`)
  return (
    <section className="sec">
      <div className="wrap narrow">
        <h1>Aperçu de votre page marque</h1>
        <p>Votre fiche sera visible dès sa publication par l’équipe Quel Infogérant. En attendant, complétez votre fiche : présentation, logo, bannière et robots.</p>
        <p>
          <Link className="btn btn-primary" href="/espace/fiche">
            Compléter ma fiche
          </Link>
        </p>
      </div>
    </section>
  )
}
