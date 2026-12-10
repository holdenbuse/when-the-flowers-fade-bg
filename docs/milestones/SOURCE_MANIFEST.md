# Source manifest — correction C00

Checked 10 December 2026 on branch `cursor/digital-correction-08d7`.

The correction plan names two immutable sources. Neither file is in this workspace, the uploaded attachments, Google Drive, or `holdenbuse/when-the-flowers-fade-bg`.

| File | Expected SHA-256 | Present |
|---|---|---|
| `reference/When_the_Flowers_Fade_Card_Catalog.csv` | `0de15bc0771d9c618a8e7d2da77cbdeae241a6df0e38781bc8af338741840835` | No |
| `reference/When_the_Flowers_Fade_Ability_Manual.docx` | `ea599d5c71aaa55bedcacb88d6c1d01e61e13a8a9244a6872600c23bdb14e908` | No |

The plan itself is stored, unchanged, as [00_DIGITAL_GAME_CORRECTION_PLAN.md](../../00_DIGITAL_GAME_CORRECTION_PLAN.md). Its SHA-256 is `d80ddba400247abcbd5544377569ac72e7ec138dd23e9f020a03bec86e6b6db9`.

Also present, and not a substitute for the catalog:

- [DIGITAL_GAME_ROADMAP.md](../../DIGITAL_GAME_ROADMAP.md), SHA-256 `9ca24fd0c97ad990b12179370053073bad5b8e062e1179b288887b090667d5b1`
- [ENEMY_MANUAL.md](../../ENEMY_MANUAL.md)
- The running catalog `digital-candidate-1` in `digital/content/cards.ts`

C01 does not start until both missing files are in `digital/source/` and their checksums match.
