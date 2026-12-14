import type { CollectionBeforeChangeHook, CollectionAfterChangeHook, CollectionConfig, Field } from 'payload'
import { isAdmin, isStaff, publicRead } from '../lib/access'
import { slugField, seoFields, faqField } from '../lib/fields'

/**
 * Les deux axes de classement de Quel Infogérant :
 * - service (collection `categories`) : infogérance, maintenance informatique, cybersécurité…
 * - secteur : le métier du client (cabinets comptables, santé, BTP…)
 */

const base = (labelSingular: string, labelPlural: string, extra: Field[] = []): Pick<CollectionConfig, 'labels' | 'admin' | 'access' | 'fields'> => ({
  labels: { singular: labelSingular, plural: labelPlural },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug', 'indexable', 'updatedAt'], group: 'Classements' },
  access: { read: publicRead, create: isStaff, update: isStaff, delete: isAdmin },
  fields: [
    { name: 'name', label: 'Nom', type: 'text', required: true, localized: true },
    slugField('name'),
    { name: 'shortName', label: 'Nom court (menus, filtres)', type: 'text', localized: true },
    { name: 'intro', label: 'Introduction (au-dessus du classement)', type: 'textarea', localized: true },
    {
      name: 'guideSections',
      label: 'Guide d\'achat (sections)',
      type: 'array',
      localized: true,
      labels: { singular: 'Section', plural: 'Sections' },
      admin: { description: 'Chaque section devient un H2 avec une ancre dans le sommaire.' },
      fields: [
        { name: 'title', label: 'Titre (H2)', type: 'text', required: true },
        { name: 'body', label: 'Texte (paragraphes séparés par une ligne vide)', type: 'textarea', required: true },
      ],
    },
    ...extra,
    faqField,
    {
      name: 'indexable',
      label: 'Page indexable',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Calculé automatiquement : la page ne sort dans Google que si elle a assez de contenu réel.',
      },
    },
    ...seoFields,
  ],
})

/**
 * Chemin d'URL d'un service (arborescence SEO) :
 * - service sans parent → à la racine : /infogerance
 * - sous-service → sous son service : /infogerance/cloud
 */
const computePath: CollectionBeforeChangeHook = async ({ data, req }) => {
  const slug = typeof data.slug === 'string' ? data.slug : ''
  if (!slug) return data
  const parentId = typeof data.parent === 'object' && data.parent ? data.parent.id : data.parent
  if (!parentId) return { ...data, path: slug }
  const parent = await req.payload.findByID({ collection: 'categories', id: parentId, depth: 0, req }).catch(() => null)
  if (!parent) return { ...data, path: slug }
  // Slugs uniques : « infogerance-pme » sous « infogerance » donne /infogerance/pme.
  const prefix = `${parent.slug}-`
  const segment = slug.startsWith(prefix) ? slug.slice(prefix.length) : slug
  return { ...data, path: `${parent.path || parent.slug}/${segment}` }
}

/** Quand une famille change de slug, ses catégories suivent. */
const refreshChildren: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  if (previousDoc?.path === doc.path || doc.parent) return doc
  const children = await req.payload.find({ collection: 'categories', where: { parent: { equals: doc.id } }, depth: 0, limit: 200, req })
  for (const c of children.docs) await req.payload.update({ collection: 'categories', id: c.id, data: { slug: c.slug }, req })
  return doc
}

export const Categories: CollectionConfig = {
  slug: 'categories',
  hooks: { beforeChange: [computePath], afterChange: [refreshChildren] },
  ...base('Service', 'Services', [
    {
      name: 'path',
      label: 'Chemin d’URL',
      type: 'text',
      index: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Calculé : à la racine pour un service (/infogerance), sous son service pour un sous-service (/infogerance/cloud).',
      },
    },
    {
      name: 'parent',
      label: 'Service parent',
      type: 'relationship',
      relationTo: 'categories',
      admin: { position: 'sidebar' },
    },
    { name: 'cocoon', label: 'Code cocon SEO (ex. C01)', type: 'text', admin: { position: 'sidebar' } },
    {
      name: 'inheritProviders',
      label: 'Lister les prestataires du service parent',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Pour les pages « cible » (PME, TPE, cabinets comptables…) : la page reprend la liste du service parent au lieu des seuls prestataires cochés sur ce sous-service.',
      },
    },
    {
      name: 'wave',
      label: 'Vague de lancement',
      type: 'select',
      options: ['V1', 'V2', 'V3'],
      defaultValue: 'V1',
      admin: { position: 'sidebar' },
    },
    { name: 'heroImage', label: 'Image', type: 'upload', relationTo: 'media' },
    {
      name: 'priceRange',
      label: 'Prix indicatif (€ HT par poste et par mois)',
      type: 'group',
      fields: [
        { name: 'min', type: 'number' },
        { name: 'max', type: 'number' },
        { name: 'note', label: 'Précision', type: 'text', localized: true },
      ],
    },
  ]),
}

export const Sectors: CollectionConfig = {
  slug: 'sectors',
  ...base('Secteur', 'Secteurs'),
}
