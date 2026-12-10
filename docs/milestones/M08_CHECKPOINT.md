# Milestone 08 — Library market, evolution, and retirement

Status: passed for buy and retirement

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: each unlocked shared collection offers 3 cards. Each present hero's personal row offers 2. A purchase enters the discard and the offer is replaced from that row's stock. Buying an evolution is rejected; `evolve` replaces the named starter and retires the base. One evolution per Library phase. Retire once per phase for 1 Essence only when at least 8 drawable action cards remain. Two purchases per phase.

Files changed and why: `buy`, `evolve`, and `retire` in `digital/engine/game.ts`. Market test in `tests/digital/systems.test.ts`. The board shows Buy and Evolve during the Library phase.

Source discrepancies and decisions: DEC-13. Prices on candidate cards are candidate prices.

Content coverage: collections unlock with complexity 1–5.

Commands executed and exact test counts: a buy reduces the row by one card, the card is in the discard, and the same offer cannot be bought again. Retiring from an 8-card starter deck is refused.

Full game/replay evidence and seeds: seed `market` and seed `retire`. The policy buys the cheapest affordable card once per Library phase during the 1,000 games.

Human/device testing actually performed: the browser test does not click Buy. The control is on the board.

Performance/hosting observations and limitations: the market shuffle uses `rng.market`.

Open defects: no browser test yet draws a purchased card and plays it. Evolution replacement is implemented and not given its own unit fixture for every zone.

Owner decisions required: none.

Acceptance criteria met / unmet: stock conservation and the retirement floor met. Browser buy-then-play unmet.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
