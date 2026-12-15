import { describe, expect, it } from "vitest";
import { castleRooms, fadingLimitFor, longRoadMend, RESTORE_GOALS } from "@/digital/engine/economy";
import { applyCommand, createGame } from "@/digital/engine/game";
import type { GameState } from "@/digital/engine/types";

const LENGTHS = [4, 6, 10, 15, 20] as const;
const FIGHTS = new Set(["combat", "minor", "elite", "final"]);

function reach(state: GameState): number {
  const seen = new Set<string>();
  const queue = [state.rooms[0]!.id];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const link of state.rooms.find((room) => room.id === id)!.links) queue.push(link);
  }
  return seen.size;
}

function signature(state: GameState): string {
  return state.rooms.map((room) => `${room.kind}:${[...room.links].sort().join(",")}`).join(";");
}

describe("greater castle", () => {
  it("doubles every standard length across 1000 seeds", () => {
    for (const duration of LENGTHS) {
      for (let index = 0; index < 1000; index += 1) {
        const seed = `greater-${duration}-${index}`;
        const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: duration };
        const state = createGame({ seed, settings, seats: [{ id: "p1", heroId: "orin", controllerId: "host" }] });
        expect(state.rooms).toHaveLength(castleRooms(duration));
        expect(state.restoreGoal).toBe(RESTORE_GOALS[duration]);
        expect(reach(state)).toBe(state.rooms.length);
        expect(state.rooms.filter((room) => room.eligible).length).toBeGreaterThan(state.restoreGoal);
        expect(state.rooms[0]!.links.length).toBeGreaterThan(1);
        expect(state.rooms.some((room) => room.kind === "library")).toBe(true);
        expect(state.rooms.some((room) => room.kind === "sanctuary")).toBe(true);
        expect(state.rooms.some((room) => room.kind === "treasury")).toBe(true);
        expect(state.rooms.some((room) => room.kind === "final")).toBe(true);
        expect(state.rooms.filter((room) => FIGHTS.has(room.kind)).length).toBeLessThan(state.rooms.length - 2);
        if (index === 0) {
          const again = createGame({ seed, settings, seats: [{ id: "p1", heroId: "orin", controllerId: "host" }] });
          expect(signature(again)).toBe(signature(state));
        }
      }
    }
  }, 30000);

  it("keeps the short fading loss at 10 and raises it when the castle grows", () => {
    expect(fadingLimitFor(4)).toBe(10);
    expect(fadingLimitFor(6)).toBe(10);
    expect(fadingLimitFor(10)).toBe(12);
    expect(fadingLimitFor(20)).toBe(24);
    expect(castleRooms(4)).toBe(8);
    expect(castleRooms(20)).toBe(40);
  });

  it("mends a standing hero after a fight only on an epic castle", () => {
    expect(longRoadMend(4)).toBe(0);
    expect(longRoadMend(6)).toBe(0);
    expect(longRoadMend(10)).toBe(0);
    expect(longRoadMend(15)).toBe(0);
    expect(longRoadMend(20)).toBe(3);
    for (const durationRooms of [4, 20] as const) {
      const state = createGame({
        seed: "long-road",
        settings: { difficulty: 1, complexity: 1, durationRooms },
        seats: [{ id: "p1", heroId: "orin", controllerId: "host" }],
        fixture: { enemies: [{ defId: "N01", hp: 1 }] },
      });
      state.players[0]!.hp = 8;
      const result = applyCommand(state, { id: "kill", type: "strike", enemyId: state.enemies[0]!.id }, "p1");
      expect(result.ok, result.message).toBe(true);
      expect(result.state.players[0]!.hp).toBe(durationRooms === 20 ? 11 : 8);
      expect(result.state.encountersCleared).toBe(1);
    }
  });
});
