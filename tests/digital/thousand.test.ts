import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HERO_ORDER } from "@/digital/content/cards";
import { castleRooms } from "@/digital/engine/economy";
import { replay } from "@/digital/engine/game";
import { runSeed } from "@/digital/sim/policy";
import type { CreateOptions, DigitalSettings, HeroId } from "@/digital/engine/types";

function adventure(seed: string, settings: DigitalSettings, count: number): CreateOptions {
  const heroes: HeroId[] = Array.from({ length: count }, (_, index) => HERO_ORDER[(seed.length + index) % HERO_ORDER.length]!);
  return { seed, settings, seats: heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: "sim" })) };
}

describe("milestone 11 exact simulator", () => {
  it("plays 1000 finished games on the real engine and replays a sample", () => {
    const difficulties = [1, 2, 3, 4, 5] as const;
    const complexities = [1, 2, 3, 4, 5] as const;
    const durations = [4, 6, 10, 15, 20] as const;
    const results: { seed: string; kind: string; difficulty: number; party: number; duration: number; rounds: number; commands: number; error?: string; trace?: string }[] = [];
    let win: { result: ReturnType<typeof runSeed>; options: CreateOptions } | null = null;
    let loss: { result: ReturnType<typeof runSeed>; options: CreateOptions } | null = null;
    let index = 0;
    for (const difficulty of difficulties) {
      for (const complexity of complexities) {
        for (const durationRooms of durations) {
          for (const party of [1, 2, 3, 4, 5, 6] as const) {
            if (results.length >= 1000) break;
            const settings = { difficulty, complexity, durationRooms };
            const options = adventure(`matrix-${index}`, settings, party);
            const result = runSeed(options, Math.max(3200, castleRooms(durationRooms) * party * 40));
            if (!win && result.outcome?.kind === "victory") win = { result, options };
            if (!loss && result.outcome?.kind === "defeat") loss = { result, options };
            results.push({ seed: options.seed, kind: result.outcome?.kind ?? "cutoff", difficulty, party, duration: durationRooms, rounds: result.rounds, commands: result.commands, error: result.error, trace: result.trace });
            index += 1;
          }
        }
      }
    }
    while (results.length < 1000) {
      const options = adventure(`extra-${results.length}`, { difficulty: ((results.length % 5) + 1) as 1 | 2 | 3 | 4 | 5, complexity: 1, durationRooms: 4 }, 1 + (results.length % 4));
      const result = runSeed(options, 3200);
      if (!win && result.outcome?.kind === "victory") win = { result, options };
      if (!loss && result.outcome?.kind === "defeat") loss = { result, options };
      results.push({ seed: options.seed, kind: result.outcome?.kind ?? "cutoff", difficulty: options.settings.difficulty, party: options.seats.length, duration: options.settings.durationRooms, rounds: result.rounds, commands: result.commands, error: result.error, trace: result.trace });
    }
    const cutoffs = results.filter((entry) => entry.kind === "cutoff");
    if (cutoffs.length) console.log(cutoffs.map((entry) => `${entry.seed} d${entry.difficulty} p${entry.party} rooms${entry.duration} r${entry.rounds} c${entry.commands}\n${entry.trace ?? ""}`).join("\n---\n"));
    const wins = results.filter((entry) => entry.kind === "victory").length;
    const losses = results.filter((entry) => entry.kind === "defeat").length;
    const bucket = (key: "difficulty" | "party" | "duration") => {
      const groups = new Map<number, { games: number; wins: number }>();
      for (const entry of results) {
        const value = entry[key];
        const group = groups.get(value) ?? { games: 0, wins: 0 };
        group.games += 1;
        if (entry.kind === "victory") group.wins += 1;
        groups.set(value, group);
      }
      return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([value, group]) => ({ value, ...group }));
    };
    writeFileSync("/tmp/balance.json", JSON.stringify({ games: results.length, wins, losses, cutoffs: cutoffs.length, byDifficulty: bucket("difficulty"), byParty: bucket("party"), byDuration: bucket("duration"), rounds: results.map((entry) => entry.rounds), commands: results.map((entry) => entry.commands) }));
    expect(results).toHaveLength(1000);
    expect(cutoffs.map((entry) => entry.error)).toEqual([]);
    expect(wins).toBeGreaterThan(0);
    expect(losses).toBeGreaterThan(0);
    expect(win && loss).toBeTruthy();
    for (const sample of [win!, loss!]) {
      const again = replay(sample.options, sample.result.script);
      expect(again.hash).toBe(sample.result.hash);
      expect(again.state.outcome?.kind).toBe(sample.result.outcome?.kind);
    }
  }, 600000);
});
