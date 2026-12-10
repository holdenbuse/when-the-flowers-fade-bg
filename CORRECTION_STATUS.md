# Correction checklist

Branch: `cursor/digital-correction-08d7`, based on `main` at `89da0930b373a5d0341a0242f89e9347e30e5d14`.

Production deployment and live sessions are unchanged. Graphics are out of scope.

| Milestone | Status | Evidence |
|---|---|---|
| C00 Audit and safe integration | Done | [docs/milestones/C00_BASELINE.md](docs/milestones/C00_BASELINE.md) |
| C01 Original card data | Blocked | [docs/milestones/SOURCE_MANIFEST.md](docs/milestones/SOURCE_MANIFEST.md). The CSV and the ability manual are not in the workspace. |
| C02 Rules engine | Waiting on C01 | |
| C03 Character passives | Waiting on C01 | |
| C04 Functional controls | Waiting on C01. The review board patch is integrated and still uses a universal 2-Ward reaction. | |
| C05 Enemy intelligence | Waiting on C01 | |
| C06 Procedural castle | Waiting on C01 | |
| C07 Library and economy | Waiting on C01 | |
| C08 Fading and survival | Waiting on C01 | |
| C09 Bosses | Waiting on C01 | |
| C10 Multiplayer durability | Waiting on C01 | |
| C11 Simulations | Waiting on C01–C09. The 1,000-game rerun in C00 is a regression check only. | |
| C12 Balance | Waiting on C11 | |
| C13 Adventure flow | Waiting on C01 | |
| C14 Release gate | Waiting on the milestones above. No human pilot. No production deploy. | |

Do not mark a later milestone complete because an earlier checkpoint exists.
