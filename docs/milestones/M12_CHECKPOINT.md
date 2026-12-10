# Milestone 12 — Playable vertical slice

Status: local slice passed; human pilot unmet

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: `/digital` starts an adventure. The board shows the room, resources, hand, intentions, and legal buttons. A solo browser moved from the Grand Hall to the Library, defended, and restored the Library. A second browser joined an open seat, did not see the host's Play buttons, and saw the host's defend after the next refresh. Saves reset with Play again. Tutorial and Practice flags exist on create.

Files changed and why: `app/digital`, `components/digital`, `app/api/digital`, the menu link "Digital game".

Source discrepancies and decisions: the menu keeps the name "Create Adventure" for the companion. The new link is a separate control.

Content coverage: the slice uses the same 305-row catalog as the simulator.

Commands executed and exact test counts: `tests/browser/digital.spec.ts`, 3 tests, inside the 10-test browser run that passed in 42.3 s.

Full game/replay evidence and seeds: the browser games are random UUIDs created by the form. They are not replayed as a full win. Full wins are the simulator seeds.

Human/device testing actually performed: headless Chromium at 1280×800 and 390×844. No person played. No player-feedback notes exist. That blocks a release claim. It does not block the local slice.

Performance/hosting observations and limitations: the board polls every 3 seconds. Commands go to the server, which checks the cookie's seat.

Open defects: the browser suite does not finish a boss. A full win in the browser is unscripted.

Owner decisions required: a human pilot before anyone calls this a release.

Acceptance criteria met / unmet: normal controls can move, act, and join. One browser win and loss per hero unmet. Human feedback unmet.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
