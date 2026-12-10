# Content coverage

Counts below were taken by reading the catalogs on commit `076bf2686c49bfd9968c7827b1baa6f0a8896995`. They are numerators of what this repository contains. They are not a claim that those rows execute.

The original card catalog and ability manual are absent. Searched: this repository, the four uploaded files, and Drive (the only Flowers Fade document there is "When The Flowers Fade Website", modified 10 November 2026). No `When_the_Flowers_Fade_Card_Catalog.csv` and no `When_the_Flowers_Fade_Ability_Manual.docx`. No checksum can be recorded for a file that is not here. The 305 source IDs are not reconciled.

`WTFF_Balance_V1_Diagnostic.md` is also absent. Figures cited from it in the roadmap stay hypotheses.

## Source card catalog

| Group | Required | In this repository | Notes |
| --- | ---: | ---: | --- |
| Heroes | 7 | 7 names, 0 passives | `lib/domain/characters.ts`: Orin, Rowan, Mira, Tilly, White Prince, Old Stranger, Arthur. Each summary says the innate stays on the physical card. |
| Starter abilities | 56 | 0 | Not imported. |
| Personal Library abilities | 84 | 0 | Not imported. |
| Evolution abilities | 28 | 0 | Not imported. |
| Shared Library abilities | 125 | 0 | Not imported. |
| Corruption | 12 | 0 | Not imported. |
| Total source rows | 305 | 0 | Blocked until the CSV is placed in `digital/source/`. |

## Companion catalogs that do exist

These are instruction text for the physical table. Mapping status and effect execution are separate.

| Catalog | Count | File | SHA-256 |
| --- | ---: | --- | --- |
| Enemies | 50 | `content/enemies/catalog.ts` | `6aadf1281b895abc98af981870f85e5a56d573490341078d6c498155d3582126` |
| Enemy actions | 46 | `content/actions/catalog.ts` | `56aaad8da67f04a867c7472fe57faa5363f010d2bc93a45a848f3bc5cba1c0bb` |
| Provisional bosses | 29 | `content/bosses/catalog.ts` | `d4a4d4067e542cf6ce6d8d4269e6ed64eaf7aaeb234cdee2dae7f7d4f8780404` |
| Hollow King | 1 | `content/bosses/hollow-king.ts` | `4a9713f52670c9c2e6949b5815fc840d8f433f27c4f89ecb1e67859be03670f1` |
| Room templates | 24 | `content/rooms/templates.ts` | `9a83c4e4d2f32635b4bf8475c694bf7ad535f6023631d752729f45ce81a5d145` |
| Treasure instructions | 6 | `content/treasures/catalog.ts` | `454e50ca1e5342feef6acc068f1a3a0d4be9740bdf688feb089500bc0f662a6f` |
| Proposed config | 1 object | `content/config/defaults.ts` | `a60520268178a5b78cb76588dddd65f8eafd8a15c45be7c9956d7e370a503dd8` |
| Character names | 7 | `lib/domain/characters.ts` | `6803ff6694a42aa0a67325e17d8dfe541b5622fa8c6733c759be4a70a266b33c` |

Content version is 2. Generator version is 1.

### Enemies — 50/50 names, 6/50 specified action lists

Families of 10: Nature N01–N10, Crystal C01–C10, Spirit S01–S10, Royal R01–R10, Fading F01–F10.

Specified action lists, marked in code: C03 Crystal Guardian, S07 Forgotten Scholar, R06 Palace Enchanter, S01 Forgotten Spirit, N01 Withered Bloom, N03 Hollow Treant. The other 44 are proposed from each specialty. None of the 50 resolve an effect. The public blurb is a generated sentence, not manual prose.

### Actions — 46/46 instruction IDs

A01–A10 damage, D01–D10 defense, S01–S10 support, X01–X10 disruption, F01–F06 physical Fading instructions. The file says utility, cooldown, and target selectors are proposed. F01–F06 tell the table to move a physical tracker. That text is obsolete for the digital game and must not be executed as "ask the player to move a token."

D09 says "rounding unresolved." X03 Disarm assumes a physical hand. Both are open in `docs/decisions/0001-open-questions.md`.

### Bosses — 30/30 named, 0/30 with executed phases

Hollow King, base HP 36, is the specified Volume I boss and is also in the random pool. The other 29 are provisional: six Nature, six Crystal, six Spirit, six Royal, five Fading (`briar-regent` through `still-garden`). Each has three HP-ratio bands (above two thirds, through one third, at or below one third). Crossing a band does not resolve an effect.

### Rooms — 24 placeholders, not a 50-card roster

R01–R24 are named "Placeholder — …". The file says the manual does not list the official room cards. The playable entrance is the Grand Hall, generated empty, and it is not one of these template names. Do not treat 24 as 50.

### Treasures — 6 instructions, not card rewards

T-ESSENCE, T-WARD, T-AP, T-MANA, T-EPIC, T-LEGEND. Each tells the table to type a number. The legendary row says the app does not know the physical card.

## Layers

| Layer | Where it is now |
| --- | --- |
| Source draft | Missing CSV and ability manual. Companion catalogs above are a different source. |
| Canonical digital definition | Not started. No executable card semantics. |
| Display text | Companion blurbs and action instructions. Several still say "physical." |
| Balance configuration | `proposedConfig()` only. Unapproved. Digital candidates are in [DECISIONS.md](DECISIONS.md), not copied into the config. |

## Hidden data and manual overrides

The public snapshot refuses `seed`, `rng`, `hidden`, `actionId`, `actions`, `weights`, `personality`, `actionPool`, `fadingValue`, `currentFading`, `hand`, `deck`, `libraryInventory`, `cardId`, `cardCost`, `equipment`, `comboLabel`, `payloadHash`, `appliedCommands`, `recoveryHash`, `authUserId`, `specialty`, `budget`, `coordinationChance`, `hpMultipliers`, `rarityWeights`, `damageCredits`, `undo`, `privateState`, `bossId`, `supportIds`, `lore`, `minDifficulty`, `randomPool`, and `storyVolume`.

Normal companion play still exposes manual commands: `adjust_player`, `adjust_enemy`, `submit_batch`, `confirm_room_loss`, `spawn_confirmed`, `declare_defeat`, `confirm_victory`, and `correct`. Those are bookkeeping overrides. They stay on the companion and leave normal digital play.
