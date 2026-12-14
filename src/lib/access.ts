import type { Access, FieldAccess } from 'payload'

type Role = 'admin' | 'editor' | 'provider' | 'buyer'

const role = (user: unknown): Role | undefined => (user as { role?: Role } | null)?.role

export const isAdmin: Access = ({ req }) => role(req.user) === 'admin'
export const isStaff: Access = ({ req }) => ['admin', 'editor'].includes(role(req.user) ?? '')
export const isStaffField: FieldAccess = ({ req }) => ['admin', 'editor'].includes(role(req.user) ?? '')

/** Lecture publique (taxonomies). */
export const publicRead: Access = () => true

/** Le public ne lit que ce qui est publié ; l'équipe voit tout. */
export const publishedOnly: Access = ({ req }) => {
  if (['admin', 'editor'].includes(role(req.user) ?? '')) return true
  return { status: { equals: 'published' } }
}

/** Un client (prestataire ou marque) ne voit et ne modifie que sa propre fiche. */
export const ownCompany =
  (companyField: 'provider'): Access =>
  ({ req }) => {
    const r = role(req.user)
    if (r === 'admin' || r === 'editor') return true
    const company = (req.user as Record<string, unknown> | null)?.[companyField]
    const id = typeof company === 'object' && company ? (company as { id: unknown }).id : company
    if (!id) return false
    return { id: { equals: id } }
  }
