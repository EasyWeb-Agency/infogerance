import type { CollectionConfig, Field } from 'payload'
import { LANGUAGES } from '../lib/languages'
import { isStaff, isStaffField, ownCompany, publishedOnly } from '../lib/access'
import { slugField, seoFields, sourcesField, FRENCH_REGIONS } from '../lib/fields'
import { providerAfterChange } from '../lib/email/hooks'

/** Champs gérés par Quel Infogérant uniquement (offre, vérification, sponsoring). */
const commercialFields: Field[] = [
  {
    name: 'correctionRequest',
    label: 'Correction demandée à l’entreprise',
    type: 'textarea',
    access: { update: isStaffField },
    admin: {
      position: 'sidebar',
      description: 'Écrire ici ce qui manque avant publication : l’entreprise reçoit ce texte par e-mail à l’enregistrement. Vider une fois corrigé.',
    },
  },
  { name: 'lowCreditsMailAt', type: 'date', admin: { hidden: true } },
  {
    name: 'plan',
    label: 'Offre',
    type: 'select',
    defaultValue: 'free',
    access: { update: isStaffField },
    options: [
      { label: 'Gratuit', value: 'free' },
      { label: 'Pro', value: 'pro' },
      { label: 'Premium', value: 'premium' },
      { label: 'Exclusif', value: 'exclusive' },
    ],
    admin: { position: 'sidebar' },
  },
  {
    name: 'verified',
    label: 'Entreprise vérifiée',
    type: 'checkbox',
    access: { update: isStaffField },
    admin: { position: 'sidebar', description: 'SIREN/TVA contrôlés et interlocuteur joint.' },
  },
  {
    name: 'claimed',
    label: 'Fiche revendiquée',
    type: 'checkbox',
    access: { update: isStaffField },
    admin: { position: 'sidebar', description: 'Un représentant de l\'entreprise gère la fiche.' },
  },
  {
    name: 'google',
    label: 'Note Google',
    type: 'group',
    access: { update: isStaffField },
    admin: { position: 'sidebar', description: 'Relevée sur Google Maps (Places API). Affichée avec la mention « avis Google » et sa date.' },
    fields: [
      { name: 'placeId', label: 'Identifiant Google (Place ID)', type: 'text' },
      { name: 'rating', label: 'Note (sur 5)', type: 'number', min: 0, max: 5 },
      { name: 'reviews', label: 'Nombre d\'avis', type: 'number', min: 0 },
      { name: 'checkedAt', label: 'Relevée le', type: 'date' },
    ],
  },
  {
    name: 'status',
    label: 'Statut',
    type: 'select',
    defaultValue: 'published',
    access: { update: isStaffField },
    options: [
      { label: 'Brouillon', value: 'draft' },
      { label: 'Publié', value: 'published' },
      { label: 'Masqué', value: 'hidden' },
    ],
    admin: { position: 'sidebar' },
  },
]

const contactFields: Field[] = [
  {
    name: 'languages',
    label: 'Langues parlées',
    type: 'select',
    hasMany: true,
    options: LANGUAGES.map((l) => ({ label: l.label, value: l.value })),
  },
  {
    type: 'row',
    fields: [
      { name: 'website', label: 'Site web', type: 'text' },
      { name: 'phone', label: 'Téléphone', type: 'text' },
      { name: 'email', label: 'E-mail de contact', type: 'email' },
    ],
  },
  {
    type: 'row',
    fields: [
      { name: 'siren', label: 'SIREN', type: 'text' },
      { name: 'vat', label: 'N° TVA', type: 'text' },
      { name: 'foundedYear', label: 'Année de création', type: 'number' },
    ],
  },
]

export const Providers: CollectionConfig = {
  slug: 'providers',
  labels: { singular: 'Prestataire', plural: 'Prestataires' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'types', 'city', 'plan', 'verified'], group: 'Annuaires' },
  access: { read: publishedOnly, create: isStaff, update: ownCompany('provider'), delete: isStaff },
  hooks: { afterChange: [providerAfterChange] },
  fields: [
    { name: 'name', label: 'Nom', type: 'text', required: true },
    slugField('name'),
    { name: 'logo', type: 'upload', relationTo: 'media' },
    {
      name: 'banner',
      label: 'Bannière',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Image large en haut de la fiche publique (1600 × 400 px conseillé). Ajoutée par l’entreprise depuis son espace.' },
    },
    {
      name: 'types',
      label: 'Métiers',
      type: 'select',
      hasMany: true,
      required: true,
      options: [
        { label: 'Infogérant', value: 'msp' },
        { label: 'Maintenance / dépannage informatique', value: 'maintenance' },
        { label: 'Cybersécurité', value: 'cyber' },
        { label: 'Cloud et hébergement', value: 'cloud' },
        { label: 'Réseau et téléphonie', value: 'telecom' },
        { label: 'Intégrateur / revendeur IT', value: 'integrator' },
      ],
    },
    { name: 'summary', label: 'Présentation', type: 'textarea', localized: true },
    {
      type: 'row',
      fields: [
        { name: 'city', label: 'Ville', type: 'text' },
        { name: 'postcode', label: 'Code postal', type: 'text' },
        { name: 'region', label: 'Région', type: 'select', options: FRENCH_REGIONS },
      ],
    },
    {
      name: 'serviceArea',
      label: 'Zone d\'intervention',
      type: 'select',
      hasMany: true,
      options: [{ label: 'France entière', value: 'france' }, ...FRENCH_REGIONS],
    },
    {
      type: 'row',
      fields: [
        { name: 'categories', label: 'Services', type: 'relationship', relationTo: 'categories', hasMany: true },
        { name: 'sectors', label: 'Secteurs', type: 'relationship', relationTo: 'sectors', hasMany: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'employees', label: 'Effectif', type: 'select', options: ['1-9', '10-49', '50-249', '250+'] },
        { name: 'clientSize', label: 'Taille de clients visée', type: 'select', hasMany: true, options: ['1-5', '6-20', '21-50', '51-200', '200+'] },
        { name: 'interventionDelay', label: 'Délai d’intervention annoncé', type: 'text' },
      ],
    },
    {
      name: 'projects',
      label: 'Réalisations',
      type: 'array',
      admin: { description: 'Saisies par l’entreprise depuis son espace (modèle des cas clients de La Fabrique du Net). Seules les réalisations publiées s’affichent.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'title', label: 'Titre', type: 'text', required: true },
            {
              name: 'status',
              label: 'État',
              type: 'select',
              defaultValue: 'published',
              options: [
                { label: 'Brouillon', value: 'draft' },
                { label: 'Publiée', value: 'published' },
              ],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'client', label: 'Client', type: 'text' },
            { name: 'clientCity', label: 'Ville du client', type: 'text' },
            {
              name: 'duration',
              label: 'Durée du projet',
              type: 'select',
              options: [
                { label: 'Moins d’un mois', value: 'lt1' },
                { label: 'Entre 1 et 3 mois', value: '1-3' },
                { label: 'Entre 3 et 6 mois', value: '3-6' },
                { label: 'Entre 6 et 12 mois', value: '6-12' },
                { label: 'Plus d’un an', value: 'gt12' },
              ],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'categories', label: 'Services', type: 'relationship', relationTo: 'categories', hasMany: true },
            { name: 'sector', label: 'Secteur du client', type: 'relationship', relationTo: 'sectors' },
          ],
        },
        { name: 'result', label: 'Résultat (en une phrase)', type: 'textarea', maxLength: 300 },
        { name: 'description', label: 'Introduction et contexte', type: 'textarea' },
        { name: 'challenges', label: 'Défis et problématiques', type: 'textarea' },
        { name: 'solution', label: 'Solution apportée', type: 'textarea' },
        { name: 'impact', label: 'Impact et résultats', type: 'textarea' },
        { name: 'link', label: 'Lien vers le projet', type: 'text' },
        { name: 'image', label: 'Photo (ancienne)', type: 'upload', relationTo: 'media', admin: { description: 'Remplacé par « Photos ».' } },
        { name: 'photos', label: 'Photos', type: 'upload', relationTo: 'media', hasMany: true, maxRows: 10 },
      ],
    },
    {
      name: 'certifications',
      label: 'Certifications et labels',
      type: 'array',
      access: { update: isStaffField },
      admin: { description: 'Uniquement ce qui est publié par l’organisme ou l’éditeur (ex. ExpertCyber, PASSI, partenaire Microsoft), avec la source.' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', label: 'Source', type: 'text' },
      ],
    },
    {
      name: 'certificationRequests',
      label: 'Certifications proposées par l’entreprise',
      type: 'array',
      admin: {
        description:
          'Proposées depuis l’espace entreprise. Vérifier la source, recopier dans « Certifications et labels » si elle est confirmée, puis supprimer la ligne.',
      },
      fields: [
        { name: 'label', label: 'Certification', type: 'text', required: true },
        { name: 'url', label: 'Preuve (lien)', type: 'text' },
        { name: 'requestedAt', label: 'Proposée le', type: 'date' },
      ],
    },
    { ...sourcesField, access: { update: isStaffField } } as Field,
    ...contactFields,
    ...commercialFields,
    {
      name: 'billing',
      label: 'Facturation (Stripe)',
      type: 'group',
      access: { update: isStaffField },
      admin: { position: 'sidebar', readOnly: true, description: 'Rempli automatiquement par Stripe.' },
      fields: [
        { name: 'stripeCustomerId', label: 'Client Stripe', type: 'text' },
        { name: 'subscriptionId', label: 'Abonnement Stripe', type: 'text' },
        { name: 'subscriptionStatus', label: 'État de l’abonnement', type: 'text' },
      ],
    },
    ...seoFields,
  ],
}
