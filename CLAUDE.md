# Quel Infogérant — contexte pour Claude

Comparateur indépendant de prestataires informatiques pour les PME (infogérance au cœur, maintenance informatique, cybersécurité visible), sur le modèle de ROBZ : fiches gratuites pour les prestataires, demandes de devis qualifiées par téléphone puis revendues (abonnement + crédits). Domaine : quelinfogerant.fr (principal), quelinfogerant.com (redirection). Code copié de ROBZ le 14/12/2026 : les deux projets sont indépendants (dépôt, base, Vercel).

## Stack
- Next.js 16 (App Router) + Payload CMS 3.93 + Postgres (`@payloadcms/db-postgres`), TypeScript strict.
- Hébergement : Vercel (projet « infogerance », espace easyweb-agency, https://infogerance.vercel.app) + Supabase eu-west-1. Dépôt : `EasyWeb-Agency/infogerance`, branche `main`. Locale unique : fr.

## Commandes
```bash
npm run dev          # site + /admin sur http://localhost:3000
npm run seed         # services, secteurs, base prestataires V1, grille de crédits (idempotent)
npx tsc --noEmit -p . && npx next build   # à passer avant chaque push
```

## Organisation
- `src/collections/` : `categories` = services (hubs et sous-services), `sectors`, `providers` (prestataires), `leads`, `credits`, `reviews`, `articles` (guides)…
- `src/app/(site)/` site public ; `src/app/(tunnel)/devis` formulaire de devis ; `src/app/(compte)/` espaces entreprise et prestataire ; `src/app/(payload)/` admin (fichiers générés, ne pas modifier).
- Styles : `src/app/(site)/site.css` (tokens `--qi-*` en tête).
- `src/seed/services.ts` (arborescence P1), `src/seed/providers-v1.json` (base V1 : Google Maps + site web, 09/12/2026), `src/seed/google-ratings.json` (notes Google du 09/12/2026, champ `google` ; import en base choisi par Alexis le 16/12/2026 bien que les conditions Google Maps Platform interdisent de stocker les notes).

## URLs (onglet « Arborescence (infogérance) » du Google Sheet « Comparatif niches comparateurs (ROBZ bis) »)
- Hubs : `/infogerance`, `/maintenance-informatique`, `/cybersecurite`, `/prestataires-informatiques`.
- Sous-services et cibles : `/infogerance/cloud`, `/infogerance/pme` (champ calculé `path` ; slug unique `infogerance-pme`). Case « Lister les prestataires du service parent » pour les pages cible.
- Villes : `/infogerance/toulouse` (`src/lib/cities.ts`, agglomération = départements). Publiée seulement avec ≥ 3 prestataires, sinon 404.
- Fiche : `/prestataire/{slug}`. Guides : `/guides/{slug}`. Devis : `/devis` (paramètres `besoin`, `cp`, `prestataire`).
- Toujours passer par `src/lib/urls.ts`.

## Parcours de devis (validé le 14/12/2026)
- Accueil : titre « Trouvez le bon expert en infogérance et cybersécurité. », début du formulaire (besoin + code postal) → `/devis`.
- 3 étapes : entreprise (besoin, code postal, postes, prestations) → projet (situation, démarrage, budget, précisions) → coordonnées + consentement (3 prestataires au plus).
- Un conseiller rappelle chaque demande sous 24 h ouvrées (Alexis s'en charge), puis la demande est transmise à 3 prestataires.
- Prix d'une demande en crédits selon le nombre de postes (global `billing`, aucun prix dans le code).

## Charte
Bleu `#2F6FEB` (actions), bleu liens `#1F5BD8`, orange `#F28C38` en accent secondaire (texte orange `#C24E0C`), noir `#111418`, gris `#F4F5F7`. Inter. Contraste ≥ 4,5:1 : jamais de texte blanc sur l'orange.

## Règles non négociables
1. Aucune donnée inventée : fiches tirées de sources publiques (`sources`), certifications seulement si publiées par l'organisme, pas de compteur ni d'avis inventés.
2. Indexation : pages service/ville avec ≥ 3 prestataires ; fiches entreprise indexées seulement si revendiquées ou vérifiées et enrichies.
3. Neutralité : classement par pertinence calculée sur la fiche (note Google pondérée par le nombre d'avis, fiche vérifiée ou revendiquée, étendue des services, informations complètes ; `DirectoryPage.tsx`), jamais lié à l'offre ; emplacements payants marqués « Sponsorisé ».
4. Leads : coordonnées visibles seulement après achat ; protégées par `contactUnlocked`.
5. Pas de secrets dans le code ni dans la conversation : variables d'environnement Vercel.

## Pièges connus (repris de ROBZ)
- Après chaque changement de schéma : `npx payload migrate:create <nom>` et commit du fichier `src/migrations/`. Vercel lance `payload migrate`, le seed en mode sûr (`SEED_SAFE=1`) puis `next build`.
- `next build` local : utiliser une base migrée (pas la base de dev créée par `push`).
