import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_events_event_status" AS ENUM('scheduled', 'rescheduled', 'cancelled');
  CREATE TYPE "public"."enum__events_v_version_event_status" AS ENUM('scheduled', 'rescheduled', 'cancelled');
  ALTER TABLE "events" ADD COLUMN "event_status" "enum_events_event_status" DEFAULT 'scheduled';
  ALTER TABLE "events" ADD COLUMN "previous_starts_at" timestamp(3) with time zone;
  ALTER TABLE "events" ADD COLUMN "address_street_address" varchar;
  ALTER TABLE "events" ADD COLUMN "address_postal_code" varchar;
  ALTER TABLE "events" ADD COLUMN "address_address_locality" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_event_status" "enum__events_v_version_event_status" DEFAULT 'scheduled';
  ALTER TABLE "_events_v" ADD COLUMN "version_previous_starts_at" timestamp(3) with time zone;
  ALTER TABLE "_events_v" ADD COLUMN "version_address_street_address" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_address_postal_code" varchar;
  ALTER TABLE "_events_v" ADD COLUMN "version_address_address_locality" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events" DROP COLUMN "event_status";
  ALTER TABLE "events" DROP COLUMN "previous_starts_at";
  ALTER TABLE "events" DROP COLUMN "address_street_address";
  ALTER TABLE "events" DROP COLUMN "address_postal_code";
  ALTER TABLE "events" DROP COLUMN "address_address_locality";
  ALTER TABLE "_events_v" DROP COLUMN "version_event_status";
  ALTER TABLE "_events_v" DROP COLUMN "version_previous_starts_at";
  ALTER TABLE "_events_v" DROP COLUMN "version_address_street_address";
  ALTER TABLE "_events_v" DROP COLUMN "version_address_postal_code";
  ALTER TABLE "_events_v" DROP COLUMN "version_address_address_locality";
  DROP TYPE "public"."enum_events_event_status";
  DROP TYPE "public"."enum__events_v_version_event_status";`)
}
