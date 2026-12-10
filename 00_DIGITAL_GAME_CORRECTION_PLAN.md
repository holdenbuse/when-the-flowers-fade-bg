# When the Flowers Fade — Digital Game Correction & Completion Plan

**Cursor implementation specification | 10 December 2026 | Gameplay, correctness, balance and reliability only**

## 0. Read this first

The game is now a fully automated cooperative strategy video game for computer, iPad and phone. Continue the existing digital implementation; do not start a second rewrite. The player chooses the strategy and the engine performs the rules. No physical cards, manual counters, printed rule dependencies, or manual enemy resolution should be needed.

This is a corrective follow-up to `DIGITAL_GAME_ROADMAP.md`, not a replacement for it. The current build is a promising playable candidate, not a finished release. Close the actual outstanding requirements, rather than assuming that the presence of a checkpoint or a passing smoke test means the original requirement is met.

**Graphics are explicitly excluded.** Do not change illustrations, generate artwork, redesign the theme, modify visual styling, add animation, music, sound effects or new art assets. Functional controls, readable labels, accessibility, legal-action states, responsive interaction, and preserving existing asset hooks are in scope. Coordinate with the graphics agent by keeping changes narrowly scoped and avoiding unnecessary CSS changes.

### Sources and repository baseline

- Repository: `holdenbuse/when-the-flowers-fade-bg`.
- Reviewed deployment: `https://when-the-flowers-fade-qhnbgoauw-buse16.vercel.app/`, Vercel deployment `dpl_G5FPnsxBSPKowvLGAWsdUkJesQya`, reported Ready, production, commit `89da0930b373a5d0341a0242f89e9347e30e5d14` (PR 13). Review current HEAD and deployment metadata again before implementing. A Ready status is not proof that gameplay or multiplayer works.
- Review branch: `review/digital-game-correctness-pass`, last observed commit `ddcf2ee02b5acd8ac23985abf0f71ffe7f3a9974`. Three commits were created there in the previous review: `5205f2785cfc27686544694efe699565926135e4`, `c432ec70a8225e910ef94fae0a84e765b6b89834`, `ddcf2ee02b5acd8ac23985abf0f71ffe7f3a9974`. These changes were not tested end-to-end. Inspect and selectively integrate after regression testing; do not blindly merge.
- Read the current `START_HERE.md`, `DIGITAL_GAME_ROADMAP.md`, `DECISIONS.md`, `CONTENT_COVERAGE.md`, `BALANCE_REPORT.md`, `TEST_MATRIX.md`, `digital/README.md`, all milestone checkpoints, and `AGENTS.md` if present. Review the actual implementations in `digital/engine`, `digital/content`, `digital/server`, `digital/sim`, `components/digital`, `app/api/digital`, `tests/digital`, and `tests/browser/digital.spec.ts`.
- The attached `reference/When_the_Flowers_Fade_Card_Catalog.csv` and `reference/When_the_Flowers_Fade_Ability_Manual.docx` are the original draft source material, not final numerical balance. They were missing from the previous implementation; they are now supplied. `reference/WTFF_Balance_V1_Diagnostic.md` is the earlier reconstructed simulator report, useful for hypotheses only. The supplied original roadmap is an additional reference. Do not claim it substitutes for the source catalog.
- Preserve `archive/physical-companion-2026-12-10` at its known commit `076bf2686c49bfd9968c7827b1baa6f0a8896995`, or verify its equivalent immutable archive. PR 13 has in fact been merged and deployed despite older checkpoint language saying otherwise. Update those stale notes. Do not change existing production settings, live sessions, credentials, billing, or deployment; use a new branch, local or isolated preview environment, and test data. No production merge or deploy without separate approval.

### Evidence from the current build (before corrections)

Cursor's `BALANCE_REPORT.md` reports 1,000 exact-engine policy games: 658 wins, 342 losses, zero cutoffs or rule errors. These figures are the existing report, not a newly executed test by this reviewer. Its policy passes reactions, uses simplistic card selection, often purchases the cheapest card, and acts in seat order; it is not a representative human strategist. It tested 750 setting combinations once and added 250 short, Foundations games for 1–4 characters, so raw group rates have different compositions.

| Difficulty | Reported wins / games | Provisional desired band for competent play |
|---|---:|---:|
| Blossom | 175/200 (87.5%) | 90–95% |
| Bloom | 158/200 (79%) | 75–90% |
| Thorn | 122/200 (61%) | 55–75% |
| Wither | 107/200 (53.5%) | 35–55% |
| Fade | 96/200 (48%) | 15–35% |

| Party size | Reported wins / games |
|---|---:|
| 1 | 40/187 (21.4%) |
| 2 | 104/187 (55.6%) |
| 3 | 141/188 (75.0%) |
| 4 | 158/188 (84.0%) |
| 5 | 103/125 (82.4%) |
| 6 | 112/125 (89.6%) |

| Adventure size | Reported wins / games |
|---|---:|
| Skirmish (4) | 328/400 (82.0%) |
| Expedition (6) | 124/150 (82.7%) |
| Adventure (10) | 96/150 (64.0%) |
| Grand (15) | 63/150 (42.0%) |
| Epic (20) | 47/150 (31.3%) |

The report does not supply complexity-specific results or measured human durations. Do not infer them. The low solo and long-run results are major concerns, but cannot yet be attributed solely to HP or Fading. The test policy, candidate cards, and unresolved rules are confounders. The primary sequencing decision is: **correct the rules and card catalog first, improve the test agents second, balance third.**

## Milestone C00 — Audit and safe integration

**Purpose:** Establish a reproducible baseline and prevent regressions from the earlier review branch.

- Record current branch, HEAD, archive commit, rules/catalog/generator/schema versions, test commands and actual outcomes. Work in an isolated branch with no production writes.
- Inspect all three review commits. They address selected enemy targeting, ally selection, reaction UI, unique command IDs, readiness validation, equipment ownership/reset, research reward farming, restoration gate, boss complexity eligibility, owned pending-choice seats and private draw log redaction. Review them as candidate code, not completed QA.
- Run the existing tests before and after selective integration; record failures. Do not remove a test just to get a green build. Confirm `minComplexity` is supported by current boss definitions. Audit browser test compatibility with new controls and command IDs.
- Make the six-phase lifecycle explicit in the rules; non-decision phases may run automatically. Do not reintroduce manual tabletop bookkeeping or require six separate clicks per round.
- Preserve old saves only where exact rules/catalog versions are supported. Never load an old candidate card instance under a different definition without an explicit compatibility policy. Use separate new-session versions for source reconciliation and tuning. Do not silently mutate saved adventures.

**Gate:** baseline test report; reviewed patch list; source manifest; no production deployment or archive changes. Any failed baseline tests listed, with blockers resolved before advancing. Output `C00_BASELINE.md`.

## Milestone C01 — Restore original card data and terminology

**Purpose:** Replace substitute card definitions with reviewed source-derived rules, rather than balance placeholder abilities.

Copy the supplied original CSV and DOCX into `digital/source/` (or an equivalent clearly documented source directory). Record SHA-256 checksums. Expected CSV hash: `0de15bc0771d9c618a8e7d2da77cbdeae241a6df0e38781bc8af338741840835`; DOCX hash: `ea599d5c71aaa55bedcacb88d6c1d01e61e13a8a9244a6872600c23bdb14e908`. Verify bytes against the attached files. Preserve both unchanged.

The CSV contains 305 distinct IDs: 56 starters, 84 personal abilities, 28 evolutions, 125 shared Library entries and 12 corruption entries. Seven heroes each have 24 entries. Shared collections contain 30/25/25/25/20 entries. The original manual uses Essential/Advanced/Complete terminology; map it to the five existing complexity presets using DEC-18 as a provisional mapping, with dependencies and explicit exceptions. Keep all seven heroes available at every complexity. Do not mistake an Essence purchase price for an ability play cost.

Generate a reconciliation manifest with one row per source ID: source name, source collection, type, tier, opening flag, AP/Mana, price, original effect, cooperative use, canonical executable definition, rendered description, implementation status, test IDs and any explicit deviation. Compare all fields, not just row counts. For each divergence between the manual, CSV, roadmap and current implementation, document the conflict, choose a coherent candidate with rationale, and preserve the alternate for review. Do not silently overwrite source text or duplicate IDs. Mark source-transcribed, reviewed interpretation, experimental balance change, and still-blocked as separate states.

### Known examples requiring exact reconciliation

| Source ID | Original CSV definition (abbreviated) | Required attention |
|---|---|---|
| MIR-09 | Sanctuary: 1 AP, 1 Mana, price 3; give ally 4 Ward | Current engine assigns this ID to Catch the Blow, a different reaction. Restore correct ID/name/cost/effect. |
| MIR-15 | Intercession: reaction, 0 AP, 1 Mana, price 5; grant attacked ally 3 Ward before damage | Implement exact trigger; not a universal 2-Ward reaction. |
| MIR-23 | Haven of Dawn, replaces Haven Pulse; ward each standing ally, optional Harmony heal | Current roadmap/engine references Shared Bell under this ID. Resolve collision against both sources. |
| ROW-02 | Convert up to 2 Growth or Radiance into Resonance; damage 1 + marks converted | Need legal choice, caps, actual converted count and passive timing. |
| ART-02 | Spend Echo; recorded Damage/Ward/Heal/Mark; fallback damage 2 if no record or Echo | Verify spending, legal target, healing 2 (not 3), chosen mark, fallback. |
| OLD-04 | Spend 1 Fate to grant ally 2 Mana; otherwise 1 Mana | Must grant target, not caster, and consume correct counter. |
| OLD-17 | Spend 1 Fate, redirect a redirectable intention with ally consent; fallback 2 Ward | Restrict range and legal targets, validate actual cost, preserve decision. |
| WPR-05 | Honor's Edge: deal 4 damage; gain Essence if already warded | Do not replace with a Momentum-to-Ward special case. |
| FOR-13/14/15 | Consume 2 matching Radiance/Growth/Resonance, reduce Fading 1; distinct fallbacks; Exhaust | Current one-any-mark special-case implementation conflicts with source. Reconcile by source; test matching, insufficient marks and exhaustion. |

These are examples, not the complete audit. Read the full CSV and manual. A previously marked `specified` clause is not automatically correct. Avoid generated filler cards, generic names, blanket evolution upgrades and templated reaction outcomes. The 28 evolutions must replace the actual named bases, not assume IDs 01–04. Check their exact costs and effects.

**Gate:** 305 source IDs accounted for, no duplicates or invented rows; all differences documented; original opening hands reproduced; no active card with unsupported semantics. If a mechanic is unresolved, exclude it only from an explicitly labeled limited testing build; report it as incomplete, not executable. Output `CARD_RECONCILIATION.csv`, `CARD_DECISIONS.md` and updated `CONTENT_COVERAGE.md`.

## Milestone C02 — Make the rules engine authoritative and complete

**Purpose:** Every active effect executes correctly, atomically, deterministically, and exactly as described.

- Audit `Step` definitions in `digital/engine/types.ts` against every branch of `runSteps`, enemy actions, corruption handling and special-case cards. A declared operation is not proof that it executes. Implement missing status, lose, discard, choice, spend-counter, mark movement/provenance, conditional, duration, targeting, reaction and attachment operations as needed by the reconciled catalog. Make unknown operations fail validation instead of silently doing nothing. Avoid expanding the DSL beyond source requirements.
- Derive displayed card descriptions/costs from reviewed definitions or test parity with reviewed prose. Distinguish actual changes from attempted amounts; log caps, prevention, Ward absorption, wasted healing, fallback and optional effects. Test every ID numerically against independent expectations, including all branches, rather than merely checking that play does not throw.
- Define ordering for payment, declared targets, before-effects, main action, after-effects, reactions, passives, defeat, cleanup and resulting state. Validate legal targets and affordability before payment. Invalid actions must be atomic no-ops. Do not choose strategic options automatically when the player must choose. Allow selecting all required targets and conditional branches, including multiple distinct targets where specified.
- Use actual ally, enemy, self and party target types. No damage or support outside range unless explicitly allowed. Solo fallback only where legal. Reject downed/remote/invalid targets, illegal equipment host and foreign card ownership. Distinguish defeated enemies and pending target invalidation. Never automatically redirect an attack to the first enemy when a supplied target is invalid.
- Enforce phase rules and readiness consistently. The old `ready()` accepted Library as well as Action for many universal commands; audit every command separately. Finished seats cannot perform further actions in that phase unless explicit unready behavior exists. Pending choices block unrelated actions. Pause/continue, surrender, reset and deletion need explicit ownership/consent policy; no accidental end of another person's run.
- Correct idempotency by binding command IDs to actor and full payload, with server-side authority. Replay hash must cover all rule-relevant state (card instance metadata, all counters, marks and provenance, pending choices, queued actions, full intentions including targets, expiry flags, room links, market offers, boss/lock/outcome and RNG). Exclude only documented non-rule metadata; include version identifiers. Test same seed + versions + commands and exact replay across process restarts.
- Add global invariants: resource bounds, exactly one legal zone per card instance, ownership, no duplicated market claims, no undefined definitions, no unresolved required choices at phase advance, no dead actor acting, no illegal restoration, no accidental outcome overwrite, no unbounded triggers. Use randomized legal and invalid commands in isolated tests. Retain detailed structured event records for replay; the current last-80-event log and UI slice are not sufficient for analytics. Keep player-facing logs appropriately private.

**Gate:** per-card numerical fixtures and independent oracle, all executable operations covered, replay and invariants pass, rejected commands do not change state. Output `RULES_ACCURACY_REPORT.md`.

## Milestone C03 — Character identity, passives and cooperation

Preserve the original seven heroes and their source-draft mechanics. Review the precise passive clauses from the manual against `afterCard`, `inspect`, status timing, special cases and reset behavior. Do not replace character-specific gameplay with identical damage templates. Mechanical complexity of a hero remains independent of adventure complexity.

- Orin: Growth/Petal generation, once-per-round limits, optional Petal healing and legal consent; correct when marks are capped or target is defeated.
- Rowan: conversion of actual Growth/Radiance into Resonance, count converted and cap Mana gains; preserve unconverted marks when destination is capped.
- Mira: Ward and healing triggers, exact before/after existing Ward conditions, protection choices, viable solo fallback.
- Tilly: Radiance, familiar protection, cooperative Harmony; familiar ability should affect real tactical choices, not a cosmetic label.
- White Prince: Momentum accrual/spending, offensive sequencing and Ward synergy; distinguish HP damage from damage absorbed by Ward according to reviewed rule.
- Arthur: record correct eligible category, track and spend Echo, choose legal marks/targets, implement self-recording solo exception and fallback. Expose Echo and recorded category to player; do not show irrelevant counters on every hero.
- Old Stranger: committed forecasts, Fate generation/spending, redirectable intentions and consent; inspection must not reroll RNG or leak a hidden forecast to another seat. Respect silence and reset forecast visibility when appropriate.
- Track mark provenance per unit so Harmony rewards qualifying cross-player conversions/consumptions, not merely any mark application. Define solo separate-action exception. Implement shared spends with consent and cap, encounter boundaries and correct clearing when a party splits. Ensure downed/silenced heroes and remote actors cannot trigger ineligible passives.
- Audit lifetime of `petalHealUsed`, rescue records, `forecastSeen`, personal counters, equipment flags, passives and encounter status. Do not assume a once-per-round or once-per-encounter effect resets correctly simply because it has a boolean. Reset at the specified boundary exactly once.
- Run all seven solo characters with matching seeds and all 21 two-hero combinations; extend to larger parties and every relevant source example. Test no-trigger, trigger, cap, silence, refresh, split, rescue, defeat, reaction and save/reload cases. Include test examples from the manual rather than inventing weaker examples.

**Gate:** seven passive specifications, per-passive acceptance tests, pair coverage, no infinite loop or automatic cross-room benefit. Output `CHARACTER_ACCURACY.md`.

## Milestone C04 — Functional controls and combat completeness (no graphical work)

The current board previously always sent `here[0]?.id` for ability targets and `seat.id` for ally targets. It disabled reaction cards entirely, lacked complete equipment/attachment/retirement/rescue controls, and represented pending choices with only a boolean. Review branch addresses some of these, not all.

- Expose engine-derived legal actions and reason codes to the client; use the same rule checks as execution. Indicate actual AP/Mana/Essence costs including temporary modifiers. Disable illegal moves, attacks, purchases and restores. Explain blocked actions. No manual counters.
- Implement complete targeting flow for cards, optional spends, choice branches, multiple enemies/allies, card attachment host, and precise pending reactions. Clicking selected enemy must actually affect all relevant abilities; targeted ally must actually receive benefits. Show scope and target names for enemy intentions. Do not leak private plans or unvisited information. Do not allow reaction cards to be played from discard/deck or by unrelated actors; all eligible windows are reachable in the UI. A reaction's actual printed effect executes, not a hardcoded 2 Ward.
- Support equipment activation/unequip/replacement, enchantment target, evolution, retirement, corruption cleansing, rescue, gift, Harmony choice, Orin's optional heal and Old Stranger's forecast/redirect as applicable. Ensure a player who owns several heroes can answer with the correct seat, even if current selected hero is not eligible. Display and allow passage for each required response. No unresolvable prompt if an eligible player disconnects; design explicit pause/recovery policy.
- Audit deck, hand, discard, exhausted and equipped views, ownership, costs, status expiry, Fading sources, selected complexity and locked content. Show why an effect triggered, and what has actually resolved. Functional combat history and event descriptions are part of gameplay, not graphics.
- Correct preparation and draw behavior, equipment reset, Ward expiry, mark clearance, enemy queues, downed handling, penalty timing and boss thresholds. Audit once-per-round and once-per-encounter limits independently. Do not let no-enemy actions grant repeated free rewards or let a player farm completed research.
- Allow keyboard and touch operation, readable labels, focus return and safe confirmation for irreversible decisions on computer, iPad and phone. Avoid requiring drag-and-drop. Keep layout and visual styling owned by other agent.

**Gate:** complete browser interaction for every command used by active cards; invalid choices blocked server-side; no core mechanics accessible only through dev tools. Output `FUNCTIONAL_CONTROL_COVERAGE.md`.

## Milestone C05 — Enemy intelligence and combat fidelity

- Reconcile all 50 enemy definitions and 46 action IDs with the existing enemy manual/catalogs. The current action pools for 44 enemies are provisional; do not claim they are final. Define action applicability, target set, room scope, gates, cooldown, weight, effect order, fallback and actual numerical outcomes. Document D09 rounding, Disarm when hand is empty, global versus room-local actions, and all other open choices. Resolve candidates with explicit tests.
- The Intention step commits readable, accurate enemy plans. When targets become unavailable because of movement, defeat or protection, use the documented fallback, not an invisible reroll. Revalidate a forecast before execution; preserve committed information and do not reveal future RNG. Enemy intentions must describe actual effects and target(s), not outdated tabletop instructions. Make enemy support work within valid range. Only explicitly global effects may cross rooms.
- Implement meaningful difficulty behavior: independent and predictable on Blossom; basic synergy on Bloom; conditional pressure on Thorn; coordinated chains on Wither; advanced plans on Fade. Increasing difficulty should create new decisions, not simply add HP. Keep all actions compatible with complexity restrictions and solo play. Bound extra attacks, summons, copied abilities, recursive effects and chain length. Enemies killed before their scheduled actions cannot act except an explicitly defined and tested death trigger.
- Audit action targeting after movement, enemy regen, damage bonuses, reflection, global debuffs, Ward, forced discard, summoning caps and phase transitions. Use numerical oracles per action, including no legal targets, target downed, target moved, empty hand, full Ward, multiple targets and split party. Current tests that assert only no exception are insufficient.
- Make choice prompts legal and comprehensible. For party-wide payments, show exact participants and amounts; reject unaffordable payment without charging partial resources unless the reviewed rule explicitly permits it. Respect consent rather than interpreting arbitrary answers as yes. Never spend another player's resource without the appropriate choice mechanism.

**Gate:** all 46 actions have independently verified outcomes, all 50 enemy pools validated, predictable intent-to-resolution parity, bounded chains, no invalid targets or dead actors. Output `ENEMY_ACCURACY.md`.

## Milestone C06 — Procedural castle and adventure variety

The current `buildRooms` creates a fixed chain with one additional shortcut for longer modes. This is not sufficient procedural exploration. The room catalog is 24 placeholder templates, not a finalized 50-room roster. Reuse the existing companion's seeded generator and validation where appropriate, without importing manual rules.

- Generate a connected, varied graph using deterministic map RNG. Support branching, alternate routes, optional rooms and useful shortcuts, while preserving intentional navigation costs. Ensure every generated adventure has an entrance, reachable Library, eligible non-final objectives, at least one regular encounter and one final chamber. Preserve 4/6/10/15/20 room sizes initially; keep actual graph and display positions consistent without changing visual styling. The final chamber must not be needed to reach an objective that unlocks it.
- Preserve provisional restore goals 2/3/6/10/15, independent of difficulty. Grand Hall excluded; an eligible Library counts. Require discovery of the Library, at least one cleared regular encounter and the restoration goal before the final chamber opens. Do not allow restoration before the objective is cleared. Validate lost rooms and the impossibility condition, including after unlock; document whether unlocking is irrevocable. Every objective, reward and resource must remain obtainable by every legal party. Fail fast and regenerate invalid seeds, with a bounded retry and safe deterministic fallback.
- Introduce a reviewed, data-driven room objective catalog: regular combat, elite/synergy encounters, exploration/research, optional risk choices, sanctuary/recovery, treasure and other non-combat activities. These are candidate design directions, not a claim that the original room roster is finalized. Each must have a distinct strategic choice, explicit costs, effects, repeatability, eligibility, and reward. No single-button fake puzzles, trivial rewards for repeated clicks, arbitrary forced wait, or mandatory backtracking. Aim for meaningful alternate routes and a few impactful decisions instead of 20 nearly identical battles.
- Define and test split-party consequences, encounter persistence, enemy intentions when players leave, exploration during combat, Library access, room boundaries and objective progress. Do not allow infinite Essence farming through indefinitely skipping turns in safe rooms. Resolve any timing pressure through a reviewed, disclosed rule rather than invisible escalation.
- Ensure duration controls content volume and variety, not just repetitive travel and enemy HP. Advertised time bands were for tabletop play; do not claim digital minutes until human measurements exist. Make the longer formats reward long-term builds and exploration. Include save/resume at natural boundaries.

**Gate:** run at least 100 deterministic seeds per duration/difficulty combination, plus representative complexity/party sizes. Assert reachability, eligibility, no deadlock, reproducibility, graph diversity (report unique graphs and route lengths, not merely different room names), and legal restoration. Browser test full alternate-route and lost-room scenarios. Output `CASTLE_GENERATION_REPORT.md`.

## Milestone C07 — Library, equipment, rewards and economy

- Implement the source-correct shared and personal Library stock, tier gating, unlock conditions, purchase price, ownership and finite supply. A purchase enters the correct zone. Ensure the offer and payment are atomic and another player cannot purchase the same final stock unit. Replenish according to the reviewed design, not endless random duplication.
- Preserve two purchases per Library phase with at most one evolution as the provisional baseline, until tested. Implement exact named evolution replacement, attachment removal, legal card retirement and correct minimum drawable-action count. Exclude corruption and non-drawable zones from the minimum. Review the retirement-cost discrepancy: DEC-13 says spend 1 Essence, current code grants 1. Decide based on source wording and document; test against the approved candidate. Validate all item and enchantment rules, triggered effects, active/passive timing, replacement, detachment and reset. Cards may not vanish, duplicate, attach to themselves or become stranded in an invalid zone.
- Ensure each hero has useful upgrades and that short and long adventures offer meaningfully different deck development. Avoid purchases whose mechanics are disabled at the current complexity. Keep card choices complementary rather than a linear damage ladder. Enable players to inspect their current deck and compare the real upgrade effect before buying; no automatic purchases. Avoid auto-refilling the market with cards no active character can use.
- Review Essence sources, caps, regeneration, gifts, objective rewards, repeated purchase opportunities, deck size, thinning, and the interaction with movement/AP/Mana. Track acquisition, play, unused offers and wasted resources. Introduce duration-sensitive economy only as a controlled experiment, not a hidden change. A Skirmish should not reach the same build saturation as an Epic adventure.
- Reconcile the six existing treasure instructions with real executable digital rewards. Define unique reward IDs, room eligibility, complexity tier, one-time claim and recipient/party choice. No manual stat edits. Ensure shared rewards cannot be farmed by repeated entry or repeated research. Treat any new unique reward content as a documented candidate.

**Gate:** exhaustive acquisition and zone tests; all complexity gates; two simultaneous buyers; legal evolution/retirement/equipment scenarios; economy logs showing what each hero can actually acquire. Output `LIBRARY_ECONOMY_REPORT.md`.

## Milestone C08 — Fading, attrition, defeat and recovery

- Review the current digital Fading limit of 10 versus the old manual's limit of 6. Preserve versioned candidate 10 initially. Keep Fading a meaningful global threat, not a substitute for enemy difficulty. No automatic passive Fading advancement on Blossom in the initial candidate. Test event-only versus duration-scaled cadence separately, and distinguish Fading from combat attrition in results. Do not import the previous Python experiment's intervals as confirmed balance.
- Implement all 12 corruption entries with the exact source on-draw, hand clog, cleanup and cleanse behavior. Gate availability by reviewed complexity. Define first threshold crossing (candidate 2 and 4), reserve exhaustion, re-crossing after reduction, multiple crossings in one effect, prevented Fading, and how corruption enters the correct deck. Ensure zero-lower and limit-upper bounds and deterministic resolution; no recursive corruption draws or penalty loops. Validate forbidden effects and exhaustion with their actual matching-mark prerequisites.
- Provide survival options that create decisions: Ward and healing, recovery events, rescue and appropriate Library support. Do not solve solo viability by making every character identical or granting unlimited free healing. Audit downed characters, rescue costs (candidate 2 AP, restore 2 HP, once per downed ally per encounter), the next-round action restriction, and party wipe timing after eligible prevention. A rescued character must not lock phase completion. Specify defeat due to impossible room goals and automatic victory; outcomes are mutually exclusive and terminal.
- Track loss reasons precisely: party wipe, Fading, objective impossibility, voluntary surrender, technical error and test cutoff separately. A technical error is not a loss. No player may restore after defeat, take damage after victory, or resume from a partial committed command. Verify terminal transitions when multiple effects occur in the same resolution.

**Gate:** deterministic threshold, corruption, cleanse, rescue, defeat and simultaneous outcome tests. Output `FADING_AND_SURVIVAL.md`.

## Milestone C09 — All 30 bosses must feel different

The current build has Hollow King-specific logic and generalized phase-entry effects for many other bosses. A different name and HP pool do not establish a different encounter. Existing boss definitions and lore are source material; do not invent replacement canon. The 29 additional bosses are provisional and should be reviewed as such.

- Create an individual mechanical dossier for each boss: ID, eligible difficulty/complexity/duration/story, intended identity, signature mechanic, supporting enemies, each of three phases, phase-entry effect, intention pool, passive, counters, possible player response, and scaling limits. Preserve Hollow King as Volume I boss where applicable. Random mode selects from eligible bosses; enforce minimum complexity, difficulty and duration. Story mode must select the intended scenario boss rather than merely label the seed.
- Give each boss at least one meaningful, distinctive rule or objective that affects strategy. Example design axes: protecting an ally, changing targets, managing marks, choosing a sacrifice or resource payment, clearing a summon, interrupting a telegraphed action. These are mechanics to design against the existing dossier, not universal templates. Avoid arbitrary invulnerability, mandatory minimum rounds, repeated phase effects, unavoidable instant loss, or excessive one-shot outcomes. Show relevant instructions and counterplay to players before they commit actions.
- Enter skipped thresholds exactly once if the boss remains eligible for that effect; define and test what happens on a lethal hit or healing across a threshold. Never replay an entry simply because HP rises then falls. Signature mechanics should be available on low difficulty in a forgiving form. Require legal supports and balance workload of supports independently from boss HP; especially avoid solo compositions that cannot be countered with a single hero.
- Test every boss at minimum eligible settings and representative extremes. Record phase entries versus phases that actually performed signature actions, fight rounds, Fading, support workload, player losses and success by party size. A test that only sees three phase labels is not sufficient. Use matched seeds and policies to investigate outlier bosses. Review text parity with implemented behavior.

**Gate:** 30 reviewed dossiers, 30 executable boss encounters with numerical fixtures for signature mechanics and phases, no illegal selections, no phase repetition, no impossible solo boss at eligible settings. Output `BOSS_MECHANICS_REPORT.md`.

## Milestone C10 — Durable multiplayer authority, save/resume and recovery

The reviewed `digital/server/sessions.ts` uses process memory, JSON on local or temporary disk, and a Vercel cache with a 12-hour TTL. It returns a successful response even when persistence fails, and `load()` prefers an existing local copy. This is not proof of durable, concurrent multiplayer across different server instances. Treat it as a production-readiness blocker, not a balance issue.

- Use a single durable authoritative store, preferably the existing supported database infrastructure after verifying its current schema and permissions. Design a separate digital namespace/schema. Commands must atomically validate expected revision, ownership, idempotency, game version and rules; write state/events and revision together; return success only after commit. Use transactions, optimistic concurrency/CAS or appropriate locking. No last-write-wins cache authority. Do not modify production credentials or run migrations against live data without approval. Local tests may use isolated temporary storage.
- Client commands use unique IDs and stable retry IDs. Never reuse a sequential ID across devices. Reject stale conflicts with an authoritative refresh; do not blindly replay an action if the target, resources or phase changed. Ignore old poll responses after a newer committed revision. Show reconnecting/error state rather than presenting stale data as online. Verify simultaneously playing cards, buying, answering, finishing, joining and reconnecting from separate processes. Test network timeouts before and after server commit, duplicate deliveries, out-of-order messages and server restarts.
- Enforce seat ownership and authenticated private projection. Protect hidden hands, deck order, forecasts, undiscovered rooms, hidden plans, recovery credentials and seed information. The current `draw` log can disclose hidden card names; redact all private draw/forecast/effect information, not only hand fields. Check every route and action, and use negative tests. Bind private game access to the appropriate participant or valid invitation; only authorized host/session policy can reset/delete or surrender the party. Restrict debug/practice fixture endpoints. No public game enumeration. Validate input shapes, bounds, IDs and rate limits; do not log secrets.
- Define lobby lifecycle: open seats must not count as uncontrollable active characters during combat. Assign distinct heroes, support one device controlling multiple seats, allow authorized reassignment/reconnection, and make start/ready/absent player policy explicit. Do not force disconnected players to act indefinitely or permit another participant to seize a seat. Preserve cooperative simultaneous choices with serialized effects; shared display stays read-only.
- Save complete rules/catalog/generator/schema version, immutable settings and RNG state. Support old saves only with a verified compatibility/migration strategy; clearly tell players if an old prototype cannot be resumed. Durable save retention and deletion must be intentional, not an accidental cache expiry. Measure active session time using explicit activity/pause rules, not polling intervals or wall time between long breaks. Separate developer analytics and private game data, with retention limits.

**Gate:** two independent server processes sharing isolated test storage, 1–6 clients, true command races, reload/reconnect, lost response retry, save restore, privacy tests and version compatibility. Test hosted preview separately if authorized. Output `MULTIPLAYER_RELIABILITY.md`; do not claim production verification from headless tests alone.

## Milestone C11 — Improve exact-engine simulations and collect useful evidence

Do not run another 1,000 games on inaccurate substitute cards and call the game balanced. Complete C01–C09 correctness gates first. Use the identical rule reducer and catalog as actual gameplay. Simulators submit legal player commands, not direct state edits or forced victories.

- Replace the single simplistic policy with multiple reproducible agents: beginner, offensive, defensive, Library/deck-building, coordinated team, and strong optimizer. Each chooses among legal commands with appropriate visible information only. Implement reaction selection, mark synergy, passive choices, equipment, rescue, legal ally selection, Fading reduction, objective routing, defensive play, evolution and retirement. No privileged access to hidden RNG or future draws. Distinguish test-only omniscient exploit search from normal policy. Vary seat order and decision preferences to avoid bias. Never alter the game engine just to make an agent win.
- Run a minimum 1,000 completed-or-classified attempts per candidate: 750 stratified settings combinations (5 difficulty × 5 complexity × 5 duration × 6 party sizes) plus 250 targeted stress seeds. Use an identically seeded control and separate holdout seeds for tuning. Report the 750 balanced matrix separately from the targeted extra tests. Randomize eligible heroes/bosses, preserve settings coverage, log version/hash, agent, seed, character party and selected boss. Repeat enough seeds per subgroup for credible rates; one run per cell is coverage, not a reliable estimate. Prefer 10–100 repetitions per important subgroup as resources permit; state sample sizes and uncertainty.
- For balance comparisons, change one system at a time or use an explicit factorial experiment; match seeds where comparable. Keep map/market/AI RNG streams stable and report if changes alter comparable paths. Report completion, actual outcome, cutoff, rules errors and policy errors independently. Do not drop difficult or long runs. Replay representative wins, losses, all outlier cutoffs/errors and suspected exploits, comparing full state/event hashes. Persist raw event data and summary tables to reproducible developer files, not solely `/tmp/balance.json`.
- Collect per-run and per-encounter metrics: exact setting dimensions, party and agent, outcome reason, rounds, commands, rooms discovered/restored/lost, optional objectives, actions played, intentions executed/cancelled, Ward absorbed, HP damage, healing, rescue, Fading source/reduction, resource income/spending/waste, Library opportunities/purchases/evolutions, final deck, boss phase entries/actions, support count and reward claims. Record card offer/draw/play rates with denominators, useful conditional effects, win association (not causal contribution) and common combos. Include complexity in the actual result schema; the previous report did not.
- Record wall-clock execution time separately from estimated player duration. Simulation throughput is not human playtime. Do not call estimated minutes measured gameplay or claim an actual browser/human test unless one ran. Create charts by difficulty, party size, complexity and duration; cross-tab difficulty × party size, difficulty × duration, complexity × difficulty, and solo hero × difficulty, with sample sizes. Report distributions (median, 10th/90th percentiles), not only means. Include outliers and confidence intervals where useful. Preserve a replay inspector with exact decision/effect trace for developers only.

**Gate:** 1,000+ actual engine attempts with every setting combination represented; reproducible seeds, raw output, honest error accounting, independent test assertions, replay evidence and multiple policy behaviors. Output `BALANCE_BASELINE_V2.md`, raw JSONL/CSV and generated plots. No fake results or hardcoded chart data.

## Milestone C12 — Targeted balance iterations

After correctness and simulation quality are established, freeze a baseline and tune against the following provisional design targets. Do not approve numerical changes solely because they increase or decrease aggregate win rate.

### A. Party size and solo viability

The current report shows solo 21.4% and six-character parties 89.6%; this is unacceptable as a comparable gameplay experience, though the mixed sample and weak policy prevent exact causal conclusions. Investigate first whether source-correct abilities, healing, defense, proper reactions, recovery, and correct Library use fix the gap.

- Run dedicated matched solo tests for each hero and difficulty, especially Mira (the previous smoke seed lost). Test multi-character parties separately from number of human controllers. Tune solo boss support count, effective durability, enemy action pressure, access to healing and solo-legal ability fallbacks. Do not indiscriminately inflate all enemy HP. Preserve cooperative synergy but scale combined action economy through both encounter composition and opposing actions.
- Current `scale()` uses difficulty factors 1/1.08/1.18/1.30/1.45 and party factors 1/1.45/1.9/2.3/2.7/3.1 for bosses, 1/1.12/1.24/1.36/1.48/1.6 for regular enemies. These are observed current candidates, not approved numbers. Current regular encounter budget/cap mostly depends on difficulty, not party size. Centralize all balance parameters in versioned configuration and test adjustments separately. Compare stronger large-party pressure, less punishing solo support, and smarter enemy coordination; do not simply copy the old V1 HP table onto this new engine.
- Aim for median regular encounters roughly 2–3 rounds on Blossom, 2–4 on Thorn, 3–5 on Fade; bosses 4–6 on Blossom, 5–7 on Thorn, 6–9 on Fade as initial digital pacing hypotheses. Preserve occasional fast minor encounters and earned burst victories. Track the tail (e.g. long solo boss fights); avoid damage sponges and excessive regeneration.

### B. Difficulty

Use the desired bands in the opening table as provisional targets for a competent policy, not mandates for beginner or optimizer. Achieve meaningful separation by strategic demands, enemy intention complexity, targeting and coordination. Higher difficulty should not simply add HP or punish with Fading timers. Investigate Fade's reported 48% rate, especially larger parties, without globally increasing solo difficulty. Report win rates within the same difficulty, party, duration and complexity grouping. Test how policy competence changes outcomes.

### C. Duration and attrition

The current 20-room win rate is 31.3%. Determine whether the dominant cause is cumulative HP loss, Fading, weak deck progression, repeated combat or wasted travel. Keep duration workload independent from difficulty. Short modes should deliver a full satisfying arc without a tutorial-like one-turn boss. Longer modes should introduce meaningful room choices, unique encounters, upgrades, rest/recovery decisions and evolving strategies. Do not simply make every fight longer. Test recovery/reward pacing, encounter density, Library economy and optional route value separately. Keep saved adventures resumable. Use digital human playtimes to recalibrate labels; old physical 15–240-minute ranges are not guaranteed.

### D. Complexity and economy

Measure each complexity level against matched settings. A higher level should add strategic options, not automatically make the game easier or harder. Investigate Forbidden Wing Fading/corruption risk and Legendary high-impact combinations. Earlier approximate model reported excessive Forbidden Wing Fading defeats; validate on the corrected engine rather than assume the same result. Test candidate AP/draw alternatives (current 4 AP, 4 opening / 5 later versus old 3 AP, 4 later), resource caps and purchase rate separately. Retain recognizable hero identities and distinct card roles. Balance cost, flexibility, timing and combo value; do not flatten all cards to identical damage per AP.

### E. Fun and fairness

Measure proxies: meaningful action availability, useful card-play choices, defenses used, wasted draws, intentions that create responses, reaction and combo opportunities, market choice diversity, time spent navigating, optional rooms chosen and meaningful boss behavior. The goal is not maximum combat length or maximum difficulty. Do not force a player to perform trivial tasks to inflate time. Make every game contain at least a few interesting decisions and visible progression, with fair feedback on defeat. Explicitly document that fun requires human validation.

**Gate:** versioned candidate comparison against baseline, meaningful improvement without regressions, subgroup analysis, human-readable charts, holdout results, remaining uncertainty, rejected alternatives and rollback configuration. Output `BALANCE_V2_REPORT.md` with exact before/after values. No claim of final balance before human testing.

## Milestone C13 — Complete adventure flow, tutorials and practice

- Verify Create, Join, Continue, lobby, character selection, difficulty/complexity/duration, entering castle, every phase, all room objectives, legal card play, Library, treasure, boss, automatic victory/defeat, results, return to menu and replay/new adventure. Existing reports lacked a full browser victory; implement this without forcing state or editing HP. Include a full defeat and recovery/resume path. Keep original visual layout, theme and art.
- Test solo control, multi-hero control on one device, local shared device and private online co-op. Provide clear phase and action feedback, exact enemy intentions and card costs, current legal targets, meaningful pending decisions, and support the screen sizes for desktop/tablet/phone. Make inactive controls understandable; avoid dead-end navigation. The game must be playable with no reference to physical components or external rule sheet.
- Implement focused tutorials that teach by doing: resource costs, card play and target selection, defending against intentions, marks and cooperative abilities, Library purchase, restoration, Fading, boss transition. Include short character-specific tutorials covering each innate. Do not force experienced players through tutorial steps.
- Provide a separate practice mode with chosen hero(s), enemy/boss, complexity and difficulty where applicable, reset with same seed, new seed and exit. Use actual rules engine, not alternative combat implementation. No leakage into normal saves. Do not grant normal progression or expose hidden state through practice tools.
- Complete the codex from canonical data: accurate card/effect definitions, passives, glossary, enemy descriptions, disclosed boss behavior and versioned rules. Remove inaccurate physical-companion instructions, stale card text and development placeholders from normal gameplay. Keep secret information disclosed only when appropriate; provide useful learning information without revealing live hidden state.
- Results summarize actual game state and metrics: configuration, heroes, rooms, defeated enemies/boss, turns, deck changes, duration if reliable and victory/defeat reason. Allow inspect/replay and optional feedback export. Do not invent statistics or imply player skill from a single outcome.

**Gate:** full successful and unsuccessful browser adventures with real commands, all relevant controls exercised, tutorials and practice reset verified, no physical dependency, desktop/tablet/mobile viewport tests and human-device checklist. Output `ADVENTURE_FLOW_REPORT.md`.

## Milestone C14 — Human playtesting, regression and release gate

- Use the current candidate with all gameplay corrections and approved sources. Test human solo Blossom and higher difficulty, two-player cooperation, multi-hero solo and a large-party session. Include short and long modes, beginner and experienced players, and at least one phone/iPad/computer mixed session where possible. Ask whether turns were engaging, choices understandable, bosses memorable, downtime acceptable, and why a defeat felt fair/unfair. Record actual elapsed active minutes, not automated compute time. If human or physical-device tests are unavailable, mark them pending; do not fabricate or substitute simulated enjoyment.
- Fix blockers in order: incorrect effect, stuck action or softlock, data loss, privacy/ownership, inconsistent outcome, broken multiplayer, severe balance outlier, unclear control. Repeat the relevant per-card, unit, integration, deterministic replay, concurrency and browser tests after each fix. Keep full visual/artwork work out of the branch.
- Run repository lint, typecheck, unit suite, browser suite, source reconciliation, procedural seed sweep, exact-engine simulation, production build and isolated persistence tests. Run across supported viewport sizes. Preserve deterministic fixtures and replay failures. Report commands, versions, actual test counts, failures and environment limits. Report build performance and storage/hosting limitations; avoid paid infrastructure without owner approval. Do not change production deployments or environment variables.
- Release checklist: 305 IDs reconciled and verified, seven passives and cooperative matrix, 50 enemies/46 actions, 30 boss dossiers with unique mechanics, procedural map, all five complexities/difficulties/durations, 1–6 heroes, full UI command coverage, exact-engine simulation, durable and private multiplayer, save migration policy, completed human pilot, and known issue register. Mark partial or provisional items as such; do not call a milestone complete solely because a document exists.

**Gate:** all correctness and safety regressions pass; human-pilot evidence or explicit owner exception; approved balance version; documented rollback; no production deploy without separate approval. Output `DIGITAL_GAME_RELEASE_CANDIDATE.md`.

## Required execution workflow for Cursor

1. Read the supplied references and this plan completely. Verify that the original CSV and DOCX are actually present. Import both as immutable source files; record checksums. If either is unavailable, report the missing file and stop source-sensitive work rather than create new placeholder definitions.
2. Recheck HEAD and prior branch changes; create a fresh development branch. Apply or reimplement verified corrections, keeping changes narrowly scoped. Reconcile source data before tuning.
3. Implement milestones sequentially. Each checkpoint includes base/head commit, changed files, source/version changes, exact tests executed, results, known issues, explicit provisional decisions, next gate and rollback. Keep a persistent `CORRECTION_STATUS.md` checklist. If an independent issue can be solved without waiting on a failed gate, document its dependency; do not build new features on failing gameplay rules.
4. Never silently simplify or omit a card effect, hero passive or enemy mechanic. If source is ambiguous, document both interpretations and use an explicitly provisional candidate with focused tests. Preserve established product decisions: seven heroes, 1–6 cooperative characters, shared actions, five independent settings levels per axis, procedural castle, Library, Fading and one final boss. Do not invent mandatory AI teammates, competitive mode, physical-game dependencies, a new 3D project, real-time combat, monetization or unrelated progression systems.
5. Publish a final summary with the actual code changes, actual test evidence, raw balance data and charts, remaining blockers and any required owner decisions. Explicitly distinguish source-derived rules, implementation candidates, measured simulation outcomes and human feedback. Keep graphics untouched. Leave the production deployment and live sessions unchanged until approved separately.

**Definition of done:** Every ability, passive, action, choice, reward and counter has a verified effect; adventures are meaningfully varied and completable; the software handles rules without taking strategic decisions away; solo and multiplayer balance is evidence-based; the game saves and resumes reliably; and a human can actually enjoy a complete adventure on computer, iPad or phone.
