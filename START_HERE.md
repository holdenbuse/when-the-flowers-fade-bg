# When the Flowers Fade — digital game

The physical companion stays on the tag `archive/physical-companion-2026-12-10` (`076bf2686c49bfd9968c7827b1baa6f0a8896995`). Pull request 13 is merged on `main` at `89da0930b373a5d0341a0242f89e9347e30e5d14` and was deployed. This correction branch does not change that deployment, production environment variables, billing, or live sessions.

`START_HERE.md` and `01_DIGITAL_GAME_MASTER_ROADMAP.md` were not in the repository, the uploaded files, or Drive. The attached master specification was read in full and stored, byte for byte, as [DIGITAL_GAME_ROADMAP.md](DIGITAL_GAME_ROADMAP.md). Its SHA-256 is `9ca24fd0c97ad990b12179370053073bad5b8e062e1179b288887b090667d5b1`.

Read that roadmap before changing rules or content. Then read:

- [docs/milestones/M00_CHECKPOINT.md](docs/milestones/M00_CHECKPOINT.md) — audit, with the source-catalog exception
- [BALANCE_REPORT.md](BALANCE_REPORT.md) — 1,000 exact-engine games
- [docs/milestones/M19_CHECKPOINT.md](docs/milestones/M19_CHECKPOINT.md) — the milestone 19 checkpoint. Pull request 13 later merged and deployed. The correction work starts at [docs/milestones/C00_BASELINE.md](docs/milestones/C00_BASELINE.md).
- [DECISIONS.md](DECISIONS.md) — candidate rules, each with an owner and a status
- [CONTENT_COVERAGE.md](CONTENT_COVERAGE.md) — what is actually in the repository
- [TEST_MATRIX.md](TEST_MATRIX.md) — what the current tests cover
- [digital/README.md](digital/README.md) — where the digital game lives

Milestone 00 isolated the companion. Holden then said to put milestones 01–19 on this pull request and to continue after each tested milestone. The 305-row source CSV and the ability manual are still absent. The engine therefore ships 305 executable rows as catalog `digital-candidate-1`. Twenty-one clauses whose numbers are written in the roadmap stay exact. The other rows are candidates, not a transcription. Do not describe a candidate row as printed card text.

Do not add artwork, animation, or a visual redesign. A separate effort owns graphics.

Automation removes bookkeeping. It does not choose the player's move, target, build, or risk.
