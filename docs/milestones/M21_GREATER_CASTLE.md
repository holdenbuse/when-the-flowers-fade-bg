# M21 — Greater Castle

Status: map checkpoint on `cursor/final-release-908e`. Not a deploy. Schema, rules version, and catalog version stay at the PR #19 values. An in-progress save keeps the rooms and restore goal it already stored. New adventures use the doubled castle.

## What changed

A length of 4, 6, 10, 15, or 20 still selects that tier. The generated castle has `castleRooms(tier) = tier × 2`: 8, 12, 20, 30, or 40 rooms.

The spine connects every room, so the graph is reachable before any chord is rolled. The hall also opens onto the first fight. The Library connects to the sanctuary, the treasury, and that fight, so the first choice is a fight, a recovery room, or a treasury rather than a single corridor. Seeded chords may add a skip on odd rooms. The same seed and settings rebuild the same links. Fights are not every room. A treasury is present on every length, including a skirmish. An elite and a discovery appear from Expedition upward.

Restore goals doubled with the castle: 2, 4, 8, 14, and 20. Eligible rooms still outnumber the goal. Fading still ends a tier of 4 or 6 at 10. A tier of 10 loses at 12, 15 at 18, and 20 at 24 (`max(10, ceil(generated rooms × 0.6))`). Essence on a kill stays 1. The boss gate is unchanged: find the Library, meet the restore goal, and clear an encounter.

The map can be dragged on the empty castle, and a drag does not start on a room or a button. Zoom was already there. Reduced motion turns the zoom transition off. Changing a setup step scrolls that screen back to the top, so a long party list does not leave the length choices above the window.

## Checks

- `tests/digital/greater-castle.test.ts`: 1,000 seeds at each of the five lengths. Every castle had the doubled count, the new goal, a branch from the hall, a Library, a sanctuary, a treasury, and a final chamber, more eligible rooms than the goal, fewer fights than the non-hub rooms, and full reachability. Seed 0 of each length rebuilt the same links.
- `tests/digital/thousand.test.ts`: 1,000 finished engine adventures, command budget raised to `max(3200, generated rooms × party × 40)` so the extra rooms are not scored as cutoffs. 516 victories, 484 defeats, 0 cutoffs, 0 errors. Average 21.18 rounds and 298.9 commands. This is scripted policy speed, not human playtime.

Wins by length tier in that run:

| Tier | Generated rooms | Games | Wins |
| --- | --- | --- | --- |
| 4 | 8 | 400 | 353 |
| 6 | 12 | 150 | 95 |
| 10 | 20 | 150 | 32 |
| 15 | 30 | 150 | 26 |
| 20 | 40 | 150 | 10 |

The long tiers are rarely won by this policy. The restore fraction is about the same as before, and Fading's ceiling grew slower than the room count. That is a balance risk for the later pass, not a retune made without a matched before-and-after on the same policy.

The economy comparison (1,000 games each of A, B, and C, plus 200 of each policy, duration tier 6) printed 0 errors and 0 cutoffs, with both wins and losses, then hit the old 300s harness limit before its expects returned. The timeout is now 600s. Those printed totals are not a second completed assertion run.

## Browser

Chromium, against the local dev server, through `/digital`:

- Desktop 1280×800: the length step shows 8, 12, 20, 30, and 40 castle rooms with restore goals 2, 4, 8, 14, and 20. Epic's overview says 40 rooms, restore 20, and Fading at 24. Practice entered a game. After the story intro, dragging the empty map moved it from scroll 0 to 140px. The visible map showed the Grand Hall, one unexplored room, and the sealed final chamber at 0/20.
- Tablet 768×1024: the same drag moved the map from 0 to 160px.
- iPhone 390×844: the length step's text includes both 8 and 40 castle rooms, and the page is not wider than the screen. The first measurement found Skirmish above the window because the previous step had left the body scrolled. After the step resets that scroll, Skirmish starts at 171px and Expedition and Adventure are also on screen. Scrolling the body brings Epic fully into view.

Stories, boss influence, Training, Custom Adventures, Endless, Advanced Magic, and the full visual walk are not in this commit. Keyboard travel on the map was not checked. This was one scripted browser, not a play session.
