ALTER TABLE "foods" ADD COLUMN "search_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "foods" ADD COLUMN "category" text;--> statement-breakpoint
CREATE INDEX "foods_search_name_idx" ON "foods" USING btree ("search_name");