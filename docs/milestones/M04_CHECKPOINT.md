# Milestone 04 — Combat, statuses, reactions, and the six phases

Status: passed for the tested timings

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: phases run preparation, intention, action, library when it is discovered, enemy, cleanup. Ward absorbs before HP and expires at cleanup unless preserved. Marks clear at cleanup. A reaction window opens before a damaging enemy action and Pass or Catch the Blow resolves the action once. Round income is once, after round 1. Penalties apply on the refresh after they are stored.

Files changed and why: `digital/engine/game.ts`, `digital/engine/ops.ts`.

Source discrepancies and decisions: player Ward cap 6, enemy 8, boss 10. Essence +3 when duration is 4, otherwise +2, cap 15. Restore is 1 AP and 2 Mana, not the companion's 3 Mana.

Content coverage: status ops used by the specified cards and the enemy action runner.

Commands executed and exact test counts: five-round fixture, Ward absorption, and a cancelled dead enemy in `tests/digital/engine.test.ts`. Reaction pass is covered by the simulator, which passes reactions.

Full game/replay evidence and seeds: the five-round fixture and the smoke adventures, which cross every phase.

Human/device testing actually performed: none.

Performance/hosting observations and limitations: cleanup discards the hand. The log keeps the last 80 events.

Open defects: not every status duration has its own named fixture. Simultaneous down of a whole party is implemented in `finishIfWiped` and covered by smoke losses ("Everyone is down"), not by a dedicated unit title.

Owner decisions required: none.

Acceptance criteria met / unmet: mandatory phases are not skipped in the smoke and thousand-game runs. A full timing catalog for every status is unmet as a separate fixture list.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
