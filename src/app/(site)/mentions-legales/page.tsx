import type { Metadata } from 'next'
import { TextPage, type TextSection } from '@/components/TextPage'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Mentions légales',
  description: 'Mentions légales du site Quel Infogérant (quelinfogerant.fr) : éditeur, directeur de la publication, hébergement, propriété intellectuelle.',
  alternates: { canonical: '/mentions-legales' },
  robots: { index: false, follow: true },
}

const SECTIONS: TextSection[] = [
  {
    title: 'Éditeur du site',
    body: [
      `Le site quelinfogerant.fr (Quel Infogérant) est édité par ${LEGAL.name}, ${LEGAL.form}, immatriculé au Registre national des entreprises sous le numéro SIREN ${LEGAL.siren} (SIRET ${LEGAL.siret}).`,
      `Adresse : ${LEGAL.address}.`,
      `Numéro de TVA intracommunautaire : ${LEGAL.vat}.`,
      `Contact : ${LEGAL.email}.`,
    ],
  },
  {
    title: 'Directeur de la publication',
    body: [`${LEGAL.director}.`],
  },
  {
    title: 'Hébergement',
    body: [
      'Le site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (vercel.com).',
      'La base de données est hébergée par Supabase, dans un centre de données situé dans l’Union européenne (Irlande).',
    ],
  },
  {
    title: 'Propriété intellectuelle',
    body: [
      'Les textes, la structure, la charte graphique et la base de données du site sont la propriété de l’éditeur. Toute reproduction ou extraction substantielle sans autorisation écrite est interdite.',
      'Les marques, logos et photos de produits cités appartiennent à leurs propriétaires respectifs. Ils sont utilisés à des fins d’information, avec mention de la source. Les vidéos intégrées restent hébergées par YouTube et appartiennent à leurs auteurs.',
    ],
  },
  {
    title: 'Données et sources',
    body: [
      'Les informations sur les prestataires proviennent de sources publiques (site de l’entreprise, registre SIRENE). Malgré le soin apporté, une donnée peut être erronée ou dépassée : signalez-la-nous et nous la corrigeons. Les informations du site ne constituent pas une offre commerciale des fabricants.',
      'Le classement éditorial ne dépend d’aucun paiement. Les emplacements payants sont signalés « Sponsorisé ».',
    ],
  },
  {
    title: 'Données personnelles',
    body: ['Le traitement des données personnelles est décrit dans notre politique de confidentialité.'],
  },
]

export default function LegalPage() {
  return <TextPage title="Mentions légales" crumb="Mentions légales" lead={`Dernière mise à jour : ${LEGAL.updatedAt}.`} sections={SECTIONS} />
}
