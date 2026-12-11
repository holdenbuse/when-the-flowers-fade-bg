# V05 — Castle map

Status: presentation checkpoint on `cursor/presentation-overhaul-55d9`. Not a deploy.

The map shows discovered rooms and the doors touching them.

## Features

- Fogged rooms are labeled Unexplored, or A sealed door for the final chamber. Their names, kind, family, and cleared state are not painted on.
- Edges are the engine's links. Fogged links are dashed.
- Restored, lost, foes, boss, and research progress are flags. Party portraits sit on the room they occupy.
- Zoom buttons and the wheel scale the canvas. A newly discovered room plays a short discovery animation once per device.
- Travel still costs 1 AP on your turn. A sealed final chamber explains the restore goal instead of moving.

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

The view still contains undiscovered names. The map component is what hides them. A modified client could read the JSON. That is an engine-view limit, recorded rather than patched here.

Shared limits, true for every milestone:

- The rules reducer under `digital/engine` is unchanged. The screen sends commands and renders the server view. It does not forecast damage, choose enemy actions, or keep a second copy of the rules.
- Boss pictures in `public/art/bosses` are still the vector placeholders. A missing `public/art/boss-sprites/<id>.webp` shows that framed picture on the stage.
- Nine enemy cut-outs were rejected and are not shipped: N01, N10, S06, S10, R10, F03, F07, F09, F10. Those enemies use their framed illustration.
- Cards share motif art. There is no unique painting per card.
- Music and effects are original Web Audio synthesis in `lib/presentation/audio.ts`. There is no recorded orchestra, and no commercial soundtrack.
- These view fields are still absent, so the screen does not invent them: effective cost after Arcane Tax, purchases remaining, the deck and discard lists, equipped cards for Trigger, whether Orin's Petal heal was already used, Arthur's recorded category, echo, and reaction-used flag, the acting enemy during a reaction window, and another seat's private pending decision. The log is capped at the events the view already returns. Undiscovered room names are in the view; the map hides them.
- Nothing here was deployed.
