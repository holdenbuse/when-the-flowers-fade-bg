# Milestone 11 — Exact-engine simulator

Status: passed

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: `runSeed` calls `createGame` and `applyCommand` on the same reducer the browser uses. It records every command. A cutoff is a test error. `npm run simulate` runs the thousand-game file.

Files changed and why: `digital/sim/policy.ts`, `tests/digital/thousand.test.ts`, `tests/digital/sim-smoke.test.ts`, the `simulate` script in `package.json`.

Source discrepancies and decisions: the policy is not a user-facing teammate. DEC-20 forbids a mandatory AI teammate.

Content coverage: the matrix uses the full candidate catalog, whatever the market deals.

Commands executed and exact test counts: 1,000 games, 0 cutoffs, 658 wins, 342 losses, 141.6 s. One win and one loss matched `fingerprint` through `replay`.

Full game/replay evidence and seeds: `matrix-*` and `extra-*`. Details are in [BALANCE_REPORT.md](../../BALANCE_REPORT.md).

Human/device testing actually performed: none. These numbers are not human results.

Performance/hosting observations and limitations: about 140 ms per game on this machine at the mix above. The longest script was 1,271 commands.

Open defects: none in this run.

Owner decisions required: none.

Acceptance criteria met / unmet: met for the 1,000-game gate and the replay sample. The browser adapter hash is checked in the systems test, where a defend from the session store matches `replay`.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
