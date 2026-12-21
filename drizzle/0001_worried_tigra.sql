CREATE INDEX `meal_household_archived_idx` ON `meal` (`household_id`,`archived_at`);--> statement-breakpoint
CREATE INDEX `meal_tag_household_tag_idx` ON `meal_tag` (`household_id`,`tag_id`);