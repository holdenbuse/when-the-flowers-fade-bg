# When the Flowers Fade

A cooperative fantasy card adventure for one to six players. Choose **Begin Adventure** at `/digital` to explore the castle. A single browser can control several heroes. Open seats let friends join on other devices. The **Tabletop companion** at `/adventure/new` keeps the separate physical game available.

## Play locally

Use Node 22 or newer.

```bash
npm ci
npm run dev
```

Open [the main menu](http://localhost:3000). Local play uses files and one Node process. The digital engine handles decks, cards, costs, equipment, combat and Fading. The tabletop tracker leaves physical actions with the players.

## The castle

Discover the Library, restore rooms and finish the required fights to open the final chamber. The map displays reward hints, risk and the remaining goals. Returning to a discovered Library by fast travel takes a full AP allowance. A solo scout can abandon a non-final fight once per room for all remaining AP and 2 Fading. Enemy damage persists.

Use Ward to fully block a blow and counterattack. On harder adventures, alternate attackers, apply marks or protect a hero before repeating attacks on elites and bosses. In a final chamber on difficulty 2 and above, watch the bell countdown. Ward blocks the hit. Killing the boss stops the bell.

[Development record](docs/OVERHAUL.md) · [Balance results](docs/results/README.md) · [Art guide](ARTWORK_GUIDE.md)

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

See the development record for the larger five-strategy experiment and local database check.

## Hosting and saves

Use the server's private `DATABASE_URL` for a shared, durable store across instances. Before running the updated app against PostgreSQL, apply the missing migrations in order.

1. [Session authority](supabase/migrations/0001_session_authority.sql) stores tabletop sessions.
2. [Book of Memories](supabase/migrations/0002_book_of_memories.sql) stores profiles, journals, progression and lobbies.
3. [Digital adventures](supabase/migrations/0003_digital_adventures.sql) stores the digital game and owner list.

The third migration adds a table. It leaves existing Book records intact. It does not import digital sessions from a previous server's local disk or short-lived cache. Finish those adventures before switching stores, or preserve the original server and files until they can be resumed. Without PostgreSQL, serverless caches can expire and concurrent instances do not share a lock. Never put server credentials in client code.

The [hosting notes](docs/hosting.md) describe the earlier tabletop infrastructure. The digital game also needs migrations 2 and 3.
