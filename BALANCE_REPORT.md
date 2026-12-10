# Balance report

This report is the exact-engine policy in `digital/sim/policy.ts`, not a human playtest and not the missing V1 diagnostic. The policy fights the lowest-HP enemy in the room, heals at 8 HP or below, strikes, restores, and walks toward the next goal. It is a test agent. It does not choose like a person, and these win rates are not a claim about how the game feels.

Rules `digital-1`. Catalog `digital-candidate-1`. Command recorded 10 December 2026: `npx vitest run tests/digital/thousand.test.ts`, 141.6 s, 1 passed. No production deploy.

## Sample

1,000 finished games. 0 cutoffs. 0 rules errors. 658 wins (65.8%) and 342 losses. Median 9 rounds and 149 commands. Mean 12 rounds and 223 commands. The longest game was 61 rounds and 1,271 commands.

750 of the games are one seed for every combination of difficulty 1–5, complexity 1–5, duration 4/6/10/15/20, and party size 1–6. The other 250 are extra 4-room, complexity-1 games with party size 1–4. Those extras raise the headline win rate and the 4-room row. The difficulty rows are 200 games each, so they are not tilted by the extras.

One victory and one defeat were replayed through `replay()` and matched `fingerprint()`.

## By difficulty

| Difficulty | Games | Wins |
| ---: | ---: | ---: |
| 1 | 200 | 175 (87.5%) |
| 2 | 200 | 158 (79%) |
| 3 | 200 | 122 (61%) |
| 4 | 200 | 107 (53.5%) |
| 5 | 200 | 96 (48%) |

## By party size

| Party | Games | Wins | Note |
| ---: | ---: | ---: | --- |
| 1 | 187 | 40 (21%) | Includes extra short games. Solo is the weak band for this policy. |
| 2 | 187 | 104 (56%) | Includes extras. |
| 3 | 188 | 141 (75%) | Includes extras. |
| 4 | 188 | 158 (84%) | Includes extras. |
| 5 | 125 | 103 (82%) | Matrix only. |
| 6 | 125 | 112 (90%) | Matrix only. |

## By duration

| Rooms | Games | Wins | Note |
| ---: | ---: | ---: | --- |
| 4 | 400 | 328 (82%) | Includes the 250 extra games. |
| 6 | 150 | 124 (83%) | Matrix only. |
| 10 | 150 | 96 (64%) | Matrix only. |
| 15 | 150 | 63 (42%) | Matrix only. |
| 20 | 150 | 47 (31%) | Matrix only. The policy loses long adventures more often. |

## What was not changed

No HP, reward, price, or enemy number was edited because of this table. Solo and 20-room losses are recorded outliers for a later, approved pass. Human session times do not exist yet, so duration bands are not claimed as minutes.

Smoke seeds on the Hollow King at difficulty 1, complexity 1, 4 rooms: `orin`, `rowan`, and `tilly` win; `mira` loses; `orin` with `mira` wins; `orin` at difficulty 3 loses. Those six are in `tests/digital/sim-smoke.test.ts`.
