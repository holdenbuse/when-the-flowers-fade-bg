# Development update

8 December 2026. The companion now keeps bookkeeping small and the boss pool larger.

## What changed

Every character mat uses the same five resources: HP, Ward, AP, Mana, and Essence. Each one has a minus button, the current number, and a plus button. HP also shows its maximum. One press changes the number by one. Petals, State, Crystals, Momentum, Echo, Fate, Familiar stance, and Memory are gone. There is no numeric entry, no +5 control, and no notes field. The mat still shows the character name, portrait, location, round, phase, ready state, and connection.

Enemy cards use the same plus and minus controls for HP, Ward, and Marks. Marks stay because the existing action text tells the table to add or remove them. Growth, Resonance, and Radiance are no longer controls. The card shows the name, picture, current intention, boss phase, and the phase’s passive sentence. Confirming an intention still does not apply the effect.

Artwork is addressed by filename:

- `public/art/characters/<id>.webp`
- `public/art/enemies/<id>.webp`
- `public/art/bosses/<id>.webp`

Replace the file and leave the code alone. If a webp is missing, the app uses the older svg, then a plain silhouette. The current webp files are stand-ins made from those drawings, not final illustrations. `ARTWORK_GUIDE.md` lists every character, enemy, boss, room, scene, and treasure filename.

The boss catalog now has 30 bosses, six in each family, including the Hollow King. Volume I still uses the Hollow King. A random adventure draws one boss from the bosses whose difficulty, complexity, and duration gates match the table, stores that id, and does not draw again on refresh. Some bosses bring up to two existing enemies with them. A boss may also leave one treasure instruction of a tier the adventure’s complexity already allows. New boss numbers, supports, and action lists are provisional. Phase changes still only update the label and the passive sentence.

Entering a revealed boss shows the name, description, artwork, HP, Ward, and phase, then returns to the normal combat screen. There is no player-facing bestiary, so action pools stay off the table. `ENEMY_MANUAL.md` is the developer reference and matches the catalogs the app loads.

## Tests

| Check | Result |
| --- | --- |
| Typecheck | Passed |
| ESLint | Passed |
| Vitest | 5 files, 19 tests passed |
| Playwright | 5 tests passed: solo phone, one joining player, three players plus a display, six players plus a display, phone menu |
| Production build | Passed |

The new unit coverage checks 30 unique bosses, legal action ids, legal support ids, the same random draw from the same seed, Volume I locking to the Hollow King, and a later command leaving that boss id in place. The public snapshot still omits hidden planner fields.

A browser session did not walk a boss introduction, a treasure claim, or a full results screen. Postgres and Supabase Realtime were not running.

## Provisional decisions

Recorded in `docs/decisions/0001-open-questions.md` and `ENEMY_MANUAL.md`. Not approved by play:

- The 29 new bosses, their HP, Ward, supports, treasure tiers, and action lists.
- Eligibility: higher-difficulty bosses ask for more complexity and a longer castle. Volume I ignores that pool.
- Boss treasure uses the first catalog reward of the allowed tier.
- Marks remain the only extra enemy counter.

## Artwork still required

Final character, enemy, boss, room, scene, and treasure paintings. The filenames and sizes are in `ARTWORK_GUIDE.md`. Dropping in a webp does not need a code change.
