**Table** `website`: id, household_id, `host`; unique on (household_id, host). `meal_url.website_id`: nullable foreign key, on delete set null, because a link without a host gets none. Index it if the queries need it.

**Host:** taken from `url_normalized`, in one function next to `normalizeUrl` (`src/lib/normalize.ts`): what stands between `://` and the next `/`, `?` or `#`. `normalizeUrl` has already lowered it and removed "www." and any user name; a port stays. Subdomains are websites of their own. A link without a host gets none.

**Writing:** only in `insertUrls` (`src/lib/server/meals.ts`), through which form, import and restore all go. Look up and insert under the household's lock; many links of one site in one meal give one row. Rows of websites that lost their last link may stay; lists show only those with at least one active meal. A meal with two links to one site counts once.

**Pages:** second section on `/sources`, and `/sources/websites/[id]` on the pattern of `/sources/books/[id]`, with the same source condition in `listMeals`. Worker lists as for the book page. The backup needs no new section, since the websites follow from the links.

**Migration:** as generated, no backfill of stored links; data is ephemeral.

**Tests:** the host (www, port, upper case, subdomain), counting, scoping to the household, a link removed from a meal, an import.
