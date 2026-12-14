import { describe, expect, it } from "vitest";
import { TRAINING_PRESETS, TRAINING_SETTINGS } from "@/digital/content/training";
import { MANUAL } from "@/digital/content/manual";
import { createGame } from "@/digital/engine/game";
import { createDigital } from "@/digital/server/sessions";
import { emptyLedger } from "@/lib/memories/observe";
import { noteProgress } from "@/lib/memories/play";
import type { HeroId } from "@/digital/engine/types";

const loud = { difficulty: 5 as const, complexity: 5 as const, durationRooms: 20 as const };

describe("training lessons", () => {
  it("keeps one fixed lesson for each hero and leaves a normal game alone", async () => {
    expect(TRAINING_PRESETS).toHaveLength(7);
    expect(new Set(TRAINING_PRESETS.map((preset) => preset.heroId)).size).toBe(7);
    expect(new Set(TRAINING_PRESETS.map((preset) => preset.seed)).size).toBe(7);
    expect(MANUAL.some((entry) => entry.id === "training" && /Book of Memories/i.test(entry.text))).toBe(true);

    const quiet = await createDigital({ controllerId: "host", settings: TRAINING_SETTINGS, heroes: ["orin"], seed: "ordinary" });
    expect(quiet.view.practice).toBe(false);
    expect(quiet.view.training).toBeNull();

    for (const preset of TRAINING_PRESETS) {
      const created = await createDigital({
        controllerId: "host",
        settings: loud,
        heroes: [preset.heroId],
        seed: "client-picked",
        open: 0,
        training: preset.heroId,
      });
      expect(created.view.practice).toBe(true);
      expect(created.view.settings).toEqual(TRAINING_SETTINGS);
      expect(created.view.training).toEqual({ heroId: preset.heroId, title: preset.title, lesson: preset.lesson });
      expect(created.view.players.map((player) => player.heroId)).toEqual([preset.heroId]);
      const again = await createDigital({
        controllerId: "host",
        settings: loud,
        heroes: [preset.heroId],
        training: preset.heroId,
      });
      expect(again.view.rooms.map((room) => `${room.id}:${room.kind}`)).toEqual(created.view.rooms.map((room) => `${room.id}:${room.kind}`));
    }
  });

  it("refuses a party, an open seat, and a hero that is not the lesson", async () => {
    await expect(createDigital({ controllerId: "host", settings: loud, heroes: ["orin", "mira"], training: "orin" })).rejects.toThrow(/one hero/i);
    await expect(createDigital({ controllerId: "host", settings: loud, heroes: ["orin"], open: 1, training: "orin" })).rejects.toThrow(/one hero/i);
    await expect(createDigital({ controllerId: "host", settings: loud, heroes: ["mira"], training: "orin" })).rejects.toThrow(/one hero/i);
    await expect(createDigital({ controllerId: "host", settings: loud, heroes: ["orin"], training: "nope" as HeroId })).rejects.toThrow(/not available/i);
  });

  it("does not write a victory into the Book of Memories", async () => {
    const state = createGame({
      seed: "training-orin",
      settings: TRAINING_SETTINGS,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host" }],
      training: "orin",
    });
    expect(state.practice).toBe(true);
    expect(state.training).toBe("orin");
    state.outcome = { kind: "victory", reason: "The lesson ends." };
    const ledger = emptyLedger("lesson", 1, "last-blossom", "2026-12-14T00:00:00.000Z", []);
    const back = await noteProgress({ ledger, before: null, after: state, events: [], command: null, seatId: null, outcome: "victory" });
    expect(back).toBe(ledger);
    expect(ledger.journaled).toBe(false);
  });
});
