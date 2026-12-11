# V07 — Cards, the hand, and commands

Status: presentation checkpoint on `cursor/presentation-overhaul-55d9`. Not a deploy.

Playing a card is a command. The animation waits until the server accepts it.

## Features

- Card frames show cost gems, a collection emblem and name, art, a hero crest, Evolved and Reaction ribbons, type, text, keyword chips, and a block reason.
- The hand fans on desktop. Hover lifts a card. Selecting a card that needs a target highlights legal actors; dropping a card on one, or tapping it, sends `play` with that target. A card with no target can be dropped above the hand or confirmed with Play or Enter.
- Keys 1–9 select, arrows move, Enter plays, Escape cancels, E ends the turn, M opens the map, L opens the log.
- Ending the turn with AP left asks once.
- Strike, Defend, Restore, Research, Risk, Rescue, Read forecast, Travel, and Leave Library call the existing command types.
- Spend Petal is a toggle on cards that consume a mark, sent as `spendPetal`. The engine decides whether anyone is healed.
- A refusal plays the error sound and shows the engine's message. Visible costs are only a pre-check.

## Evidence

Evidence used for this pass:

- `npx tsc --noEmit` passed.
- `npx eslint` on `components/game`, `app`, `lib/presentation`, and `digital/server` passed.
- `npx vitest run --exclude tests/digital/thousand.test.ts`: 10 files, 53 tests, passed.
- `npx vitest run tests/digital/thousand.test.ts`: 1 test, passed.
- Headless Chromium playthrough, seed `presentation-demo`, Orin and Tilly, Blossom, Arcane Archives, Skirmish: victory in round 15. The results screen showed 2 of 2 rooms restored, 1 encounter cleared, Fading 3 of 10, Harmony 3, 15m 45s at the table, and 182 actions. Those figures come from the recorded view, not from the screen adding them up.
- The same flow was opened at 1440×900, 1024×768, and 390×844.
- `npx playwright test tests/browser/digital.spec.ts`: 4 tests passed (move and restore, a second browser that cannot see the host hand, a 390-wide phone, and deleting a saved adventure).

## Limits

On a phone the hand is a horizontal snap row, and the drag-to-play ghost is less useful than tap-to-select. Arcane Tax is not in the view, so a card can look affordable and still be refused.

Shared limits, true for every milestone:

- The rules reducer under `digital/engine` is unchanged. The screen sends commands and renders the server view. It does not forecast damage, choose enemy actions, or keep a second copy of the rules.
- Boss pictures in `public/art/bosses` are still the vector placeholders. A missing `public/art/boss-sprites/<id>.webp` shows that framed picture on the stage.
- Nine enemy cut-outs were rejected and are not shipped: N01, N10, S06, S10, R10, F03, F07, F09, F10. Those enemies use their framed illustration.
- Cards share motif art. There is no unique painting per card.
- Music and effects are original Web Audio synthesis in `lib/presentation/audio.ts`. There is no recorded orchestra, and no commercial soundtrack.
- These view fields are still absent, so the screen does not invent them: effective cost after Arcane Tax, purchases remaining, the deck and discard lists, equipped cards for Trigger, whether Orin's Petal heal was already used, Arthur's recorded category, echo, and reaction-used flag, the acting enemy during a reaction window, and another seat's private pending decision. The log is capped at the events the view already returns. Undiscovered room names are in the view; the map hides them.
- Nothing here was deployed.
