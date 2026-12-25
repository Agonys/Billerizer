CREATE TYPE "category_color" AS ENUM('red', 'orange', 'amber', 'green', 'teal', 'blue', 'violet', 'pink', 'slate');--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY,
	"name" varchar(50) NOT NULL,
	"color" "category_color" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "categories_name_lower_unique" ON "categories" (lower("name"));