import type { Metadata } from 'next'
import { TextPage, type TextSection } from '@/components/TextPage'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description: 'Comment Quel Infogérant (quelinfogerant.fr) collecte et utilise vos données personnelles : demandes de devis, comptes, paiements, vos droits.',
  alternates: { canonical: '/confidentialite' },
  robots: { index: false, follow: true },
}

const SECTIONS: TextSection[] = [
  {
    title: 'Responsable du traitement',
    body: [`${LEGAL.name}, ${LEGAL.form}, ${LEGAL.address} (SIREN ${LEGAL.siren}). Contact pour toute question sur vos données : ${LEGAL.email}.`],
  },
  {
    title: 'Les données que nous collectons',
    body: [
      'Demande de devis : description du projet, budget et délai indiqués, entreprise, nom, fonction, e-mail, téléphone, code postal.',
      'Compte acheteur ou entreprise : nom, e-mail, mot de passe (stocké chiffré), et pour les entreprises les informations de la fiche (raison sociale, SIREN, adresse, métiers, logo, présentation).',
      'Avis : note et texte publiés après relecture, nom et entreprise de l’auteur.',
      'Newsletter : adresse e-mail, date d’inscription et de confirmation, page d’inscription.',
      'Paiements : traités par Stripe. Quel Infogérant ne voit ni ne conserve vos numéros de carte ; nous conservons les références des paiements et des factures.',
      'Navigation : données techniques nécessaires au fonctionnement du site (journaux de sécurité, préférences).',
    ],
  },
  {
    title: 'Pourquoi nous les utilisons',
    body: [
      'Transmettre votre demande à 3 prestataires au plus, choisis par un conseiller Quel Infogérant, et vous recontacter à son sujet (exécution de votre demande).',
      'Gérer votre compte, votre fiche, vos achats et vos factures (exécution du contrat, obligations comptables).',
      'Assurer la sécurité du site et prévenir les abus (intérêt légitime).',
      'Vous envoyer la newsletter si vous vous y êtes inscrit et avez confirmé votre adresse (consentement, retirable à tout moment par le lien présent dans chaque envoi).',
    ],
  },
  {
    title: 'Qui reçoit vos données',
    body: [
      'Demandes de devis : les prestataires à qui la demande est attribuée ou qui l’achètent. Ils ne voient vos coordonnées qu’après avoir acheté la demande ; avant, elle leur est présentée anonymisée.',
      'Nos prestataires techniques, dans la limite de leur mission : Vercel (hébergement), Supabase (base de données, Union européenne), Stripe (paiements et factures), Resend (envoi des e-mails), Google (connexion avec un compte Google, si vous la choisissez).',
      'Certains de ces prestataires sont établis hors de l’Union européenne ; les transferts sont encadrés par les clauses contractuelles types de la Commission européenne ou un mécanisme équivalent.',
      'Nous ne vendons pas vos données.',
    ],
  },
  {
    title: 'Combien de temps nous les gardons',
    body: [
      'Demandes de devis : 3 ans après le dernier échange.',
      'Comptes : tant que le compte est actif, puis 3 ans après la dernière connexion.',
      'Factures et pièces comptables : 10 ans, comme l’exige la loi.',
      'Journaux techniques de sécurité : 12 mois au plus.',
      'Newsletter : jusqu’à votre désinscription ; une inscription jamais confirmée est supprimée au bout de 3 mois.',
    ],
  },
  {
    title: 'Vos droits',
    body: [
      `Vous pouvez accéder à vos données, les faire rectifier ou effacer, en demander la portabilité, vous opposer à leur traitement ou en limiter l’usage, en écrivant à ${LEGAL.email}. Nous répondons dans un délai d’un mois.`,
      'Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (cnil.fr).',
    ],
  },
  {
    title: 'Cookies',
    body: [
      'Le site utilise des cookies strictement nécessaires : session de connexion, sécurité, mémorisation de vos choix. Ils ne nécessitent pas de consentement.',
      'Les vidéos YouTube ne se chargent que si vous cliquez dessus : aucune donnée n’est envoyée à YouTube avant ce clic.',
    ],
  },
]

export default function PrivacyPage() {
  return (
    <TextPage title="Politique de confidentialité" crumb="Confidentialité" lead={`Dernière mise à jour : ${LEGAL.updatedAt}.`} sections={SECTIONS} />
  )
}
