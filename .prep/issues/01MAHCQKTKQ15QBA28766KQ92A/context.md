The columns already left `schema.ts` and the drizzle snapshot, so `pnpm db:generate` finds nothing. Create an empty migration (`drizzle-kit generate --custom`) with five `ALTER TABLE "meal" DROP COLUMN IF EXISTS …`. Check first with a grep that no raw SQL names them.

Before it is released: confirm with the user that the previous release is deployed and that a current database backup exists, since the values are gone afterwards.
