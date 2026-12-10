# Milestone 01 — Canonical rules engine and game state

Status: passed

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file, on `cursor/digital-m00-audit-08d7`.

Rules / catalog / generator / schema versions: rules `digital-1`, catalog `digital-candidate-1`, schema version 1. No new SQL migration. Generator for the digital castle is inside `createGame`. The companion generator is untouched.

Scope completed: one `applyCommand` reducer owns solo play, replay, and simulation. Illegal commands return the original state. Repeating a command id is a no-op; the same id with a different payload is rejected. Resources clamp. `fingerprint` is a sha256 of the rules state and ignores the prose log. `activeMs` is counted by the server, outside the reducer.

Files changed and why: `digital/engine/types.ts`, `digital/engine/game.ts`, `digital/engine/ops.ts`, `tests/digital/engine.test.ts`.

Source discrepancies and decisions: the companion's manual edits stay on the companion. Digital outcomes come from the reducer.

Content coverage: state model only. Cards are Milestone 02.

Commands executed and exact test counts: replay, illegal strike, idempotent defend, caps, and `structuredClone` round-trip in `tests/digital/engine.test.ts`. See [TEST_MATRIX.md](../../TEST_MATRIX.md).

Full game/replay evidence and seeds: seed `replay` moves and defends to the same hash twice. Seed `illegal` keeps AP at 4.

Human/device testing actually performed: none.

Performance/hosting observations and limitations: the reducer is in-process. It does not touch Postgres or the Vercel cache.

Open defects: none in the state tests.

Owner decisions required: none for this milestone.

Acceptance criteria met / unmet: deterministic replay, atomic illegal commands, caps, conservation of the command log, and no browser or database inside the reducer. Met.

Rollback/checkpoint reference: parent commit above. The companion tag `archive/physical-companion-2026-12-10` is unchanged.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
