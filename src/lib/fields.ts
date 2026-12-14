import type { Field, FieldHook } from 'payload'

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' et ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const formatSlug =
  (source: string): FieldHook =>
  ({ value, data }) => {
    if (typeof value === 'string' && value.length) return slugify(value)
    const from = data?.[source]
    return typeof from === 'string' ? slugify(from) : value
  }

export const slugField = (source = 'name'): Field => ({
  name: 'slug',
  label: 'Slug (URL)',
  type: 'text',
  index: true,
  unique: true,
  // L'URL ne change que par l'équipe (les comptes entreprise ne la modifient pas).
  access: { update: ({ req }) => ['admin', 'editor'].includes((req.user as { role?: string } | null)?.role ?? '') },
  admin: { position: 'sidebar', description: 'Généré depuis le nom si vide.' },
  hooks: { beforeValidate: [formatSlug(source)] },
})

export const seoFields: Field[] = [
  {
    name: 'seo',
    label: 'SEO',
    type: 'group',
    admin: { position: 'sidebar' },
    fields: [
      {
        name: 'title',
        label: 'Balise title',
        type: 'text',
        localized: true,
        maxLength: 70,
        admin: { description: '60 caractères au plus. {année} est remplacé par l’année en cours.' },
      },
      { name: 'h1', label: 'Titre H1', type: 'text', localized: true, maxLength: 90, admin: { description: 'Facultatif. {année} accepté.' } },
      { name: 'description', label: 'Meta description', type: 'textarea', localized: true, maxLength: 170 },
      {
        name: 'forceIndex',
        label: 'Forcer l\'indexation',
        type: 'select',
        defaultValue: 'auto',
        options: [
          { label: 'Automatique (règle de qualité)', value: 'auto' },
          { label: 'Toujours indexer', value: 'index' },
          { label: 'Ne jamais indexer', value: 'noindex' },
        ],
      },
    ],
  },
]

export const faqField: Field = {
  name: 'faq',
  label: 'FAQ',
  type: 'array',
  localized: true,
  labels: { singular: 'Question', plural: 'Questions' },
  fields: [
    { name: 'question', type: 'text', required: true },
    { name: 'answer', label: 'Réponse', type: 'textarea', required: true },
  ],
}

export const sourcesField: Field = {
  name: 'sources',
  label: 'Sources des données',
  type: 'array',
  admin: { description: 'D\'où viennent les chiffres (fiche technique, site du fabricant…). Obligatoire pour publier des caractéristiques.' },
  fields: [
    { name: 'label', type: 'text', required: true },
    { name: 'url', type: 'text', required: true },
    { name: 'checkedAt', label: 'Vérifié le', type: 'date' },
  ],
}

export const FRENCH_REGIONS = [
  'Auvergne-Rhône-Alpes',
  'Bourgogne-Franche-Comté',
  'Bretagne',
  'Centre-Val de Loire',
  'Corse',
  'Grand Est',
  'Hauts-de-France',
  'Île-de-France',
  'Normandie',
  'Nouvelle-Aquitaine',
  'Occitanie',
  'Pays de la Loire',
  "Provence-Alpes-Côte d'Azur",
].map((r) => ({ label: r, value: slugify(r) }))
