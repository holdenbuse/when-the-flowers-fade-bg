# Milestone 10 — Bosses, rewards, victory, and defeat

Status: passed

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: a boss is drawn from the pool whose difficulty and duration allow it, including the Hollow King at every legal setting. The digital draw does not inherit the companion's complexity entanglement, so a hard boss can appear at low complexity. Crossing several phase lines enters each skipped phase once. Healing does not re-fire those entries. Hollow King: the first damaging hit each round grants 2 Ward, the middle band sets next Mana penalty to 1, and the low band silences passives while it lasts. Other bosses grant 1 Ward to allies in the room, then +2 on the next damaging action, then Fading +1. Victory is restoring the final room after the boss and supports are dead. Defeat is everyone down, Fading 10, an impossible restore goal, or surrender. There is no manual victory command on this path.

Files changed and why: `syncBossPhase` and `hurtEnemy` in `digital/engine/ops.ts`. Phase test in `tests/digital/systems.test.ts`.

Source discrepancies and decisions: DEC-09. Flavor sentences on provisional bosses stay display text. The executable rule is `phaseRule`.

Content coverage: 30/30 bosses can be drawn. One shared three-band rule, with Hollow King special-cased.

Commands executed and exact test counts: a 12 HP Hollow King takes 9 damage, enters high, mid, and low once, and a heal does not add a second Mana penalty.

Full game/replay evidence and seeds: smoke adventures end on "The final room is restored." or "Everyone is down." 658 of 1,000 matrix games win the same way. Seed `boss` is the phase fixture.

Human/device testing actually performed: none.

Performance/hosting observations and limitations: support enemies spawn with the boss and must die before the final restore counts.

Open defects: the other 29 bosses share one entry rule rather than unique kits. Rewards at complexity 3+ grant 2 Essence, or 3 at complexity 5, once per room.

Owner decisions required: unique kits for provisional bosses when their source text exists.

Acceptance criteria met / unmet: a full adventure can win and lose without a debug HP edit. Phase skip and heal-back met for the Hollow King. Unique kits for all 30 unmet.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
