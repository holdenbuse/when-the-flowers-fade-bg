# Milestone 00 — Preserve and audit the existing project

Status: passed for isolation, with the source-catalog gate still open

The audit and the isolation are done. The 305 source card IDs were not in the repository. Holden then directed this pull request to continue through milestones 01–19. Unspecified rows are catalog `digital-candidate-1`, not a transcription. That exception is recorded in [DECISIONS.md](../../DECISIONS.md). The sentences below describe the audit as it was when this checkpoint was first written.

Base / head commit: `076bf2686c49bfd9968c7827b1baa6f0a8896995` (merge of pull request 12, "Merge pull request #12 from holdenbuse/cursor/shared-adventure-08d7"). The archive tag `archive/physical-companion-2026-12-10` points at that commit. The previously reviewed commit `0cbd6f1517972b1f9ca5b6e9b728c8f6ef1d0efa` is the parent of the shared-adventure work. From that commit to this one, seven files changed: `lib/client/use-session.ts`, `lib/server/shared-sessions.ts`, `lib/server/store.ts`, `package.json`, `package-lock.json`, `tests/unit/shared-session.test.ts`, and `vercel.json` (612 insertions, 44 deletions). That is the regional shared-session cache. It is not a rules change.

Rules / catalog / generator / schema versions: content version 2, generator version 1, schema `supabase/migrations/0001_session_authority.sql` only (`private.save_bucket`). No new migration. Digital rules version is unset because no digital engine exists.

Later commits on this same branch set rules `digital-1` and catalog `digital-candidate-1`. That engine is not part of the audit commit this section describes.

Scope completed: read the attached master roadmap in full; recorded HEAD, routes, commands, catalogs, tests, and deployment; tagged the unmodified companion; opened this branch from that commit; wrote the required documents. Did not change gameplay, graphics, production settings, or live sessions.

## Files changed and why

Documentation and one empty workspace only. No TypeScript, schema, or companion UI changed.

| File | Why |
| --- | --- |
| `START_HERE.md` | The named entry file was not in the source set. This one points at the real spec and the blocker. |
| `DIGITAL_GAME_ROADMAP.md` | Byte copy of the attached roadmap. SHA-256 `9ca24fd0c97ad990b12179370053073bad5b8e062e1179b288887b090667d5b1`. |
| `DECISIONS.md` | Every open digital decision, with owner, baseline, test, and status. |
| `CONTENT_COVERAGE.md` | Measured catalog counts and the missing 305-row source. |
| `TEST_MATRIX.md` | Exact tests run, and what they do not cover. |
| `CHANGELOG.md` | Milestone 00 note appended. The 0.1.0 companion history is unchanged. |
| `digital/README.md` | Isolation boundary for the future engine and local store. |
| `docs/milestones/M00_CHECKPOINT.md` | This report. |

## Architecture inventory

The running application is a Next.js 16.5.1 App Router companion on React 19.3.1. Authority is a Node process (`MemoryStore` on `globalThis.__wtffStore`). When `VERCEL=1`, sessions also go through `@vercel/functions` `getCache` in namespace `wtff-adventure`, region `iad1` (`vercel.json`). An optional `DATABASE_URL` writes `private.save_bucket` through postgres.js (pool max 1, `prepare: false`, `ssl: require` except localhost). Unit tests force the database off. `.env` is gitignored. No secret file is in the workspace. This audit did not read or write a production session, and it did not change Vercel or billing.

Create flow, as the code does it: the host picks party size, difficulty, duration, and complexity. "I am playing" also picks how many characters this device controls (1 through party size). The castle is a seeded random graph. The party starts in an empty Grand Hall. A boss is drawn once from the pool, which includes the Hollow King. Seats can stay empty and be joined later. One device can hold several seats and switch the active character. Ready covers every seat that device controls. The table is a spectator.

Round flow, as the screen shows it: Preparation, Your Turn, Enemies. The domain still has intention, library, and cleanup. The UI folds intention and library into Your Turn, and cleanup into Preparation (`lib/ui/display.ts`). Confirming an intention does not change stats. Damage applies only when the actor and the enemy share a room. A cleared room stays cleared. Movement can spend 1 AP. Restoration is a manual payment (configured as 1 AP and 3 Mana) plus a confirmation. All characters at 0 HP ends the adventure. The host can play again. `play_again` does not invent a new rules engine; it starts another companion session.

### Pages

`/`, `/adventure/new`, `/join`, `/join/[code]`, `/rules`, `/settings`, `/session/[id]/lobby`, `/session/[id]/setup`, `/session/[id]/play`, `/session/[id]/display`, `/session/[id]/results`.

### HTTP routes

`POST /api/auth/anonymous`. `POST /api/sessions`, `GET /api/sessions`. `POST /api/sessions/join`, `POST /api/sessions/recover`. `GET` and `DELETE /api/sessions/[id]`. `GET /api/sessions/[id]/snapshot`, `POST /api/sessions/[id]/commands`, `POST /api/sessions/[id]/pulse`, `GET /api/sessions/[id]/events`, `GET /api/sessions/[id]/qr`, `GET /api/sessions/[id]/export`.

The seat cookie `wtff_seat` is an httpOnly UUID, not a signed token. `AUTH_SECRET` is not what identifies a seat.

### Commands

`update_settings`, `claim_character`, `switch_seat`, `set_ready`, `start_adventure`, `set_phase_ready`, `host_pause`, `host_recover_seat`, `adjust_player`, `adjust_enemy`, `submit_batch`, `move`, `restore`, `confirm_room_loss`, `dismiss_room_loss`, `confirm_intention`, `claim_treasure`, `spawn_confirmed`, `declare_defeat`, `play_again`, `confirm_victory`, `undo_latest`, `correct`.

### Public projection

`PublicSnapshot` carries session id, join code, status, pause, round, phase, revision, content and generator versions, public settings, seated and display counts, restored count, restore goal, final-chamber and library flags, players, rooms, enemies, intentions, current intention, recent log, pending room loss, outcome, and collection names. Forbidden keys are listed in [CONTENT_COVERAGE.md](../../CONTENT_COVERAGE.md). The snapshot omits the seed, the deck, the hand, and the Fading value. An in-progress adventure that has left every server's memory cannot be rebuilt from the client.

### Components

Session: `lobby`, `setup`, `play`, `display`, `results`, `table`, `parts`, `seat-switch`. Adventure: `create-form`, `join-form`. Map: `castle-map`. Enemies: `enemy-card`, `intention-panel`, `boss-intro`. Characters: `character-select`. Shell: `menu`, `gate-nav`, `site-header`, `preferences`. Also `stat-control`, `portrait`, and `components/ui/frame`, `icons`, `ornaments`.

### README claims checked against the code

The README says the site stores numbers, the castle, and intentions, and does not store hands, decks, Library cards, equipment, prices, or the Fading value. That matches the companion. It also says confirming an intention does not change stats. That matches `tests/unit/engine.test.ts`. It says local play needs no Supabase project. That matches the memory store. It says production is designed for the Supabase and Vercel free tiers. The code supports both an optional Postgres bucket and the Vercel runtime cache. The cache is ephemeral, regional, and shared across the team's Hobby projects, with preview isolated from production. It is not a durable database. This milestone did not probe the live site.

## Source discrepancies

`START_HERE.md` and `01_DIGITAL_GAME_MASTER_ROADMAP.md` were not found. The attached roadmap is the spec that was read.

The card CSV, the ability manual, and the V1 balance diagnostic were not found. In-repo counts are confirmed: 50 enemies, 46 actions, 30 bosses, 24 placeholder rooms, 6 treasure instructions, 7 named heroes with no passives, 0 of 305 card rows. Six enemy action lists are marked specified. Forty-four are proposed. Boss phases are labels. F01–F06 and several treasure lines are physical-only instructions and are obsolete for the digital game.

The companion restore cost is 1 AP + 3 Mana. The digital candidate is 1 AP + 2 Mana. That candidate is recorded in [DECISIONS.md](../../DECISIONS.md) and was not written into `proposedConfig()`.

## Content coverage

0/305 source rows. 50/50 enemy definitions, 6/50 specified mappings, 0/50 executed effects. 46/46 action instructions, 0/46 executed. 30/30 boss names, 0/30 executed phases. 24/24 room templates are placeholders; there is no 50-room roster to confirm. 7/7 hero names, 0/7 passives. Checksums are in [CONTENT_COVERAGE.md](../../CONTENT_COVERAGE.md).

## Commands executed and exact test counts

On this commit, after the branch was created and before these documents:

- `npm test`: 7 files, 28 passed, 0 failed.
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run test:browser`: 7 passed, 0 failed, 42.8 seconds.

No test failed. The Vitest native-config warning is recorded in [TEST_MATRIX.md](../../TEST_MATRIX.md). These are automated companion checks. They are not a playtest and not a balance measurement.

## Full game/replay evidence and seeds

None for the digital game. No digital command stream exists. The companion's existing seed and replay tests were re-run as part of the 28 unit tests. Their seeds are the ones already in those files.

## Human/device testing actually performed

None in this milestone. Browser coverage was headless Playwright on the local machine. No phone, tablet, or second physical computer was used. No production session was opened.

## Performance/hosting observations and limitations

Not measured. The companion remains on Vercel Hobby with functions pinned to `iad1` and a runtime-cache item budget that the shared-session code slims toward 1.5 MB. Postgres is optional. No snapshot, load test, or production deploy was run. A pull request may create a Vercel preview by itself. That preview is not approval to merge, and this branch must not be deployed over the live companion.

## Open defects

| Severity | What | Next action |
| --- | --- | --- |
| Blocker | The 305-row catalog and the ability manual are missing, so card text cannot be audited or imported. | Holden supplies `When_the_Flowers_Fade_Card_Catalog.csv` and `When_the_Flowers_Fade_Ability_Manual.docx`, or records a written exception that names what may be implemented without them. |
| Blocker for digital rules | No executable card, passive, or combat effect exists. The companion tells players to type numbers. | Milestone 01, after the blocker above is cleared. Do not simplify missing effects. |
| Known companion limit | The shared cache is ephemeral. If every isolate and the cache lose the session, and no database row was written, the adventure cannot be rebuilt from the phone. | Leave it on the companion. Do not test a fix against live sessions from this branch. |
| Documentation | `docs/decisions/0001-open-questions.md` still describes the companion locks (no card database, no stored Fading). Those locks remain true for the archive. | Digital status lives in `DECISIONS.md`. The companion file was left as the companion's record. |

## Owner decisions required

1. Supply the card catalog and ability manual, or state an exception that allows Milestone 01 to begin without the 305 IDs.
2. Approve, later, the candidate rows in `DECISIONS.md` before they become release rules. No approval is requested for a production deploy.

## Acceptance criteria

| Criterion | Result |
| --- | --- |
| Original project unmodified | Met. Companion code, schema, and `main` are unchanged. The tag records that commit. |
| Existing baseline checks run, failures documented | Met. 28 unit, typecheck, lint, and 7 browser tests passed. No failures. |
| New branch isolated | Met. `cursor/digital-m00-audit-08d7` starts at the archive commit. Digital files are docs plus `digital/README.md`. |
| Source 305 IDs reconciled and catalog counts confirmed | Unmet for the 305 IDs. Met for the catalogs that are actually in the repo. |
| CSV imported as a versioned immutable reference with a checksum | Unmet. The file is not available. |
| No secrets or production sessions touched | Met. |
| Architecture inventory and a migration plan | Met. Inventory above. Plan below. |
| No graphical refresh | Met. |

## Migration plan

1. Leave the companion on `main` and on `archive/physical-companion-2026-12-10`. Do not retarget its routes, cookie, or `private.save_bucket` schema.
2. Build the digital engine under `digital/`, in this TypeScript and Next.js project. Do not start a second stack.
3. Keep digital saves in a local store under `digital/` until an isolated database is approved. Never point that store at the production bucket or the production cache.
4. When the CSV arrives, commit it unchanged under `digital/source/`, record the checksum, and import rows into an audit ledger. Canonical effects, display text, and balance numbers stay in separate files. Original IDs and names are preserved. A later balance change versions a new definition; it does not overwrite the source file.
5. Mark physical-only sentences (move the Fading tracker, type this number, the app does not know the card) as obsolete at the moment a digital effect replaces them. Do not delete the companion copy of those sentences on `main`.
6. Implement milestones 01 through 19 one at a time, each with `docs/milestones/MXX_CHECKPOINT.md`, and only after this unmet gate is cleared.
7. Graphics, animation, and art direction stay with the other effort.
8. Production deployment of the digital game is a separate approval. Merging this branch is also a separate approval. This milestone does not request either.

## Rollback

The companion is the tag `archive/physical-companion-2026-12-10` at `076bf2686c49bfd9968c7827b1baa6f0a8896995`. Discarding this branch discards only documents. No session, schema, or production setting needs to be restored.

Next milestone allowed only if the exit gate is satisfied or Holden approves a documented exception. The 305-ID criterion is unmet, and no exception is recorded. Milestone 01 is not allowed.
