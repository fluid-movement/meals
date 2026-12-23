-- Notes become the editor's document: every line of the text is a paragraph.
ALTER TABLE "meal" ADD COLUMN "notes_document" jsonb;--> statement-breakpoint
UPDATE "meal" SET "notes_document" = jsonb_build_object('type', 'doc', 'content', (
	SELECT jsonb_agg(
		CASE WHEN line = '' THEN jsonb_build_object('type', 'paragraph')
		ELSE jsonb_build_object('type', 'paragraph', 'content',
			jsonb_build_array(jsonb_build_object('type', 'text', 'text', line))) END
		ORDER BY n
	)
	FROM regexp_split_to_table("notes", '\r?\n') WITH ORDINALITY AS lines(line, n)
)) WHERE "notes" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "meal" DROP COLUMN "notes";--> statement-breakpoint
ALTER TABLE "meal" RENAME COLUMN "notes_document" TO "notes";
