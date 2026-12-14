# Comment Quel Infogérant est construit

Cette page explique le fonctionnement du site sans entrer dans le code. À lire une fois, puis à garder sous la main pour les échanges avec un développeur, un associé ou un investisseur.

## Vue d'ensemble

```
Visiteur ──► Site public (Next.js, hébergé sur Vercel)
                 │
                 ├──► Base de données (Postgres, hébergée sur Supabase, en Europe)
                 │
Équipe Quel Infogérant ─► Admin /admin (Payload CMS, dans le même site)
Fournisseurs ─► Espace client (même admin, droits limités à leur fiche et leurs leads)
```

Tout est dans un seul projet, stocké sur GitHub (`EasyWeb-Agency/quel-infogerant`). Chaque modification envoyée sur GitHub est mise en ligne automatiquement par Vercel.

## Les briques et leur rôle

| Brique | Rôle | Pourquoi ce choix |
|---|---|---|
| **Next.js** | Fabrique les pages du site | Pages rapides et bien référencées par Google, standard du marché |
| **Payload CMS** | L'admin : on y saisit services, prestataires, guides, bandeau | Intégré au site, gratuit, open source, pas de dépendance à un éditeur |
| **Postgres (Supabase)** | Stocke toutes les données | Base standard, hébergée en Europe (RGPD), sauvegardes automatiques |
| **Vercel** | Héberge et met en ligne le site | Mise en ligne automatique depuis GitHub |
| **GitHub** | Garde le code et son historique | Chaque changement est tracé et réversible |
| **Stripe** | Achat de crédits et abonnements des fournisseurs (actif dès que les clés sont sur Vercel) | Facturation, TVA européenne, résiliation en autonomie |
| À venir : **Brevo / Resend** | E-mails (demandes, newsletter) | Envoi fiable, conforme RGPD |

## Les données

- **Services** : infogérance, maintenance informatique, cybersécurité et leurs sous-services (cloud, réseau, pentest, audit…). Chaque service a son introduction, son guide et sa FAQ.
- **Secteurs** : santé, collectivités, cabinets comptables… (fiches et demandes).
- **Prestataires** : infogérants, sociétés de maintenance, experts en cybersécurité. Fiches créées depuis des sources publiques, réclamables par les entreprises.
- **Avis**, **Crédits**, **Tarifs** (Réglages), **Demandes** (leads), **Utilisateurs**, **Guides** : même fonctionnement que sur ROBZ.

## Les règles importantes déjà codées

1. **Qualité avant indexation.** Une page service ou ville n'est publiée qu'avec au moins 3 prestataires ; une fiche entreprise n'apparaît dans Google que si elle est revendiquée ou vérifiée et enrichie. Sinon elle reste visible sur le site mais en *noindex*. On peut forcer dans l'onglet SEO.
2. **Neutralité.** La note de la rédaction et le classement ne dépendent jamais de l'abonnement. Seule l'équipe Quel Infogérant peut modifier l'offre, le statut « vérifié » ou la note. Les emplacements payants seront toujours marqués « Sponsorisé ».
3. **Confidentialité des leads.** Un fournisseur ne voit que les demandes qui lui ont été attribuées ou qu'il a achetées. Les coordonnées de l'acheteur ne sortent du serveur qu'une fois débloquées (offre payante, demande achetée, ou 48 h pour l'offre gratuite). Dans la bourse aux demandes, il ne voit que le besoin anonymisé (type de prestataire, délai, budget, département). Le public ne peut lire aucune demande.
4. **Sources obligatoires.** Chaque chiffre technique doit avoir une source (fiche du fabricant) avec sa date de vérification.
5. **Exclusion.** Pas de prestataires militaires. Produits à double usage : usages civils uniquement, contrôle des listes de sanctions avant référencement ou import.

## Bourse aux demandes et crédits

1. Une demande arrive (devis, rappel). L'équipe la qualifie dans l'admin.
2. Deux façons de la transmettre : l'attribuer à un fournisseur (onglet « Attribution »), ou cocher « Proposer à l'achat » (encadré « Bourse aux demandes »). Dans ce cas, retirer de la description tout nom ou coordonnée.
3. Les fournisseurs voient la demande anonymisée dans « Demandes disponibles » et l'achètent avec leurs crédits (3 fournisseurs au plus par demande, réglable).
4. Après l'achat, la demande passe dans « Mes demandes » avec les coordonnées.
5. Crédits : achat par carte (Stripe) ou, sans Stripe, sur facture puis saisie manuelle dans admin > Leads > Crédits.

Le tableau de bord de l'admin (« À traiter ») liste les demandes nouvelles, les avis à modérer, les réponses d'entreprises à relire et les fiches à valider.

## Qui fait quoi

| Tâche | Qui |
|---|---|
| Code, nouvelles pages, corrections | Claude (via GitHub) |
| Contenu : prestataires, marques, fournisseurs, guides, bandeau | Alexis / équipe Quel Infogérant dans l'admin |
| Relecture technique avant mise en ligne (sécurité, paiements) | Un développeur Easyweb |
| Panne en production | Claude en premier ; développeur Easyweb en secours |

## Les comptes à ne pas perdre

GitHub (`EasyWeb-Agency`), Vercel, Supabase, puis Stripe et le service d'e-mail. Les mots de passe et clés ne sont jamais dans le code ni dans les conversations : ils sont stockés dans les variables d'environnement de Vercel.
