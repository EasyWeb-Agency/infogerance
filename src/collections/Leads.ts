import type { CollectionConfig, Access, FieldAccess, Where } from 'payload'
import { isStaff } from '../lib/access'
import { leadAfterChange, leadBeforeChange } from '../lib/email/hooks'

/**
 * Une demande d'acheteur. Trois origines :
 * - devis : formulaire « Demander 3 devis » en 4 étapes
 * - rappel : pop-up de sortie du formulaire (« je vous aide à préparer votre brief »)
 * - question : pop-up de sortie des autres pages ou formulaire de contact
 *
 * Les prestataires ne voient que les leads qui leur ont été attribués,
 * jamais les coordonnées avant l'attribution.
 */
const providerSeesAssigned: Access = ({ req }) => {
  const u = req.user as { role?: string; provider?: unknown } | null
  if (!u) return false
  if (u.role === 'admin' || u.role === 'editor') return true
  if (u.role === 'provider' && u.provider) {
    const id = typeof u.provider === 'object' ? (u.provider as { id: unknown }).id : u.provider
    return { 'assignments.provider': { equals: id } }
  }
  // Un acheteur ne voit que ses propres demandes.
  if (u.role === 'buyer') return { buyer: { equals: (u as { id?: unknown }).id } } as Where
  return false
}

/**
 * Coordonnées de l'acheteur : l'équipe les voit toujours ; un prestataire seulement s'il a acheté la demande
 * (attribuée par un conseiller ou prise en bourse), ce qui est réservé aux abonnés.
 * Contrôle côté serveur : l'API ne renvoie pas ces champs avant l'achat.
 */
export const contactUnlocked: FieldAccess = async ({ req, doc }) => {
  const u = req.user as { role?: string; provider?: unknown } | null
  if (!u) return false
  if (u.role === 'admin' || u.role === 'editor') return true
  if (u.role === 'buyer') {
    const b = (doc as { buyer?: unknown } | undefined)?.buyer
    return !!b && (typeof b === 'object' ? (b as { id: unknown }).id : b) === (u as { id?: unknown }).id
  }
  if (u.role !== 'provider' || !u.provider || !doc) return false
  const id = typeof u.provider === 'object' ? (u.provider as { id: unknown }).id : u.provider
  const a = ((doc as { assignments?: { provider?: unknown; purchased?: boolean | null }[] }).assignments ?? []).find(
    (x) => (typeof x.provider === 'object' && x.provider ? (x.provider as { id: unknown }).id : x.provider) === id,
  )
  return !!a?.purchased
}

const staffOnly: FieldAccess = ({ req }) => ['admin', 'editor'].includes((req.user as { role?: string } | null)?.role ?? '')

export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: { singular: 'Demande', plural: 'Demandes' },
  admin: {
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'type', 'company', 'category', 'status', 'createdAt'],
    group: 'Leads',
  },
  access: {
    read: providerSeesAssigned,
    // Les formulaires publics passent par une action serveur (validation + anti-spam) qui crée la demande.
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  hooks: {
    beforeChange: [
      ({ data, operation }) => {
        if (operation === 'create' && !data.reference) {
          const d = new Date()
          const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
          data.reference = `QI-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${rand}`
        }
        return data
      },
      leadBeforeChange,
    ],
    afterChange: [leadAfterChange],
  },
  fields: [
    { name: 'reference', label: 'Référence', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'buyer',
      label: 'Compte acheteur',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      access: { update: staffOnly },
      admin: { position: 'sidebar', description: 'Rattaché automatiquement quand l’acheteur a un compte Quel Infogérant (adresse vérifiée).' },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'quote',
      options: [
        { label: 'Demande de devis', value: 'quote' },
        { label: 'Demande de rappel', value: 'callback' },
        { label: 'Question', value: 'question' },
        { label: 'Demande d’offre (entreprise référencée)', value: 'upgrade' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'Nouveau', value: 'new' },
        { label: 'À rappeler', value: 'to_call' },
        { label: 'Qualifié', value: 'qualified' },
        { label: 'Envoyé aux prestataires', value: 'sent' },
        { label: 'Gagné', value: 'won' },
        { label: 'Perdu', value: 'lost' },
        { label: 'Spam / hors cible', value: 'spam' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'project',
      label: 'Projet',
      type: 'group',
      fields: [
        { name: 'description', label: 'Description du besoin', type: 'textarea' },
        {
          type: 'row',
          fields: [
            { name: 'category', label: 'Besoin principal', type: 'relationship', relationTo: 'categories' },
            { name: 'otherCategory', label: 'Autre besoin (saisie libre)', type: 'text' },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'workstations',
              label: 'Postes informatiques',
              type: 'select',
              options: [
                { label: '1 à 5', value: '1-5' },
                { label: '6 à 20', value: '6-20' },
                { label: '21 à 50', value: '21-50' },
                { label: '51 à 200', value: '51-200' },
                { label: 'Plus de 200', value: '200+' },
              ],
            },
            { name: 'sector', label: 'Secteur', type: 'relationship', relationTo: 'sectors' },
          ],
        },
        {
          name: 'situation',
          label: 'Situation actuelle',
          type: 'select',
          options: [
            { label: 'Pas de prestataire informatique', value: 'none' },
            { label: 'Veut changer de prestataire', value: 'switch' },
            { label: 'Informaticien en interne', value: 'internal' },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'budget',
              label: 'Budget mensuel',
              type: 'select',
              options: [
                { label: 'Moins de 500 €', value: 'lt500' },
                { label: '500 à 1 500 €', value: '500-1500' },
                { label: '1 500 à 5 000 €', value: '1500-5000' },
                { label: 'Plus de 5 000 €', value: 'gt5000' },
                { label: 'Je ne sais pas', value: 'unknown' },
              ],
            },
            {
              name: 'timeline',
              label: 'Démarrage',
              type: 'select',
              options: [
                { label: 'Urgent (moins d’un mois)', value: 'urgent' },
                { label: '1 à 3 mois', value: '1-3m' },
                { label: 'Plus de 3 mois', value: 'later' },
                { label: 'Je compare', value: 'research' },
              ],
            },
          ],
        },
        {
          name: 'needs',
          label: 'Prestations souhaitées',
          type: 'select',
          hasMany: true,
          options: [
            { label: 'Support et maintenance', value: 'support' },
            { label: 'Sauvegarde et PRA', value: 'backup' },
            { label: 'Cybersécurité', value: 'security' },
            { label: 'Microsoft 365 / cloud', value: 'cloud' },
            { label: 'Réseau et wifi', value: 'network' },
            { label: 'Téléphonie', value: 'telephony' },
          ],
        },
        { name: 'postcode', label: 'Code postal du site', type: 'text' },
      ],
    },
    {
      name: 'contact',
      type: 'group',
      access: { read: contactUnlocked },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'firstName', label: 'Prénom', type: 'text' },
            { name: 'lastName', label: 'Nom', type: 'text' },
            { name: 'jobTitle', label: 'Fonction', type: 'text' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'email', type: 'email' },
            { name: 'phone', label: 'Téléphone', type: 'text' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'company', label: 'Entreprise', type: 'text' },
            { name: 'website', label: 'Site', type: 'text' },
            { name: 'siren', label: 'SIREN', type: 'text' },
          ],
        },
      ],
    },
    { name: 'company', label: 'Entreprise (affichage)', type: 'text', access: { read: contactUnlocked }, admin: { hidden: true } },
    { name: 'category', label: 'Catégorie (affichage)', type: 'text', admin: { hidden: true } },
    {
      name: 'assignments',
      label: 'Attribution aux prestataires',
      type: 'array',
      access: { update: ({ req }) => ['admin', 'editor'].includes((req.user as { role?: string } | null)?.role ?? '') },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'provider', label: 'Prestataire', type: 'relationship', relationTo: 'providers', required: true },
            {
              name: 'state',
              label: 'État',
              type: 'select',
              defaultValue: 'sent',
              options: [
                { label: 'Aperçu (non achetée)', value: 'preview' },
                { label: 'Envoyé', value: 'sent' },
                { label: 'Consulté', value: 'viewed' },
                { label: 'Contacté', value: 'contacted' },
                { label: 'Devis envoyé', value: 'quoted' },
                { label: 'Refusé', value: 'declined' },
              ],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'purchased', label: 'Achetée par le prestataire', type: 'checkbox' },
            { name: 'pricePaid', label: 'Crédits payés', type: 'number' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'sentAt', label: 'Envoyé le', type: 'date' },
            { name: 'unlockAt', label: 'Coordonnées visibles le', type: 'date' },
            { name: 'viewedAt', label: 'Consulté le', type: 'date' },
          ],
        },
        { name: 'unlockMailSent', type: 'checkbox', admin: { hidden: true } },
      ],
    },
    {
      name: 'marketplace',
      label: 'Bourse aux demandes',
      type: 'group',
      access: { update: staffOnly },
      admin: {
        position: 'sidebar',
        description:
          'Proposée à l’achat, la demande apparaît anonymisée aux prestataires (besoin, postes, délai, budget, département, description). Retirez de la description tout nom ou coordonnée avant de l’ouvrir.',
      },
      fields: [
        { name: 'open', label: 'Proposer à l’achat', type: 'checkbox' },
        { name: 'priceCredits', label: 'Prix (crédits)', type: 'number', min: 1, admin: { description: 'Vide : prix par défaut (Réglages > Tarifs).' } },
        { name: 'maxBuyers', label: 'Prestataires max', type: 'number', defaultValue: 3, min: 1, max: 5 },
        { name: 'closesAt', label: 'Fermer le', type: 'date' },
        { name: 'openedAt', type: 'date', admin: { hidden: true } },
      ],
    },
    {
      name: 'followUp',
      label: 'Suivi acheteur',
      type: 'group',
      access: { update: staffOnly },
      admin: { position: 'sidebar', description: 'Rempli automatiquement par les e-mails de suivi.' },
      fields: [
        { name: 'sentAt', label: 'Transmise aux prestataires le', type: 'date', admin: { readOnly: true } },
        { name: 'reminderSentAt', label: 'Relance J+7 envoyée le', type: 'date', admin: { readOnly: true } },
        {
          name: 'contacted',
          label: 'Acheteur contacté ?',
          type: 'select',
          options: [
            { label: 'Oui', value: 'yes' },
            { label: 'Non', value: 'no' },
          ],
          admin: { readOnly: true },
        },
        { name: 'reviewAskSentAt', label: 'Demande d’avis envoyée le', type: 'date', admin: { readOnly: true } },
      ],
    },
    {
      name: 'tracking',
      label: 'Origine',
      type: 'group',
      admin: { position: 'sidebar' },
      fields: [
        { name: 'sourcePage', label: 'Page d\'origine', type: 'text' },
        {
          name: 'trigger',
          label: 'Déclencheur',
          type: 'select',
          options: [
            { label: 'Formulaire', value: 'form' },
            { label: 'Pop-up de sortie (devis)', value: 'exit_quote' },
            { label: 'Pop-up de sortie (site)', value: 'exit_site' },
            { label: 'Fiche prestataire', value: 'profile' },
          ],
        },
        { name: 'trade', label: 'Métier recherché', type: 'text' },
        { name: 'utm', type: 'text' },
        { name: 'consent', label: 'Consentement RGPD', type: 'checkbox' },
      ],
    },
    { name: 'internalNotes', label: 'Notes internes', type: 'textarea', access: { read: ({ req }) => ['admin', 'editor'].includes((req.user as { role?: string } | null)?.role ?? '') } },
  ],
}
