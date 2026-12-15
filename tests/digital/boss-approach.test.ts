import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyCommand, createGame } from "@/digital/engine/game";
import { runSeed } from "@/digital/sim/policy";
import type { Command } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };
const heroes = ["orin", "mira"] as const;
const seats = heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: "sim" }));

describe("browser boss fixture", () => {
  it("reaches the Hollow King with both heroes and leaves the finishing blows", () => {
    let found: { seed: string; script: { command: Command; seatId: string }[] } | null = null;
    for (let n = 0; n < 40; n += 1) {
      const seed = `browser-boss-${n}`;
      const sim = runSeed({ seed, settings, seats }, 1500);
      if (sim.outcome?.kind === "victory") {
        found = { seed, script: sim.script };
        break;
      }
    }
    expect(found, "a two-hero skirmish victory").toBeTruthy();
    let state = createGame({ seed: found!.seed, settings, seats });
    const approach: { command: Command; seatId: string }[] = [];
    const rest: { command: Command; seatId: string }[] = [];
    let seen = false;
    for (const step of found!.script) {
      if (seen) {
        rest.push(step);
        continue;
      }
      const result = applyCommand(state, step.command, step.seatId);
      expect(result.ok, result.message).toBe(true);
      state = result.state;
      approach.push(step);
      if (state.enemies.some((enemy) => enemy.boss && !enemy.defeated)) seen = true;
    }
    expect(seen).toBe(true);
    expect(rest.length).toBeGreaterThan(0);
    expect(state.outcome).toBeNull();
    expect(state.players.filter((player) => !player.downed && player.hp > 0)).toHaveLength(2);
    writeFileSync("/tmp/boss-approach.json", JSON.stringify({ seed: found!.seed, settings, heroes, approach, rest }));
  });
});
