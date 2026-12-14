import type { CollectionConfig } from 'payload'
import { isAdmin, isStaff, publishedOnly } from '../lib/access'
import { SITE_URL } from '../lib/site-url'
import { reviewAfterChange, userAfterChange } from '../lib/email/hooks'
import { resetPassword } from '../lib/email/templates'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Utilisateur', plural: 'Utilisateurs' },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
    forgotPassword: {
      generateEmailSubject: () => 'Réinitialisez votre mot de passe Quel Infogérant',
      generateEmailHTML: (args) => resetPassword(`${SITE_URL}/reinitialiser-mot-de-passe?token=${args?.token ?? ''}`).html,
    },
  },
  admin: { useAsTitle: 'email', defaultColumns: ['email', 'name', 'role', 'claim'], group: 'Comptes' },
  hooks: { afterChange: [userAfterChange] },
  access: {
    read: ({ req }) => {
      const u = req.user as { role?: string; id?: unknown } | null
      if (!u) return false
      if (u.role === 'admin') return true
      return { id: { equals: u.id } }
    },
    create: isAdmin,
    update: ({ req }) => {
      const u = req.user as { role?: string; id?: unknown } | null
      if (!u) return false
      if (u.role === 'admin') return true
      return { id: { equals: u.id } }
    },
    delete: isAdmin,
    admin: ({ req }) => ['admin', 'editor'].includes((req.user as { role?: string } | null)?.role ?? ''),
  },
  fields: [
    { name: 'name', label: 'Nom', type: 'text' },
    // Connexion par code reçu par e-mail : empreinte du code, échéance et essais (jamais lisibles par l'API).
    { name: 'loginCodeHash', type: 'text', hidden: true },
    { name: 'loginCodeExpires', type: 'date', hidden: true },
    { name: 'loginCodeAttempts', type: 'number', hidden: true, defaultValue: 0 },
    {
      name: 'mailDigest',
      label: 'Récapitulatifs et rappels par e-mail',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Récapitulatif des demandes à acheter, solde de crédits bas. Les e-mails liés aux demandes reçues partent toujours.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'jobTitle', label: 'Fonction', type: 'text' },
        { name: 'phone', label: 'Téléphone', type: 'text' },
      ],
    },
    {
      name: 'role',
      label: 'Rôle',
      type: 'select',
      required: true,
      defaultValue: 'provider',
      access: { update: ({ req }) => (req.user as { role?: string } | null)?.role === 'admin' },
      options: [
        { label: 'Administrateur', value: 'admin' },
        { label: 'Rédacteur', value: 'editor' },
        { label: 'Prestataire (client)', value: 'provider' },
        { label: 'Entreprise (demandeur)', value: 'buyer' },
      ],
    },
    {
      name: 'companyName',
      label: 'Entreprise (acheteur)',
      type: 'text',
      admin: { condition: (d) => d?.role === 'buyer' },
    },
    {
      name: 'provider',
      label: 'Prestataire rattaché',
      type: 'relationship',
      relationTo: 'providers',
      // Rattachement décidé par l'équipe : un client ne peut pas se rattacher à une autre fiche.
      access: { update: ({ req }) => ['admin', 'editor'].includes((req.user as { role?: string } | null)?.role ?? '') },
      admin: { condition: (d) => d?.role === 'provider' },
    },
    {
      name: 'claim',
      label: 'Fiche revendiquée (à valider)',
      type: 'relationship',
      relationTo: ['providers'],
      access: { update: ({ req }) => ['admin', 'editor'].includes((req.user as { role?: string } | null)?.role ?? '') },
      admin: {
        description:
          'Fiche existante que ce compte demande à gérer. Pour valider : vérifier l’interlocuteur, rattacher la fiche ci-dessus, cocher « Fiche revendiquée » sur la fiche, puis vider ce champ.',
      },
    },
  ],
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Média', plural: 'Médias' },
  admin: { group: 'Catalogue' },
  access: { read: () => true, create: isStaff, update: isStaff, delete: isStaff },
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/*'],
    // Fichiers servis par /api/media/file : mis en cache par le CDN de Vercel pour ne pas relire le stockage
    // (Supabase) à chaque affichage. Un fichier modifié change de nom (suffixe -vN ou numéro), donc pas de risque de version périmée.
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=604800, s-maxage=31536000, stale-while-revalidate=604800')
      return headers
    },
    imageSizes: [
      { name: 'card', width: 800 },
      { name: 'hero', width: 1800 },
    ],
  },
  fields: [
    { name: 'alt', label: 'Texte alternatif', type: 'text', required: true },
    { name: 'credit', label: 'Crédit / source', type: 'text' },
    {
      name: 'bgColor',
      label: 'Couleur du fond de la photo',
      type: 'text',
      admin: {
        description:
          'Rempli au traitement des photos quand le fond ne peut pas être remplacé par du blanc (photo de mise en situation, robot de la couleur du fond) : la photo est alors affichée recadrée, sans bord. Vide : photo détourée sur fond blanc.',
      },
    },
    { name: 'bgChecked', type: 'checkbox', admin: { hidden: true } },
    // Version du traitement des photos déjà appliquée (2 = détourage + recadrage serré, 01/12/2026)
    { name: 'photoPass', type: 'number', admin: { hidden: true } },
  ],
}

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  labels: { singular: 'Avis', plural: 'Avis' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'provider', 'rating', 'status'], group: 'Annuaires' },
  // Les avis publics arrivent par une action serveur (anti-spam, modération) : pas de création directe par l'API.
  access: { read: publishedOnly, create: isStaff, update: isStaff, delete: isStaff },
  hooks: {
    // Avis publié ou modifié : la fiche du prestataire est régénérée tout de suite (sinon sous une heure).
    afterChange: [
      async ({ doc, req }) => {
        try {
          const id = typeof doc.provider === 'object' ? doc.provider?.id : doc.provider
          if (!id) return
          const p = await req.payload.findByID({ collection: 'providers', id, depth: 0, overrideAccess: true, select: { slug: true } })
          const { revalidatePath } = await import('next/cache')
          revalidatePath(`/prestataire/${p.slug}`)
        } catch {
          /* hors de Next (seed, scripts) : rien à régénérer */
        }
      },
      reviewAfterChange,
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'provider', label: 'Prestataire', type: 'relationship', relationTo: 'providers' },
      ],
    },
    { name: 'rating', label: 'Note (/5)', type: 'number', min: 1, max: 5, required: true },
    { name: 'title', label: 'Titre', type: 'text', required: true },
    { name: 'body', label: 'Avis', type: 'textarea', required: true },
    {
      type: 'row',
      fields: [
        { name: 'authorName', label: 'Auteur', type: 'text', required: true },
        { name: 'authorCompany', label: 'Entreprise', type: 'text' },
        { name: 'authorEmail', label: 'E-mail (non publié)', type: 'email', required: true },
      ],
    },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'À modérer', value: 'pending' },
        { label: 'Publié', value: 'published' },
        { label: 'Refusé', value: 'rejected' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'lead',
      label: 'Demande Quel Infogérant liée',
      type: 'relationship',
      relationTo: 'leads',
      admin: { position: 'sidebar', description: 'Si l’avis fait suite à une demande passée par Quel Infogérant.' },
    },
    {
      name: 'replyDraft',
      label: 'Réponse proposée par l’entreprise (à relire)',
      type: 'textarea',
      admin: { description: 'Envoyée depuis l’espace entreprise. Pour la publier : la recopier (corrigée si besoin) dans « Réponse publiée », puis vider ce champ.' },
    },
    {
      name: 'reply',
      label: 'Réponse publiée',
      type: 'textarea',
      admin: { description: 'Affichée sous l’avis.' },
    },
    {
      name: 'verifiedCustomer',
      label: 'Client vérifié',
      type: 'checkbox',
      admin: { position: 'sidebar', description: 'Coché seulement si la relation commerciale a été vérifiée (lead Quel Infogérant, facture…).' },
    },
  ],
}
