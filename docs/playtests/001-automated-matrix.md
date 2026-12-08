# Automated playtest 001

Date: 8 December 2026. This pass is an engineering playtest of the digital engine. It is not a table session with the physical cards.

## What ran

`tests/unit/matrix.test.ts` created a full adventure for every combination of:

- 1, 3, and 6 players
- difficulties I–V
- complexities I–V
- durations 4, 6, 10, 15, and 20 rooms

Each run seated unique characters, readied every player, started once, and checked the public snapshot. 375 adventures completed. The same suite also generated 100 seeds for every difficulty and duration and checked that the graphs match a second run.

Separate tests covered negative resources, batches, concurrent Essence edits, command replay, one-time room reveal, cancelled intentions when an enemy reaches 0 HP, one-time treasure claims, undo, display rejection, and the enemy-phase rule that confirmation does not change HP or Ward.

## What was not played

No physical deck was on a table, so pacing, card-combo length, and whether the proposed restore costs feel right are still open. A browser pass checks a 390px phone width, a laptop width, and a 1600px display, including a 44px control and keyboard activation of Create Adventure. A person should still try the same screens on a phone and a television.

## Notes to keep provisional

- Entrance and Library currently count toward the restore goal. Impossibility detection is off.
- AP and Mana refresh replaces the values at the start of later rounds.
- Downed players do not confirm intentions while another player is standing.
- The 44 non-fixture enemy mappings are proposals. The six fixture lists are the specified ones.
- Placeholder room names are not the official physical room cards.

No locked rule was changed to make the matrix pass.
