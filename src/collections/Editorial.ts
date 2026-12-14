import type { Block, CollectionConfig } from 'payload'
import { BlocksFeature, EXPERIMENTAL_TableFeature, lexicalEditor, UploadFeature } from '@payloadcms/richtext-lexical'
import { isStaff, publishedOnly } from '../lib/access'
import { faqField, seoFields, slugField, sourcesField } from '../lib/fields'

/** Vidéo YouTube insérée dans le texte (chargée seulement au clic). */
const VideoBlock: Block = {
  slug: 'video',
  labels: { singular: 'Vidéo YouTube', plural: 'Vidéos YouTube' },
  fields: [
    { name: 'youtubeId', label: 'Identifiant YouTube (après v=)', type: 'text', required: true },
    { name: 'title', label: 'Titre', type: 'text', required: true },
    { name: 'channel', label: 'Chaîne', type: 'text', required: true },
  ],
}

const statusField = {
  name: 'status',
  label: 'Statut',
  type: 'select' as const,
  defaultValue: 'draft',
  options: [
    { label: 'Brouillon', value: 'draft' },
    { label: 'À relire', value: 'review' },
    { label: 'Publié', value: 'published' },
  ],
  admin: { position: 'sidebar' as const },
}

/** Types d'articles et segment d'URL : /ressources/{segment}/{slug}. */
export const ARTICLE_TYPES = [
  { value: 'guide', label: 'Guide', plural: 'Guides d’achat', segment: 'guides' },
  { value: 'analysis', label: 'Analyse', plural: 'Analyses de marché', segment: 'analyses' },
  { value: 'news', label: 'Actualité', plural: 'Actualités', segment: 'actualites' },
] as const

/**
 * Articles : guides d'achat, analyses de marché, actualités.
 * Règle : tout chiffre cité doit apparaître dans les sources (avec date de vérification).
 */
export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Article', plural: 'Articles' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'type', 'status', 'publishedAt'], group: 'Ressources' },
  access: { read: publishedOnly, create: isStaff, update: isStaff, delete: isStaff },
  defaultSort: '-publishedAt',
  fields: [
    // Version du texte écrit dans le seed : une version plus récente réécrit l'article au déploiement (sinon l'admin fait foi).
    { name: 'seedRev', type: 'number', admin: { hidden: true } },
    { name: 'title', label: 'Titre', type: 'text', required: true, localized: true },
    slugField('title'),
    statusField,
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'guide',
      options: ARTICLE_TYPES.map((t) => ({ label: t.label, value: t.value })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'path',
      label: 'URL à la racine (facultatif)',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Ex. normes/reglement-machines (sans / au début), pour suivre le plan d’URL du dossier SEO. Vide : /ressources/{type}/{slug}.',
      },
      validate: (v: unknown) =>
        !v || /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(String(v)) || 'Minuscules, chiffres, tirets et / uniquement.',
    },
    { name: 'publishedAt', label: 'Date de publication', type: 'date', admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } } },
    { name: 'authorName', label: 'Auteur', type: 'text', defaultValue: 'La rédaction Quel Infogérant', admin: { position: 'sidebar' } },
    { name: 'excerpt', label: 'Chapô (2 à 3 phrases)', type: 'textarea', required: true, localized: true, maxLength: 320 },
    { name: 'cover', label: 'Image de couverture', type: 'upload', relationTo: 'media' },
    {
      name: 'content',
      label: 'Contenu',
      type: 'richText',
      localized: true,
      admin: { description: 'Bloc « Vidéo YouTube » disponible avec le bouton + ou en tapant « / ».' },
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures.filter((f) => f.key !== 'upload'),
          UploadFeature({ collections: { media: { fields: [{ name: 'caption', label: 'Légende', type: 'text' }] } } }),
          EXPERIMENTAL_TableFeature(),
          BlocksFeature({ blocks: [VideoBlock] }),
        ],
      }),
    },
    {
      type: 'collapsible',
      label: 'Liens vers le catalogue',
      fields: [
        { name: 'categories', label: 'Services liés', type: 'relationship', relationTo: 'categories', hasMany: true },
      ],
    },
    {
      name: 'videos',
      label: 'Vidéos YouTube',
      type: 'array',
      maxRows: 6,
      admin: { description: 'Vidéos d’éditeurs ou de médias en lien avec le sujet. Affichées sous l’article. Pour une vidéo dans le texte, utiliser le bloc « Vidéo YouTube » du contenu.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'youtubeId', label: 'Identifiant YouTube (après v=)', type: 'text', required: true },
            { name: 'title', label: 'Titre', type: 'text', required: true },
            { name: 'channel', label: 'Chaîne', type: 'text', required: true },
          ],
        },
      ],
    },
    faqField,
    sourcesField,
    ...seoFields,
  ],
}

