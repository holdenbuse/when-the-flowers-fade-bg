# Digital game

The automated game lives here and under `app/digital` and `app/api/digital`. The physical companion keeps using `lib/`, the companion routes, and `supabase/migrations/0001_session_authority.sql`. This game does not write `private.save_bucket`, the production Vercel cache, or a live companion session.

Rules version `digital-1`. Catalog version `digital-candidate-1`. Saves are JSON files in `digital/store/runtime/`, which is gitignored, plus the process memory map `__wtffDigital`. The seat cookie is `wtff_digital`, not `wtff_seat`.

When the original card catalog arrives, place it at `digital/source/` and record its checksum in [CONTENT_COVERAGE.md](../CONTENT_COVERAGE.md). Until then, 21 roadmap clauses are `specified` and the other executable rows are `candidate`.

Four layers stay separate:

1. Source draft — the missing catalog and ability manual.
2. Canonical digital definition — `digital/content` and `digital/engine`.
3. Display text — the card `text` field, which matches the steps the engine runs.
4. Balance configuration — [BALANCE_REPORT.md](../BALANCE_REPORT.md). No number was retuned from that report.
