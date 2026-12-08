import { describe, expect, it } from "vitest";
import { forbiddenKeysIn } from "@/lib/domain/public";
import type { AdventureSettings } from "@/lib/domain/public";
import { startTable } from "@/tests/helpers";

const difficulties = [1, 2, 3, 4, 5] as const;
const complexities = [1, 2, 3, 4, 5] as const;
const durations = [4, 6, 10, 15, 20] as const;
const playerCounts = [1, 3, 6] as const;

describe("playtest matrix", () => {
  it("opens a castle for every player count, difficulty, duration, and complexity", async () => {
    for (const playerCount of playerCounts) {
      for (const difficulty of difficulties) {
        for (const complexity of complexities) {
          for (const durationRooms of durations) {
            const settings: Partial<AdventureSettings> = { difficulty, complexity, durationRooms };
            const table = await startTable(playerCount, settings);
            const snapshot = table.started.snapshot!;
            expect(snapshot.rooms).toHaveLength(durationRooms);
            expect(snapshot.players).toHaveLength(playerCount);
            expect(snapshot.players.every((player) => player.characterName)).toBe(true);
            expect(forbiddenKeysIn(snapshot)).toEqual([]);
            expect(snapshot.fadingInstruction.toLowerCase()).toContain("never");
            expect(snapshot.restoreGoal).toBeGreaterThan(0);
          }
        }
      }
    }
  }, 60_000);
});
