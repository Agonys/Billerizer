CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY,
	"name" varchar(50) NOT NULL,
	"currency" char(3) NOT NULL,
	"opening_balance" numeric(14,2) NOT NULL,
	"opening_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid PRIMARY KEY,
	"account_id" uuid NOT NULL,
	"category_id" uuid,
	"title" varchar(200) NOT NULL,
	"description" varchar(1000),
	"amount" numeric(14,2) NOT NULL,
	"booked_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_name_lower_unique" ON "accounts" (lower("name"));--> statement-breakpoint
CREATE INDEX "transactions_booked_on_idx" ON "transactions" ("booked_on");--> statement-breakpoint
CREATE INDEX "transactions_account_booked_on_idx" ON "transactions" ("account_id","booked_on");--> statement-breakpoint
CREATE INDEX "transactions_category_idx" ON "transactions" ("category_id");--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_account_id_accounts_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_category_id_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL;