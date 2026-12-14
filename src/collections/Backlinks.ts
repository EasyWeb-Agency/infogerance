import type { CollectionConfig } from 'payload'
import { isStaff } from '../lib/access'

/**
 * Annuaires, clusters, médias et plateformes où référencer Quel Infogérant (liens entrants).
 * Liste de départ dans src/seed/backlinks.ts (créée une fois, l'admin fait foi ensuite).
 */
export const Backlinks: CollectionConfig = {
  slug: 'backlinks',
  labels: { singular: 'Site où référencer Quel Infogérant', plural: 'Annuaires et sites' },
  admin: {
    useAsTitle: 'name',
    group: 'Prospection',
    defaultColumns: ['name', 'kind', 'cost', 'priority', 'status', 'updatedAt'],
    listSearchableFields: ['name', 'url'],
    description: 'Annuaires, clusters, médias et plateformes où inscrire Quel Infogérant pour obtenir des liens. Notez l’URL de la page qui renvoie vers quelinfogerant.fr une fois en ligne.',
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  defaultSort: 'priority',
  fields: [
    { name: 'name', label: 'Site', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'url', label: 'Adresse', type: 'text', required: true },
        {
          name: 'kind',
          label: 'Type',
          type: 'select',
          required: true,
          options: [
            { label: 'Fiche d’établissement (Google, Bing…)', value: 'listing' },
            { label: 'Annuaire d’entreprises', value: 'directory' },
            { label: 'Annuaire spécialisé informatique', value: 'robotics' },
            { label: 'Cluster ou association', value: 'cluster' },
            { label: 'Média (communiqué, article)', value: 'media' },
            { label: 'Réseau social', value: 'social' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'cost',
          label: 'Coût',
          type: 'select',
          defaultValue: 'unknown',
          options: [
            { label: 'Gratuit', value: 'free' },
            { label: 'Adhésion', value: 'membership' },
            { label: 'Payant', value: 'paid' },
            { label: 'À vérifier', value: 'unknown' },
          ],
        },
        {
          name: 'priority',
          label: 'Priorité',
          type: 'select',
          defaultValue: '2',
          options: [
            { label: '1 · à faire en premier', value: '1' },
            { label: '2 · ensuite', value: '2' },
            { label: '3 · plus tard', value: '3' },
          ],
        },
        {
          name: 'status',
          label: 'Statut',
          type: 'select',
          defaultValue: 'todo',
          index: true,
          options: [
            { label: 'À faire', value: 'todo' },
            { label: 'En cours', value: 'doing' },
            { label: 'En ligne', value: 'live' },
            { label: 'Refusé ou abandonné', value: 'dropped' },
          ],
        },
      ],
    },
    { name: 'action', label: 'Que faire', type: 'textarea' },
    { name: 'linkUrl', label: 'Page qui renvoie vers Quel Infogérant', type: 'text', admin: { description: 'À remplir quand le lien est en ligne.' } },
    { name: 'notes', label: 'Notes', type: 'textarea' },
    { name: 'source', label: 'Vérifié sur', type: 'text', admin: { description: 'Page consultée pour confirmer que le site existe et accepte les inscriptions.' } },
  ],
}
