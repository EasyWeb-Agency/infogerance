import type { Metadata } from 'next'
import { TextPage, type TextSection } from '@/components/TextPage'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Conditions générales de vente',
  description: 'Conditions générales de vente des offres Quel Infogérant pour les entreprises : abonnement Partenaire, crédits et achat de demandes, positions sponsorisées.',
  alternates: { canonical: '/cgv' },
  robots: { index: false, follow: true },
}

const SECTIONS: TextSection[] = [
  {
    title: 'Objet et champ d’application',
    body: [
      `Les présentes conditions régissent la vente des offres payantes du site quelinfogerant.fr (Quel Infogérant), éditées par ${LEGAL.name}, ${LEGAL.form}, SIREN ${LEGAL.siren}, ${LEGAL.address} (« Quel Infogérant »).`,
      'Elles s’appliquent aux professionnels (prestataires, intégrateurs, distributeurs, loueurs, entreprises de maintenance et marques) qui souscrivent une offre. Les offres sont réservées aux professionnels. La souscription vaut acceptation des présentes conditions.',
    ],
  },
  {
    title: 'Les offres',
    body: [
      'Offre gratuite : fiche entreprise publiée après vérification et référencement dans les pages du site. L’achat de demandes de projets est réservé aux offres payantes.',
      'Offre Partenaire (abonnement mensuel ou annuel) : achat des demandes de projets avec des crédits (coordonnées de l’acheteur visibles après l’achat), badge « Partenaire Quel Infogérant », fiche sans entreprises concurrentes affichées, et le cas échéant des crédits inclus.',
      'Crédits : unités prépayées permettant d’acheter des demandes proposées dans l’espace entreprise. Le prix d’une demande en crédits est affiché avant l’achat.',
      'Positions sponsorisées : affichage de l’entreprise en tête d’une page annuaire, dans un encadré signalé « Sponsorisé », sur devis.',
      'Aucune offre n’influe sur le classement éditorial, les notes ou les avis.',
    ],
  },
  {
    title: 'Prix et paiement',
    body: [
      'Les prix sont indiqués en euros sur la page Tarifs et dans l’espace entreprise au moment de la commande. TVA non applicable, article 293 B du Code général des impôts.',
      'Le paiement s’effectue par carte bancaire via Stripe, ou par virement sur facture. Une facture est émise pour chaque paiement et envoyée par e-mail.',
      'L’abonnement est payé d’avance, chaque mois ou chaque année selon la formule choisie, et se renouvelle automatiquement à chaque échéance.',
      'En cas d’échec de paiement, de nouvelles tentatives sont faites automatiquement ; l’offre peut être suspendue si le paiement n’aboutit pas. Conformément à l’article L. 441-10 du Code de commerce, tout retard de paiement entraîne des pénalités au taux de trois fois le taux d’intérêt légal et une indemnité forfaitaire de 40 euros pour frais de recouvrement.',
    ],
  },
  {
    title: 'Durée et résiliation',
    body: [
      'L’abonnement mensuel est sans engagement : il se résilie à tout moment depuis l’espace entreprise (« Factures et abonnement ») et reste actif jusqu’à la fin de la période payée.',
      'L’abonnement annuel est souscrit pour 12 mois ; sa résiliation prend effet à la fin de la période annuelle en cours.',
      'Les périodes commencées ne sont pas remboursées, sauf manquement de Quel Infogérant à ses obligations.',
      'Les positions sponsorisées suivent la durée indiquée sur le devis.',
    ],
  },
  {
    title: 'Crédits et demandes',
    body: [
      'Les crédits n’expirent pas tant que le compte est actif. Ils ne sont ni remboursables ni convertibles en argent.',
      'Une demande achetée donne accès aux coordonnées du demandeur, pour répondre à son projet uniquement. Quel Infogérant relit les demandes mais ne garantit ni leur aboutissement ni la conclusion d’un contrat.',
      'Si une demande se révèle manifestement fausse (coordonnées inexistantes, demande sans rapport avec l’activité déclarée), l’entreprise peut le signaler sous 7 jours : après vérification, les crédits sont recrédités.',
      'Une même demande est proposée à 3 prestataires au plus.',
    ],
  },
  {
    title: 'Obligations de l’entreprise',
    body: [
      'L’entreprise garantit l’exactitude des informations de sa fiche et dispose des droits sur les contenus qu’elle publie (logo, textes, photos).',
      'Elle utilise les coordonnées des demandeurs uniquement pour répondre à leur projet, dans le respect du RGPD, et ne les revend pas.',
      'Quel Infogérant peut suspendre une fiche ou une offre en cas de manquement grave (informations trompeuses, usage abusif des données, avis frauduleux), après en avoir informé l’entreprise.',
    ],
  },
  {
    title: 'Responsabilité',
    body: [
      'Quel Infogérant met en relation des acheteurs et des entreprises et n’est pas partie aux contrats conclus entre eux. Sa responsabilité est limitée, pour chaque offre, au montant payé au titre des 12 derniers mois.',
      'Quel Infogérant s’efforce d’assurer la disponibilité du site sans pouvoir la garantir en permanence.',
    ],
  },
  {
    title: 'Données personnelles',
    body: ['Les traitements de données sont décrits dans la politique de confidentialité.'],
  },
  {
    title: 'Droit applicable et litiges',
    body: [
      'Les présentes conditions sont soumises au droit français. En cas de litige, les parties cherchent d’abord une solution amiable ; à défaut, les tribunaux du ressort de Toulouse sont seuls compétents.',
      `Contact : ${LEGAL.email}.`,
    ],
  },
]

export default function TermsPage() {
  return (
    <TextPage
      title="Conditions générales de vente"
      crumb="CGV"
      lead={`Offres Quel Infogérant pour les entreprises. Dernière mise à jour : ${LEGAL.updatedAt}.`}
      sections={SECTIONS}
    />
  )
}
