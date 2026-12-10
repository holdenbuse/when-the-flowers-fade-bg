# Digital game workspace

This directory is the home of the automated game. It is empty of engine code on purpose.

The physical companion keeps using `lib/`, `app/`, `content/`, and `supabase/migrations/0001_session_authority.sql`. Digital milestones add rules, cards, and saves here. They do not write `private.save_bucket`, the production Vercel cache, or a live player's session.

Until an approved isolated database exists, digital saves stay in a local store under this directory. No migration was applied for Milestone 00.

When the original card catalog arrives, place the file at `digital/source/` and record its checksum in [CONTENT_COVERAGE.md](../CONTENT_COVERAGE.md). Keep four layers separate:

1. Source draft — the immutable catalog and ability manual.
2. Canonical digital definition — executable effects, with the original ID preserved.
3. Display text — what the player reads.
4. Balance configuration — numbers that can change between adventures without rewriting card text.

Do not generate the 305 missing rows from memory. The in-repository enemy, action, and boss catalogs are instructional companion data, not that card catalog.
