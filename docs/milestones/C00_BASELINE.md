# C00 — Audit and safe integration

Status: gate met for the baseline and the reviewed patches. C01 is blocked because the original catalog and ability manual are not in the workspace. See [SOURCE_MANIFEST.md](SOURCE_MANIFEST.md).

Base commit: `89da0930b373a5d0341a0242f89e9347e30e5d14` (`main`, merge of pull request 13).

Head: the commit that contains this file, on `cursor/digital-correction-08d7`.

Archive: tag `archive/physical-companion-2026-12-10` peels to `076bf2686c49bfd9968c7827b1baa6f0a8896995`. The tag was not moved.

Rules / catalog / generator / schema: `digital-1`, `digital-candidate-1`, schema 1. Unchanged. A save whose stored schema, rules version, or catalog version does not match is not loaded and is not rewritten.

No production settings, live sessions, credentials, billing, or deployment were changed.

## Baseline, before the review patches

Recorded on `89da093` before cherry-pick.

- `npx tsc --noEmit`: passed.
- `npx vitest run --exclude tests/digital/thousand.test.ts`: 10 files, 51 tests, passed.
- `npx vitest run tests/digital/thousand.test.ts`: 1,000 games, 658 wins, 342 losses, 0 cutoffs, about 131 s. One win and one loss replayed. These counts match [BALANCE_REPORT.md](../../BALANCE_REPORT.md). This run did not retune anything.

## Review commits

Branch `review/digital-game-correctness-pass` at `ddcf2ee02b5acd8ac23985abf0f71ffe7f3a9974`, three commits on top of `89da093`. They were untested end to end before this pass. They were read and cherry-picked. They were not merged into `main`.

| Commit | What it changes | Taken |
|---|---|---|
| `5205f2785cfc27686544694efe699565926135e4` | Reaction must be in hand, in the acting room, and aimed at a standing attacked character. Equipment must be owned and equipped. Research cannot be repeated after it is complete. Restore requires a cleared objective. Buy, evolve, retire, and gift use the same readiness check. Boss selection requires `minComplexity`. Equipment `usedThisRound` clears with the round. | Yes. `minComplexity` exists on every boss in `content/bosses/catalog.ts`, including the Hollow King at 1. |
| `c432ec70a8225e910ef94fae0a84e765b6b89834` | Pending choices name the seats that still owe an answer. Another player's draw log line no longer includes the card name. | Yes. |
| `ddcf2ee02b5acd8ac23985abf0f71ffe7f3a9974` | The board sends the selected enemy and a chosen ally, enables a reaction only in that window, disables illegal defend, restore, strike, move, and purchase controls, and uses a unique command id. | Yes. The reaction still grants 2 Ward for every reaction card. That is the current engine, not a source effect. C04 has to replace it once the catalog is restored. |

Left unchanged on purpose: card definitions, graphics, CSS, and the published balance table.

## Six phases

`PHASE_FLOW` in `digital/engine/types.ts` lists preparation, intention, action, library, enemy, and cleanup. Preparation, intention, and cleanup finish inside the command that ended the previous decision. Enemy resolution does the same and pauses only for a reaction window. Action and Library wait for the player. Result is terminal. A new game is already in the action phase of round 1. The board does not ask for six clicks per round.

## After the patches

- `npx tsc --noEmit`: passed.
- `npx eslint` on the edited engine, session, and test files: passed.
- `npx vitest run --exclude tests/digital/thousand.test.ts`: 10 files, 53 tests, passed. The two new tests check the phase list, boss complexity at Blossom/Foundations/Skirmish, and refusal of a save stamped with another catalog.
- `npx vitest run tests/digital/thousand.test.ts`: 1,000 games, 660 wins, 340 losses, 0 cutoffs, 132.12 s. The two extra wins sit in Wither (108/200), Fade (97/200), party 2 (105/187), party 4 (159/188), Expedition (125/150), and Adventure (97/150). Blossom, Bloom, Thorn, solo, and Epic were unchanged. This is a regression check after the boss-eligibility filter. It is not a balance result, and [BALANCE_REPORT.md](../../BALANCE_REPORT.md) still records the pre-patch 658/342 run.
- `npx playwright test tests/browser/digital.spec.ts tests/browser/companion.spec.ts`: 11 tests, passed, about 44 s. Move, defend, and restore still work with the stricter buttons.

## Known blockers

- The 305-row CSV and the ability manual are absent. No card text was invented to fill that gap.
- Reaction play still applies 2 Ward instead of the printed effect.
- Saves remain process memory, local JSON, and a 12-hour cache. That is the C10 blocker, not something this milestone claims to have fixed.
- Human play is still untested.

Next gate: C01, only after the two source files are added and their checksums match.
