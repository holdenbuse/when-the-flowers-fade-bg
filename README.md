# When the Flowers Fade

A browser companion for the cooperative physical adventure. The cards stay on the table. The website keeps the shared numbers, the castle, and the current enemy intentions in sync.

This is version 0.1. Proposed balance values are configuration, not a finished rules manual. Open questions are listed in [docs/decisions/0001-open-questions.md](docs/decisions/0001-open-questions.md).

## Play locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Create an adventure, then join the game code from other browser windows. A shared display does not take a player seat.

No Supabase project is required for local play. This Node process is the authority and pushes updates to the other windows. Refreshing keeps the same castle.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run test:browser
```

`npm test` covers resource edits, the public snapshot, 100 castle seeds for every difficulty and duration, the enemy catalog, command replay, and a 1/3/6-player matrix across every setting.

## Hosting

Production is designed for the Supabase and Vercel free tiers. Steps, limits, and the upgrade point are in [docs/hosting.md](docs/hosting.md). Copy `.env.example` when you have a project. Do not commit secrets.

Apply [supabase/migrations/0001_session_authority.sql](supabase/migrations/0001_session_authority.sql) before using `DATABASE_URL`. The browser cannot write those tables.

## Art

```bash
npm run portraits
```

That writes geometric placeholder portraits to `public/art/enemies`. Replace a file when the original illustration is ready. The manifest is `public/art/manifest.json`.

## Boundaries

The app stores HP, Ward, AP, Mana, Essence, character counters, the room graph, enemies, and the current intention. It does not store hands, decks, Library cards, equipment, prices, or the Fading tracker's value. Confirming an intention does not change anyone's stats.
