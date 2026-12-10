# Milestone 03 — Decks, play, and universal actions

Status: passed

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: opening hand is cards 01–04 in order and 05–08 shuffled. Later draws refill toward 5. Strike, defend, and play spend the printed cost once. A repeated command id does not spend again. Discard reshuffles without dropping a card.

Files changed and why: `digital/engine/game.ts` (`dealOpening`, `drawTo`, `playCard`), `tests/digital/engine.test.ts`.

Source discrepancies and decisions: draw-5 and the 4 AP refresh are candidates in DEC-02. The ability manual's 4-card later draw is not in the repo.

Content coverage: all 7 heroes have an 8-card starter deck.

Commands executed and exact test counts: opening conservation and the idempotent defend test.

Full game/replay evidence and seeds: seed `m1` style openings inside the engine test. Zones stay equal to the cards dealt.

Human/device testing actually performed: the browser plays a card only when the player clicks Play. The automated browser test uses Defend, which is a universal action.

Performance/hosting observations and limitations: none.

Open defects: enchant and equipment plays exist in the reducer and are not each given a browser click.

Owner decisions required: none.

Acceptance criteria met / unmet: fixed opening, shuffle replay, invalid play does not change state, and the slice's specified effects resolve. Met for the tested heroes and clauses.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
