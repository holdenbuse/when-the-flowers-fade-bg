# Milestone 16 — Functional play interface

Status: passed for the tested controls

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: the board uses the existing `Panel`, `btn`, `btn secondary`, and `gate-layout` classes. It does not add a new visual system. Buttons are native controls, so a keyboard can focus them. Enter on Move to Library changes the room. At 390×844 the document does not scroll sideways. A refused command shows the server message in an alert. There is no manual HP control and no "move a token" instruction.

Files changed and why: `components/digital/board.tsx`, `components/digital/setup.tsx`. The frame corners sit inside `gate-layout`, which is why the phone width fits.

Source discrepancies and decisions: graphics stay with the other effort. This milestone only wires actions.

Content coverage: the hand shows cost and text from the catalog.

Commands executed and exact test counts: the phone test in `tests/browser/digital.spec.ts`.

Full game/replay evidence and seeds: the same browser session as Milestone 12.

Human/device testing actually performed: headless viewports only. No usability session with a person.

Performance/hosting observations and limitations: polling is 3 seconds. A command updates the view immediately for the actor.

Open defects: not every button has a keyboard-only test. Disabled reasons are the server's error text after a click, not a preview on the button.

Owner decisions required: none for layout. A visual pass is a different task.

Acceptance criteria met / unmet: mouse and one keyboard action met. Touch on a real phone unmet. No broken manual counters.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
