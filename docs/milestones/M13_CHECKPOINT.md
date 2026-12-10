# Milestone 13 — Content expansion

Status: passed for executable coverage, blocked on the source CSV

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: 305/305 rows execute. 7/7 passives execute. 50/50 enemies can spawn. 46/46 actions can resolve. 30/30 bosses use phase behavior. Every difficulty, complexity, duration, and party size from 1 to 6 appears in the 750-game matrix once.

Files changed and why: the catalogs and the matrix test. Counts are in [CONTENT_COVERAGE.md](../../CONTENT_COVERAGE.md).

Source discrepancies and decisions: 284 card rows and 44 enemy action lists are candidates or proposed. They are not approved source text.

Content coverage: see the table in CONTENT_COVERAGE. Specified card numerator is 21/305. Executable numerator is 305/305.

Commands executed and exact test counts: `cardCount()` plus the thousand-game matrix.

Full game/replay evidence and seeds: the matrix. Not 100 seeds per cell, and not a named test for all 21 pairs.

Human/device testing actually performed: none.

Performance/hosting observations and limitations: the matrix is one seed per cell plus 250 short extras.

Open defects: source wording for candidates. Unique boss kits. The 100-seed grid.

Owner decisions required: supply the CSV before calling the catalog official.

Acceptance criteria met / unmet: executable coverage met. Source audit unmet. The exception is the owner's instruction to continue.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
