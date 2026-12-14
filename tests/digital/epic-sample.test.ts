import { describe, expect, it } from "vitest";
import { HERO_ORDER } from "@/digital/content/cards";
import { castleRooms } from "@/digital/engine/economy";
import { runSeed } from "@/digital/sim/policy";
import type { HeroId } from "@/digital/engine/types";

describe("epic matched seeds", () => {
  it("replays the duration-20 slice of the matrix", () => {
    const difficulties = [1, 2, 3, 4, 5] as const;
    const complexities = [1, 2, 3, 4, 5] as const;
    const durations = [4, 6, 10, 15, 20] as const;
    const parties = [1, 2, 3, 4, 5, 6] as const;
    let index = 0;
    let wins = 0;
    let losses = 0;
    let cutoffs = 0;
    const reasons = new Map<string, number>();
    const started = Date.now();
    for (const difficulty of difficulties) {
      for (const complexity of complexities) {
        for (const durationRooms of durations) {
          for (const party of parties) {
            const current = index;
            index += 1;
            if (durationRooms !== 20) continue;
            const heroes: HeroId[] = Array.from({ length: party }, (_, seat) => HERO_ORDER[(`matrix-${current}`.length + seat) % HERO_ORDER.length]!);
            const result = runSeed({
              seed: `matrix-${current}`,
              settings: { difficulty, complexity, durationRooms },
              seats: heroes.map((heroId, seat) => ({ id: `p${seat + 1}`, heroId, controllerId: "sim" })),
            }, Math.max(3200, castleRooms(durationRooms) * party * 40));
            const reason = result.outcome?.reason ?? result.error ?? "none";
            reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
            if (result.outcome?.kind === "victory") wins += 1;
            else if (result.outcome?.kind === "defeat") losses += 1;
            else cutoffs += 1;
          }
        }
      }
    }
    console.log(JSON.stringify({ wins, losses, cutoffs, ms: Date.now() - started, reasons: [...reasons.entries()] }));
    expect(wins + losses + cutoffs).toBe(150);
    expect(cutoffs).toBe(0);
    expect(wins).toBe(10);
    expect(losses).toBe(140);
  }, 600000);
});
