import type { Lead } from '../../payload-types'
import { box, btn, btns, code, esc, h, hello, layout, list, note, p, sig, url } from './layout'

/**
 * Les e-mails de Quel Infogérant (catalogue validé par Alexis le 30/11/2026).
 * Chaque fonction renvoie { subject, html } ; l'envoi et les destinataires sont gérés dans send.ts et notify.ts.
 */
export type Mail = { subject: string; html: string; replyTo?: string }

const BUDGET: Record<string, string> = {
  lt500: 'Moins de 500 € par mois',
  '500-1500': '500 à 1 500 € par mois',
  '1500-5000': '1 500 à 5 000 € par mois',
  gt5000: 'Plus de 5 000 € par mois',
  unknown: 'Non précisé',
}
const TIMELINE: Record<string, string> = { urgent: 'Urgent (moins d’un mois)', '1-3m': '1 à 3 mois', later: 'Plus de 3 mois', research: 'Compare les offres' }
const NEEDS: Record<string, string> = { support: 'Support et maintenance', backup: 'Sauvegarde et PRA', security: 'Cybersécurité', cloud: 'Microsoft 365 / cloud', network: 'Réseau et wifi', telephony: 'Téléphonie' }
const SITUATION: Record<string, string> = { none: 'Pas de prestataire', switch: 'Veut changer de prestataire', internal: 'Informaticien en interne' }

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)
const dateFr = (d: string | Date) =>
  new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
const dept = (postcode?: string | null) => (postcode && /^\d{5}$/.test(postcode) ? postcode.slice(0, 2) : '')

/** Titre court d'une demande : besoin + département. */
export function leadTitle(l: Lead) {
  const what = l.category || 'Besoin informatique'
  const d = dept(l.project?.postcode)
  return d ? `${what} (${d})` : what
}

/** Récapitulatif du projet, sans coordonnées. */
export function projectBox(l: Lead, withDescription = true) {
  const pr = l.project ?? {}
  return box([
    ['Projet', esc(l.category || 'Besoin informatique')],
    ['Besoin', withDescription && pr.description ? esc(clip(pr.description, 400)).replace(/\n/g, '<br>') : null],
    ['Postes', pr.workstations ? esc(pr.workstations) : null],
    ['Situation', pr.situation ? esc(SITUATION[pr.situation]) : null],
    ['Prestations', pr.needs?.length ? esc(pr.needs.map((n) => NEEDS[n] ?? n).join(', ')) : null],
    ['Budget', pr.budget ? esc(BUDGET[pr.budget]) : null],
    ['Démarrage', pr.timeline ? esc(TIMELINE[pr.timeline]) : null],
    ['Lieu', dept(pr.postcode) ? `Département ${esc(dept(pr.postcode))}` : null],
  ])
}

function contactBox(l: Lead) {
  const c = l.contact ?? {}
  return box([
    ['Contact', esc([c.firstName, c.lastName].filter(Boolean).join(' ') + (c.jobTitle ? `, ${c.jobTitle}` : ''))],
    ['Entreprise', c.company ? esc(c.company) : null],
    ['Téléphone', c.phone ? esc(c.phone) : null],
    ['E-mail', c.email ? esc(c.email) : null],
  ])
}

/* ---------------- Acheteur ---------------- */

export const quoteReceived = (l: Lead, followUrl: string): Mail => ({
  subject: 'Votre demande de devis est bien reçue',
  html: layout({
    preheader: 'Un conseiller la relit sous 24 h ouvrées.',
    body:
      h('Votre demande est bien reçue') +
      hello(l.contact?.firstName) +
      p('Merci pour votre demande. Voici ce que nous avons compris :') +
      projectBox(l) +
      p('<b>La suite :</b>') +
      list(['Un conseiller Quel Infogérant relit votre demande sous 24 h ouvrées.', 'Il la transmet à 3 prestataires au plus, choisis pour votre projet.', 'Ils vous contactent directement.'], true) +
      btn('Suivre ma demande', followUrl) +
      p('Une erreur dans le récapitulatif ? Répondez simplement à cet e-mail.') +
      sig(),
  }),
})

export const callbackReceived = (l: Lead): Mail => ({
  subject: 'Nous vous rappelons',
  html: layout({
    preheader: 'Un conseiller vous appelle dans la journée ouvrée.',
    body:
      h('Nous vous rappelons') +
      hello(l.contact?.firstName) +
      p(`Un conseiller Quel Infogérant vous appelle${l.contact?.phone ? ` au <b>${esc(l.contact.phone)}</b>` : ''} dans la journée ouvrée, pour comprendre votre projet et vous orienter.`) +
      p('Vous pouvez aussi décrire votre projet par écrit dès maintenant : cela nous fera gagner du temps.') +
      btn('Décrire mon projet', '/devis') +
      sig(),
  }),
})

export type ProviderLine = { name: string; trade: string; city?: string | null; slug: string }

export const leadSentToProviders = (l: Lead, providers: ProviderLine[]): Mail => ({
  subject: providers.length > 1 ? `Votre demande est transmise à ${providers.length} prestataires` : 'Votre demande est transmise à un prestataire',
  html: layout({
    preheader: 'Ils vont vous contacter. Voici qui ils sont.',
    body:
      h(providers.length > 1 ? `${providers.length} prestataires étudient votre projet` : 'Un prestataire étudie votre projet') +
      hello(l.contact?.firstName) +
      p('Nous avons transmis votre demande à :') +
      box(providers.map((pr) => [esc(pr.trade), `<a href="${esc(url(`/prestataire/${pr.slug}`))}" style="color:#111">${esc(pr.name)}</a>${pr.city ? ` — ${esc(pr.city)}` : ''}`])) +
      p('Ils vous contactent en général sous 2 jours ouvrés. Comparez les propositions sur le même périmètre.') +
      sig(),
  }),
})

export const followUpContacted = (l: Lead, yesUrl: string, noUrl: string): Mail => ({
  subject: 'Avez-vous été contacté pour votre projet ?',
  html: layout({
    preheader: 'Un clic suffit pour nous le dire.',
    body:
      h('Avez-vous été contacté ?') +
      hello(l.contact?.firstName) +
      p(`Il y a une semaine, nous avons transmis votre projet (${esc(l.category || 'informatique')}) à des prestataires. Avez-vous reçu leurs propositions ?`) +
      btns(['Oui, j’ai été contacté', yesUrl], ['Non, pas encore', noUrl]) +
      p('Si personne ne vous a appelé, nous relançons les prestataires.') +
      sig(),
  }),
})

export const askReview = (l: Lead, providers: ProviderLine[]): Mail => ({
  subject: providers.length === 1 ? `Comment s’est passé votre échange avec ${providers[0].name} ?` : 'Comment se sont passés vos échanges avec les prestataires ?',
  html: layout({
    preheader: 'Votre avis aide les autres entreprises à choisir.',
    body:
      h('Votre avis compte') +
      hello(l.contact?.firstName) +
      p(`Vous avez échangé avec des prestataires pour votre projet (${esc(l.category || 'informatique')}). Comment cela s’est-il passé ?`) +
      providers.map((pr) => btn(`Donner mon avis sur ${esc(pr.name)}`, `/prestataire/${pr.slug}#avis`, providers.length > 1)).join('') +
      p('Chaque avis est relu par notre équipe avant publication.') +
      sig(),
    unsubscribe: '/contact',
  }),
})

export const reviewPublished = (authorName: string, providerName: string, providerSlug: string): Mail => ({
  subject: 'Votre avis est en ligne',
  html: layout({
    preheader: 'Merci pour votre retour.',
    body:
      h('Votre avis est en ligne') +
      hello(authorName.split(' ')[0]) +
      p(`Merci. Votre avis sur ${esc(providerName)} est publié. Il aide d’autres entreprises à choisir.`) +
      btn('Voir mon avis', `/prestataire/${providerSlug}#avis`) +
      sig(),
  }),
})

/* ---------------- Compte ---------------- */

export const welcomeBuyer = (firstName?: string | null): Mail => ({
  subject: 'Bienvenue sur Quel Infogérant',
  html: layout({
    preheader: 'Vos demandes et vos prestataires au même endroit.',
    body:
      h('Bienvenue sur Quel Infogérant') +
      hello(firstName) +
      p('Votre compte est créé. Vous y retrouvez vos demandes de devis, les prestataires qui les ont reçues et vos avis.') +
      btn('Ouvrir mon espace', '/espace') +
      sig(),
  }),
})

export const loginCode = (c: string): Mail => ({
  subject: `${c} est votre code de connexion Quel Infogérant`,
  html: layout({
    preheader: 'Valable 10 minutes.',
    body:
      h('Votre code de connexion') +
      p('Bonjour,') +
      p('Saisissez ce code sur Quel Infogérant pour vous connecter :') +
      code(c) +
      p('Il est valable 10 minutes. Si vous n’avez rien demandé, ignorez cet e-mail : personne ne peut se connecter sans ce code.') +
      sig(),
  }),
})

export const resetPassword = (resetUrl: string): Mail => ({
  subject: 'Réinitialisez votre mot de passe Quel Infogérant',
  html: layout({
    preheader: 'Le lien est valable 1 heure.',
    body:
      h('Nouveau mot de passe') +
      p('Bonjour,') +
      p('Vous avez demandé à changer votre mot de passe. Cliquez sur le bouton ci-dessous pour en choisir un nouveau. Le lien est valable 1 heure.') +
      btn('Choisir un nouveau mot de passe', resetUrl) +
      p('Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe reste inchangé.') +
      sig(),
  }),
})

/* ---------------- Prestataires et marques ---------------- */

export const companySignupReceived = (firstName: string | null | undefined, company: string): Mail => ({
  subject: 'Votre fiche Quel Infogérant est en cours de vérification',
  html: layout({
    preheader: 'Nous la publions sous 2 jours ouvrés.',
    body:
      h('Votre fiche est en cours de vérification') +
      hello(firstName) +
      p(`Merci d’avoir inscrit <b>${esc(company)}</b>. Notre équipe vérifie les informations (SIREN, activité, zone d’intervention) avant de publier la fiche, sous 2 jours ouvrés.`) +
      p('En attendant, complétez votre fiche : les fiches complètes reçoivent plus de demandes.') +
      btn('Compléter ma fiche', '/espace/fiche') +
      sig(),
  }),
})

export const companyPublished = (company: string, publicPath: string, isProvider: boolean): Mail => ({
  subject: 'Votre fiche Quel Infogérant est en ligne',
  html: layout({
    preheader: isProvider ? 'Vous pouvez recevoir des demandes.' : 'Votre page marque est publiée.',
    body:
      h('Votre fiche est en ligne') +
      p('Bonjour,') +
      p(`La fiche de ${esc(company)} est publiée.${isProvider ? ' Elle apparaît dans l’annuaire pour vos métiers et votre zone.' : ''}`) +
      (isProvider ? p('Votre entreprise est référencée gratuitement. Pour acheter les demandes de projets qui vous intéressent, passez à l’offre Partenaire.') : '') +
      btn('Voir ma fiche', publicPath) +
      (isProvider ? btn('Découvrir l’offre Partenaire', '/tarifs', true) : '') +
      sig(),
  }),
})

export const companyCorrection = (company: string, message: string): Mail => ({
  subject: 'Votre fiche Quel Infogérant : une information manque',
  html: layout({
    preheader: 'Une correction et nous la publions.',
    body:
      h('Une information manque') +
      p('Bonjour,') +
      p(`Avant de publier la fiche de ${esc(company)}, nous avons besoin de :`) +
      note(esc(message).replace(/\n/g, '<br>')) +
      btn('Corriger ma fiche', '/espace/fiche') +
      sig(),
  }),
})

/** Demande attribuée par un conseiller : projet sans coordonnées ; achat avec des crédits (abonnés) pour les voir. */
export const leadAssigned = (l: Lead, subscribed: boolean, price: number | null): Mail => ({
  subject: `Nouvelle demande : ${leadTitle(l)}`,
  html: layout({
    preheader: subscribed ? 'Achetez-la pour voir les coordonnées de l’acheteur.' : 'Réservée aux abonnés.',
    body:
      h('Une nouvelle demande pour vous') +
      p('Bonjour,') +
      p('Un conseiller Quel Infogérant vous a choisi pour ce projet :') +
      projectBox(l) +
      (subscribed
        ? p(`Les coordonnées de l’acheteur s’affichent dès l’achat de la demande${price ? ` (${price} crédit${price > 1 ? 's' : ''})` : ''}. Le projet est proposé à 3 prestataires au plus.`) +
          btn('Voir et acheter la demande', '/espace/demandes')
        : p('L’achat des demandes est réservé aux abonnés. Avec l’offre Partenaire, vous achetez celles qui vous intéressent avec vos crédits et contactez l’acheteur tout de suite.') +
          btn('Découvrir l’offre Partenaire', '/espace/offre') +
          btn('Voir la demande', '/espace/demandes', true)) +
      sig(),
  }),
})

export const leadAssignedUnlocked = (l: Lead): Mail => ({
  subject: `Nouvelle demande : ${leadTitle(l)}`,
  html: layout({
    preheader: 'Coordonnées disponibles : contactez l’acheteur.',
    body:
      h('Une nouvelle demande pour vous') +
      p('Bonjour,') +
      projectBox(l) +
      contactBox(l) +
      p('Les acheteurs apprécient un premier appel sous 48 heures.') +
      btn('Ouvrir la demande', '/espace/demandes') +
      sig(),
  }),
})

export const contactsUnlocked = (l: Lead): Mail => ({
  subject: `Coordonnées disponibles : ${leadTitle(l)}`,
  html: layout({
    preheader: 'Vous pouvez contacter l’acheteur.',
    body:
      h('Les coordonnées sont disponibles') +
      p('Bonjour,') +
      p(`Vous pouvez maintenant contacter l’acheteur du projet <b>${esc(leadTitle(l))}</b>.`) +
      btn('Voir les coordonnées', '/espace/demandes') +
      sig(),
  }),
})

/** Demande mise en bourse : envoyée tout de suite aux entreprises concernées, abonnées ou non. */
export const leadOnMarket = (l: Lead, subscribed: boolean, price: number | null, match = false): Mail => ({
  subject: `Demande disponible : ${leadTitle(l)}`,
  html: layout({
    preheader: subscribed
      ? `Nouveau projet${price ? `, ${price} crédit${price > 1 ? 's' : ''}` : ''}. Proposé à ${l.marketplace?.maxBuyers ?? 3} prestataires au plus.`
      : 'Nouveau projet disponible. Achat réservé aux abonnés.',
    body:
      h(match ? 'Une nouvelle demande pour votre activité' : 'Une nouvelle demande de projet') +
      p('Bonjour,') +
      p(match ? 'Un acheteur vient de déposer ce projet sur Quel Infogérant. Il correspond à votre fiche (service ou zone d’intervention) :' : 'Un acheteur vient de déposer ce projet sur Quel Infogérant :') +
      projectBox(l) +
      (subscribed
        ? p(`Les coordonnées de l’acheteur s’affichent dès l’achat${price ? ` (${price} crédit${price > 1 ? 's' : ''})` : ''}. La demande est proposée à ${l.marketplace?.maxBuyers ?? 3} prestataires au plus : les premiers servis.`) +
          btn('Voir la demande', `/espace/bourse#demande-${l.id}`)
        : p(`L’achat des demandes est réservé aux abonnés. Avec l’offre Partenaire, vous achetez celles qui vous intéressent avec vos crédits et contactez l’acheteur tout de suite. Elle est proposée à ${l.marketplace?.maxBuyers ?? 3} prestataires au plus.`) +
          btn('M’abonner et contacter', `/espace/offre?demande=${l.id}#sponsorise`) +
          btn('Voir la demande', `/espace/bourse#demande-${l.id}`, true)) +
      sig(),
    unsubscribe: '/espace/compte',
  }),
})

export type DigestLine = { title: string; budget?: string | null; credits: number }

export const marketDigest = (lines: DigestLine[]): Mail => ({
  subject: lines.length > 1 ? `${lines.length} nouvelles demandes dans vos métiers` : `Nouvelle demande dans vos métiers : ${lines[0].title}`,
  html: layout({
    preheader: clip(lines.map((l) => l.title).join(', '), 110),
    body:
      h(lines.length > 1 ? `${lines.length} nouvelles demandes dans vos métiers` : 'Une nouvelle demande dans vos métiers') +
      p('Bonjour,') +
      box(lines.map((l) => [esc(l.title), `${l.budget ? `${esc(BUDGET[l.budget] ?? l.budget)} · ` : ''}${l.credits} crédits`])) +
      p('Chaque demande est proposée à 3 prestataires au plus.') +
      btn('Voir les demandes', '/espace/bourse') +
      sig(),
    unsubscribe: '/espace/compte',
  }),
})

export const leadPurchased = (l: Lead, spent: number, balance: number): Mail => ({
  subject: `Demande achetée : ${leadTitle(l)}`,
  html: layout({
    preheader: 'Coordonnées de l’acheteur et solde restant.',
    body:
      h('Demande achetée') +
      p('Bonjour,') +
      p(`Vous avez utilisé ${spent} crédits. Il vous en reste <b>${balance}</b>.`) +
      projectBox(l, false) +
      contactBox(l) +
      btn('Ouvrir la demande', '/espace/demandes') +
      p('Coordonnées fausses ou demande hors sujet ? Signalez-la sous 7 jours en répondant à cet e-mail.') +
      sig(),
  }),
})

export const creditsAdded = (credits: number, amount: number | null | undefined, balance: number, vatMention?: string | null): Mail => ({
  subject: `${credits} crédits ajoutés à votre compte`,
  html: layout({
    preheader: 'La facture vous est envoyée dans un e-mail séparé.',
    body:
      h(`${credits} crédits ajoutés`) +
      p('Bonjour,') +
      box([
        ['Pack', `${credits} crédits`],
        ['Montant', amount ? `${amount.toLocaleString('fr-FR')} €` : null],
        ['Nouveau solde', `${balance} crédits`],
      ]) +
      p(`${vatMention ? `${esc(vatMention)}. ` : ''}La facture vous est envoyée dans un e-mail séparé.`) +
      btn('Voir les demandes disponibles', '/espace/bourse') +
      sig(),
  }),
})

export const lowCredits = (balance: number): Mail => ({
  subject: `Il vous reste ${balance} crédits`,
  html: layout({
    preheader: 'Rechargez pour ne pas manquer les prochaines demandes.',
    body:
      h(`Il vous reste ${balance} crédits`) +
      p('Bonjour,') +
      p('C’est moins qu’une demande moyenne. Rechargez pour pouvoir acheter les prochaines demandes de votre zone.') +
      btn('Acheter des crédits', '/espace/credits') +
      sig(),
    unsubscribe: '/espace/compte',
  }),
})

export const planActivated = (): Mail => ({
  subject: 'Bienvenue dans l’offre Partenaire',
  html: layout({
    preheader: 'Vous pouvez maintenant acheter des demandes de projets.',
    body:
      h('Offre Partenaire activée') +
      p('Bonjour,') +
      p('Merci. Dès maintenant :') +
      list([
        'vous pouvez acheter des demandes de projets avec vos crédits, et voir les coordonnées de l’acheteur après l’achat ;',
        'votre fiche porte le badge Partenaire Quel Infogérant ;',
        'aucune entreprise concurrente n’est affichée sur votre fiche.',
      ]) +
      p('Le classement éditorial ne change pas : il ne dépend d’aucun paiement.') +
      btn('Ouvrir mon espace', '/espace') +
      sig(),
  }),
})

export const paymentFailed = (amount?: string | null): Mail => ({
  subject: 'Votre paiement Quel Infogérant n’est pas passé',
  html: layout({
    preheader: 'Mettez à jour votre carte pour garder l’offre Partenaire.',
    body:
      h('Votre paiement n’est pas passé') +
      p('Bonjour,') +
      p(`Le paiement de votre offre Partenaire${amount ? ` (${esc(amount)})` : ''} a été refusé. Nous réessayons automatiquement dans les prochains jours.`) +
      p('Pour éviter la suspension de l’offre, mettez à jour votre moyen de paiement.') +
      btn('Mettre à jour ma carte', '/espace/offre') +
      sig(),
  }),
})

export const planEnding = (endsAt?: string | null): Mail => ({
  subject: endsAt ? `Votre offre Partenaire prendra fin le ${new Date(endsAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : 'Votre offre Partenaire a pris fin',
  html: layout({
    preheader: 'Votre fiche reste en ligne avec l’offre gratuite.',
    body:
      h(endsAt ? 'Votre offre Partenaire prend fin' : 'Votre offre Partenaire a pris fin') +
      p('Bonjour,') +
      p(
        endsAt
          ? `Votre offre reste active jusqu’au <b>${esc(new Date(endsAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }))}</b>. Ensuite, votre fiche reste en ligne avec l’offre gratuite.`
          : 'Votre fiche reste en ligne avec l’offre gratuite. Vos crédits restent utilisables.',
      ) +
      btn('Garder l’offre Partenaire', '/espace/offre', true) +
      sig(),
  }),
})

export const newReview = (providerName: string, rating: number, title: string, body: string, author: string): Mail => ({
  subject: `Nouvel avis sur ${providerName} : ${rating}/5`,
  html: layout({
    preheader: 'Vous pouvez y répondre.',
    body:
      h('Un nouvel avis') +
      p('Bonjour,') +
      note(`<b>${rating}/5 — ${esc(title)}</b><br>« ${esc(clip(body, 500))} »<br><span style="color:#6b7280">${esc(author)}</span>`) +
      p('Une réponse courte et précise rassure les futurs acheteurs.') +
      btn('Répondre à l’avis', '/espace/avis') +
      sig(),
  }),
})

/* ---------------- Équipe Quel Infogérant ---------------- */

const admin = (collection: string, id: number | string) => `/admin/collections/${collection}/${id}`

export const teamNewLead = (l: Lead): Mail => {
  const c = l.contact ?? {}
  const kind = l.type === 'callback' ? 'Rappel' : l.type === 'question' ? 'Question' : l.type === 'upgrade' ? 'Offre' : 'Demande'
  return {
    subject: `[${kind}] ${leadTitle(l)}${l.project?.budget ? ` · ${BUDGET[l.project.budget]}` : ''}`,
    replyTo: c.email || undefined,
    html: layout({
      preheader: 'À relire et traiter.',
      body:
        h(`${kind} ${esc(l.reference ?? '')}`) +
        projectBox(l) +
        contactBox(l) +
        box([['Origine', esc(l.tracking?.sourcePage || '—')]]) +
        btn('Ouvrir dans l’admin', admin('leads', l.id)),
    }),
  }
}

export const teamCompanySignup = (kind: 'provider', id: number, company: string, email: string): Mail => ({
  subject: `[Inscription] ${company} · ${kind === 'provider' ? 'prestataire' : 'marque'}`,
  replyTo: email,
  html: layout({
    preheader: 'Fiche à vérifier avant publication.',
    body:
      h('Entreprise à vérifier') +
      box([
        ['Entreprise', esc(company)],
        ['Type', kind === 'provider' ? 'Prestataire' : 'Marque'],
        ['Compte', esc(email)],
      ]) +
      btn('Vérifier dans l’admin', admin('providers', id)),
  }),
})

export const teamReview = (reviewId: number, providerName: string, rating: number, title: string, body: string, isReply = false): Mail => ({
  subject: isReply ? `[Réponse à un avis] ${providerName}` : `[Avis] ${rating}/5 sur ${providerName}`,
  html: layout({
    preheader: 'À modérer.',
    body:
      h(isReply ? 'Réponse d’entreprise à relire' : 'Avis à modérer') +
      note(`<b>${isReply ? esc(providerName) : `${rating}/5 — ${esc(title)}`}</b><br>« ${esc(clip(body, 800))} »`) +
      btn('Modérer dans l’admin', admin('reviews', reviewId)),
  }),
})

export const teamNotContacted = (l: Lead, providers: string[]): Mail => ({
  subject: `[Alerte] ${l.contact?.company || l.reference} n’a pas été contacté`,
  html: layout({
    preheader: 'Relancer les prestataires.',
    body:
      h('Acheteur non contacté') +
      p(`${esc(l.contact?.company || 'L’acheteur')} indique ne pas avoir été contacté une semaine après la transmission de sa demande ${esc(l.reference ?? '')}.`) +
      box([['Prestataires', esc(providers.join(', '))]]) +
      btn('Ouvrir la demande', admin('leads', l.id)),
  }),
})
