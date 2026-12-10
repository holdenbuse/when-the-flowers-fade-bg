# Test matrix

This matrix records tests that were run for Milestone 00. It does not describe human playtests. The V1 diagnostic's reported win counts are not results of this build.

Installed versions while running: Next.js 16.5.1, React 19.3.1, TypeScript 6.0.3, Vitest 5.1.2. Node on CI is 22. Playwright 1.65.2 ran locally and is not in GitHub Actions.

## Commands for this milestone

| Command | Result |
| --- | --- |
| `npm test` | 7 files, 28 tests, all passed. Duration 792 ms. Vitest warned that `vitest.config.ts` uses ESM syntax in a file loaded as CommonJS. |
| `npm run typecheck` | Passed (`tsc --noEmit`). |
| `npm run lint` | Passed. |
| `npm run test:browser` | 7 tests, all passed, in 42.8 s, against the local dev server. |

GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck, and `npm test` on push and pull request. It does not run the browser tests.

## What the 28 unit tests actually cover

| File | Tests | What they lock |
| --- | ---: | --- |
| `tests/unit/engine.test.ts` | 17 | Resource floors and atomic batches; public snapshot omits hidden fields; empty Grand Hall, move spends AP, a cleared room stays cleared; host-without-a-seat; one device, several characters; table does not take a seat; late join into the Grand Hall; one character then a single start; many castle seeds; confirming an intention does not change stats; deterministic plans; heal and chain limits; 50 enemies and 46 actions with a difficulty I fallback; one boss for the adventure; catalogs stay out of interface files; damage only in the enemy's room; party wipe then host play-again. |
| `tests/unit/sync.test.ts` | 4 | Concurrent edits both apply; command replay once; room reveal, cancelled intention, treasure once; undo of the latest resource edit and a private backup. |
| `tests/unit/shared-session.test.ts` | 2 | A second in-memory server can join the adventure the first created; an older copy cannot replace a newer one. |
| `tests/unit/persistence.test.ts` | 2 | A failed database connection is "could not be reached"; a missing row is "That adventure does not exist." The database module is mocked. |
| `tests/unit/schema.test.ts` | 1 | Writes stay on the server; the client sees the snapshot. |
| `tests/unit/matrix.test.ts` | 1 | A castle opens for the player-count, difficulty, duration, and complexity matrix. |
| `tests/unit/render-manuals.test.ts` | 1 | The enemy manual and artwork guide render from the live catalogs. |

## What the 7 browser tests actually cover

All seven are in `tests/browser/companion.spec.ts`.

1. Solo play on the creating device.
2. A joining player takes the only seat and edits Essence.
3. Three joining players and a display share one Essence edit.
4. Six players and a display stay on one adventure.
5. A player can join after the adventure begins.
6. A playing host chooses how many characters this device plays.
7. Phone menu controls meet the touch target.

These tests drive the companion. They do not play a card, resolve an enemy action, buy from a Library, or finish a boss with the rules engine.

## Not covered, and not claimed

- Any of the 305 source card rows.
- Character passives.
- Six-phase rounds, reactions, Ward expiry, marks, Harmony, rescue.
- Automatic combat resolution.
- Enemy effect execution. The tests check that plans are deterministic and that damage requires the same room. They do not apply A01–F06.
- Boss phase effects.
- Digital deck, market, evolution, equipment, corruption, or Fading.
- A 1,000-game exact-engine simulation.
- A second device on a real phone, or a hosted preview. The browser run was local and headless.
- Production sessions. None were read or written.

Section C of [DIGITAL_GAME_ROADMAP.md](DIGITAL_GAME_ROADMAP.md) is the regression list for later milestones. Every box is open, because this milestone did not change rules.

## Digital tests after Holden said to continue

| Command | Result |
| --- | --- |
| `npx vitest run --exclude tests/digital/thousand.test.ts` | 10 files, 49 tests, all passed. |
| `npx vitest run tests/digital/thousand.test.ts` | 1 file, 1 test, passed in 141.6 s. 1,000 finished games, 0 cutoffs. A win and a loss replayed to the same hash. |
| `npx tsc --noEmit` | Passed. |
| `npx eslint .` | Passed. |
| `npm run test:browser` | 10 tests, all passed, in 42.3 s. Seven companion tests and three digital tests. |

| File | Tests | What they lock |
| --- | ---: | --- |
| `tests/digital/engine.test.ts` | 12 | Replay hash, illegal command leaves state unchanged, idempotent command id, caps, serialization, 305-row counts, opening hand and shuffle conservation, Orin/Rowan/Prince numbers, Ward-before-grant, five rounds, Tilly's familiar once, Grand Hall move and Library restore. |
| `tests/digital/systems.test.ts` | 8 | Market buy moves one card and a second buyer cannot take the same offer; retirement below 8 drawable cards is refused; corruption is drawn at Fading 2, cannot be played, and cleanse returns it; Hollow King phase skip does not repeat after a heal; ally Ward stays in the room and summons cap at 4; legal enemy actions resolve; the other hand and the forecast stay off the projection; a foreign seat is rejected; the joined seat's defend replays to the same hash. |
| `tests/digital/sim-smoke.test.ts` | 1 | Six short Hollow King adventures finish. Orin, Rowan, Tilly, and a pair win. Mira and difficulty-3 Orin lose. No rules error. |
| `tests/digital/thousand.test.ts` | 1 | The 1,000-game matrix in [BALANCE_REPORT.md](BALANCE_REPORT.md). |
| `tests/browser/digital.spec.ts` | 3 | Solo move, defend, and restore; a second browser joins and does not see the host hand; a 390px-wide board does not scroll sideways and Enter activates Move. |

## Still not claimed

- The source CSV's wording for the 284 candidate rows.
- A numeric expected-result fixture for every enemy action.
- The full passive matrix (negative, cap, silenced, downed, and all 21 pairs).
- One hundred seeds for every one of the 750 setting cells.
- A browser win and a browser loss for every hero.
- Human play, a hosted preview, or a production deploy.
- Multi-process failover of the digital save files.
