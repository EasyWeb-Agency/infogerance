import type { CollectionConfig } from 'payload'
import { isAdmin, isStaff } from '../lib/access'

/**
 * Mouvements de crédits d'un prestataire (registre, jamais modifié après coup) :
 * achat d'un pack (Stripe ou virement saisi par l'équipe), achat d'une demande, geste commercial, remboursement.
 * Solde = somme des montants. Un prestataire ne lit que ses propres mouvements.
 */
export const Credits: CollectionConfig = {
  slug: 'credits',
  labels: { singular: 'Mouvement de crédits', plural: 'Crédits' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['provider', 'amount', 'kind', 'label', 'createdAt'],
    group: 'Leads',
    description: 'Pour créditer un compte payé par virement : créer un mouvement « Achat de crédits » avec le nombre de crédits et la référence de la facture.',
  },
  access: {
    read: ({ req }) => {
      const u = req.user as { role?: string; provider?: unknown } | null
      if (!u) return false
      if (u.role === 'admin' || u.role === 'editor') return true
      if (u.role === 'provider' && u.provider) {
        const id = typeof u.provider === 'object' ? (u.provider as { id: unknown }).id : u.provider
        return { provider: { equals: id } }
      }
      return false
    },
    create: isStaff,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (!data.label) {
          const n = Math.abs(Number(data.amount) || 0)
          const what = { purchase: 'Achat de crédits', spend: 'Achat d’une demande', bonus: 'Crédits offerts', refund: 'Remboursement', adjustment: 'Correction' }[
            data.kind as string
          ]
          data.label = `${what ?? 'Mouvement'} (${data.amount > 0 ? '+' : '−'}${n})`
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'provider', label: 'Prestataire', type: 'relationship', relationTo: 'providers', required: true, index: true },
        { name: 'amount', label: 'Crédits (+ ajout, − dépense)', type: 'number', required: true },
        {
          name: 'kind',
          label: 'Type',
          type: 'select',
          required: true,
          defaultValue: 'purchase',
          options: [
            { label: 'Achat de crédits', value: 'purchase' },
            { label: 'Achat d’une demande', value: 'spend' },
            { label: 'Crédits offerts', value: 'bonus' },
            { label: 'Remboursement d’une demande', value: 'refund' },
            { label: 'Correction', value: 'adjustment' },
          ],
        },
      ],
    },
    { name: 'label', label: 'Libellé', type: 'text' },
    {
      type: 'row',
      fields: [
        { name: 'lead', label: 'Demande', type: 'relationship', relationTo: 'leads' },
        { name: 'amountPaidHt', label: 'Montant payé (€ HT)', type: 'number' },
        { name: 'reference', label: 'Référence (session Stripe ou facture)', type: 'text', index: true },
      ],
    },
  ],
}
