# Quel Infogérant

Comparateur indépendant de prestataires informatiques (infogérance, maintenance informatique, cybersécurité). Next.js 16 + Payload CMS 3 + Postgres.

## Démarrer en local
```bash
cp .env.example .env        # renseigner DATABASE_URI et PAYLOAD_SECRET
npm install
npm run dev                 # http://localhost:3000 (site) et /admin (back-office)
npm run seed                # services, secteurs et base prestataires V1
```
Au premier passage sur `/admin`, Payload demande de créer le compte administrateur.

Voir `CLAUDE.md` pour les règles du projet et `docs/ARCHITECTURE.md` pour la vue d'ensemble.
