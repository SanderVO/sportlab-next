import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "event_registrations" ADD COLUMN "waitlisted_at" timestamp(3) with time zone;
  ALTER TABLE "event_registrations" ADD COLUMN "waitlist_notified_at" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "event_registrations" DROP COLUMN "waitlisted_at";
  ALTER TABLE "event_registrations" DROP COLUMN "waitlist_notified_at";`)
}
