import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { isStaff } from '../lib/access'

/**
 * Newsletter Quel Infogérant.
 * - Abonnés : inscription sur le site avec double confirmation par e-mail (obligatoire pour un envoi conforme RGPD),
 *   désinscription en un clic dans chaque envoi.
 * - Envois : rédigés dans l'admin ; à la création, les articles publiés depuis le dernier envoi sont proposés d'office.
 *   L'envoi part seulement quand l'équipe clique sur « Envoyer aux abonnés » (un test à soi-même d'abord).
 */

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: 'Abonné', plural: 'Abonnés newsletter' },
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'status', 'source', 'createdAt'], group: 'Newsletter' },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  fields: [
    { name: 'email', label: 'Adresse e-mail', type: 'email', required: true, unique: true, index: true },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'En attente de confirmation', value: 'pending' },
        { label: 'Abonné', value: 'confirmed' },
        { label: 'Désinscrit', value: 'unsubscribed' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'source', label: 'Origine', type: 'text', admin: { position: 'sidebar', description: 'Ex. pied de page, page article.' } },
    { name: 'confirmedAt', label: 'Confirmé le', type: 'date', admin: { position: 'sidebar', readOnly: true } },
    { name: 'unsubscribedAt', label: 'Désinscrit le', type: 'date', admin: { position: 'sidebar', readOnly: true } },
    { name: 'confirmMailAt', type: 'date', admin: { hidden: true } },
  ],
}

/** À la création d'un envoi : articles publiés depuis le dernier envoi (6 au plus), objet et titre par défaut. */
const prefill: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  const month = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  data.title ||= `Newsletter ${month}`
  data.subject ||= `Infogérance et cybersécurité : les nouveautés de ${month}`
  if (!data.articles?.length) {
    const last = await req.payload.find({
      collection: 'newsletters',
      where: { status: { equals: 'sent' } },
      sort: '-sentAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const since = (last.docs[0] as { sentAt?: string } | undefined)?.sentAt
    const fresh = await req.payload.find({
      collection: 'articles',
      where: { and: [{ status: { equals: 'published' } }, ...(since ? [{ publishedAt: { greater_than: since } }] : [])] },
      sort: '-publishedAt',
      limit: 6,
      depth: 0,
      overrideAccess: true,
    })
    data.articles = fresh.docs.map((a) => a.id)
  }
  return data
}

export const Newsletters: CollectionConfig = {
  slug: 'newsletters',
  labels: { singular: 'Envoi', plural: 'Envois newsletter' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'sentAt', 'sentCount'],
    group: 'Newsletter',
    description: 'Préparez l’envoi, regardez l’aperçu, envoyez-vous un test, puis envoyez aux abonnés.',
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  defaultSort: '-createdAt',
  hooks: { beforeChange: [prefill] },
  fields: [
    {
      name: 'actions',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/admin/NewsletterActions#NewsletterActions' } },
    },
    { name: 'title', label: 'Nom interne', type: 'text', admin: { description: 'Rempli d’office (ex. Newsletter décembre 2026).' } },
    { name: 'subject', label: 'Objet de l’e-mail', type: 'text', maxLength: 90 },
    { name: 'preheader', label: 'Texte d’aperçu (après l’objet dans la messagerie)', type: 'text', maxLength: 140 },
    {
      name: 'intro',
      label: 'Introduction',
      type: 'textarea',
      admin: { description: '2 à 4 phrases. Une ligne vide = un nouveau paragraphe.' },
    },
    {
      name: 'articles',
      label: 'Articles',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      maxRows: 6,
      admin: { description: 'Proposés d’office : articles publiés depuis le dernier envoi. Seuls les articles publiés sont envoyés.' },
    },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: 'Brouillon', value: 'draft' },
        { label: 'Envoi en cours', value: 'sending' },
        { label: 'Envoyé', value: 'sent' },
      ],
      admin: { position: 'sidebar', readOnly: true },
    },
    { name: 'sentAt', label: 'Envoyé le', type: 'date', admin: { position: 'sidebar', readOnly: true } },
    { name: 'sentCount', label: 'Destinataires', type: 'number', admin: { position: 'sidebar', readOnly: true } },
  ],
}
