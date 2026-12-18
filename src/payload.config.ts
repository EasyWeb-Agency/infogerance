import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { EXPERIMENTAL_TableFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { fr } from '@payloadcms/translations/languages/fr'
import { en } from '@payloadcms/translations/languages/en'
import sharp from 'sharp'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { s3Storage } from '@payloadcms/storage-s3'
import { resendAdapter } from '@payloadcms/email-resend'
import { migrations } from './migrations'

import { Categories, Sectors } from './collections/taxonomies'
import { Newsletters, Subscribers } from './collections/Newsletter'
import { Backlinks } from './collections/Backlinks'
import { Prospects, ProspectionTemplates } from './collections/Prospection'
import { Providers } from './collections/Companies'
import { Leads } from './collections/Leads'
import { Articles } from './collections/Editorial'
import { Users, Media, Reviews } from './collections/Misc'
import { Announcement } from './globals/Announcement'
import { Billing } from './globals/Billing'
import { Credits } from './collections/Credits'
import { Sponsorships } from './collections/Sponsorships'
import { SITE_URL } from './lib/site-url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  serverURL: SITE_URL,
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: ' · Quel Infogérant admin',
      icons: [{ rel: 'icon', type: 'image/png', url: '/icon.png' }],
    },
    importMap: { baseDir: path.resolve(dirname) },
    components: {
      graphics: { Logo: '/components/admin/Logo#Logo', Icon: '/components/admin/Icon#Icon' },
      beforeDashboard: ['/components/admin/AdminStats#AdminStats', '/components/admin/AdminTodo#AdminTodo'],
    },
  },
  i18n: { supportedLanguages: { fr, en }, fallbackLanguage: 'fr' },
  localization: {
    locales: [
      { label: 'Français', code: 'fr' },
    ],
    defaultLocale: 'fr',
    fallback: true,
  },
  collections: [Categories, Sectors, Providers, Reviews, Leads, Credits, Sponsorships, Articles, Newsletters, Subscribers, Prospects, ProspectionTemplates, Backlinks, Media, Users],
  globals: [Announcement, Billing],
  // Tableaux autorisés dans les articles (comparatifs).
  editor: lexicalEditor({ features: ({ defaultFeatures }) => [...defaultFeatures, EXPERIMENTAL_TableFeature()] }),
  // E-mails (mot de passe oublié, code de connexion) : Resend si la clé est fournie, sinon affichage dans la console (dev).
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        // EMAIL_FROM accepte « Quel Infogérant <bonjour@quelinfogerant.fr> » ou l'adresse seule.
        defaultFromAddress: (process.env.EMAIL_FROM || 'bonjour@quelinfogerant.fr').match(/<([^>]+)>/)?.[1] ?? (process.env.EMAIL_FROM || 'bonjour@quelinfogerant.fr').trim(),
        defaultFromName: (process.env.EMAIL_FROM || '').match(/^\s*"?([^"<]+?)"?\s*</)?.[1] ?? 'Quel Infogérant',
      })
    : undefined,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    // Fonctions serverless : peu de connexions par instance, rendues vite au pooler Supabase
    // (base derrière le pooler Supabase en mode transaction, port 6543 : 10 connexions par instance. À 2, une sauvegarde de l'admin se bloquait elle-même : transaction + vérification du verrou + hooks).
    pool: {
      connectionString: process.env.DATABASE_URI || process.env.DATABASE_URL || process.env.POSTGRES_URL || '',
      max: Number(process.env.DB_POOL_MAX || 10),
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 15000,
    },
    push: process.env.NODE_ENV !== 'production' && !process.env.VERCEL,
    // En production, les migrations versionnées s'appliquent au démarrage.
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    // Médias en production : Supabase Storage (API compatible S3) dès que S3_BUCKET est défini.
    // Vercel Blob (ancien stockage, suspendu au-delà du quota gratuit) ne sert plus que si Supabase n'est pas configuré.
    // Le disque de Vercel est en lecture seule.
    s3Storage({
      enabled: Boolean(process.env.S3_BUCKET),
      alwaysInsertFields: true,
      collections: { media: true },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION || 'eu-west-1',
        forcePathStyle: true,
        credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID || '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '' },
      },
    }),
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN) && !process.env.S3_BUCKET,
      // Mêmes colonnes avec ou sans Blob : le schéma local (migrations) reste identique à la production.
      alwaysInsertFields: true,
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
    }),
  ],
})
