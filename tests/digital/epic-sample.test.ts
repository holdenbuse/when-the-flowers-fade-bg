import { describe, expect, it } from "vitest";
import { HERO_ORDER } from "@/digital/content/cards";
import { castleRooms } from "@/digital/engine/economy";
import { runSeed } from "@/digital/sim/policy";
import type { HeroId } from "@/digital/engine/types";

describe("epic matched seeds", () => {
  it("keeps the shorter tiers and records the epic mend on the same seeds", () => {
    const difficulties = [1, 2, 3, 4, 5] as const;
    const complexities = [1, 2, 3, 4, 5] as const;
    const durations = [4, 6, 10, 15, 20] as const;
    const parties = [1, 2, 3, 4, 5, 6] as const;
    const expected: Record<number, { wins: number; losses: number }> = {
      4: { wins: 129, losses: 21 },
      6: { wins: 95, losses: 55 },
      10: { wins: 34, losses: 116 },
      15: { wins: 31, losses: 119 },
      20: { wins: 30, losses: 120 },
    };
    const tally = new Map<number, { wins: number; losses: number; cutoffs: number }>();
    for (const duration of durations) tally.set(duration, { wins: 0, losses: 0, cutoffs: 0 });
    let index = 0;
    const started = Date.now();
    for (const difficulty of difficulties) {
      for (const complexity of complexities) {
        for (const durationRooms of durations) {
          for (const party of parties) {
            const current = index;
            index += 1;
            const heroes: HeroId[] = Array.from({ length: party }, (_, seat) => HERO_ORDER[(`matrix-${current}`.length + seat) % HERO_ORDER.length]!);
            const result = runSeed({
              seed: `matrix-${current}`,
              settings: { difficulty, complexity, durationRooms },
              seats: heroes.map((heroId, seat) => ({ id: `p${seat + 1}`, heroId, controllerId: "sim" })),
            }, Math.max(3200, castleRooms(durationRooms) * party * 40));
            const row = tally.get(durationRooms)!;
            if (result.outcome?.kind === "victory") row.wins += 1;
            else if (result.outcome?.kind === "defeat") row.losses += 1;
            else row.cutoffs += 1;
          }
        }
      }
    }
    console.log(JSON.stringify({ ms: Date.now() - started, tally: [...tally.entries()] }));
    for (const duration of durations) {
      const row = tally.get(duration)!;
      expect(row.cutoffs, `duration ${duration}`).toBe(0);
      expect(row.wins, `duration ${duration}`).toBe(expected[duration]!.wins);
      expect(row.losses, `duration ${duration}`).toBe(expected[duration]!.losses);
    }
  }, 600000);
});
