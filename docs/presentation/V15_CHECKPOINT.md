# V15–V27 — A world worth saving

Status: presentation checkpoint on `cursor/world-worth-saving-de17`. Not a deploy.

The screen now wears the cosmetics a profile has earned, and it presents travel, treasure, Harmony, and Essence with the commands the rules already accept. The rules reducer is unchanged.

## V15 — Castle map

A chosen room shows its painting when the view says it is discovered or previewable, its kind, reward hint, whether it is restored, lost, or occupied, and any unclaimed treasures. A connected room still costs 1 AP. Travel to the Grand Hall or a discovered Library asks first and shows `actionAp`, the economy's full-turn cost. The confirm sends `{ type: "travel", roomId }`. Party tokens use the equipped outfit portrait when the session attached one.

## V16 — Treasure

Opening the chest shows the room's unclaimed treasures immediately: container by the finest rarity, the painting, the name, the exact text, and who receives it. Claim sends `{ type: "claim", optionId }` and closes only when the server accepts it. The rare flourish plays from the confirmed treasure event, not from opening the panel. The Book records `discoveredAt` and says the effect lasted for that adventure only. Undiscovered treasures stay silhouettes. Usage counts are not in the view, so none are shown.

## V17 — Combat presentation

Heroes stand in side view. An equipped outfit replaces the sprite and portrait. Up to two worn items show as glyphs with their real names. Tilly's chosen familiar follows her when Best Friends Forever is owned. If two or more living enemies list the same `intentionTargets` entry, the stage says those intentions stack.

## V18 — Belongings

Harmony is a petal crest, current of `harmonyMax`. Spending offers the four real costs: 2 ward, 3 heal and draw, 5 damage, 6 damage and ward. Damage options need an enemy in the room. Equipment can be used, unequipped once the room is clear, or replaced when a third item is selected. Essence can be given as 1 or as much as the ally can hold, up to `essenceCap`. Living Wreath still resolves on its own.

## V19 — Library and cards

Market rows and the Library shelf use the collection banner. Card pictures are shared by mechanical identity: corruption, equipment, enchant, legendary, forbidden, reaction, conversion, harmony, then the hero's signature, then the existing mark and damage motifs. That is the illustration pipeline. It is not one painting per card.

## V20 — Book of Memories

Outfits and the petal cursor equip through the same profile patch as titles and card backs. When Best Friends Forever is owned, the five familiar paintings can be summoned. The emblem itself stays a record, not a worn slot. Cosmetics still marked awaiting-art cannot be equipped. That includes victory poses, animated portraits, animated environments, musical motifs, most effects, and the level 1000 ensemble.

## V21 — Lobby and privacy

A member who shares account level shows their title and badges. Outfit portraits are the character's clothes, not the private profile portrait. A seat that hides the portrait still shows the default hero face.

## V22 — Story, menu, results

The menu uses `public/art/scenes/menu.webp`. Narration steps cycle the protect, fading, and enter plates. Victory uses the victory plate. Defeat uses the fading plate. Results stats are still the recorded view only. Result sprites wear the equipped outfit.

## V23 — Sound

Travel, treasure, and a rarer treasure flourish are original Web Audio synthesis, with the rest of the score. There is no recorded orchestra.

## V24 — What stays out

No mastery XP, dates, or usage statistics were invented. No cosmetic changes HP, damage, cost, or draw. `digital/engine` does not import memories. A level 1 start and a high-level start keep the same combat numbers.

## Evidence

- `npx tsc --noEmit` passed.
- `npx eslint` on `components/game`, `app`, `lib/presentation`, `lib/memories`, and `digital/server` passed.
- `npx vitest run --exclude tests/digital/thousand.test.ts`: 14 files, 81 tests, passed. `tests/unit/memories.test.ts` was run again after the unfinished-art assertion changed, and its 9 tests passed.
- `npx playwright test tests/browser/digital.spec.ts`: a solo adventure moves to the Library and restores it, a phone-width board does not overflow, and a saved adventure can be deleted. A second browser joins the lobby, readies Rowan, and starts. The guest does not see the host's Wild Growth.
- The menu, the opening plate, Belongings, and the castle map were opened in Chromium at 1440×900. The map preview names the Grand Hall, its kind, and that you are here. Belongings lists the four Harmony spends and an empty equipment slot.

## Limits

- Phone and tablet layouts were not re-measured on a device. The new panels use the same overlay pattern as the map.
- Royal vault and garden shrine containers exist as files and are not tied to a rarity. The five rarity containers are the ones the chest uses.
- Nine enemy cut-outs are still rejected: N01, N10, S06, S10, R10, F03, F07, F09, F10.
- Cards share motif art. Music is synthesized.
- These view fields are still absent, so the screen does not invent them: effective cost after Arcane Tax, purchases remaining, the deck and discard lists, equipped cards for Trigger beyond the equipped list, whether Orin's Petal heal was already used, Arthur's recorded internals, the acting enemy during a reaction window, and another seat's private pending decision.
- Nothing here was deployed.
