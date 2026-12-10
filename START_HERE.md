# When the Flowers Fade — digital game

The physical companion stays on `main` and on the tag `archive/physical-companion-2026-12-10` (`076bf2686c49bfd9968c7827b1baa6f0a8896995`). This branch is the isolated digital game. Do not deploy it to the existing production application, and do not change production environment variables, billing, or live sessions.

`START_HERE.md` and `01_DIGITAL_GAME_MASTER_ROADMAP.md` were not in the repository, the uploaded files, or Drive. The attached master specification was read in full and stored, byte for byte, as [DIGITAL_GAME_ROADMAP.md](DIGITAL_GAME_ROADMAP.md). Its SHA-256 is `9ca24fd0c97ad990b12179370053073bad5b8e062e1179b288887b090667d5b1`.

Read that roadmap before changing rules or content. Then read:

- [docs/milestones/M00_CHECKPOINT.md](docs/milestones/M00_CHECKPOINT.md) — current gate
- [DECISIONS.md](DECISIONS.md) — candidate rules, each with an owner and a status
- [CONTENT_COVERAGE.md](CONTENT_COVERAGE.md) — what is actually in the repository
- [TEST_MATRIX.md](TEST_MATRIX.md) — what the current tests cover
- [digital/README.md](digital/README.md) — where the digital game lives

Milestone 00 is the audit. Milestone 01 has not started. The 305-row card catalog and the ability manual are not in this repository, so those source IDs are not reconciled. Do not invent the missing cards, and do not replace a printed effect with a simpler one.

Do not add artwork, animation, or a visual redesign. A separate effort owns graphics.

Automation removes bookkeeping. It does not choose the player's move, target, build, or risk.
