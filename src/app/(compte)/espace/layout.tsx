import { redirect } from 'next/navigation'
import { EspaceNav, type NavItem } from '@/components/EspaceNav'
import { logoUrl } from '@/lib/catalog'
import { PLAN_LABEL, publicHref } from '@/lib/company'
import { getProviderLeads, initials } from '@/lib/espace'
import { getCompany, isStaffUser, requireUser } from '@/lib/session'
import { marketLeads } from '@/lib/billing'
import type { Provider } from '@/payload-types'

export const dynamic = 'force-dynamic'

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  if (isStaffUser(user)) redirect('/admin')
  const company = await getCompany(user)
  const plan = company?.doc.plan ?? 'free'
  const leads = company?.kind === 'provider' ? await getProviderLeads(user, plan) : []
  const fresh = leads.filter((l) => l.state === 'sent' || l.state === 'preview').length
  // Demandes en bourse encore ouvertes et pas achetées : le chiffre baisse dès qu'une demande est achetée ou complète.
  const market =
    company?.kind === 'provider'
      ? (await marketLeads(company.doc as Provider).catch(() => [])).filter((m) => !m.mine && m.buyers < m.maxBuyers).length
      : 0

  const items: NavItem[] = user.role === 'buyer'
    ? [
        { href: '/espace', label: 'Mes demandes', icon: 'inbox' },
        { href: '/devis', label: 'Nouvelle demande', icon: 'plus' },
        { href: '/prestataires-informatiques', label: 'Comparer les prestataires', icon: 'search' },
        { href: '/espace/compte', label: 'Mon compte', icon: 'user' },
      ]
    : [
    { href: '/espace', label: 'Tableau de bord', icon: 'grid' },
    { href: '/espace/fiche', label: 'Ma fiche', icon: 'file' },
    ...(company?.kind === 'provider'
      ? [
          { href: '/espace/realisations', label: 'Réalisations', icon: 'image' },
          { href: '/espace/demandes', label: 'Mes demandes', icon: 'inbox', badge: fresh },
          { href: '/espace/bourse', label: 'Demandes disponibles', icon: 'search', badge: market },
          { href: '/espace/credits', label: 'Crédits', icon: 'coins' },
          { href: '/espace/avis', label: 'Avis', icon: 'star' },
        ]
      : []),
    { href: '/espace/badge', label: 'Badge Quel Infogérant', icon: 'award' },
    { href: '/espace/offre', label: 'Offres', icon: 'tag' },
    { href: '/espace/compte', label: 'Mon compte', icon: 'user' },
      ]

  return (
    <div className="esp">
      <EspaceNav
        company={
          user.role === 'buyer'
            ? { name: user.companyName || user.name || 'Mon espace', logo: null, publicHref: null, status: 'buyer' }
            : company
            ? { name: company.doc.name, logo: logoUrl(company.doc as never), publicHref: publicHref(company), status: company.doc.status ?? 'draft' }
            : null
        }
        items={items}
        user={{ name: user.name || user.email, initials: initials(user.name, user.email) }}
        plan={company ? PLAN_LABEL[plan] : null}
      />
      <main className="esp-main">{children}</main>
    </div>
  )
}
