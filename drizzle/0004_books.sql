CREATE TABLE "book" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"title" text NOT NULL,
	"title_normalized" text NOT NULL,
	"author" text
);
--> statement-breakpoint
ALTER TABLE "meal" ADD COLUMN "book_id" text;--> statement-breakpoint
ALTER TABLE "book" ADD CONSTRAINT "book_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "book_household_title_normalized_unique" ON "book" USING btree ("household_id","title_normalized");--> statement-breakpoint
ALTER TABLE "meal" ADD CONSTRAINT "meal_book_id_book_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."book"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal" DROP COLUMN "book_title";