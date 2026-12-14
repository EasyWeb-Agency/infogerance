import type { CollectionConfig } from 'payload'
import { isStaff } from '../lib/access'

/**
 * Positions sponsorisées : une entreprise en tête d'une page annuaire, dans un encadré « Sponsorisé »
 * séparé du classement (qui reste alphabétique et identique pour tous). Gérées par l'équipe uniquement.
 */
export const Sponsorships: CollectionConfig = {
  slug: 'sponsorships',
  labels: { singular: 'Position sponsorisée', plural: 'Positions sponsorisées' },
  admin: {
    useAsTitle: 'pagePath',
    defaultColumns: ['provider', 'pagePath', 'startsAt', 'endsAt'],
    group: 'Leads',
    description: '3 entreprises au plus par page. Affichées dans un encadré « Sponsorisé », au-dessus de l’annuaire, entre les dates indiquées.',
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  fields: [
    { name: 'provider', label: 'Entreprise', type: 'relationship', relationTo: 'providers', required: true },
    {
      name: 'pagePath',
      label: 'Page annuaire',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'Adresse de la page, sans le domaine. Ex. /infogerance ou /infogerance/toulouse' },
    },
    {
      type: 'row',
      fields: [
        { name: 'startsAt', label: 'Début', type: 'date', required: true },
        { name: 'endsAt', label: 'Fin', type: 'date', required: true },
      ],
    },
    { name: 'note', label: 'Note interne (facture, contrat)', type: 'text' },
  ],
}
