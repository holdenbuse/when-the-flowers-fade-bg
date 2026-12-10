# Milestone 09 — Equipment, corruption, and Fading

Status: passed for corruption and Fading thresholds

Base / head commit: parent `85f9bf09069832ba5d2750da90c744e373f17bb1`. Head is the commit that contains this file.

Rules / catalog / generator / schema versions: `digital-1` / `digital-candidate-1` / schema 1.

Scope completed: two equipment slots, and a third equip replaces the oldest into the discard. Two enchantments, one per host card, add 1 damage when that card is played. Corruption clogs the hand, applies its on-draw penalty, cannot be played, and cleanse spends 2 Essence to return the definition to the reserve. Fading starts at 0 and defeats the party at 10. Complexity 4 or higher draws corruption the first time Fading crosses 2 and the first time it crosses 4. Later crossings of the same number do not draw again. FOR-13, FOR-14, and FOR-15 consume any one mark and then reduce Fading; with no mark they use the fallback and Fading stays.

Files changed and why: `applyCorruption` in `digital/engine/ops.ts`, cleanse and forbidden resolution in `digital/engine/game.ts`.

Source discrepancies and decisions: DEC-11 and DEC-14. Corruption rows are candidates. Their on-draw text is what the engine applies.

Content coverage: COR-01 through COR-12.

Commands executed and exact test counts: Fading 1 to 2 draws a corruption card, play is refused, cleanse returns the id to the reserve. Seed `corrupt`, complexity 4.

Full game/replay evidence and seeds: complexity 4 and 5 games in the thousand-game matrix can cross the thresholds. They are not separated in the balance table.

Human/device testing actually performed: none.

Performance/hosting observations and limitations: cleanse deletes the instance and pushes the definition id back. It does not duplicate the row.

Open defects: equipment and enchant do not have a dedicated success/failure test beyond the reducer. Consent races are single-threaded.

Owner decisions required: none.

Acceptance criteria met / unmet: 12 corruption definitions execute their on-draw line. Fading 10 is a defeat. Equipment edge tests are unmet as named cases.

Rollback/checkpoint reference: parent commit above.

Next milestone allowed only if exit gate satisfied or owner approves documented exception.
