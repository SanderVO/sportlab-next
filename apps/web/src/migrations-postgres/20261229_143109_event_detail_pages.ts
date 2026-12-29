import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_events_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__events_v_version_event_type" AS ENUM('running', 'hyrox', 'special');
  CREATE TYPE "public"."enum__events_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "_events_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_description" varchar,
  	"version_content" jsonb,
  	"version_event_type" "enum__events_v_version_event_type",
  	"version_banner_image_id" integer,
  	"version_starts_at" timestamp(3) with time zone,
  	"version_ends_at" timestamp(3) with time zone,
  	"version_location" varchar,
  	"version_signup_enabled" boolean DEFAULT false,
  	"version_capacity" numeric,
  	"version_signup_open_at" timestamp(3) with time zone,
  	"version_signup_close_at" timestamp(3) with time zone,
  	"version_generate_slug" boolean DEFAULT true,
  	"version_slug" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__events_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "events" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "events" ALTER COLUMN "event_type" DROP NOT NULL;
  ALTER TABLE "events" ALTER COLUMN "starts_at" DROP NOT NULL;
  ALTER TABLE "event_registrations" ALTER COLUMN "user_id" DROP NOT NULL;
  ALTER TABLE "events" ADD COLUMN "content" jsonb;
  ALTER TABLE "events" ADD COLUMN "signup_enabled" boolean DEFAULT false;
  ALTER TABLE "events" ADD COLUMN "_status" "enum_events_status" DEFAULT 'draft';
  ALTER TABLE "event_registrations" ADD COLUMN "guest_first_name" varchar;
  ALTER TABLE "event_registrations" ADD COLUMN "guest_last_name" varchar;
  ALTER TABLE "event_registrations" ADD COLUMN "guest_email" varchar;
  ALTER TABLE "event_registrations" ADD COLUMN "guest_phone" varchar;
  ALTER TABLE "event_registrations" ADD COLUMN "anonymized_at" timestamp(3) with time zone;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_parent_id_events_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_banner_image_id_media_id_fk" FOREIGN KEY ("version_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "_events_v_parent_idx" ON "_events_v" USING btree ("parent_id");
  CREATE INDEX "_events_v_version_version_banner_image_idx" ON "_events_v" USING btree ("version_banner_image_id");
  CREATE INDEX "_events_v_version_version_slug_idx" ON "_events_v" USING btree ("version_slug");
  CREATE INDEX "_events_v_version_version_updated_at_idx" ON "_events_v" USING btree ("version_updated_at");
  CREATE INDEX "_events_v_version_version_created_at_idx" ON "_events_v" USING btree ("version_created_at");
  CREATE INDEX "_events_v_version_version__status_idx" ON "_events_v" USING btree ("version__status");
  CREATE INDEX "_events_v_created_at_idx" ON "_events_v" USING btree ("created_at");
  CREATE INDEX "_events_v_updated_at_idx" ON "_events_v" USING btree ("updated_at");
  CREATE INDEX "_events_v_latest_idx" ON "_events_v" USING btree ("latest");
  CREATE INDEX "events__status_idx" ON "events" USING btree ("_status");
  CREATE UNIQUE INDEX "event_guestEmail_idx" ON "event_registrations" USING btree ("event_id","guest_email");
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "event_registrations_find";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "event_registrations_create";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "event_registrations_update";

   -- Events predate drafts: mark them published and give each one a latest published version
   -- row, otherwise they disappear from the website and from the admin list.
   UPDATE "events" SET "_status" = 'published';
   INSERT INTO "_events_v" (
  	"parent_id",
  	"version_title",
  	"version_description",
  	"version_content",
  	"version_event_type",
  	"version_banner_image_id",
  	"version_starts_at",
  	"version_ends_at",
  	"version_location",
  	"version_signup_enabled",
  	"version_capacity",
  	"version_signup_open_at",
  	"version_signup_close_at",
  	"version_generate_slug",
  	"version_slug",
  	"version_updated_at",
  	"version_created_at",
  	"version__status",
  	"created_at",
  	"updated_at",
  	"latest"
  )
  SELECT
  	"id",
  	"title",
  	"description",
  	"content",
  	"event_type"::text::"enum__events_v_version_event_type",
  	"banner_image_id",
  	"starts_at",
  	"ends_at",
  	"location",
  	"signup_enabled",
  	"capacity",
  	"signup_open_at",
  	"signup_close_at",
  	"generate_slug",
  	"slug",
  	"updated_at",
  	"created_at",
  	'published',
  	"created_at",
  	"updated_at",
  	true
  FROM "events";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_events_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "_events_v" CASCADE;
  DROP INDEX "events__status_idx";
  DROP INDEX "event_guestEmail_idx";
  ALTER TABLE "events" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "events" ALTER COLUMN "event_type" SET NOT NULL;
  ALTER TABLE "events" ALTER COLUMN "starts_at" SET NOT NULL;
  -- Guest registrations have no user, so they can't be kept when user_id becomes required.
  DELETE FROM "event_registrations" WHERE "user_id" IS NULL;
  ALTER TABLE "event_registrations" ALTER COLUMN "user_id" SET NOT NULL;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "event_registrations_find" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "event_registrations_create" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "event_registrations_update" boolean DEFAULT false;
  ALTER TABLE "events" DROP COLUMN "content";
  ALTER TABLE "events" DROP COLUMN "signup_enabled";
  ALTER TABLE "events" DROP COLUMN "_status";
  ALTER TABLE "event_registrations" DROP COLUMN "guest_first_name";
  ALTER TABLE "event_registrations" DROP COLUMN "guest_last_name";
  ALTER TABLE "event_registrations" DROP COLUMN "guest_email";
  ALTER TABLE "event_registrations" DROP COLUMN "guest_phone";
  ALTER TABLE "event_registrations" DROP COLUMN "anonymized_at";
  DROP TYPE "public"."enum_events_status";
  DROP TYPE "public"."enum__events_v_version_event_type";
  DROP TYPE "public"."enum__events_v_version_status";`)
}
