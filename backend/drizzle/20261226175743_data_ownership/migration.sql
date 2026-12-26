-- Rows from before sign-in have no owner and can't get one, so they are deleted.
-- Users and sessions are kept.
DELETE FROM "transactions";--> statement-breakpoint
DELETE FROM "accounts";--> statement-breakpoint
DELETE FROM "categories";--> statement-breakpoint
DROP INDEX "accounts_name_lower_unique";--> statement-breakpoint
DROP INDEX "categories_name_lower_unique";--> statement-breakpoint
DROP INDEX "transactions_booked_on_idx";--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_user_name_lower_unique" ON "accounts" ("user_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "categories_user_name_lower_unique" ON "categories" ("user_id",lower("name"));--> statement-breakpoint
CREATE INDEX "transactions_user_booked_on_idx" ON "transactions" ("user_id","booked_on");--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");