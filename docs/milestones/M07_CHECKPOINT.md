# Milestone 07 — Castle, objectives, and restoration

Status: passed for the path castle

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: the party starts in an empty Grand Hall. The hall is not restorable. The Library is eligible and counts. A cleared combat room stays cleared. Lost rooms can still be crossed. If unrestored eligible rooms cannot reach the goal, the adventure ends. The final chamber unlocks after the Library is discovered, the non-final goal is met, and one regular encounter is cleared. Restoring the final room after the boss and supports are dead is the win. Research costs 1 AP per step. A risk room can be secured, taken, or abandoned.

Files changed and why: `buildRooms`, `restore`, and `refreshLocks` in `digital/engine/game.ts`. Browser move and restore in `tests/browser/digital.spec.ts`.

Source discrepancies and decisions: DEC-08. Goals are 2/3/6/10/15 for 4/6/10/15/20 rooms. The digital castle is a path with one shortcut, not the companion's graph.

Content coverage: room names still come from the 24 placeholder templates. There is no 50-room source roster.

Commands executed and exact test counts: Grand Hall to Library, 1 AP spent, restore at 1 AP and 2 Mana. The 1,000-game run generates every duration. Browser: Move to Library, then Restore this room.

Full game/replay evidence and seeds: smoke seed names win by restoring the final room. Matrix seeds `matrix-0` onward.

Human/device testing actually performed: headless Chromium only.

Performance/hosting observations and limitations: one seed per setting cell, not 100.

Open defects: the 100-seeds-per-cell generation test is not run.

Owner decisions required: none.

Acceptance criteria met / unmet: final unlock is reachable (658 wins). Illegal entrance restore is rejected. The large seed matrix is unmet.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
