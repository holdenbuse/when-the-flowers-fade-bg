# M20 — Harmony credits Essence

Status: rules checkpoint on `cursor/final-release-908e`. Not a deploy. Schema, rules version, and catalog version stay at the PR #19 values, so an in-progress save still loads.

## Formula

`credited = min(spent × ESSENCE_PER_HARMONY, Essence cap − Essence held)`

`ESSENCE_PER_HARMONY` is 1. `spent` is the Harmony a resolved action actually removed: the Belongings costs 2, 3, 5, and 6, or the `n` on a `spend-harmony` step after its follow-up steps succeed. The acting hero is the only recipient. `gainEssence` applies the cap, and the reward log states the amount that fit, including `0 of N` when nothing fits.

These do not credit Essence:

- Gaining Harmony, including the once-a-round mark rule and a card whose text only adds Harmony.
- A command that throws: not enough Harmony, no encounter, or a card whose spend fails. `applyCommand` discards that attempt, so a paid cost is refunded with it.
- The same command id sent again. The saved `applied` map makes the retry a replay, including after the adventure JSON is reloaded.

Harmony still drops to 0 when the encounter ends, so a spent pool cannot be spent again after the clear.

## Purchase comparison

Foundations cards cost 2 or 3 Essence. A visit allows 2 purchases. Twelve matched seeds entered the same minor fight, and one side spent 2 Harmony before both sides cleared the room and shopped the cheapest shared card they could afford.

On every seed the spender held exactly 2 more Essence than the quiet hero before shopping, bought at most 2 cards, and bought at most 1 more card than the quiet hero. At least one seed bought that extra card. A full bank of 6 Essence would still stop at 2 purchases, so the 1:1 rate is unchanged.

The deck does not change until a reviewed purchase, evolution, or retirement is confirmed. A buy enters the discard. An evolution replaces the owned card and enters the discard. Equipment replacement names the worn item. None of these run by themselves.

## Checks

- `npx tsc --noEmit` passed.
- `npx eslint` on the touched engine, view, manual, and battle files passed.
- `npx vitest run tests/digital/harmony-essence.test.ts tests/digital/castle-update.test.ts tests/digital/systems.test.ts tests/digital/engine.test.ts`: 4 files, 50 tests, passed.

Greater Castle, stories, boss influence, Training, Custom, Endless, and Advanced Magic are not in this commit.
