# Milestone 17 — Tutorial, practice, and codex

Status: local tools passed; human observation unmet

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: the setup page can begin a normal game, a tutorial, or a practice run. The tutorial tells the player to move, strike, and restore, and the first empty combat room spawns a weakened N01. Practice can be reset with Play again, which rebuilds the same options. The codex at `/digital/codex` lists the 21 specified clauses and says the other rows are candidates. A player can start a normal game without finishing a tutorial.

Files changed and why: `components/digital/setup.tsx`, `app/digital/codex/page.tsx`, the tutorial branch in `spawnRoom`.

Source discrepancies and decisions: the codex does not invent printed text for candidate cards. It points at the executable text.

Content coverage: specified clauses only, by id.

Commands executed and exact test counts: the tutorial flag is part of `createGame` and was not given its own browser script. The normal Begin path is the browser test.

Full game/replay evidence and seeds: none unique to the tutorial.

Human/device testing actually performed: no pilot. No observation notes. That blocks a training-release claim.

Performance/hosting observations and limitations: none.

Open defects: the tutorial browser path is unscripted. Practice reset is implemented and untested in the browser.

Owner decisions required: a short human pass before calling onboarding done.

Acceptance criteria met / unmet: skip-to-play and a codex for active specified rules met. Human observation unmet.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
