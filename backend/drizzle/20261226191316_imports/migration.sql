CREATE TYPE "transaction_source" AS ENUM('manual', 'import');--> statement-breakpoint
CREATE TABLE "import_batches" (
	"id" uuid PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"bank_schema" varchar(50) NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"imported_count" integer DEFAULT 0 NOT NULL,
	"duplicate_count" integer DEFAULT 0 NOT NULL,
	"skipped_count" integer DEFAULT 0 NOT NULL,
	"absorbed_amount" numeric(14,2),
	"previous_opening_date" date,
	"opening_date" date
);
--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "source" "transaction_source" DEFAULT 'manual'::"transaction_source" NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "import_batch_id" uuid;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "external_hash" char(64);--> statement-breakpoint
CREATE INDEX "import_batches_user_imported_at_idx" ON "import_batches" ("user_id","imported_at");--> statement-breakpoint
CREATE INDEX "transactions_import_batch_idx" ON "transactions" ("import_batch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "transactions_user_account_hash_unique" ON "transactions" ("user_id","account_id","external_hash");--> statement-breakpoint
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_account_id_accounts_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_import_batch_id_import_batches_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE RESTRICT;