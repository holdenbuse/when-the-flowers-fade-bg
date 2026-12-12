import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EconomyId } from "@/digital/engine/economy";
import { runSeed, type SimPolicy } from "@/digital/sim/policy";
import type { CreateOptions, HeroId } from "@/digital/engine/types";

const ECONOMY_GAMES = Number(process.env.ECONOMY_GAMES ?? 1000);
const POLICY_GAMES = Number(process.env.POLICY_GAMES ?? 200);
const HEROES: HeroId[] = ["orin", "mira", "rowan", "tilly"];
const ECONOMIES: EconomyId[] = ["A", "B", "C"];
const POLICIES: SimPolicy[] = ["aggressive", "defensive", "retain"];

function adventure(seed: string, economy: EconomyId, party: number): CreateOptions {
  return {
    seed,
    economy,
    settings: { difficulty: 2, complexity: 2, durationRooms: 6 },
    seats: HEROES.slice(0, party).map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: "sim" })),
  };
}

function summarize(label: string, count: number, economy: EconomyId, policy: SimPolicy) {
  const totals = { wins: 0, losses: 0, cutoffs: 0, errors: 0, rounds: 0, played: 0, drawn: 0, defended: 0, restored: 0, extracted: 0, revived: 0 };
  for (let index = 0; index < count; index += 1) {
    const party = [1, 2, 4][index % 3]!;
    const result = runSeed(adventure(`eco-${index}`, economy, party), 900, policy);
    if (result.error && result.error !== "cutoff") totals.errors += 1;
    if (result.outcome?.kind === "victory") totals.wins += 1;
    else if (result.outcome?.kind === "defeat") totals.losses += 1;
    else totals.cutoffs += 1;
    totals.rounds += result.rounds;
    totals.played += result.played;
    totals.drawn += result.drawn;
    totals.defended += result.defended;
    totals.restored += result.restored;
    totals.extracted += result.extracted;
    totals.revived += result.revived;
  }
  return {
    label,
    games: count,
    ...totals,
    winRate: totals.wins / count,
    avgRounds: totals.rounds / count,
    avgPlayed: totals.played / count,
    avgDrawn: totals.drawn / count,
  };
}

describe("economy and policy comparison", () => {
  it("runs matched seeds for economies A, B, and C and three policies", () => {
    const economies = ECONOMIES.map((economy) => summarize(`economy ${economy}`, ECONOMY_GAMES, economy, "aggressive"));
    const policies = POLICIES.map((policy) => summarize(`policy ${policy}`, POLICY_GAMES, "A", policy));
    const report = { economies, policies };
    writeFileSync("/tmp/economy-comparison.json", JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    for (const row of [...economies, ...policies]) {
      expect(row.errors, row.label).toBe(0);
      expect(row.wins + row.losses + row.cutoffs, row.label).toBe(row.games);
    }
    expect(economies.some((row) => row.wins > 0)).toBe(true);
    expect(economies.some((row) => row.losses > 0)).toBe(true);
  }, 300000);
});
