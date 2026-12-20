# When the Flowers Fade development record

## Findings before edits

Base 7eee41a merged #20 on December 15. The opening README still describes the older physical companion. The digital game lives in digital/engine, digital/server, components/game and lib/memories. The separate physical tracker uses lib/domain and app/session. The shared art and lore stay in place. PRs #13–19 moved from physical state to digital play, tuning, illustrated scenes, profiles and equipment. #20 added training, custom games, Endless, Advanced Magic and the larger map. Its six entry effects were unreachable from normal setup.

The base production build passed. Chromium showed identical eye icons and “Unexplored” labels on both initial exits, even though the server provided hints. Overview repeated three mode buttons in the footer. The main, custom, training and Endless forms used different styling. Browser tests hard-coded an external screenshot directory.

On seed `audit`, Foundations, 8 rooms, moving to room-4 spawned a live enemy. Moving straight back to room-0 succeeded. Pausing then resuming returned the error `paused`. The existing simulator, starting with the first N heroes, gave these results before tuning.

| Difficulty | Solo | Three | Six |
| --- | --- | --- | --- |
| 1 | Loss in 42 commands | Win in 170 | Win in 319 |
| 3 | Loss in 64 | Win in 224 | Win in 380 |
| 5 | Loss in 28 | Win in 260 | Win in 481 |

One seed is a reproduction case. The old matrix picks a hero from the number of letters in a seed, adds 250 short runs and always uses the same policy. It cannot compare playstyles. The old policy picks affordable items without comparing effects and never rescues or claims treasure. A separate matched experiment is needed.

Server state could diverge across instances. An in-process object was mutated before awaiting ledger writes, disk writes replaced the file in place and the browser accepted late polls after commands. Command identity ignored the seat. Invalid consent counted as yes. Combat rescue history persisted across rooms. A short payment could empty the party's purse and still apply the penalty. Most boss phases used the same effects, single-target attacks favored the first player, and a non-damaging intention spent queued damage. Empty exploration turns could re-arm equipment. Spent rooms could still award treasure.

## Release checklist

- [x] 1. Reproduce issues on the merged game and inspect the existing systems.
- [x] 2. Validate inputs, ordering, retries, persistence and recovery.
- [x] 3. Make routes and previews matter.
- [x] 4. Add counterplay to enemy intentions.
- [x] 5. Carry consequences across encounters.
- [x] 6. Check all seven heroes.
- [x] 7. Audit the spell collection and rebalance weak effects.
- [x] 8. Preserve independent settings and Advanced Magic.
- [x] 9. Differentiate bosses.
- [x] 10. Check progression and rewards.
- [x] 11. Exercise every game mode.
- [x] 12. Inspect the illustrated interface.
- [x] 13. Run matched simulations, tune and repeat.
- [x] 14. Run production, regression and browser checks.

## What changed

### Fast input and saves

The browser ignores obsolete polling replies, keeps a command ID on a network retry and sends the board revision and reset generation it saw. A second click during a request cannot send another command. Selecting another hero still works while a request is in flight. That distinction matters for two players sharing a device who agree to a Signature or Fusion.

The server serializes changes per adventure. Repeated receipts belong to the acting hero. A stale selection gets a fresh view instead of spending resources on an obsolete board. Older clients that omit a revision still get receipt checks. Local snapshots use atomic file replacement. With PostgreSQL, a transaction and an adventure lock cover the game, profile awards and journal. The ledger previously wrote a text key into a UUID column and swallowed the database failure. Assignments now use database UUIDs. A database failure rolls the command back.

One regression seed, `eco-125`, stopped at command 280. Tilly hit the Briar Regent after two allies had finished. Thorns knocked her down, so no hero remained to click Finish. The engine now advances when the last active character falls, respecting outstanding choices and reactions. The replay ends in a legitimate defeat.

### Routes, risk and counterplay

The first fork offers spell purchases at the Library or a minor fight. Shuffled wings offer quiet and dangerous paths. Restoring a room can open a crossing. Each spent room keeps its decision. A lone scout can retreat to the Hall once per non-final room, spending remaining AP and 2 Fading. Wounds persist. A party cannot abandon a companion to take that exit.

| Castle size | Restorations | Cleared encounters | Fading limit |
|---:|---:|---:|---:|
| 8 | 2 | 1 | 10 |
| 12 | 4 | 2 | 10 |
| 20 | 8 | 3 | 12 |
| 30 | 14 | 5 | 18 |
| 40 | 20 | 7 | 24 |

Standard adventures also require discovering the Library. Earlier saves keep their original layout and the original one-fight gate when no target is stored. The HUD uses the actual ceiling. Occupied fights advance Fading every sixth round, or every fourth on difficulties 4 and 5. A post-fight revive restores half health, rounded up. At difficulty 3 and above it also costs up to 1 Mana outside the final room in standard play. Rescue avoids that penalty.

Ward that absorbs the whole hit counters for 2 damage, or 3 with Rowan's passive. At complexity 2 and above a new attacker can follow up a mark for extra damage. From difficulty 2, repeated unprotected hits on an unmarked elite or boss can empower its next damaging action. Check the intent badge before committing another attack. Summons give no kill Essence. Equipment waits for a combat refresh.

The Hollow King retains his three phases. The other 29 bosses have distinct pairs of phase effects and six have additional entrance effects at difficulty 3 and above. The Color Eater can convert its marks into Ward, while another punishes unprotected heroes with a smaller hand. The final bell rings every two occupied rounds, every three solo, starting at difficulty 2. Damage starts at 2, increases by 1 at difficulty 4, and increases by 1 for parties of four or more. Ward and killing the boss both answer it. The first solo Blossom floor of Endless teaches the boss fight without an escort.

### Cards, heroes and presentation

The 250 definitions comprise 56 starters, 84 personal spells, 28 evolutions, 70 shared cards and 12 corruptions. See [each card's costs, text, fixture events and measured usage](results/cards.csv). The test exercises all definitions alone with a live target, first with base resources and then with marks, Ward, Momentum, Petals, a recorded damage effect and Fate. It supplies the required Harmony and enough resources to pay. It checks activation limits on manually triggered equipment, attachment, reaction windows, corruption and zone integrity. The event columns reflect immediate effects or pending decisions. A resource change may have no separate log event. The rules use collection, minimum complexity and price for spells. No additional rarity score was invented.

Eleven shared cards changed. Examples include Chapel Light combining healing with draw, Crowned Tempo rewarding an existing Ward and Held Breath exchanging Mana for recovery, draw and Fading relief. Target selection now reads nested conditions. Orin uses Growth, Rowan converts marks and counters, Mira protects, Tilly uses Radiance to let Pip protect an ally, the White Prince gains Ward at full Momentum, Arthur records categories and the Old Stranger manipulates intentions. Persistent progression still unlocks profile rewards without adding unconditional combat stats.

Setup has one set of mode controls. Room hints, a visible clock, boss warnings and combat cues use the existing illustrated art. Missing cut-outs go straight to the full illustration. The build discovers optional sprites without making browsers request nonexistent files. Existing music, portraits and story assets remain in place.

## Balance experiment

[Results and methodology](results/README.md) · [One row per run](results/adventures.csv) · [Matched outcomes for each iteration](results/tuning.csv)

Each pass ran 210 starting conditions under five styles with the actual command resolver. Every leader, party size and difficulty combination appears once per style. Complexity and length rotate through all five settings. Each receives 210 runs per pass. The full 750-setting grid runs separately under the older policy. These panels do not enumerate every roster, card order or optional modifier.

| Pass | Aggressive | Balanced | Defensive | Supportive | Random | Total wins | Reached boss | Knockouts |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| First overhaul | 26 | 124 | 123 | 139 | 62 | 474 | 496 | 3,910 |
| Solo and encounter tuning | 36 | 154 | 156 | 149 | 86 | 581 | 594 | 3,192 |
| Final bell and response | 25 | 151 | 151 | 148 | 83 | 558 | 594 | 3,294 |

Each style has 210 attempts in each row. In the first pass solo heroes won 26 of 175, with Rowan at 0 of 25. After easing early Blossom damage, granting solo combat AP on later rounds, improving Rowan and the White Prince and adjusting group health and depth, solo wins reached 44. But 581 of 594 parties reaching the boss won. The final bell and updated threat reading turned 23 wins into losses. Solo heroes finished at 40 wins, including three for Rowan, and six-player parties at 127 of 175. All seven won solo.

The aggressive policy prioritizes damaging cards and Strike. Secondary effects, shopping and fallback actions still work. Defensive play emphasizes Ward, supportive play prioritizes endangered allies and balanced play weighs danger against damage. Random play samples legal combat candidates with a seeded generator. The policies share navigation and pending-choice logic. A first-pass random run needed 3,734 commands, so the limit increased from 3,200 to 6,400 and the style was rerun. Every reported pass finished all 1,050 runs.

The final pass logged 17,545 counters, 28,056 combo events and 989 bell events. Only 105 purchases occurred. Heroes often visited the Library before earning much Essence and seldom backtracked. The average per-run net increases summed to 39.1 Essence against 2.6 of decreases across party members. Only 77 definitions appeared in direct play commands. These bots provide weak evidence on shopping, costly spells, equipment builds and combinations. The automated audit verifies individual card execution. It cannot establish the balance of every combination.

The final bell still leaves 558 victories in 594 boss entries. Most losses happen on the way. Larger parties have an advantage. Some bosses had no entries in this panel, and the easiest and longest castles draw very different opponents. Avoid treating these as human win rates, time in minutes or a ranking of the heroes.

## Verification

| Check | Evidence |
|---|---|
| Production | Next.js production build, lint and TypeScript passed locally. [GitHub Actions on the gameplay commit](https://github.com/holdenbuse/when-the-flowers-fade-bg/actions/runs/50659668861) passed. |
| Automated tests | 154 passed across 34 files. Includes the 750-setting grid, a 1,000-game simulator with deterministic replay and the economy tests. These suites overlap with each other and are separate from the three five-style passes. |
| Browser | All 32 Playwright tests passed in Chromium against a local production build. Covered desktop and phone layouts, tutorial, standard and custom adventures, Training Chamber, Advanced Magic, Endless, purchases, upgrades, the Book, reload and tabletop play. |
| Input and multiplayer | Six isolated Chromium contexts joined one digital game. Twelve deliveries of a move and 20 rapid Defend clicks produced one move and one Ward. All six agreed after a reload. No page or console errors were recorded in this test. Another test held a Signature reply until the player switched to Rowan. |
| PostgreSQL | Applied migrations 2 and 3 to a disposable local PostgreSQL instance. Verified six seats, owner lookup, repeat delivery, reset, one recorded win and awards. No production connection was used. |
| Every hero | Replayed the seven solo scripts below through the running production server from Chromium, retried each terminal command, reloaded the results and opened the Book. SQL showed seven victory records and mastery for seven distinct characters. No console or page errors were recorded in that run. |

All seven used the same Blossom, Foundations, eight-room seed `review-0`. The engine chose the commands and Chromium sent them to the real API. The browser suite above also exercised the controls directly.

| Hero | Accepted commands | Result |
|---|---:|---|
| Orin | 68 | Victory |
| Rowan | 63 | Victory |
| Mira | 79 | Victory |
| Tilly | 65 | Victory |
| White Prince | 51 | Victory |
| Arthur | 71 | Victory |
| Old Stranger | 76 | Victory |

The earlier 1,000-game policy finished with 544 wins and 456 defeats on the merged base. The first 750 matched settings produced 129, 95, 34, 31 and 30 wins by increasing length. The tuned code produced 115, 68, 34, 27 and 23 on that same 750-setting grid. Both grids finished all games. The regression now pins the measured results. The five-style table uses a different sample and routing policy.

### Reproduce

Run the normal checks in the [README](../README.md). To regenerate the final results, use the repository root and Python 3 with its standard library.

```bash
FLOWERS_MATRIX=1 FLOWERS_CATALOG=1 npx vitest run tests/digital/balance.test.ts tests/digital/catalog-audit.test.ts
python3 scripts/balance_report.py
```

The full run writes to `.data/balance`. The report generator rejects missing, duplicate or unfinished runs. The [tuning history](results/tuning.csv) preserves the earlier iterations separately and the generator leaves it intact.

For an optional persistence check, use an empty, disposable local database with the Book and digital adventure migrations installed. The Book migration assumes the Supabase roles `anon` and `authenticated` exist. Set `FLOWERS_TEST_DATABASE_URL` for that database and run `npx tsx scripts/verify-postgres.ts`. It writes throwaway data. No credentials belong in source control.

### Release considerations

Apply [migration 0003](../supabase/migrations/0003_digital_adventures.sql) after the Book migration before starting this branch against PostgreSQL. The new store does not automatically import previous in-memory, file or cache saves. Keeping a single Node process for local play remains supported. The serverless cache fallback cannot guarantee durable saves or cross-instance ordering without a database.

The browser checks used Chromium and simulated network delays on one machine. Human pacing, enjoyment, physical touch devices and internet-scale concurrency remain unverified. This change preserves the music, original artwork, existing progression rewards and narrative. It does not include new recordings or a replacement art set.
