import type { Metadata } from 'next'
import { withOg } from '@/lib/og'
import { TextPage, type TextSection } from '@/components/TextPage'

export const metadata: Metadata = withOg({
  title: 'À propos de Quel Infogérant, comparateur de prestataires informatiques',
  description:
    'Quel Infogérant aide les PME à choisir leur infogérant, leur société de maintenance informatique ou leur expert en cybersécurité. Gratuit pour les entreprises.',
  alternates: { canonical: '/a-propos' },
}, { kicker: 'À propos' })

const SECTIONS: TextSection[] = [
  {
    title: 'Notre mission',
    body: [
      'Choisir un prestataire informatique est difficile pour une PME : les offres se ressemblent, les prix sont rarement affichés et il est compliqué de savoir qui intervient vraiment près de chez soi.',
      'Quel Infogérant réunit les infogérants, les sociétés de maintenance informatique et les experts en cybersécurité au même endroit, et vous aide à en choisir trois qui correspondent à votre besoin.',
    ],
  },
  {
    title: 'Comment ça marche',
    body: [
      'Vous décrivez votre besoin en 2 minutes : nombre de postes, services, ville, délai.',
      'Un conseiller vous rappelle pour préciser la demande, puis la transmet à 3 prestataires au plus, choisis selon votre besoin, votre taille et votre localisation.',
      'Vous recevez leurs devis, vous comparez et vous choisissez. Le service est gratuit pour les entreprises.',
    ],
  },
  {
    title: 'Nos engagements',
    body: [
      'Des informations vérifiées : les fiches sont établies à partir de sources publiques (site de l’entreprise, registre SIRENE). Les certifications affichées sont vérifiées auprès des organismes qui les délivrent.',
      'Un classement qui ne s’achète pas : l’ordre des listes ne dépend jamais d’un abonnement. Un emplacement payant est toujours signalé « Sponsorisé ».',
      'Vos données protégées : vos coordonnées ne sont transmises qu’aux prestataires retenus pour votre demande, 3 au maximum.',
    ],
  },
]

export default function AboutPage() {
  return (
    <TextPage
      title="Le bon prestataire informatique, sans y passer des semaines."
      crumb="À propos"
      lead="Quel Infogérant est un comparateur indépendant de prestataires informatiques pour les entreprises : infogérance, maintenance informatique et cybersécurité."
      sections={SECTIONS}
    />
  )
}
