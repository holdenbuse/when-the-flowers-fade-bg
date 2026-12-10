# Milestone 05 — Enemy intentions and executable actions

Status: passed for execution, with numeric fixtures still thin

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: 46 enemy actions have definitions. Difficulty 1 takes the first legal action. Higher difficulties pick with the `ai` stream. The forecast uses its own stream and is adopted next round when the enemy is still there. An illegal resolution fizzles. Room-local heals and buffs stay in the room. A02, A10, X06, X09, and X10 are the explicit global actions. Summons act next round and stop at 4 in a room or 12 alive. No heal of a full-HP enemy.

Files changed and why: `digital/engine/enemy.ts`, `digital/content/enemy-actions.ts`, `tests/digital/systems.test.ts`.

Source discrepancies and decisions: six companion action lists are specified. The other forty are proposed. The engine executes the ids anyway so the loop can run. F-instructions are pay-or-Fading and consent, not "move a physical token."

Content coverage: 46/46 action ids, 50/50 enemy definitions available to the spawner.

Commands executed and exact test counts: S03 refuses an ally in another room and accepts one in the room. Five summon attempts stay at or under 4 in the room. Every action that is legal in a two-hero difficulty-5 fixture resolves without throwing.

Full game/replay evidence and seeds: seed `actions` and seed `local` in the systems test. Smoke games show an intention each enemy phase.

Human/device testing actually performed: the board shows the intention sentence.

Performance/hosting observations and limitations: none.

Open defects: there is no expected-damage table for each of the 46 actions. A special-cased action returns before the generic steps, so it is not applied twice.

Owner decisions required: none until the ability manual replaces a proposed action.

Acceptance criteria met / unmet: no out-of-room ally buff in the S03 test. Unbounded summons refused. Per-action numeric oracles unmet.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
