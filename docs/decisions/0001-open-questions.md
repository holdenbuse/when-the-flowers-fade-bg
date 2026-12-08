# Open and proposed decisions

Locked rules are not listed here as choices. They stay as written in the development manual: no card database, no stored Fading value, no automatic effect resolution, and public intentions only.

Every number in `content/config/defaults.ts` is a proposed default copied onto a session at start. Changing the file does not change a game in progress. Do not treat a proposed value as approved balance.

| Topic | Status | Current default |
| --- | --- | --- |
| Entrance and Library count toward the restore goal | OPEN | Both count. Impossibility detection stays off. |
| Restoration cost and enemy gate | PROPOSED | 1 AP and 3 Mana, associated enemies defeated, with an override. |
| Lost-room rule | PROPOSED | A restored room can be marked lost after confirmation. It stays traversable. Enemies remain. Entrance, Library, and boss rooms have no special protection. |
| Starting stats and refresh | PROPOSED | 12 HP, 0 Ward, 4 AP, 2 Mana, 2 Essence. Later rounds set AP and Mana to those values and add Essence. Shortest duration adds 3 Essence, others add 2. Round 1 does not grant Essence twice. |
| Draw instructions | PROPOSED | 4 cards on round 1, 5 later. The app does not track the cards. |
| Fading cadence, reduction, and limit of 10 | OPEN | Physical only. The app stores no value. |
| Character innate effects | OPEN | Named counters are stored. Effects are not resolved. |
| Enemy mappings beyond the six fixtures | PROPOSED | 44 mappings are data, chosen from each specialty, each with a difficulty I fallback. Weights, rarity, and budget are unapproved. |
| HP multipliers, coordination chance, chain size | PROPOSED | The manual's table. |
| Boss roster and phase actions | OPEN | Hollow King remains the only specified boss and the Volume I boss. Twenty-nine more bosses are a provisional random-adventure pool. One adventure still meets one boss. Phases use HP ratio. Crossing a threshold does not resolve an effect. |
| Treasure distribution | OPEN | None at complexity I–II, common at III, common/rare at IV, all tiers at V. One claim. |
| Downed players and revival | OPEN | HP 0 marks downed. They do not confirm intentions while someone else is standing. Raising HP clears the flag. No separate revival action. |
| Unanimous ready override | OPEN | Off. The host can pause and skip a missing seat until that player returns. |
| D09 rounding and Disarm with an empty hand | OPEN | Instructions stay conditional text. |
| Victory | PROPOSED | Derived win is boss defeated and final room restored. Manual confirmation is available. Extra mandatory-enemy rules are off. |
| Movement cost | PROPOSED | 1 AP, with an override. |
| Room template names | OPEN | Placeholders. The manual does not list the official 50 room cards. |
| Story volumes | OPEN | Volume I and Random only choose a seed label. |
| AP and Mana refresh | PROPOSED | Preparation replaces AP and Mana with the configured values. Players can correct the numbers. |
| Undo | PROPOSED | Only the latest reversible digital edit. Physical changes and Fading are a reminder, not an automatic reversal. |

Hosting accounts, billing, and a live deploy were not available in this workspace. The free-tier notes in `docs/hosting.md` are the deployment baseline.
