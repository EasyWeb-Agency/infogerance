import type { GlobalConfig } from 'payload'
import { isStaff } from '../lib/access'

/**
 * Tarifs fixés par l'équipe Quel Infogérant : packs de crédits, prix par défaut d'une demande, abonnements.
 * Aucun tarif n'est écrit dans le code : tant qu'un tarif est vide, l'achat correspondant ne s'affiche pas.
 * Le paiement en ligne passe par Stripe (variables STRIPE_SECRET_KEY et STRIPE_WEBHOOK_SECRET sur Vercel) ;
 * sans Stripe, les prestataires voient la consigne de virement et l'équipe crédite le compte à la main.
 */
export const Billing: GlobalConfig = {
  slug: 'billing',
  label: 'Tarifs et paiement',
  admin: { group: 'Réglages' },
  access: { read: () => true, update: isStaff },
  fields: [
    {
      name: 'defaultLeadCredits',
      label: 'Prix par défaut d’une demande (crédits)',
      type: 'number',
      min: 1,
      admin: { description: 'Utilisé quand le prix n’est pas fixé sur la demande elle-même.' },
    },
    {
      name: 'leadCreditsByBudget',
      label: 'Prix d’une demande selon le nombre de postes (crédits)',
      type: 'group',
      admin: { description: 'Utilisé quand le prix n’est pas fixé sur la demande elle-même. Vide : prix par défaut ci-dessus.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 's1_5', label: '1 à 5 postes', type: 'number', min: 1 },
            { name: 's6_20', label: '6 à 20 postes', type: 'number', min: 1 },
            { name: 's21_50', label: '21 à 50 postes', type: 'number', min: 1 },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 's51_200', label: '51 à 200 postes', type: 'number', min: 1 },
            { name: 's200p', label: 'Plus de 200 postes', type: 'number', min: 1 },
            { name: 'unknown', label: 'Taille non précisée', type: 'number', min: 1 },
          ],
        },
      ],
    },
    {
      name: 'packs',
      label: 'Packs de crédits',
      type: 'array',
      maxRows: 6,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'credits', label: 'Crédits', type: 'number', required: true, min: 1 },
            { name: 'priceHt', label: 'Prix (€ HT)', type: 'number', required: true, min: 1 },
            { name: 'note', label: 'Mention (ex. « le plus choisi »)', type: 'text' },
          ],
        },
        { name: 'firstPurchaseOnly', label: 'Pack de démarrage : un seul achat par entreprise', type: 'checkbox' },
      ],
    },
    {
      name: 'plans',
      label: 'Abonnements',
      type: 'array',
      maxRows: 3,
      admin: { description: 'Créer le prix récurrent dans Stripe (Produits), puis coller son identifiant (price_…).' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'plan',
              label: 'Offre',
              type: 'select',
              required: true,
              options: [
                { label: 'Pro', value: 'pro' },
                { label: 'Premium', value: 'premium' },
                { label: 'Exclusif', value: 'exclusive' },
              ],
            },
            { name: 'priceLabel', label: 'Prix affiché (ex. « 290 € HT / mois »)', type: 'text', required: true },
            { name: 'stripePriceId', label: 'Identifiant du prix Stripe', type: 'text' },
          ],
        },
        { name: 'monthlyCredits', label: 'Crédits inclus chaque mois', type: 'number', min: 0 },
        {
          type: 'row',
          fields: [
            { name: 'name', label: 'Nom affiché (ex. « Partenaire »)', type: 'text' },
            { name: 'annualPriceLabel', label: 'Prix annuel, en équivalent mensuel (ex. « 207,50 € HT / mois »)', type: 'text' },
            { name: 'stripeAnnualPriceId', label: 'Identifiant du prix Stripe annuel', type: 'text' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'annualNote', label: 'Mention annuelle (ex. « 2 mois offerts »)', type: 'text' },
            { name: 'highlight', label: 'Mettre en avant (« Le plus choisi »)', type: 'checkbox' },
          ],
        },
        { name: 'tagline', label: 'Accroche', type: 'text' },
        {
          name: 'features',
          label: 'Ce que comprend l’offre (page Tarifs)',
          type: 'array',
          admin: { description: 'Uniquement ce qui existe vraiment sur le site.' },
          fields: [{ name: 'text', type: 'text', required: true }],
        },
      ],
    },
    {
      name: 'sponsored',
      label: 'Positions sponsorisées (page Tarifs)',
      type: 'group',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'priceLabel', label: 'Prix affiché (ex. « dès 199 € HT / mois par page »)', type: 'text' },
            { name: 'terms', label: 'Conditions (ex. « engagement 3 mois »)', type: 'text' },
          ],
        },
      ],
    },
    {
      name: 'vatMention',
      label: 'Mention TVA (factures Stripe et page Tarifs)',
      type: 'text',
      defaultValue: 'TVA non applicable, art. 293 B du CGI',
      admin: { description: 'Franchise en base de TVA : laisser cette mention et ne pas cocher le calcul automatique de la TVA. Vider le champ le jour où la TVA est facturée.' },
    },
    {
      name: 'automaticTax',
      label: 'Calcul automatique de la TVA par Stripe (Stripe Tax activé)',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'transferNote',
      label: 'Consigne sans paiement en ligne',
      type: 'textarea',
      defaultValue:
        'Le paiement en ligne arrive bientôt. En attendant, écrivez-nous depuis le formulaire « Être recontacté » : nous vous envoyons une facture et créditons votre compte à réception du virement.',
    },
  ],
}
