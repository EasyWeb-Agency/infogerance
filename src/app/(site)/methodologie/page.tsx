import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import { TextPage, type TextSection } from '@/components/TextPage'

export const metadata: Metadata = withOg({
  title: 'Notre méthode de sélection des prestataires | Méthodologie',
  description:
    'Comment Quel Infogérant référence les prestataires informatiques et choisit les 3 qui reçoivent votre demande : sources publiques, critères identiques pour tous, aucun classement payant.',
  alternates: { canonical: '/methodologie' },
}, { kicker: 'Méthodologie' })

const SECTIONS: TextSection[] = [
  {
    title: 'D’où viennent les informations',
    body: [
      'Les fiches sont établies à partir de sources publiques : site de l’entreprise, registre SIRENE (activité, date de création, établissement en activité) et annuaires professionnels. Une entreprise fermée au registre n’est pas référencée.',
      'Les certifications (ExpertCyber, qualifications de l’ANSSI, partenariats éditeurs) ne sont affichées que si elles figurent sur la liste publiée par l’organisme. Aucun avis n’est affiché tant qu’il n’y a pas de vrais avis vérifiés.',
    ],
  },
  {
    title: 'Comment les listes sont ordonnées',
    body: [
      'Les prestataires sont présentés par ordre alphabétique. Ce classement ne dépend jamais d’un abonnement ou d’un paiement.',
      'Un prestataire peut acheter un emplacement sponsorisé : il est toujours signalé « Sponsorisé » et reste distinct de la liste.',
    ],
  },
  {
    title: 'Quand une page est publiée',
    body: [
      'Une page service ou ville n’est publiée qu’à partir de 3 prestataires référencés. Une fiche entreprise n’est proposée aux moteurs de recherche que lorsqu’elle a été complétée par l’entreprise ou vérifiée par l’équipe.',
      'Les prestataires peuvent compléter leur fiche, mais le statut de vérification et l’ordre des listes restent entre les mains de l’équipe Quel Infogérant.',
    ],
  },
  {
    title: 'Comment les 3 prestataires sont choisis',
    body: [
      'Quand vous envoyez une demande, un conseiller vous rappelle pour la préciser, puis la transmet à 3 prestataires au plus. Le choix se fait selon le service demandé, la taille de votre entreprise et la zone d’intervention, avec les mêmes critères pour tous.',
      'Les prestataires ne voient vos coordonnées que si votre demande leur est transmise.',
    ],
  },
  {
    title: 'Signaler une erreur',
    body: ['Une information vous semble fausse ou dépassée ? Écrivez-nous depuis le bouton de contact : nous vérifions et corrigeons la fiche.'],
  },
]

export default function MethodPage() {
  return (
    <TextPage
      title="Notre méthode de sélection"
      crumb="Méthodologie"
      lead="Des informations vérifiées, des critères identiques pour tous, et un classement qui ne s’achète pas."
      sections={SECTIONS}
    />
  )
}
