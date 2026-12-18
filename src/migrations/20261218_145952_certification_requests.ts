import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "providers_certification_requests" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"url" varchar,
  	"requested_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "providers_certification_requests" ADD CONSTRAINT "providers_certification_requests_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "providers_certification_requests_order_idx" ON "providers_certification_requests" USING btree ("_order");
  CREATE INDEX "providers_certification_requests_parent_id_idx" ON "providers_certification_requests" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "providers_certification_requests" CASCADE;`)
}
