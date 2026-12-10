import { describe, expect, it } from "vitest";
import { HERO_ORDER } from "@/digital/content/cards";
import { runSeed } from "@/digital/sim/policy";
import type { CreateOptions, HeroId } from "@/digital/engine/types";

function adventure(seed: string, heroes: HeroId[], difficulty: 1 | 2 | 3 | 4 | 5 = 1): CreateOptions {
  return {
    seed,
    settings: { difficulty, complexity: 1, durationRooms: 4 },
    seats: heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: "sim" })),
    bossId: "hollow-king",
  };
}

describe("simulator smoke", () => {
  it("finishes short adventures without a rules error", () => {
    const results = [
      runSeed(adventure("solo-orin", ["orin"])),
      runSeed(adventure("solo-rowan", ["rowan"])),
      runSeed(adventure("solo-mira", ["mira"])),
      runSeed(adventure("solo-tilly", ["tilly"])),
      runSeed(adventure("pair", ["orin", "mira"])),
      runSeed(adventure("hard", ["orin"], 3)),
    ];
    for (const result of results) {
      expect(result.error, JSON.stringify(result)).toBeUndefined();
      expect(result.outcome?.kind).toMatch(/victory|defeat/);
    }
    expect(results.some((result) => result.outcome?.kind === "victory")).toBe(true);
    expect(HERO_ORDER).toHaveLength(7);
  });
});
