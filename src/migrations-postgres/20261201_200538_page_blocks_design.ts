import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_hero_links_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_pages_blocks_content_links_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_pages_blocks_content_layout_width" AS ENUM('full', 'panel');
  CREATE TYPE "public"."enum_pages_blocks_content_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum_pages_blocks_carousel_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum_pages_blocks_carousel_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_pages_blocks_team_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum_pages_blocks_cycle_timeline_layout_width" AS ENUM('full', 'panel');
  CREATE TYPE "public"."enum_pages_blocks_cycle_timeline_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum_pages_blocks_event_timeline_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum_pages_blocks_media_carousel_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum__pages_v_version_hero_links_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__pages_v_blocks_content_links_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__pages_v_blocks_content_layout_width" AS ENUM('full', 'panel');
  CREATE TYPE "public"."enum__pages_v_blocks_content_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum__pages_v_blocks_carousel_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum__pages_v_blocks_carousel_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__pages_v_blocks_team_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum__pages_v_blocks_cycle_timeline_layout_width" AS ENUM('full', 'panel');
  CREATE TYPE "public"."enum__pages_v_blocks_cycle_timeline_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum__pages_v_blocks_event_timeline_title_style" AS ENUM('display', 'warm');
  CREATE TYPE "public"."enum__pages_v_blocks_media_carousel_title_style" AS ENUM('display', 'warm');
  ALTER TYPE "public"."enum_pages_blocks_content_columns_background_color" ADD VALUE 'backgroundPage' BEFORE 'backgroundDark';
  ALTER TYPE "public"."enum__pages_v_blocks_content_columns_background_color" ADD VALUE 'backgroundPage' BEFORE 'backgroundDark';
  CREATE TABLE "pages_hero_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"link_type" "enum_pages_hero_links_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_add_label" boolean,
  	"link_url" varchar,
  	"link_label" varchar
  );
  
  CREATE TABLE "pages_blocks_content_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"link_type" "enum_pages_blocks_content_links_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_add_label" boolean,
  	"link_url" varchar,
  	"link_label" varchar
  );
  
  CREATE TABLE "_pages_v_version_hero_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"link_type" "enum__pages_v_version_hero_links_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_add_label" boolean,
  	"link_url" varchar,
  	"link_label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_content_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"link_type" "enum__pages_v_blocks_content_links_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_add_label" boolean,
  	"link_url" varchar,
  	"link_label" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "pages_blocks_content" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_content" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::text;
  DROP TYPE "public"."enum_pages_blocks_content_background_color";
  CREATE TYPE "public"."enum_pages_blocks_content_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "pages_blocks_content" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::"public"."enum_pages_blocks_content_background_color";
  ALTER TABLE "pages_blocks_content" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_content_background_color" USING "background_color"::"public"."enum_pages_blocks_content_background_color";
  ALTER TABLE "pages_blocks_carousel" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::text;
  DROP TYPE "public"."enum_pages_blocks_carousel_background_color";
  CREATE TYPE "public"."enum_pages_blocks_carousel_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "pages_blocks_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::"public"."enum_pages_blocks_carousel_background_color";
  ALTER TABLE "pages_blocks_carousel" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_carousel_background_color" USING "background_color"::"public"."enum_pages_blocks_carousel_background_color";
  ALTER TABLE "pages_blocks_team" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_team" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::text;
  DROP TYPE "public"."enum_pages_blocks_team_background_color";
  CREATE TYPE "public"."enum_pages_blocks_team_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "pages_blocks_team" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::"public"."enum_pages_blocks_team_background_color";
  ALTER TABLE "pages_blocks_team" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_team_background_color" USING "background_color"::"public"."enum_pages_blocks_team_background_color";
  ALTER TABLE "pages_blocks_instagram" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_instagram" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::text;
  DROP TYPE "public"."enum_pages_blocks_instagram_background_color";
  CREATE TYPE "public"."enum_pages_blocks_instagram_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "pages_blocks_instagram" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::"public"."enum_pages_blocks_instagram_background_color";
  ALTER TABLE "pages_blocks_instagram" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_instagram_background_color" USING "background_color"::"public"."enum_pages_blocks_instagram_background_color";
  ALTER TABLE "pages_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum_pages_blocks_cycle_timeline_background_color";
  CREATE TYPE "public"."enum_pages_blocks_cycle_timeline_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "pages_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum_pages_blocks_cycle_timeline_background_color";
  ALTER TABLE "pages_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_cycle_timeline_background_color" USING "background_color"::"public"."enum_pages_blocks_cycle_timeline_background_color";
  ALTER TABLE "pages_blocks_event_timeline" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_event_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundWhite'::text;
  DROP TYPE "public"."enum_pages_blocks_event_timeline_background_color";
  CREATE TYPE "public"."enum_pages_blocks_event_timeline_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "pages_blocks_event_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundWhite'::"public"."enum_pages_blocks_event_timeline_background_color";
  ALTER TABLE "pages_blocks_event_timeline" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_event_timeline_background_color" USING "background_color"::"public"."enum_pages_blocks_event_timeline_background_color";
  ALTER TABLE "pages_blocks_media_carousel" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_media_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundLight'::text;
  DROP TYPE "public"."enum_pages_blocks_media_carousel_background_color";
  CREATE TYPE "public"."enum_pages_blocks_media_carousel_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "pages_blocks_media_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundLight'::"public"."enum_pages_blocks_media_carousel_background_color";
  ALTER TABLE "pages_blocks_media_carousel" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_media_carousel_background_color" USING "background_color"::"public"."enum_pages_blocks_media_carousel_background_color";
  ALTER TABLE "_pages_v_blocks_content" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_content" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::text;
  DROP TYPE "public"."enum__pages_v_blocks_content_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_content_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "_pages_v_blocks_content" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::"public"."enum__pages_v_blocks_content_background_color";
  ALTER TABLE "_pages_v_blocks_content" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_content_background_color" USING "background_color"::"public"."enum__pages_v_blocks_content_background_color";
  ALTER TABLE "_pages_v_blocks_carousel" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::text;
  DROP TYPE "public"."enum__pages_v_blocks_carousel_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_carousel_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "_pages_v_blocks_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::"public"."enum__pages_v_blocks_carousel_background_color";
  ALTER TABLE "_pages_v_blocks_carousel" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_carousel_background_color" USING "background_color"::"public"."enum__pages_v_blocks_carousel_background_color";
  ALTER TABLE "_pages_v_blocks_team" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_team" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::text;
  DROP TYPE "public"."enum__pages_v_blocks_team_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_team_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "_pages_v_blocks_team" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::"public"."enum__pages_v_blocks_team_background_color";
  ALTER TABLE "_pages_v_blocks_team" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_team_background_color" USING "background_color"::"public"."enum__pages_v_blocks_team_background_color";
  ALTER TABLE "_pages_v_blocks_instagram" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_instagram" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::text;
  DROP TYPE "public"."enum__pages_v_blocks_instagram_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_instagram_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "_pages_v_blocks_instagram" ALTER COLUMN "background_color" SET DEFAULT 'backgroundPage'::"public"."enum__pages_v_blocks_instagram_background_color";
  ALTER TABLE "_pages_v_blocks_instagram" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_instagram_background_color" USING "background_color"::"public"."enum__pages_v_blocks_instagram_background_color";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum__pages_v_blocks_cycle_timeline_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_cycle_timeline_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum__pages_v_blocks_cycle_timeline_background_color";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_cycle_timeline_background_color" USING "background_color"::"public"."enum__pages_v_blocks_cycle_timeline_background_color";
  ALTER TABLE "_pages_v_blocks_event_timeline" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_event_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundWhite'::text;
  DROP TYPE "public"."enum__pages_v_blocks_event_timeline_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_event_timeline_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "_pages_v_blocks_event_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundWhite'::"public"."enum__pages_v_blocks_event_timeline_background_color";
  ALTER TABLE "_pages_v_blocks_event_timeline" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_event_timeline_background_color" USING "background_color"::"public"."enum__pages_v_blocks_event_timeline_background_color";
  ALTER TABLE "_pages_v_blocks_media_carousel" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_media_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundLight'::text;
  DROP TYPE "public"."enum__pages_v_blocks_media_carousel_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_media_carousel_background_color" AS ENUM('backgroundPage', 'backgroundLight', 'backgroundWhite', 'backgroundDark');
  ALTER TABLE "_pages_v_blocks_media_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundLight'::"public"."enum__pages_v_blocks_media_carousel_background_color";
  ALTER TABLE "_pages_v_blocks_media_carousel" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_media_carousel_background_color" USING "background_color"::"public"."enum__pages_v_blocks_media_carousel_background_color";
  ALTER TABLE "pages_blocks_content" ADD COLUMN "layout_width" "enum_pages_blocks_content_layout_width" DEFAULT 'full';
  ALTER TABLE "pages_blocks_content" ADD COLUMN "title_style" "enum_pages_blocks_content_title_style" DEFAULT 'display';
  ALTER TABLE "pages_blocks_carousel" ADD COLUMN "title_style" "enum_pages_blocks_carousel_title_style" DEFAULT 'display';
  ALTER TABLE "pages_blocks_carousel" ADD COLUMN "enable_link" boolean;
  ALTER TABLE "pages_blocks_carousel" ADD COLUMN "link_type" "enum_pages_blocks_carousel_link_type" DEFAULT 'reference';
  ALTER TABLE "pages_blocks_carousel" ADD COLUMN "link_new_tab" boolean;
  ALTER TABLE "pages_blocks_carousel" ADD COLUMN "link_add_label" boolean;
  ALTER TABLE "pages_blocks_carousel" ADD COLUMN "link_url" varchar;
  ALTER TABLE "pages_blocks_carousel" ADD COLUMN "link_label" varchar;
  ALTER TABLE "pages_blocks_team" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "pages_blocks_team" ADD COLUMN "title_style" "enum_pages_blocks_team_title_style" DEFAULT 'display';
  ALTER TABLE "pages_blocks_team" ADD COLUMN "description" varchar;
  ALTER TABLE "pages_blocks_instagram" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "pages_blocks_cycle_timeline" ADD COLUMN "layout_width" "enum_pages_blocks_cycle_timeline_layout_width" DEFAULT 'full';
  ALTER TABLE "pages_blocks_cycle_timeline" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "pages_blocks_cycle_timeline" ADD COLUMN "title_style" "enum_pages_blocks_cycle_timeline_title_style" DEFAULT 'display';
  ALTER TABLE "pages_blocks_cycle_timeline" ADD COLUMN "show_images" boolean DEFAULT false;
  ALTER TABLE "pages_blocks_event_timeline" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "pages_blocks_event_timeline" ADD COLUMN "title_style" "enum_pages_blocks_event_timeline_title_style" DEFAULT 'display';
  ALTER TABLE "pages_blocks_media_carousel" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "pages_blocks_media_carousel" ADD COLUMN "title_style" "enum_pages_blocks_media_carousel_title_style" DEFAULT 'display';
  ALTER TABLE "_pages_v_blocks_content" ADD COLUMN "layout_width" "enum__pages_v_blocks_content_layout_width" DEFAULT 'full';
  ALTER TABLE "_pages_v_blocks_content" ADD COLUMN "title_style" "enum__pages_v_blocks_content_title_style" DEFAULT 'display';
  ALTER TABLE "_pages_v_blocks_carousel" ADD COLUMN "title_style" "enum__pages_v_blocks_carousel_title_style" DEFAULT 'display';
  ALTER TABLE "_pages_v_blocks_carousel" ADD COLUMN "enable_link" boolean;
  ALTER TABLE "_pages_v_blocks_carousel" ADD COLUMN "link_type" "enum__pages_v_blocks_carousel_link_type" DEFAULT 'reference';
  ALTER TABLE "_pages_v_blocks_carousel" ADD COLUMN "link_new_tab" boolean;
  ALTER TABLE "_pages_v_blocks_carousel" ADD COLUMN "link_add_label" boolean;
  ALTER TABLE "_pages_v_blocks_carousel" ADD COLUMN "link_url" varchar;
  ALTER TABLE "_pages_v_blocks_carousel" ADD COLUMN "link_label" varchar;
  ALTER TABLE "_pages_v_blocks_team" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "_pages_v_blocks_team" ADD COLUMN "title_style" "enum__pages_v_blocks_team_title_style" DEFAULT 'display';
  ALTER TABLE "_pages_v_blocks_team" ADD COLUMN "description" varchar;
  ALTER TABLE "_pages_v_blocks_instagram" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ADD COLUMN "layout_width" "enum__pages_v_blocks_cycle_timeline_layout_width" DEFAULT 'full';
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ADD COLUMN "title_style" "enum__pages_v_blocks_cycle_timeline_title_style" DEFAULT 'display';
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ADD COLUMN "show_images" boolean DEFAULT false;
  ALTER TABLE "_pages_v_blocks_event_timeline" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "_pages_v_blocks_event_timeline" ADD COLUMN "title_style" "enum__pages_v_blocks_event_timeline_title_style" DEFAULT 'display';
  ALTER TABLE "_pages_v_blocks_media_carousel" ADD COLUMN "eyebrow" varchar;
  ALTER TABLE "_pages_v_blocks_media_carousel" ADD COLUMN "title_style" "enum__pages_v_blocks_media_carousel_title_style" DEFAULT 'display';
  ALTER TABLE "pages_hero_links" ADD CONSTRAINT "pages_hero_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_content_links" ADD CONSTRAINT "pages_blocks_content_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_content"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_version_hero_links" ADD CONSTRAINT "_pages_v_version_hero_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_content_links" ADD CONSTRAINT "_pages_v_blocks_content_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_content"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_hero_links_order_idx" ON "pages_hero_links" USING btree ("_order");
  CREATE INDEX "pages_hero_links_parent_id_idx" ON "pages_hero_links" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_content_links_order_idx" ON "pages_blocks_content_links" USING btree ("_order");
  CREATE INDEX "pages_blocks_content_links_parent_id_idx" ON "pages_blocks_content_links" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_hero_links_order_idx" ON "_pages_v_version_hero_links" USING btree ("_order");
  CREATE INDEX "_pages_v_version_hero_links_parent_id_idx" ON "_pages_v_version_hero_links" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_content_links_order_idx" ON "_pages_v_blocks_content_links" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_content_links_parent_id_idx" ON "_pages_v_blocks_content_links" USING btree ("_parent_id");
  ALTER TABLE "pages_blocks_team" DROP COLUMN "link_label_color";
  ALTER TABLE "pages_blocks_instagram_images" DROP COLUMN "link_label_color";
  ALTER TABLE "_pages_v_blocks_team" DROP COLUMN "link_label_color";
  ALTER TABLE "_pages_v_blocks_instagram_images" DROP COLUMN "link_label_color";
  ALTER TABLE "header_nav_items" DROP COLUMN "link_label_color";
  ALTER TABLE "footer_footer_columns_links" DROP COLUMN "link_label_color";
  ALTER TABLE "footer" DROP COLUMN "link_label_color";
  DROP TYPE "public"."enum_pages_blocks_team_link_label_color";
  DROP TYPE "public"."enum_pages_blocks_instagram_images_link_label_color";
  DROP TYPE "public"."enum__pages_v_blocks_team_link_label_color";
  DROP TYPE "public"."enum__pages_v_blocks_instagram_images_link_label_color";
  DROP TYPE "public"."enum_header_nav_items_link_label_color";
  DROP TYPE "public"."enum_footer_footer_columns_links_link_label_color";
  DROP TYPE "public"."enum_footer_link_label_color";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_team_link_label_color" AS ENUM('default', 'beige', 'orange', 'neutral', 'white');
  CREATE TYPE "public"."enum_pages_blocks_instagram_images_link_label_color" AS ENUM('default', 'beige', 'orange', 'neutral', 'white');
  CREATE TYPE "public"."enum__pages_v_blocks_team_link_label_color" AS ENUM('default', 'beige', 'orange', 'neutral', 'white');
  CREATE TYPE "public"."enum__pages_v_blocks_instagram_images_link_label_color" AS ENUM('default', 'beige', 'orange', 'neutral', 'white');
  CREATE TYPE "public"."enum_header_nav_items_link_label_color" AS ENUM('default', 'beige', 'orange', 'neutral', 'white');
  CREATE TYPE "public"."enum_footer_footer_columns_links_link_label_color" AS ENUM('default', 'beige', 'orange', 'neutral', 'white');
  CREATE TYPE "public"."enum_footer_link_label_color" AS ENUM('default', 'beige', 'orange', 'neutral', 'white');
  ALTER TABLE "pages_hero_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_blocks_content_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_version_hero_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_content_links" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_hero_links" CASCADE;
  DROP TABLE "pages_blocks_content_links" CASCADE;
  DROP TABLE "_pages_v_version_hero_links" CASCADE;
  DROP TABLE "_pages_v_blocks_content_links" CASCADE;
  ALTER TABLE "pages_blocks_content_columns" ALTER COLUMN "background_color" SET DATA TYPE text;
  DROP TYPE "public"."enum_pages_blocks_content_columns_background_color";
  CREATE TYPE "public"."enum_pages_blocks_content_columns_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "pages_blocks_content_columns" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_content_columns_background_color" USING "background_color"::"public"."enum_pages_blocks_content_columns_background_color";
  ALTER TABLE "pages_blocks_content" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_content" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum_pages_blocks_content_background_color";
  CREATE TYPE "public"."enum_pages_blocks_content_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "pages_blocks_content" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum_pages_blocks_content_background_color";
  ALTER TABLE "pages_blocks_content" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_content_background_color" USING "background_color"::"public"."enum_pages_blocks_content_background_color";
  ALTER TABLE "pages_blocks_carousel" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum_pages_blocks_carousel_background_color";
  CREATE TYPE "public"."enum_pages_blocks_carousel_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "pages_blocks_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum_pages_blocks_carousel_background_color";
  ALTER TABLE "pages_blocks_carousel" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_carousel_background_color" USING "background_color"::"public"."enum_pages_blocks_carousel_background_color";
  ALTER TABLE "pages_blocks_team" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_team" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum_pages_blocks_team_background_color";
  CREATE TYPE "public"."enum_pages_blocks_team_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "pages_blocks_team" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum_pages_blocks_team_background_color";
  ALTER TABLE "pages_blocks_team" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_team_background_color" USING "background_color"::"public"."enum_pages_blocks_team_background_color";
  ALTER TABLE "pages_blocks_instagram" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_instagram" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum_pages_blocks_instagram_background_color";
  CREATE TYPE "public"."enum_pages_blocks_instagram_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "pages_blocks_instagram" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum_pages_blocks_instagram_background_color";
  ALTER TABLE "pages_blocks_instagram" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_instagram_background_color" USING "background_color"::"public"."enum_pages_blocks_instagram_background_color";
  ALTER TABLE "pages_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum_pages_blocks_cycle_timeline_background_color";
  CREATE TYPE "public"."enum_pages_blocks_cycle_timeline_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "pages_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum_pages_blocks_cycle_timeline_background_color";
  ALTER TABLE "pages_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_cycle_timeline_background_color" USING "background_color"::"public"."enum_pages_blocks_cycle_timeline_background_color";
  ALTER TABLE "pages_blocks_event_timeline" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_event_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundWhite'::text;
  DROP TYPE "public"."enum_pages_blocks_event_timeline_background_color";
  CREATE TYPE "public"."enum_pages_blocks_event_timeline_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "pages_blocks_event_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundWhite'::"public"."enum_pages_blocks_event_timeline_background_color";
  ALTER TABLE "pages_blocks_event_timeline" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_event_timeline_background_color" USING "background_color"::"public"."enum_pages_blocks_event_timeline_background_color";
  ALTER TABLE "pages_blocks_media_carousel" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_media_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundLight'::text;
  DROP TYPE "public"."enum_pages_blocks_media_carousel_background_color";
  CREATE TYPE "public"."enum_pages_blocks_media_carousel_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "pages_blocks_media_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundLight'::"public"."enum_pages_blocks_media_carousel_background_color";
  ALTER TABLE "pages_blocks_media_carousel" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum_pages_blocks_media_carousel_background_color" USING "background_color"::"public"."enum_pages_blocks_media_carousel_background_color";
  ALTER TABLE "_pages_v_blocks_content_columns" ALTER COLUMN "background_color" SET DATA TYPE text;
  DROP TYPE "public"."enum__pages_v_blocks_content_columns_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_content_columns_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "_pages_v_blocks_content_columns" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_content_columns_background_color" USING "background_color"::"public"."enum__pages_v_blocks_content_columns_background_color";
  ALTER TABLE "_pages_v_blocks_content" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_content" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum__pages_v_blocks_content_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_content_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "_pages_v_blocks_content" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum__pages_v_blocks_content_background_color";
  ALTER TABLE "_pages_v_blocks_content" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_content_background_color" USING "background_color"::"public"."enum__pages_v_blocks_content_background_color";
  ALTER TABLE "_pages_v_blocks_carousel" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum__pages_v_blocks_carousel_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_carousel_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "_pages_v_blocks_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum__pages_v_blocks_carousel_background_color";
  ALTER TABLE "_pages_v_blocks_carousel" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_carousel_background_color" USING "background_color"::"public"."enum__pages_v_blocks_carousel_background_color";
  ALTER TABLE "_pages_v_blocks_team" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_team" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum__pages_v_blocks_team_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_team_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "_pages_v_blocks_team" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum__pages_v_blocks_team_background_color";
  ALTER TABLE "_pages_v_blocks_team" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_team_background_color" USING "background_color"::"public"."enum__pages_v_blocks_team_background_color";
  ALTER TABLE "_pages_v_blocks_instagram" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_instagram" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum__pages_v_blocks_instagram_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_instagram_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "_pages_v_blocks_instagram" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum__pages_v_blocks_instagram_background_color";
  ALTER TABLE "_pages_v_blocks_instagram" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_instagram_background_color" USING "background_color"::"public"."enum__pages_v_blocks_instagram_background_color";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::text;
  DROP TYPE "public"."enum__pages_v_blocks_cycle_timeline_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_cycle_timeline_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundDark'::"public"."enum__pages_v_blocks_cycle_timeline_background_color";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_cycle_timeline_background_color" USING "background_color"::"public"."enum__pages_v_blocks_cycle_timeline_background_color";
  ALTER TABLE "_pages_v_blocks_event_timeline" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_event_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundWhite'::text;
  DROP TYPE "public"."enum__pages_v_blocks_event_timeline_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_event_timeline_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "_pages_v_blocks_event_timeline" ALTER COLUMN "background_color" SET DEFAULT 'backgroundWhite'::"public"."enum__pages_v_blocks_event_timeline_background_color";
  ALTER TABLE "_pages_v_blocks_event_timeline" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_event_timeline_background_color" USING "background_color"::"public"."enum__pages_v_blocks_event_timeline_background_color";
  ALTER TABLE "_pages_v_blocks_media_carousel" ALTER COLUMN "background_color" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_media_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundLight'::text;
  DROP TYPE "public"."enum__pages_v_blocks_media_carousel_background_color";
  CREATE TYPE "public"."enum__pages_v_blocks_media_carousel_background_color" AS ENUM('backgroundDark', 'backgroundLight', 'backgroundWhite');
  ALTER TABLE "_pages_v_blocks_media_carousel" ALTER COLUMN "background_color" SET DEFAULT 'backgroundLight'::"public"."enum__pages_v_blocks_media_carousel_background_color";
  ALTER TABLE "_pages_v_blocks_media_carousel" ALTER COLUMN "background_color" SET DATA TYPE "public"."enum__pages_v_blocks_media_carousel_background_color" USING "background_color"::"public"."enum__pages_v_blocks_media_carousel_background_color";
  ALTER TABLE "pages_blocks_team" ADD COLUMN "link_label_color" "enum_pages_blocks_team_link_label_color" DEFAULT 'default';
  ALTER TABLE "pages_blocks_instagram_images" ADD COLUMN "link_label_color" "enum_pages_blocks_instagram_images_link_label_color" DEFAULT 'default';
  ALTER TABLE "_pages_v_blocks_team" ADD COLUMN "link_label_color" "enum__pages_v_blocks_team_link_label_color" DEFAULT 'default';
  ALTER TABLE "_pages_v_blocks_instagram_images" ADD COLUMN "link_label_color" "enum__pages_v_blocks_instagram_images_link_label_color" DEFAULT 'default';
  ALTER TABLE "header_nav_items" ADD COLUMN "link_label_color" "enum_header_nav_items_link_label_color" DEFAULT 'default';
  ALTER TABLE "footer_footer_columns_links" ADD COLUMN "link_label_color" "enum_footer_footer_columns_links_link_label_color" DEFAULT 'default';
  ALTER TABLE "footer" ADD COLUMN "link_label_color" "enum_footer_link_label_color" DEFAULT 'default';
  ALTER TABLE "pages_blocks_content" DROP COLUMN "layout_width";
  ALTER TABLE "pages_blocks_content" DROP COLUMN "title_style";
  ALTER TABLE "pages_blocks_carousel" DROP COLUMN "title_style";
  ALTER TABLE "pages_blocks_carousel" DROP COLUMN "enable_link";
  ALTER TABLE "pages_blocks_carousel" DROP COLUMN "link_type";
  ALTER TABLE "pages_blocks_carousel" DROP COLUMN "link_new_tab";
  ALTER TABLE "pages_blocks_carousel" DROP COLUMN "link_add_label";
  ALTER TABLE "pages_blocks_carousel" DROP COLUMN "link_url";
  ALTER TABLE "pages_blocks_carousel" DROP COLUMN "link_label";
  ALTER TABLE "pages_blocks_team" DROP COLUMN "eyebrow";
  ALTER TABLE "pages_blocks_team" DROP COLUMN "title_style";
  ALTER TABLE "pages_blocks_team" DROP COLUMN "description";
  ALTER TABLE "pages_blocks_instagram" DROP COLUMN "eyebrow";
  ALTER TABLE "pages_blocks_cycle_timeline" DROP COLUMN "layout_width";
  ALTER TABLE "pages_blocks_cycle_timeline" DROP COLUMN "eyebrow";
  ALTER TABLE "pages_blocks_cycle_timeline" DROP COLUMN "title_style";
  ALTER TABLE "pages_blocks_cycle_timeline" DROP COLUMN "show_images";
  ALTER TABLE "pages_blocks_event_timeline" DROP COLUMN "eyebrow";
  ALTER TABLE "pages_blocks_event_timeline" DROP COLUMN "title_style";
  ALTER TABLE "pages_blocks_media_carousel" DROP COLUMN "eyebrow";
  ALTER TABLE "pages_blocks_media_carousel" DROP COLUMN "title_style";
  ALTER TABLE "_pages_v_blocks_content" DROP COLUMN "layout_width";
  ALTER TABLE "_pages_v_blocks_content" DROP COLUMN "title_style";
  ALTER TABLE "_pages_v_blocks_carousel" DROP COLUMN "title_style";
  ALTER TABLE "_pages_v_blocks_carousel" DROP COLUMN "enable_link";
  ALTER TABLE "_pages_v_blocks_carousel" DROP COLUMN "link_type";
  ALTER TABLE "_pages_v_blocks_carousel" DROP COLUMN "link_new_tab";
  ALTER TABLE "_pages_v_blocks_carousel" DROP COLUMN "link_add_label";
  ALTER TABLE "_pages_v_blocks_carousel" DROP COLUMN "link_url";
  ALTER TABLE "_pages_v_blocks_carousel" DROP COLUMN "link_label";
  ALTER TABLE "_pages_v_blocks_team" DROP COLUMN "eyebrow";
  ALTER TABLE "_pages_v_blocks_team" DROP COLUMN "title_style";
  ALTER TABLE "_pages_v_blocks_team" DROP COLUMN "description";
  ALTER TABLE "_pages_v_blocks_instagram" DROP COLUMN "eyebrow";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" DROP COLUMN "layout_width";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" DROP COLUMN "eyebrow";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" DROP COLUMN "title_style";
  ALTER TABLE "_pages_v_blocks_cycle_timeline" DROP COLUMN "show_images";
  ALTER TABLE "_pages_v_blocks_event_timeline" DROP COLUMN "eyebrow";
  ALTER TABLE "_pages_v_blocks_event_timeline" DROP COLUMN "title_style";
  ALTER TABLE "_pages_v_blocks_media_carousel" DROP COLUMN "eyebrow";
  ALTER TABLE "_pages_v_blocks_media_carousel" DROP COLUMN "title_style";
  DROP TYPE "public"."enum_pages_hero_links_link_type";
  DROP TYPE "public"."enum_pages_blocks_content_links_link_type";
  DROP TYPE "public"."enum_pages_blocks_content_layout_width";
  DROP TYPE "public"."enum_pages_blocks_content_title_style";
  DROP TYPE "public"."enum_pages_blocks_carousel_title_style";
  DROP TYPE "public"."enum_pages_blocks_carousel_link_type";
  DROP TYPE "public"."enum_pages_blocks_team_title_style";
  DROP TYPE "public"."enum_pages_blocks_cycle_timeline_layout_width";
  DROP TYPE "public"."enum_pages_blocks_cycle_timeline_title_style";
  DROP TYPE "public"."enum_pages_blocks_event_timeline_title_style";
  DROP TYPE "public"."enum_pages_blocks_media_carousel_title_style";
  DROP TYPE "public"."enum__pages_v_version_hero_links_link_type";
  DROP TYPE "public"."enum__pages_v_blocks_content_links_link_type";
  DROP TYPE "public"."enum__pages_v_blocks_content_layout_width";
  DROP TYPE "public"."enum__pages_v_blocks_content_title_style";
  DROP TYPE "public"."enum__pages_v_blocks_carousel_title_style";
  DROP TYPE "public"."enum__pages_v_blocks_carousel_link_type";
  DROP TYPE "public"."enum__pages_v_blocks_team_title_style";
  DROP TYPE "public"."enum__pages_v_blocks_cycle_timeline_layout_width";
  DROP TYPE "public"."enum__pages_v_blocks_cycle_timeline_title_style";
  DROP TYPE "public"."enum__pages_v_blocks_event_timeline_title_style";
  DROP TYPE "public"."enum__pages_v_blocks_media_carousel_title_style";`)
}
