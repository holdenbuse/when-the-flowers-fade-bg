# Milestone 02 — Exact ability language and card definitions

Status: passed with a source exception

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: `buildCatalog()` returns 305 rows. Twenty-one clauses written in the roadmap are `provenance: "specified"` and use those numbers. The other 284 are `candidate` because the CSV is not in the repo. Holden directed the work to continue with that label.

Files changed and why: `digital/content/cards.ts`, `digital/content/enemy-actions.ts`.

Source discrepancies and decisions: candidate text is written to match the steps. It is not printed card text. Specified ids: ORI-01, ORI-03, ROW-02, MIR-01, MIR-02, MIR-05, TIL-01, TIL-03, WPR-01, WPR-02, WPR-03, WPR-04, WPR-05, ART-02, OLD-04, OLD-17, MIR-09, MIR-23, FOR-13, FOR-14, FOR-15.

Content coverage: 56 starters, 84 personal, 28 evolutions, 125 shared, 12 corruption. Counted by `cardCount()` in the engine test.

Commands executed and exact test counts: the catalog assertion in `tests/digital/engine.test.ts`.

Full game/replay evidence and seeds: not a full adventure. Clause seeds are in the engine test (`orin`, Rowan mana, Prince damage).

Human/device testing actually performed: none.

Performance/hosting observations and limitations: the catalog is a module, not a database import.

Open defects: 284 rows have no source line to diff against.

Owner decisions required: replace candidates when the CSV is added. Do not treat them as official text before that.

Acceptance criteria met / unmet: every source row imported — unmet, the file is absent. Every active row executes and the specified clauses keep their numbers — met. No silent opcode for the steps the engine runs — met for the implemented ops.

Rollback/checkpoint reference: revert `digital/content` to restore an empty workspace.

Next milestone allowed only if exit gate satisfied or owner approves documented exception. The owner directed this exception.
