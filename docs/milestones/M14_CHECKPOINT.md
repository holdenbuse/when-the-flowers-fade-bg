# Milestone 14 — Balance report

Status: report passed; no retune; human times unmet

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1. No balance number changed after the measurement.

Scope completed: [BALANCE_REPORT.md](../../BALANCE_REPORT.md) records 1,000 finished games. Difficulty falls from 87.5% wins at 1 to 48% at 5 under the test policy. Solo wins 40 of 187. Twenty-room adventures win 47 of 150. Those are outliers, left in place.

Files changed and why: `BALANCE_REPORT.md` only records. It does not feed back into the reducer.

Source discrepancies and decisions: V1 win counts from the missing diagnostic are not used.

Content coverage: the sample uses the candidate catalog.

Commands executed and exact test counts: the thousand-game test, 141.6 s.

Full game/replay evidence and seeds: in the report.

Human/device testing actually performed: none. Duration is rounds and commands, not minutes.

Performance/hosting observations and limitations: no production deploy from this report.

Open defects: solo and long adventures are harsh for this policy. Whether they are harsh for a person is unknown.

Owner decisions required: approve any retune. None was made.

Acceptance criteria met / unmet: no technical cutoff in the matrix. Measurable table written. Human duration bands unmet. No unapproved rebalance.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
