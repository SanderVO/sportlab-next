import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_subscriptions_plan_history_status" AS ENUM('trialing', 'active', 'past_due', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused');
  CREATE TABLE "subscription_plans_credit_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"from" timestamp(3) with time zone NOT NULL,
  	"group_credits_per_month" numeric NOT NULL,
  	"pt_credits_per_week" numeric NOT NULL
  );
  
  CREATE TABLE "subscriptions_plan_history" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"from" timestamp(3) with time zone NOT NULL,
  	"plan_id" integer NOT NULL,
  	"status" "enum_subscriptions_plan_history_status" NOT NULL
  );
  
  ALTER TABLE "subscription_plans_credit_history" ADD CONSTRAINT "subscription_plans_credit_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."subscription_plans"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "subscriptions_plan_history" ADD CONSTRAINT "subscriptions_plan_history_plan_id_subscription_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."subscription_plans"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "subscriptions_plan_history" ADD CONSTRAINT "subscriptions_plan_history_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "subscription_plans_credit_history_order_idx" ON "subscription_plans_credit_history" USING btree ("_order");
  CREATE INDEX "subscription_plans_credit_history_parent_id_idx" ON "subscription_plans_credit_history" USING btree ("_parent_id");
  CREATE INDEX "subscriptions_plan_history_order_idx" ON "subscriptions_plan_history" USING btree ("_order");
  CREATE INDEX "subscriptions_plan_history_parent_id_idx" ON "subscriptions_plan_history" USING btree ("_parent_id");
  CREATE INDEX "subscriptions_plan_history_plan_idx" ON "subscriptions_plan_history" USING btree ("plan_id");`)

  // The history starts with what is known now: the credits each plan has today.
  await db.execute(sql`
  INSERT INTO "subscription_plans_credit_history" ("_order", "_parent_id", "id", "from", "group_credits_per_month", "pt_credits_per_week")
  SELECT 1, "id", gen_random_uuid()::text, "created_at", "group_credits_per_month", "pt_credits_per_week"
  FROM "subscription_plans";`)

  // Each subscription gets its plan today. One that gives no credits any more was active first, until
  // it ended or, when that date isn't stored (paused, unpaid), until its last change.
  await db.execute(sql`
  WITH "known" AS (
    SELECT "id", "plan_id", "status"::text AS "status",
      COALESCE("started_at", "created_at") AS "start",
      LEAST(now(), CASE WHEN "status"::text = 'canceled'
        THEN COALESCE(CASE WHEN "cancel_at_period_end" THEN "current_period_end" ELSE "canceled_at" END, "current_period_end", "updated_at")
        ELSE "updated_at" END) AS "stop"
    FROM "subscriptions"
  ), "marked" AS (
    SELECT *, "status" IN ('past_due', 'canceled', 'unpaid', 'paused') AND "stop" > "start" AS "was_active"
    FROM "known"
  ), "lines" AS (
    SELECT 1 AS "line", "id", "plan_id", "start" AS "from", CASE WHEN "was_active" THEN 'active' ELSE "status" END AS "status"
    FROM "marked"
    UNION ALL
    SELECT 2, "id", "plan_id", "stop", "status" FROM "marked" WHERE "was_active"
  )
  INSERT INTO "subscriptions_plan_history" ("_order", "_parent_id", "id", "from", "plan_id", "status")
  SELECT "line", "id", gen_random_uuid()::text, "from", "plan_id", "status"::"enum_subscriptions_plan_history_status"
  FROM "lines";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "subscription_plans_credit_history" CASCADE;
  DROP TABLE "subscriptions_plan_history" CASCADE;
  DROP TYPE "public"."enum_subscriptions_plan_history_status";`)
}
