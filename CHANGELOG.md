# Changelog

## 0.1.0

First playable companion for When the Flowers Fade, covering development milestones 01 through 12.

- Vintage shell, menu, create, join, lobby, setup, personal mat, shared display, and results.
- Authoritative sessions with revisioned commands, replay protection, and live updates.
- Seeded castles, manual rounds, a hidden enemy planner, the Hollow King fixture, and one-time treasure.
- All 50 enemy definitions and 46 instruction actions. Proposed mappings stay marked in the decision log.
- Reconnect cookie, recovery code, undo of the latest reversible edit, server-side backup, and session deletion.
- Placeholder portraits, reduced-motion and larger-text settings, and a free-tier hosting checklist.

Physical cards and the Fading tracker stay on the table.

## Digital conversion

The companion above stays on `main` and on `archive/physical-companion-2026-12-10`. Later digital milestones are recorded here without rewriting that history.

### Milestone 00 — audit and isolation

- Archived the physical companion at `076bf2686c49bfd9968c7827b1baa6f0a8896995`. No companion behavior changed.
- Stored the digital roadmap and wrote the decision register, content coverage, test matrix, and Milestone 00 checkpoint.
- The 305-row card catalog and the ability manual are not in the repository. Those IDs are not reconciled.

### Milestones 01–19 — digital rules, simulation, and a playable board

- Added a pure rules reducer under `digital/` (`digital-1`, catalog `digital-candidate-1`). It does not write the companion session store.
- 305 executable card rows: 21 roadmap clauses are specified; the rest are candidates because the source CSV is absent.
- One thousand exact-engine games finished with no cutoff: 658 wins, 342 losses. A win and a loss replayed to the same hash. See [BALANCE_REPORT.md](BALANCE_REPORT.md).
- `/digital` can start a game, move, defend, restore, and accept a second browser on an open seat.
- Home Create Adventure, Join Adventure, and Continue open this game. A failed save still returns JSON, and a hosted game is stored in the `wtff-digital` cache, separate from companion sessions.
- The digital setup, join, and board use the existing portraits, castle map, enemy cards, and frames.
- Open seats are boxes from 0 to 5. Zero starts the game. One to five shows a join code before the board.
- The board is one page: character, the room, the castle, objectives, the party, and the log.
- Continue Adventure can delete one saved game, or every game saved in this browser.

### Correction C00

- Integrated the three untested review commits for targeting, reactions, readiness, and boss complexity. A save from another catalog version is refused and left unchanged.
- The original 305-card CSV and the ability manual are still absent, so later correction milestones are not started.
- No production deploy, no graphics pass, and no human playtest.

### Playtest corrections

- Rules `digital-2`, catalog `digital-playtest-2`, schema 2. A `digital-1` save stays on disk and is not rewritten.
- A cleared fight revives downed heroes in that room at half health, rounded up, once. A total wipe is still a defeat. Mid-combat rescue is unchanged.
- Hands keep unplayed cards. The live economy is configuration A: 3 AP, 1 Mana per combat round, draw 2, hand limit 6, Mana cap 5. Ending a quiet turn does not draw, grant Essence, or refresh Mana. Economy B and C were simulated and not adopted.
- Restoring a room is a one-time party choice. At complexity 3 and above the other choices spend the room. A choice that would make the final chamber unreachable is refused.
- Castles branch. The shared Library is 60 distinct cards, not 125 renamed patterns.
- The active character's passive opens from the battle screen, and the Codex can be searched without leaving the adventure.

### Presentation pass

- Digital adventures now open in an immersive battle screen: side-view stage, fanned hand, castle map, in-game Library, story intro, boss intro, and a results screen built only from the recorded view. `?classic=1` keeps the previous board.
- Home, setup, join, Characters, Library, Codex, and Settings use the same presentation. The tabletop companion is unchanged.
- Enemy cut-outs ship for 41 of 50 enemies. Boss pictures are still placeholders. Music is original synthesis.
- Checkpoints V00–V14 are in `docs/presentation/`. No production deploy.

### A world worth saving

- Outfits, card backs, familiars, treasure paintings, collection banners, and story plates are in `public/art`. The session joins equipped cosmetics onto the seat after the rules project. Combat numbers do not read cosmetics.
- The castle map previews a room and asks before a full-turn journey. Belongings spends Harmony, uses equipment, and gives Essence. Treasure shows the real reward before the claim.
- Checkpoint V15–V27 is in `docs/presentation/V15_CHECKPOINT.md`. No production deploy.

### Harmony pays Essence

- A resolved Harmony spend credits 1 Essence per Harmony spent to the hero who spent it. Generation, a failed action, and a replayed command pay nothing. The party does not each receive a copy. See `docs/milestones/M20_CHECKPOINT.md`.
- Belongings asks before the spend and states the Essence credit. The Library reviews a purchase, evolution, or retirement before the deck changes.
- A length of 4, 6, 10, 15, or 20 now generates twice as many rooms. The hall branches toward a fight, a sanctuary, and a treasury. Restore goals double with the castle. Fading still ends a short castle at 10, and longer castles raise that ceiling. The map can be dragged as well as zoomed.

### Story choices

- Each seed picks one of the five stories. Quiet rooms can offer a one-time moment from that story or from a shared pool, with the consequence shown before confirm. A party must agree. Personal rewards go only to the hero who chose them. The final chamber stays shut until that story's door choice is answered.

### Boss influence prototype

- An experimental create option, off unless a caller sets `bossInfluence`. Public setup has no control for it, and a normal game never logs it.
- When it is on, Thorn Matriarch, Green Eclipse, Memory Crown, Execution Bell, Color Eater, and Unwritten Queen each add one disclosed effect at the final chamber, using the identity they already have. Other bosses are unchanged. No room moves, and no new boss is added.

### Training lessons

- Each hero has one training lesson: a short castle, a fixed seed, and that hero alone. The server chooses the seed and the settings. The Book of Memories does not record it. A party or an open seat cannot start a lesson.
- The Training Chamber builds a practice fight from the real heroes, enemies, bosses, cards, equipment, treasure, and starting resources. A fixed lesson stays fixed. A custom setup can be saved in the browser and is checked again at the start. Restart rebuilds that setup. Problems are listed one sentence at a time.
- A Custom Adventure chooses difficulty, Library complexity, length, party, seed, and enemy scale, plus named rules for treasure, the Library, restoration, Fading, and the first boss. Each rule can be turned on by itself. Five presets are written into the Book of Memories. Any other setup keeps a separate note and does not write the Book. A shared setup can be pasted back in. Advanced Magic stays off unless it is turned on, and Unstable Magic is hidden until then.
- Endless keeps the party, deck, equipment, and resources from floor to floor. Each floor starts at a safe checkpoint, branches through a fight and a Library, treasury, or sanctuary, and ends on a boss. Recovery and study each cost 2 Essence and can be taken once after that boss. Fading's ceiling rises with the floor. A higher finished floor is kept in the Book of Memories and does not change the next fight.
- Advanced Magic stays off unless a custom adventure turns it on. Blessings and curses are found in a discovery, a claimed treasure, or a sanctuary bargain. Each one resolves once, on its own moment, and a curse's cost waits until that moment. They are not chosen at the start. While the switch is off, they stay hidden.
- Each hero has one signature. It becomes ready after three uses of that hero's own mechanic, costs 1 Essence, and resolves once. Ending a turn does not count. A seated party agrees first. An open seat does not. While Advanced Magic is off, the signature is not tracked and the button is not shown.
- Each pair of heroes has one named fusion, and each of the 21 has its own effect. It becomes ready after both have used their own mechanic. Both pay 1 Essence, and only those two agree. A third seated hero does not have to agree. While Advanced Magic is off, no fusion is offered.
- A story choice shows its label as one phrase, with the consequence on the line below. Confirming a choice closes the panel.
- An older save that omits the newer optional fields still opens. A stranger cannot read another table. An endless best stays on the profile that earned it. The same 150 epic seeds moved from 10 wins and 140 party wipes to 30 wins and 120 party wipes after a 3 HP mend between epic fights. The shorter tiers stayed at 129, 95, 34, and 31 wins. Fading was not retuned.
- Chromium finished a real boss fight into Victory and the Book, confirmed a Harmony spend and a Library review, and traveled to the Library from the keyboard. Skirmish shows 8 castle rooms and a treasury. Adventure shows 20 castle rooms.
- Clearing the Training Chamber fight ends the lesson. That victory is practice, so the Book of Memories does not record it. A confirmed Library purchase and evolution change Essence and the discard, and both remain after reload. A ready signature and Bloom Lens can be agreed by both seated heroes while Advanced Magic is on, and neither control is shown while it is off. An Endless defeat on floor 1 is kept as that profile's Endless best.
