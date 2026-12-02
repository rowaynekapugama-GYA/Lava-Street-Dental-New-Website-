// v1.5.0: Site Settings > Opening day and Opening mode, Site Status bookkeeping for the opening-day check, and
// the Blog Posts collection.
// Written with IF NOT EXISTS (and duplicate_object guards for the types and constraints) so a rerun is harmless.
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_posts_status" AS ENUM('draft', 'published');
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    CREATE TYPE "public"."enum_site_settings_opening_mode" AS ENUM('auto', 'soon', 'open');
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE TABLE IF NOT EXISTS "posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"status" "enum_posts_status" DEFAULT 'draft' NOT NULL,
  	"published_at" timestamp(3) with time zone,
  	"author" varchar DEFAULT 'Lava Street Dental',
  	"featured_image_id" integer,
  	"featured_alt" varchar,
  	"summary" varchar,
  	"body" varchar,
  	"related_services" jsonb,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"og_image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "posts_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "opening_day" varchar;
  ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "opening_mode" "enum_site_settings_opening_mode";
  ALTER TABLE "site_status" ADD COLUMN IF NOT EXISTS "applied_fixes" varchar;
  ALTER TABLE "site_status" ADD COLUMN IF NOT EXISTS "opening_check_at" timestamp(3) with time zone;
  ALTER TABLE "site_status" ADD COLUMN IF NOT EXISTS "opening_check_note" varchar;
  DO $$ BEGIN
    ALTER TABLE "posts" ADD CONSTRAINT "posts_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "posts" ADD CONSTRAINT "posts_og_image_id_media_id_fk" FOREIGN KEY ("og_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE UNIQUE INDEX IF NOT EXISTS "posts_slug_idx" ON "posts" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "posts_featured_image_idx" ON "posts" USING btree ("featured_image_id");
  CREATE INDEX IF NOT EXISTS "posts_og_image_idx" ON "posts" USING btree ("og_image_id");
  CREATE INDEX IF NOT EXISTS "posts_updated_at_idx" ON "posts" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "posts_created_at_idx" ON "posts" USING btree ("created_at");
  DO $$ BEGIN
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("posts_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_posts_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_posts_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "posts_id";
  DROP TABLE IF EXISTS "posts" CASCADE;
  ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "opening_day";
  ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "opening_mode";
  ALTER TABLE "site_status" DROP COLUMN IF EXISTS "applied_fixes";
  ALTER TABLE "site_status" DROP COLUMN IF EXISTS "opening_check_at";
  ALTER TABLE "site_status" DROP COLUMN IF EXISTS "opening_check_note";
  DROP TYPE IF EXISTS "public"."enum_posts_status";
  DROP TYPE IF EXISTS "public"."enum_site_settings_opening_mode";`)
}
