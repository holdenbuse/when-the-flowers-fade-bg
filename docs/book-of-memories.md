# Book of Memories

Permanent profiles, account experience, character mastery, achievements, the collection book, cosmetics, and shared lobbies. Combat numbers do not read any of this.

## What a player gets

The first visit creates a private profile and stores a random browser credential in the `wtff_device` cookie. That cookie is HttpOnly, SameSite=Lax, and Secure in production. The active profile id is in `wtff_profile`. A display name is optional and is not a password. No email, password, or outside account is required.

The same browser is recognized on the next visit. Another profile can be created, renamed, given a portrait, switched, or deleted from the Book of Memories. Deletion asks for the confirmation text `DELETE`. Switching only lists profiles this browser has been linked to.

A recovery credential is a long random code. The server stores an HMAC lookup and a scrypt hash. A wrong code does the same hash work as a right one. Recovery pauses after repeated failures, and attempts are rate limited per device and address. Creating a new credential replaces the old one.

A transfer code lasts 10 minutes, works once, and links another device. Revoking a device removes that browser's link. Clearing browser data removes access unless a recovery credential or another linked device still exists. The game does not fingerprint the browser.

## Progression

Account level starts at 1 and has no cap. The next level costs `100 + 25L + 5L²`, where L is the current level. Character mastery uses the same shape on a separate curve in `lib/memories/config.ts`. Extra experience carries over, and several levels can be gained at once. The highest level already reached is kept if the formula later changes. See `MIGRATION_POLICY` in that file.

Experience comes from server-side adventure events. The client cannot submit an XP total. Empty rounds, repeated room entry, repeated processing of the same accomplishment, and reopening the results screen do not add experience again. Defeat still keeps the experience already earned. Account experience for a shared accomplishment is awarded once per profile. Mastery is awarded for each hero that profile controlled. One person controlling six heroes is one player.

Level, titles, badges, cosmetics, achievements, and the collection book are not passed into `createGame` and are not part of the combat fingerprint.

## Persistence

| Place | When |
|---|---|
| Postgres `memories` schema | `DATABASE_URL` is set |
| `.data/memories.json` | Local development without `DATABASE_URL` |
| Process memory, not durable | `NODE_ENV=test`, `MEMORIES_STORE=memory`, or `VERCEL=1` without `DATABASE_URL` |

Production is not durable until `supabase/migrations/0002_book_of_memories.sql` is applied and `DATABASE_URL` is set. Also set `AUTH_SECRET` to at least 16 characters. Without it, recovery hashes use a development pepper and must not be treated as production-ready.

The migration enables row level security and revokes the `memories` tables from `public`, `anon`, and `authenticated`. The Next.js server is the only writer. This workspace did not run the migration against a live database.

`0001_session_authority.sql` is unchanged and still holds tabletop session authority.

## Not operational yet

- Mastery-challenge experience (150) is configured and is not awarded. The engine has no mastery-challenge mode.
- Achievements `brilliant-cooperation` and `prince-sovereign` stay planned. They are never completed.
- Cosmetics whose representation is `awaiting-art` are owned when earned and cannot be equipped. Their names and notes are the inventory. No new artwork was drawn for this change.
- Card backs, cursors, outfits, music, animated effects, and alternate expressions are awaiting artwork. Titles, glyph badges, existing portraits, existing environment images, and CSS frames or themes can be equipped when unlocked.
- Phones and tablets were not tested as devices. The profile and lobby use wrapping controls and 44px targets, and that is not a completed device pass.
- A live Postgres round trip was not executed here.

## Files

- Rules and rewards: `lib/memories/`
- Migration: `supabase/migrations/0002_book_of_memories.sql`
- Profile: `/profile`
- Shared lobby: `/digital/lobby/[code]`
- Codex: the Memories section reads the current curves and reward table
