import type { Payload } from 'payload'

/** Modèles d'e-mail de prospection (à valider). Créés une fois, jamais réécrits : l'admin fait foi ensuite. */
const TEMPLATES = [
  {
    name: 'Référencées · premier contact',
    audience: 'referenced',
    step: 'first',
    subject: '{entreprise} est référencée sur Quel Infogérant',
    body: `Bonjour {prenom},

Quel Infogérant est un comparateur indépendant de prestataires informatiques : les dirigeants de PME y cherchent un infogérant, une société de maintenance ou un expert en cybersécurité près de chez eux.

{entreprise} y a une fiche, créée gratuitement à partir d'informations publiques : {lien_fiche}

Vous pouvez la réclamer pour la corriger et la compléter : services, certifications, zone d'intervention. C'est gratuit. Les prestataires reçoivent ensuite des demandes qualifiées par téléphone (nombre de postes, besoin, délai).

Pour réclamer la fiche : {lien_referencement}

Si une information est fausse, répondez simplement à cet e-mail : nous la corrigeons.

L'équipe Quel Infogérant`,
  },
  {
    name: 'Référencées · relance',
    audience: 'referenced',
    step: 'followup',
    delayDays: 5,
    subject: 'Votre fiche {entreprise} sur Quel Infogérant',
    body: `Bonjour {prenom},

Je me permets de revenir vers vous : la fiche de {entreprise} sur Quel Infogérant n'est pas encore réclamée.

{lien_fiche}

La réclamer est gratuit et prend quelques minutes : {lien_referencement}

Si ce n'est pas le bon interlocuteur, dites-le-moi simplement.

L'équipe Quel Infogérant`,
  },
  {
    name: 'À référencer · premier contact',
    audience: 'not_referenced',
    step: 'first',
    subject: 'Référencer {entreprise} sur Quel Infogérant',
    body: `Bonjour {prenom},

Quel Infogérant est un comparateur indépendant de prestataires informatiques : les dirigeants de PME y comparent les infogérants, les sociétés de maintenance et les experts en cybersécurité près de chez eux.

{entreprise} n'y figure pas encore. La fiche est gratuite : vous décrivez vos services, vos certifications et votre zone d'intervention. Chaque demande est qualifiée par téléphone puis transmise à 3 prestataires au plus.

Créer la fiche : {lien_referencement}

L'équipe Quel Infogérant`,
  },
  {
    name: 'À référencer · relance',
    audience: 'not_referenced',
    step: 'followup',
    delayDays: 7,
    subject: '{entreprise} sur Quel Infogérant',
    body: `Bonjour {prenom},

Je me permets de vous relancer : la fiche de {entreprise} sur Quel Infogérant est gratuite et se crée en quelques minutes.

{lien_referencement}

Si ce n'est pas le bon moment ou pas le bon interlocuteur, dites-le-moi simplement.

L'équipe Quel Infogérant`,
  },
]

export async function seedProspectionTemplates(payload: Payload) {
  for (const t of TEMPLATES) {
    const exists = await payload.count({ collection: 'prospection-templates', where: { name: { equals: t.name } }, overrideAccess: true })
    if (!exists.totalDocs) await payload.create({ collection: 'prospection-templates', data: t as never, overrideAccess: true })
  }
}
