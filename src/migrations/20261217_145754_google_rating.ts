import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "providers" ADD COLUMN "google_place_id" varchar;
  ALTER TABLE "providers" ADD COLUMN "google_rating" numeric;
  ALTER TABLE "providers" ADD COLUMN "google_reviews" numeric;
  ALTER TABLE "providers" ADD COLUMN "google_checked_at" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "providers" DROP COLUMN "google_place_id";
  ALTER TABLE "providers" DROP COLUMN "google_rating";
  ALTER TABLE "providers" DROP COLUMN "google_reviews";
  ALTER TABLE "providers" DROP COLUMN "google_checked_at";`)
}
