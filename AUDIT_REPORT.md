# When the Flowers Fade — application audit

Date: 8 December 2026. Scope: the companion on `main` after the storybook redesign, plus the fixes in this change.

## Executive summary

The companion is a playable prototype of the twelve development milestones. The server owns every mutation. Clients receive a public snapshot. Cards, hands, decks, Library inventory, equipment, and the physical Fading tracker stay off the server.

This audit found one gameplay-breaking gap: the device that created an adventure was always a seatless table, so solo play could not happen on one device. Creating an adventure now asks whether that device is playing or is only the table. A playing host takes one seat. A table or shared display never takes a seat.

Browser tests covered one player on one phone-sized screen, one joining player, three players plus a display, and six players plus a display. Unit tests covered castle generation, phase advancement through round 2, a single Essence grant, enemy confirmation that does not change stats, treasure claimed once, and defeat declared without a Fading value. Lint, typecheck, and the production build passed.

A full table session — Library, enemy confirmation, treasure, boss, and results clicked in the browser — was not completed. Postgres and Supabase Realtime were not running in this workspace, so production multi-instance play is still unverified.

## Confirmed issues

1. Solo play on the creating device was impossible. `create()` always stored role `table` with no player row, and one browser holds one seat cookie.
2. The create screen told players that the restore count was a proposed default and that entrance and Library eligibility was an open rule. The cleanup log and later-round prompt used the same internal wording.
3. Public room names included the prefix `Placeholder —`.
4. Continue Adventure listed a character or role, round, and phase, and omitted when the seat was last seen. The empty state did not point at seat recovery.
5. The shared display could expand the map and had no fullscreen control.
6. Two submits of Create Lobby before the first response returned could open two adventures.
7. The decision log still says hosting accounts were unavailable. A Vercel project exists. Its preview and production aliases redirect to Vercel Authentication, so a visitor cannot open the deployed app until Deployment Protection is turned off in the Vercel project settings. This repository cannot change that setting.

These were already in place and were re-checked rather than rebuilt: unique character claims, settings lock after start, invitation URLs at `/join/[code]`, QR codes, copy-code and copy-invite controls, replay-safe command ids, display read-only enforcement, and confirmation before victory, defeat, and deletion.

## Issues fixed

- The host chooses **I am playing** (default, one seat on this device) or **Table only** (no seat). A shared display still joins without a seat.
- A second Create Lobby click is ignored until the first request fails.
- Player-facing create, preparation, and cleanup text states what the table did. The open questions stay in `docs/decisions/0001-open-questions.md`.
- Public room names drop the placeholder prefix. The names are still stand-ins for the unpublished room cards.
- Continue Adventure shows status and last active time, and the empty state links to seat recovery.
- The castle display has a Fullscreen control next to Expand map.
- Regression coverage: one-device solo play through round 2 with Essence granted once (2, then 5 on the shortest duration), and browser flows for one, three-plus-display, and six-plus-display.

## Files changed

- `app/api/sessions/route.ts` — accepts `hostPlays`.
- `lib/server/store.ts` — playing host receives seat `p1`; continue list includes `lastSeen`.
- `lib/domain/projection.ts` — public room names and phase instructions.
- `lib/domain/reduce.ts` — cleanup log wording.
- `components/adventure/create-form.tsx` — device choice, duplicate-submit guard, player-facing summary.
- `components/session/lobby.tsx` — table-only copy when the device is actually the table.
- `components/session/display.tsx` — fullscreen control.
- `components/shell/menu.tsx` — continue details and recovery link.
- `tests/unit/engine.test.ts` — host-plays and single Essence grant.
- `tests/browser/companion.spec.ts` — solo, table-only, and six players plus a display.
- `AUDIT_REPORT.md` — this report.

## Development milestones completed

The manual's twelve milestones are present in the repository and covered by the automated matrix (375 adventures: player counts 1, 3, and 6 across every difficulty, complexity, and duration). This audit did not reopen them. Proposed numbers remain proposed.

1. App shell, routes, and the public session shape.
2. Authoritative commands, anonymous seat cookie, revisions, and live updates (SSE locally; Supabase broadcast only when those keys are set).
3. Lobby, join code, QR, unique characters, ready, and one start.
4. Personal mats and a read-only shared display.
5. Seeded castles, one-time reveal, movement, restoration, and room loss.
6. Six phases and manual enemy confirmation.
7. Hidden intentions for the catalog, including the six specified fixtures.
8. Hollow King phases, one-time treasure, and manual victory or defeat.
9. Replay-safe commands, undo of the latest reversible edit, backup, and deletion.
10. 50 enemies and 46 instruction texts.
11. Automated matrix.
12. Placeholder portraits, large-text and reduced-motion preferences, and the hosting checklist.

## Test results

Run on 8 December 2026 in this workspace:

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint . --max-warnings 0` | Passed |
| `npx vitest run` | 4 files, 17 tests passed |
| `npm run test:browser` | 5 tests passed (solo phone, joining player, 3 players + display, 6 players + display, phone menu) |
| `npx next build` | Passed |

The new engine test walked one host from setup through enemy confirmation into round 2 preparation. Starting Essence stayed 2 on round 1. The shortest duration then added 3 once, for 5. Leaving preparation did not add Essence again. The castle room ids were unchanged. Confirming an intention still does not change HP or Ward (existing test). Concurrent Essence edits both apply. A repeated command id replays. A defeated enemy's pending intention is cancelled. A second treasure claim fails. Declare defeat stores no Fading value.

Castle generation was re-run inside the existing test: 100 seeds × 5 durations × 5 difficulties, each layout generated twice and compared.

## Features still missing

- Official room-card names. The board uses stand-in titles.
- Story volumes after Volume I. The create screen offers Volume I and Random Adventure only, and says later volumes are not available.
- A connected Supabase database. Without `DATABASE_URL`, sessions live in process memory and a local file when the disk is writable. Vercel's disk is read-only, and separate serverless instances would not share that memory.
- A recorded physical playtest. The matrix does not play cards.

## Unverified functionality

- Browser clicks for the Library tab, enemy confirmation buttons, treasure claim, boss encounter, results page, Settings, Rulebook, Continue Adventure after the copy change, map expand, and the Fullscreen browser API. The Fullscreen button is visible to the six-player display test. The button was not activated.
- Refresh and reconnect in a browser. The server restores a seat from the cookie and does not call the generator again on snapshot; that path was not refreshed in Playwright this session.
- `private.save_bucket` and row-level security. The SQL migration is in the repo and is checked as text. No Postgres server was available.
- Supabase Realtime broadcast. Local tests use SSE.
- The deployed Vercel URL, because Deployment Protection returns a login page before the app.

## Unresolved gameplay decisions

These stay in `docs/decisions/0001-open-questions.md`. This change does not approve them.

- Whether the entrance and Library count toward the restore goal. The running default counts both. Impossibility detection stays off.
- Restoration cost (1 AP and 3 Mana) and the enemy gate, with a manual override.
- Lost rooms: confirmation required, credit removed, room stays traversable, enemies remain.
- Starting stats, AP/Mana refresh by replacement, and the Essence grant (2, or 3 on the shortest duration). Round 1 does not grant starting Essence a second time.
- Draw instructions (4, then 5). The app does not track cards.
- Fading cadence and the limit of 10. Physical only.
- Character innate effects. Counters are stored and not resolved.
- The 44 non-fixture enemy mappings, weights, rarity, budgets, HP multipliers, coordination chances, and chain sizes.
- Boss roster beyond the Hollow King fixture. Phase thresholds do not apply an effect.
- Treasure tiers by complexity.
- Downed players, revival, and who may confirm when everyone is down.
- Unanimous ready override. It stays off. The host can pause and skip a seat until that player is seen again.
- D09 rounding, and Disarm when the hand is empty.
- Extra victory prerequisites beyond boss defeated and final room restored. Manual confirmation remains available.
- Movement cost of 1 AP, with an override.
- Official room names and further story volumes.

## Remaining artwork requirements

- Replace `public/art/enemies/*.svg`, including `boss-hollow-king.svg`. The generator labels them as placeholders. Family color is not a Fading meter.
- Scene illustrations used on the menu, create summary, and lobby are placeholders.
- Room tiles are icons and stand-in names, not the physical room-card art.
- Character portraits are procedural. The seven characters do not yet have final illustrations.

## Recommended next development milestone

Play one physical session at Foundations and one at a higher complexity, and record which proposed numbers should change. After that, connect the Supabase project in `docs/hosting.md` and run the SQL migration so a deployed game survives more than one server process. Turn off Vercel Authentication on the project before treating any deployed URL as the table.

Do not add card tracking, automatic damage or healing, or a stored Fading value while doing that.
