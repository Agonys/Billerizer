CREATE TABLE "recurring_payments" (
	"id" uuid PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"name" varchar(50) NOT NULL,
	"category_id" uuid,
	"currency" char(3) NOT NULL,
	"expected_amount" numeric(14,2) NOT NULL,
	"day_of_month" smallint NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recurring_payments_amount_check" CHECK ("expected_amount" < 0),
	CONSTRAINT "recurring_payments_day_check" CHECK ("day_of_month" between 1 and 31)
);
--> statement-breakpoint
CREATE INDEX "recurring_payments_user_idx" ON "recurring_payments" ("user_id");--> statement-breakpoint
ALTER TABLE "recurring_payments" ADD CONSTRAINT "recurring_payments_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "recurring_payments" ADD CONSTRAINT "recurring_payments_category_id_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL;