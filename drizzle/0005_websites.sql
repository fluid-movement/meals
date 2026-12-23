CREATE TABLE "website" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"host" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "meal_url" ADD COLUMN "website_id" text;--> statement-breakpoint
ALTER TABLE "website" ADD CONSTRAINT "website_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "website_household_host_unique" ON "website" USING btree ("household_id","host");--> statement-breakpoint
ALTER TABLE "meal_url" ADD CONSTRAINT "meal_url_website_id_website_id_fk" FOREIGN KEY ("website_id") REFERENCES "public"."website"("id") ON DELETE set null ON UPDATE no action;