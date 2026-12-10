# Milestone 18 — Saves, replay, and operational safety

Status: local save passed; production unmet

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1. No migration was added. `digital/store/runtime` is gitignored.

Scope completed: each command writes `{ options, state, activeMs }` to `digital/store/runtime/<id>.json`. A later read in the same process, or a fresh process that can see that file, reloads it. Reset rebuilds from the stored options. Replay of a recorded script matches the fingerprint. The digital store is a different global (`__wtffDigital`) from the companion store. The cookie is `wtff_digital`.

Files changed and why: `digital/server/sessions.ts`, `.gitignore`.

Source discrepancies and decisions: DEC-17. Old saves keep this schema. There is no second schema to migrate.

Content coverage: the save is the whole rules state, including hands. It is not a public snapshot.

Commands executed and exact test counts: the session defend replay in `tests/digital/systems.test.ts`. The file write happens on that command. Two-process reload was not run.

Full game/replay evidence and seeds: seed `seat`.

Human/device testing actually performed: none.

Performance/hosting observations and limitations: 1,000 games completed in 141.6 s in one process. No hosted load test. No production deploy. Companion production settings were not changed.

Open defects: a crash between memory update and disk write can drop the last command. Two servers do not share memory unless they share the directory, and that sharing was not tested.

Owner decisions required: an explicit yes before any production deploy.

Acceptance criteria met / unmet: local save, reset, and replay met. Cross-instance and production approval unmet.

Rollback/checkpoint reference: delete `digital/store/runtime` to drop digital saves. The companion database is untouched.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
