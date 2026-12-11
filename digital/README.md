# Digital game

This is the game. Home, Create Adventure, Join Adventure, and Continue open it. The old companion routes remain in the repo and are not linked from the menu. This game does not write `private.save_bucket` or the companion cache namespace `wtff-adventure`.

Rules version `digital-2`. Catalog version `digital-playtest-2`. Schema 2. Saves live in process memory (`__wtffDigital`) and, when the disk allows, JSON files under `digital/store/runtime/` or `/tmp/wtff-digital`. On Vercel they also use the cache namespace `wtff-digital`. A save that cannot be written does not erase the JSON reply. The seat cookie is `wtff_digital`, not `wtff_seat`. A save from `digital-1` stays on disk and is not rewritten.

Create Adventure asks for 0–5 open seats. Zero enters the castle immediately. One to five stays on a join code until the host chooses Enter the castle. The board shows the character, the current room, the castle, objectives, the party, and the log on one page. Continue Adventure can delete one saved game, or every game saved in this browser. A delete removes it from memory, disk, and the `wtff-digital` cache.

A save loads only when its schema, rules version, and catalog version match the running engine. A mismatch is left on disk and is not rewritten. When the original card catalog arrives, place it at `digital/source/` and record its checksum in [CONTENT_COVERAGE.md](../CONTENT_COVERAGE.md). Until then, the specified roadmap clauses stay exact and the other executable rows are `candidate`. The shared Library is a shorter distinct list, not the old 125-pattern generator. The live economy is configuration A in `digital/engine/economy.ts`.

Four layers stay separate:

1. Source draft — the missing catalog and ability manual.
2. Canonical digital definition — `digital/content` and `digital/engine`.
3. Display text — the card `text` field, which matches the steps the engine runs.
4. Balance configuration — [BALANCE_REPORT.md](../BALANCE_REPORT.md). No number was retuned from that report.
