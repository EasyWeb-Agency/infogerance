import Link from 'next/link'
import { Icon } from '@/components/Icons'
import { PREVIEW_HREF } from '@/lib/company'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { ProfileForm, type ProfileValues } from '@/components/ProfileForm'
import { getClient, logoUrl, rel, type Category } from '@/lib/catalog'
import { FRENCH_REGIONS } from '@/lib/fields'
import { getCompany, requireUser } from '@/lib/session'
import type { Media, Provider } from '@/payload-types'

export const metadata: Metadata = { title: 'Ma fiche' }

const idList = (v: unknown) => (Array.isArray(v) ? v.map((x) => (typeof x === 'object' && x ? (x as { id: number }).id : (x as number))) : [])

export default async function FichePage() {
  const user = await requireUser('/espace/fiche')
  if (user.role === 'buyer') redirect('/espace')
  const company = await getCompany(user)
  if (!company)
    return (
      <div className="esp-page">
        <header className="esp-head">
          <h1>Ma fiche</h1>
          <p>Vous pourrez modifier la fiche dès que l’équipe Quel Infogérant aura validé votre revendication.</p>
        </header>
      </div>
    )

  const payload = await getClient()
  const cats = await payload.find({ collection: 'categories', depth: 1, limit: 200, sort: 'name' })

  const d = company.doc
  const p = d as Provider
  const v: ProfileValues = {
    kind: company.kind,
    name: d.name,
    logo: logoUrl(d),
    banner: (() => {
      const b = rel<Media>((d as Provider).banner)
      return b?.url ?? null
    })(),
    summary: d.summary ?? '',
    website: d.website ?? '',
    phone: d.phone ?? '',
    email: d.email ?? '',
    siren: d.siren ?? '',
    vat: d.vat ?? '',
    foundedYear: d.foundedYear ? String(d.foundedYear) : '',
    languages: (d as Provider).languages ?? [],
    certifications: (p.certifications ?? []).map((c) => ({ label: c.label, url: c.url ?? '' })),
    certificationRequests: ((p as { certificationRequests?: { label: string; url?: string | null }[] }).certificationRequests ?? []).map((c) => ({
      label: c.label,
      url: c.url ?? '',
    })),
    categories: idList(d.categories),
    types: company.kind === 'provider' ? (p.types ?? []) : [],
    city: p.city ?? '',
    postcode: p.postcode ?? '',
    region: p.region ?? '',
    serviceArea: p.serviceArea ?? [],
    brands: [],
    employees: p.employees ?? '',
    country: '',
    headquarters: '',
    frenchPresence: 'unknown',
  }

  return (
    <div className="esp-page">
      <header className="esp-head esp-head-row">
        <div>
          <h1>Ma fiche</h1>
          <p>Ce que les acheteurs voient de votre entreprise. Les informations servent aussi à vous attribuer les bons projets.</p>
        </div>
        <Link className="btn btn-primary" href={PREVIEW_HREF} target="_blank" rel="noopener">
          <Icon name="eye" /> Voir ma fiche publique
        </Link>
      </header>
      <ProfileForm
        v={v}
        options={{
          categories: cats.docs
            .filter((c) => c.slug !== 'prestataires-informatiques')
            .map((c) => ({ id: c.id, name: c.name, family: rel<Category>(c.parent)?.name ?? c.name })),
          brands: [],
          regions: FRENCH_REGIONS,
        }}
      />
    </div>
  )
}
