import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icon } from '@/components/Icons'
import { SignupForm, type Option } from '@/components/SignupForm'
import { getClient } from '@/lib/catalog'
import { getSessionUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Référencer mon entreprise' }

type Props = { searchParams: Promise<{ type?: string; fiche?: string }> }

async function options(): Promise<{ categories: Option[]; brands: Option[] }> {
  const payload = await getClient()
  const cats = await payload.find({ collection: 'categories', depth: 1, limit: 500, sort: 'name', overrideAccess: true })
  const categories = cats.docs
    .filter((c) => c.slug !== 'prestataires-informatiques')
    .map((c) => ({ id: c.id, name: c.name, group: (typeof c.parent === 'object' && c.parent?.name) || c.name }))
    .sort((a, b) => a.group.localeCompare(b.group, 'fr') || a.name.localeCompare(b.name, 'fr'))
  return { categories, brands: [] }
}

export default async function CompanySignupPage({ searchParams }: Props) {
  if (await getSessionUser()) redirect('/espace')
  const { type, fiche } = await searchParams
  const kind = type === 'prestataire' || type === 'prestataire' || !type ? 'provider' : null

  if (!kind) {
    return (
      <div className="ob-intro">
        <h1>Quel type de profil ?</h1>
        <p className="ob-lead">Sélectionnez votre type de compte.</p>
        <div className="auth-choices">
          <Link className="auth-create" href="/inscription/entreprise?type=prestataire">
            <span className="auth-create-ico">
              <Icon name="wrench" />
            </span>
            <span className="auth-create-txt">
              <strong>Prestataire</strong>
              <span>Infogérant, maintenance informatique, cybersécurité, cloud, réseau</span>
            </span>
            <Icon name="chev-r" />
          </Link>
          <Link className="auth-create" href="/inscription/entreprise?type=marque">
            <span className="auth-create-ico">
              <Icon name="bot" />
            </span>
            <span className="auth-create-txt">
              <strong>Marque</strong>
              <span>Infogérant, maintenance, cybersécurité</span>
            </span>
            <Icon name="chev-r" />
          </Link>
        </div>
      </div>
    )
  }

  const { categories, brands } = await options()
  return (
    <>
      <div className="ob-intro">
        <h1>{kind === 'provider' ? 'Inscrivez votre entreprise' : 'Inscrivez votre marque'}</h1>
        <p className="ob-lead">Gratuit, en quelques minutes. Recevez des demandes de projets qualifiées.</p>
      </div>
      <SignupForm kind={kind} categories={categories} brands={brands} initialQuery={(fiche ?? '').slice(0, 80)} />
    </>
  )
}
