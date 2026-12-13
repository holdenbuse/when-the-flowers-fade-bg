# Hosting

The deployment baseline is the Supabase Free plan and Vercel Hobby. No paid AI API is used. Local development does not need either account.

Checked against vendor pages on 8 December 2026. Recheck before creating a cloud project.

## Free-tier limits

Supabase Free:

- $0, with 2 active projects.
- 500 MB database per project.
- 5 GB egress and 5 GB cached egress.
- 50,000 monthly active users.
- 200 peak Realtime connections.
- 2 million Realtime messages per month.
- 256 KB broadcast payload.
- A free project pauses after 7 days without activity. Pro, from about $25 per month, is the supported way to keep a project awake. Do not add a ping job to avoid the pause.

Vercel Hobby:

- Personal and non-commercial use. Confirm this again before any public release.
- 100 GB fast data transfer, 1 million function invocations, and 4 active CPU-hours per month.
- Function duration maxes at 300 seconds. Command routes return as soon as the rules commit.
- Exceeding a Hobby allowance pauses that resource until the monthly window resets.

Upgrade when a quiet week must stay online, concurrent connections approach 200, Realtime messages approach 2 million in a month, or the database approaches 500 MB.

## What runs where

- The browser sends intents. It never writes tables directly.
- Next.js authenticates the player, runs the TypeScript rules, and commits the next revision.
- Without `DATABASE_URL`, one Node process keeps the authoritative sessions and notifies other browsers with server-sent events. That is enough for local play and for the automated tests. Docker was not available in this workspace, so `supabase start` was not used.
- With `DATABASE_URL`, apply `supabase/migrations/0001_session_authority.sql` first. The process reloads `private_state` on startup and commits each revision through `private.save_bucket`, which also rewrites the normalized rows and the public snapshot. Only the database owner or service role can execute that function. Direct browser writes stay revoked. A Hobby deployment can run more than one function instance, so live multiplayer across instances still depends on that shared database plus the revision broadcast below. This workspace had no Supabase project and no Vercel login, so that path was not executed and the site was not deployed.
- When `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set, the server also broadcasts `{ revision }` on `session:{id}`. Clients subscribe with the anon key. The broadcast stays small so it fits the 256 KB free-plan cap. A missed revision refetches the snapshot.
- Anonymous Supabase auth is the production identity. Local play uses a signed httpOnly cookie instead. A join code cannot take another player's seat. Recovery uses a separate code stored only as a hash.
- Portraits are static files. Do not route them through Vercel's image optimizer.

## Environment

Copy `.env.example` to `.env.local` only when a cloud project exists. Never commit secrets.

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
AUTH_SECRET=
```

`DATABASE_URL` should be the Supabase pooler connection (transaction mode, port 6543), not a long-lived direct connection from serverless functions.

## Deploy checklist

1. Create one Supabase project and enable anonymous sign-in.
2. Apply the migration. Confirm `anon` and `authenticated` cannot insert or update game tables.
3. Create one Vercel Hobby project, set the environment variables, and deploy this repository.
4. Smoke test from two browsers: create, join, edit a number, refresh, and confirm the Fading tracker still has nowhere to be typed.
5. Delete abandoned sessions from the results screen so the 500 MB cap stays distant.

The deployed smoke test (create, join from a second browser, edit a counter, refresh) is still waiting on those accounts. Local browser tests cover the same flow on one Node process.

Book of Memories profiles are separate from tabletop anonymous sign-in. Apply `supabase/migrations/0002_book_of_memories.sql` and set `DATABASE_URL` and `AUTH_SECRET` before treating those profiles as durable. See `docs/book-of-memories.md`. Without `DATABASE_URL`, a Vercel process keeps profiles in memory only.

Realtime cost stays low because clients are not subscribed to row changes. One revision ping per committed command is the intended fan-out.
