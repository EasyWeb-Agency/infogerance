import type { GlobalConfig } from 'payload'
import { isStaff } from '../lib/access'

/**
 * Bandeau du haut de page : article du jour, prochain salon ou grosse actualité.
 * Modifiable dans l'admin (Réglages > Bandeau d'annonce). Si rien n'est actif
 * ou si la date de fin est passée, le bandeau ne s'affiche pas.
 */
export const Announcement: GlobalConfig = {
  slug: 'announcement',
  label: "Bandeau d'annonce",
  admin: { group: 'Réglages' },
  access: { read: () => true, update: isStaff },
  fields: [
    { name: 'active', label: 'Afficher le bandeau', type: 'checkbox', defaultValue: true },
    {
      name: 'items',
      label: 'Annonces',
      type: 'array',
      maxRows: 5,
      admin: { description: 'La première annonce encore valide est affichée. Classez-les par priorité.' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'kind',
              label: 'Type',
              type: 'select',
              required: true,
              defaultValue: 'article',
              options: [
                { label: 'Article du jour', value: 'article' },
                { label: 'Salon / événement', value: 'event' },
                { label: 'Actualité', value: 'news' },
              ],
            },
            { name: 'startsAt', label: 'Afficher à partir du', type: 'date' },
            { name: 'endsAt', label: "Afficher jusqu'au", type: 'date' },
          ],
        },
        { name: 'text', label: 'Texte', type: 'text', required: true, localized: true, maxLength: 120 },
        {
          type: 'row',
          fields: [
            { name: 'linkLabel', label: 'Texte du lien', type: 'text', localized: true, defaultValue: 'En savoir plus' },
            { name: 'url', label: 'Lien', type: 'text', required: true },
          ],
        },
      ],
    },
  ],
}
