# Milestone 06 — Seven hero passives

Status: passed for the specified combos

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: Mira heals 1 after an ability grants Ward, and does not heal when the grant is 0. The White Prince gains 1 Momentum after a damaging card, separate from printed Momentum. Tilly's familiar gives 1 Ward once when Radiance is applied or consumed. Rowan gains 1 Mana after a real conversion. Orin gains 1 Petal from Growth, and the Petal heal happens only when the player spends it. Arthur records the first category in the order Damage, Ward, Heal, Mark, and Echo the Minute reproduces a small effect. The Old Stranger's inspect reads the forecast and gains 1 Fate even when none is committed. Passives do not chain. Silence blocks them. The first mark event in a round grants 1 party Harmony.

Files changed and why: `afterCard` in `digital/engine/game.ts`. Golden numbers are in `tests/digital/engine.test.ts`.

Source discrepancies and decisions: these passives are the roadmap text, not the companion summaries, which say the innate stays on the physical card.

Content coverage: 7/7 passives implemented. Starter cards are executable.

Commands executed and exact test counts: Orin 2+6, Rowan conversion plus 1 Mana, Prince 12 with Wild Growth and Resonance, Riven Guard 5 then White Cut 4, Tilly's familiar once, Arthur's echo categories.

Full game/replay evidence and seeds: smoke wins for Orin, Rowan, Tilly, and an Orin/Mira pair. Mira solo and difficulty-3 Orin lose. That is the policy, not a broken passive.

Human/device testing actually performed: none.

Performance/hosting observations and limitations: none.

Open defects: the full matrix of negative, cap, silenced, downed, and all 21 pairs is not a separate test per cell. Pairs appear inside the 1,000-game mix, not as named tests.

Owner decisions required: none.

Acceptance criteria met / unmet: golden starter combos met. Every pair as its own test unmet.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
