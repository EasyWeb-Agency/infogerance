import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { isStaff } from '../lib/access'
const VARIABLES = '{entreprise}, {prenom}, {lien_fiche}, {lien_referencement}'

/**
 * Prospection : entreprises à contacter (déjà référencées sur Quel Infogérant ou à référencer) et e-mails écrits par l'équipe.
 * Rien ne part sans clic dans l'admin ; chaque e-mail permet de ne plus être contacté.
 */

const STATUS = [
  { label: 'Sans e-mail', value: 'no_email' },
  { label: 'À contacter', value: 'to_contact' },
  { label: 'Contacté', value: 'contacted' },
  { label: 'Relancé', value: 'followed' },
  { label: 'A répondu', value: 'replied' },
  { label: 'Intéressé', value: 'interested' },
  { label: 'Client', value: 'client' },
  { label: 'Pas intéressé', value: 'refused' },
  { label: 'Ne plus contacter', value: 'optout' },
]

const tidy: CollectionBeforeChangeHook = ({ data }) => {
  const emails = ((data.emails ?? []) as { email?: string }[])
    .map((e) => ({ ...e, email: String(e.email ?? '').trim().toLowerCase() }))
    .filter((e, i, all) => e.email && all.findIndex((x) => x.email === e.email) === i)
  data.emails = emails
  data.referenced = Boolean(data.manufacturer || data.provider)
  if (!emails.length && data.status === 'to_contact') data.status = 'no_email'
  if (emails.length && (!data.status || data.status === 'no_email')) data.status = 'to_contact'
  return data
}

export const Prospects: CollectionConfig = {
  slug: 'prospects',
  labels: { singular: 'Entreprise à prospecter', plural: 'Entreprises à prospecter' },
  admin: {
    useAsTitle: 'name',
    group: 'Prospection',
    defaultColumns: ['name', 'kind', 'referenced', 'status', 'lastSentAt', 'sentCount'],
    listSearchableFields: ['name', 'website'],
    description: 'Entreprises référencées sur Quel Infogérant (import automatique) et entreprises à référencer (ajout à la main).',
    components: { beforeListTable: ['/components/admin/ProspectionBulk#ProspectionBulk'] },
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  defaultSort: '-updatedAt',
  hooks: { beforeChange: [tidy] },
  fields: [
    {
      name: 'actions',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/admin/ProspectActions#ProspectActions' } },
    },
    { name: 'name', label: 'Entreprise', type: 'text', required: true, index: true },
    {
      type: 'row',
      fields: [
        {
          name: 'kind',
          label: 'Type',
          type: 'select',
          defaultValue: 'provider',
          options: [
            { label: 'Prestataire (intégrateur, distributeur, loueur…)', value: 'provider' },
            { label: 'Marque (fabricant)', value: 'manufacturer' },
          ],
        },
        { name: 'website', label: 'Site web', type: 'text' },
        { name: 'contactName', label: 'Prénom du contact', type: 'text', admin: { description: 'Utilisé par {prenom} dans les e-mails.' } },
      ],
    },
    {
      name: 'emails',
      label: 'Adresses e-mail',
      type: 'array',
      admin: { description: 'La première adresse reçoit les e-mails. Toujours noter d’où vient l’adresse.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'email', label: 'E-mail', type: 'email', required: true },
            { name: 'source', label: 'Source', type: 'text', admin: { description: 'Page où l’adresse est publiée, ou « Fiche Quel Infogérant ».' } },
            { name: 'foundAt', label: 'Trouvée le', type: 'date' },
          ],
        },
      ],
    },
    { name: 'notes', label: 'Notes', type: 'textarea' },
    {
      name: 'history',
      label: 'E-mails envoyés',
      type: 'array',
      admin: { readOnly: true, initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'sentAt', label: 'Le', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
            { name: 'template', label: 'Modèle', type: 'text' },
            { name: 'to', label: 'À', type: 'text' },
          ],
        },
      ],
    },
    { name: 'status', label: 'Statut', type: 'select', defaultValue: 'no_email', index: true, options: STATUS, admin: { position: 'sidebar' } },
    { name: 'provider', label: 'Fiche prestataire Quel Infogérant', type: 'relationship', relationTo: 'providers', admin: { position: 'sidebar' } },
    { name: 'referenced', label: 'Référencée sur Quel Infogérant', type: 'checkbox', index: true, admin: { position: 'sidebar', readOnly: true } },
    { name: 'lastSentAt', label: 'Dernier e-mail', type: 'date', index: true, admin: { position: 'sidebar', readOnly: true } },
    { name: 'sentCount', label: 'E-mails envoyés', type: 'number', defaultValue: 0, admin: { position: 'sidebar', readOnly: true } },
    { name: 'scrapedAt', label: 'Site parcouru le', type: 'date', admin: { position: 'sidebar', readOnly: true } },
  ],
}

export const ProspectionTemplates: CollectionConfig = {
  slug: 'prospection-templates',
  labels: { singular: 'Modèle d’e-mail', plural: 'Modèles d’e-mail' },
  admin: {
    useAsTitle: 'name',
    group: 'Prospection',
    defaultColumns: ['name', 'audience', 'step', 'updatedAt'],
    description: 'Écrivez l’e-mail, envoyez-vous un test, puis envoyez-le par lots aux entreprises concernées.',
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  fields: [
    {
      name: 'actions',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/admin/TemplateActions#TemplateActions' } },
    },
    { name: 'name', label: 'Nom interne', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        {
          name: 'audience',
          label: 'Pour',
          type: 'select',
          required: true,
          defaultValue: 'referenced',
          options: [
            { label: 'Entreprises déjà référencées', value: 'referenced' },
            { label: 'Entreprises à référencer', value: 'not_referenced' },
            { label: 'Toutes', value: 'all' },
          ],
        },
        {
          name: 'step',
          label: 'Étape',
          type: 'select',
          required: true,
          defaultValue: 'first',
          options: [
            { label: 'Premier contact (statut « À contacter »)', value: 'first' },
            { label: 'Relance (statut « Contacté »)', value: 'followup' },
          ],
        },
        {
          name: 'delayDays',
          label: 'Relance après (jours)',
          type: 'number',
          defaultValue: 5,
          admin: { condition: (d) => d?.step === 'followup' },
        },
      ],
    },
    { name: 'subject', label: 'Objet', type: 'text', required: true, maxLength: 120 },
    {
      name: 'body',
      label: 'Texte',
      type: 'textarea',
      required: true,
      admin: { rows: 14, description: `Une ligne vide = un nouveau paragraphe. Variables : ${VARIABLES}. Le lien « Ne plus recevoir ces e-mails » est ajouté d’office.` },
    },
  ],
}
