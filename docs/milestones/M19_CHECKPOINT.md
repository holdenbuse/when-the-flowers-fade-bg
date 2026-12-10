# Milestone 19 — Release checkpoint

Status: historical. Pull request 13 merged to `main` at `89da0930b373a5d0341a0242f89e9347e30e5d14` and was deployed. This file records the checkpoint as written. It is not permission to change that deployment.

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file, on `cursor/digital-m00-audit-08d7`, pull request 13.

Rules / catalog / generator / schema versions: rules `digital-1`, catalog `digital-candidate-1`, schema 1. Companion content version 2 is unchanged. No new migration.

Scope completed: milestones 01–18 are on this branch. The companion at `archive/physical-companion-2026-12-10` is unchanged. This checkpoint is the release checklist, not a deploy.

Files changed and why: the digital engine, the `/digital` board, the tests, and these checkpoints. The companion menu gained one link, "Digital game". "Create Adventure" is unchanged.

Source discrepancies and decisions: 21 card clauses match the roadmap. 284 rows are candidates because the CSV and the ability manual are not in the repo. Holden directed the branch to continue with that label. See [DECISIONS.md](../../DECISIONS.md).

Content coverage: 305/305 executable, 21/305 specified. 50/50 enemies, 46/46 actions executed when legal, 30/30 bosses with a phase rule. Details in [CONTENT_COVERAGE.md](../../CONTENT_COVERAGE.md).

Commands executed and exact test counts:

- `npx vitest run --exclude tests/digital/thousand.test.ts`: 10 files, 49 tests, passed.
- `npx vitest run tests/digital/thousand.test.ts`: 1 test, passed in 141.6 s.
- `npx tsc --noEmit`: passed.
- `npx eslint .`: passed.
- `npm run test:browser`: 10 tests, passed in 42.3 s.

Full game/replay evidence and seeds: [BALANCE_REPORT.md](../../BALANCE_REPORT.md). 658 wins, 342 losses, 0 cutoffs. One win and one loss replayed to the same hash.

Human/device testing actually performed: headless Chromium only. No human playtest. No physical phone.

Performance/hosting observations and limitations: one process, about 140 ms per simulated game. Digital saves are local JSON. Nothing was deployed. Production environment variables and billing were not changed. No live companion session was read or written.

Open defects:

- Candidate card text is not source text.
- Solo and 20-room win rates are low for the test policy and were not retuned.
- Enemy actions lack a numeric oracle per id.
- The passive pair matrix is not exhaustive.
- Tutorial, practice reset, and a full browser victory are unscripted.
- Two-process save failover is untested.

Owner decisions required: the deploy of pull request 13 already happened. Further production changes still need a separate yes. Supply the card CSV before calling the catalog official. A human pilot is required before a release claim.

Acceptance criteria met / unmet: the checklist, the test report, the balance table, the known limits, and a playable local candidate are met. Approval to deploy is unmet on purpose.

Rollback/checkpoint reference: pull request 13 is merged. The archive tag still points at `076bf2686c49bfd9968c7827b1baa6f0a8896995`. Deleting `digital/store/runtime` drops local digital saves only.

Next milestone allowed only if exit gate satisfied or owner approves documented exception. There is no Milestone 20 in the roadmap. The next action is Holden's review.
