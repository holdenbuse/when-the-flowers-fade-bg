# Milestone 15 — Multiplayer authority and private views

Status: passed for two local browsers

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: the cookie `wtff_digital` is the controller. The client sends a seat id and the server rejects it unless that seat's controller matches. Hands are included only for the caller's seats. Forecasts are included only after that player's Old Stranger has inspected. A second buy of the same offer fails. Join claims the first open seat. The projection used by the guest omits the host hand. A defend issued through the session store replays to the same hash as `replay()`.

Files changed and why: `digital/server/sessions.ts`, `digital/server/view.ts`, `digital/server/http.ts`, `app/api/digital`.

Source discrepancies and decisions: DEC-20. One browser may own several heroes. There is no AI teammate.

Content coverage: same catalog. Hidden state is not part of the view.

Commands executed and exact test counts: systems test "hides the forecast and the other hand, and rejects a foreign seat." Browser test "a second browser joins an open seat without seeing the host hand."

Full game/replay evidence and seeds: seed `seat` for the defend replay. The browser join uses a random session id.

Human/device testing actually performed: two headless pages, not two physical phones. Not a 6-device session.

Performance/hosting observations and limitations: one Node process. The JSON file can be read by a later process on the same disk. That was not tested as two processes. No production store. No live companion session was read.

Open defects: no simultaneous-click race beyond the single-threaded command order. A true parallel race is not constructed.

Owner decisions required: an isolated hosted preview, if a cross-device smoke is wanted. Not done here.

Acceptance criteria met / unmet: private hand and rejected foreign seat met. Six-device and multi-process production-like store unmet.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
