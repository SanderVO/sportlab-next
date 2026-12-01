import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_content_columns_sticker_style" AS ENUM('ink', 'sand');
  CREATE TYPE "public"."enum__pages_v_blocks_content_columns_sticker_style" AS ENUM('ink', 'sand');
  ALTER TABLE "pages_blocks_content_columns" ADD COLUMN "sticker" varchar;
  ALTER TABLE "pages_blocks_content_columns" ADD COLUMN "sticker_style" "enum_pages_blocks_content_columns_sticker_style" DEFAULT 'ink';
  ALTER TABLE "pages_blocks_cycle_timeline" ADD COLUMN "start_date" timestamp(3) with time zone;
  ALTER TABLE "_pages_v_blocks_content_columns" ADD COLUMN "sticker" varchar;
  ALTER TABLE "_pages_v_blocks_content_columns" ADD COLUMN "sticker_style" "enum__pages_v_blocks_content_columns_sticker_style" DEFAULT 'ink';
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ADD COLUMN "start_date" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_content_columns" DROP COLUMN "sticker";
  ALTER TABLE "pages_blocks_content_columns" DROP COLUMN "sticker_style";
  ALTER TABLE "pages_blocks_cycle_timeline" DROP COLUMN "start_date";
  ALTER TABLE "_pages_v_blocks_content_columns" DROP COLUMN "sticker";
  ALTER TABLE "_pages_v_blocks_content_columns" DROP COLUMN "sticker_style";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" DROP COLUMN "start_date";
  DROP TYPE "public"."enum_pages_blocks_content_columns_sticker_style";
  DROP TYPE "public"."enum__pages_v_blocks_content_columns_sticker_style";`)
}
