import { logoUrl } from '@/lib/catalog'
import { initials } from '@/lib/espace'
import { getCompany, getSessionUser, isStaffUser } from '@/lib/session'

/**
 * Qui est connecté, pour l'en-tête du site (les pages publiques sont mises en cache, l'en-tête le demande au navigateur).
 * Ne renvoie que le nom affiché, les initiales, le logo de l'entreprise et le lien vers l'espace.
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' }
  const user = await getSessionUser()
  if (!user) return Response.json({ user: null }, { headers })
  const company = user.role === 'provider' ? await getCompany(user) : null
  const name = company?.doc.name || user.name || user.companyName || user.email
  return Response.json(
    {
      user: {
        name,
        initials: initials(company?.doc.name || user.name, user.email),
        image: company ? logoUrl(company.doc as never) : null,
        href: isStaffUser(user) ? '/admin' : '/espace',
      },
    },
    { headers },
  )
}
