# M23 — Boss influence prototype

Experimental, and off in public play. `createDigital` never sets `bossInfluence`. Setup has no control, and the projected view has no field for it. A normal adventure does not log an influence line.

When a caller passes `bossInfluence: true`, six existing bosses each add one effect as the final chamber is revealed. The log states the effect. A second application does nothing. No new boss is added, and room links are not changed.

| Boss | Effect |
| --- | --- |
| Thorn Matriarch | 2 more Ward on herself |
| Green Eclipse | Each called ally's next damaging action gains 1 damage |
| Memory Crown | Its own next damaging action gains 1 damage |
| Execution Bell | 1 damage to the lowest life in the room |
| Color Eater | 1 Mana from each standing hero, and 1 mark eaten first when a mark is present |
| Unwritten Queen | 1 damage on her next damaging action, and 1 Mana from each standing hero |

Other bosses, including the Hollow King, are unchanged even when the flag is on.

## Checks

`tests/digital/influence.test.ts` covers the quiet default, the six effects, the Hollow King staying plain, a one-time mark eat, and matched seeds.

Four open seeds at tier 4, scripted policy, flag off against flag on:

| Seed | Boss | Off | On |
| --- | --- | --- | --- |
| match-a | Pale Threshold | victory in 11 rounds | victory in 11 rounds |
| match-b | Orchard Mourner | defeat in 4 rounds | defeat in 4 rounds |
| match-c | Orchard Mourner | defeat in 4 rounds | defeat in 4 rounds |
| match-d | Pale Threshold | defeat in 5 rounds | defeat in 5 rounds |

None of those four drew one of the six, and the rounds matched.

The same policy with each of the six pinned, one seed each, also matched, because those runs ended in defeat at 4, 5, or 6 rounds, before the final chamber could show the effect:

| Boss | Rounds, off and on |
| --- | --- |
| Thorn Matriarch | 5 |
| Green Eclipse | 6 |
| Memory Crown | 6 |
| Execution Bell | 6 |
| Color Eater | 4 |
| Unwritten Queen | 6 |

The entry tests are what show the effect. This scripted sample does not measure whether the influence changes a won adventure. It is policy speed, not human playtime. The 40-room win rate from M21 and M22 is still an open balance flag.

## Not in this commit

No public toggle. Training, Custom Adventures, Endless, Advanced Magic, and the visual walk are still ahead. The influence panel was not opened in a browser, because public setup cannot turn it on.
