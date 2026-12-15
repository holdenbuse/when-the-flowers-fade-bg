import { describe, expect, it } from "vitest";
import { CHAMBER_PRESETS, diagnoseChamber } from "@/digital/content/training-chamber";
import { TRAINING_SETTINGS } from "@/digital/content/training";
import { applyCommand, createGame } from "@/digital/engine/game";
import { commandDigital, createDigital, resetDigital } from "@/digital/server/sessions";
import { emptyLedger } from "@/lib/memories/observe";
import { noteProgress } from "@/lib/memories/play";

describe("training chamber", () => {
  it("keeps seven fixed lessons and explains a bad custom setup", () => {
    expect(CHAMBER_PRESETS).toHaveLength(7);
    for (const preset of CHAMBER_PRESETS) {
      const diagnosed = diagnoseChamber({ presetId: preset.presetId });
      expect(diagnosed.issues).toEqual([]);
      expect(diagnosed.chamber?.presetId).toBe(preset.presetId);
      expect(diagnosed.chamber?.heroes).toEqual([preset.presetId]);
    }
    const edited = diagnoseChamber({ presetId: "orin", heroes: ["mira"] });
    expect(edited.chamber).toBeNull();
    expect(edited.issues[0]?.message).toMatch(/fixed lesson/i);

    const messages = [
      diagnoseChamber({ heroes: ["orin", "orin"], enemies: [{ defId: "N01", hp: 6 }] }),
      diagnoseChamber({ heroes: ["orin"], enemies: [{ defId: "N01", boss: true, hp: 6 }, { defId: "N02", hp: 0 }, { defId: "nope" }] }),
      diagnoseChamber({ heroes: ["orin"], enemies: [{ defId: "N01", hp: 6 }], cards: [{ heroId: "orin", defId: "ROW-02" }, { heroId: "orin", defId: "ARTI-04" }] }),
      diagnoseChamber({ heroes: ["orin"], enemies: [{ defId: "N01", hp: 6 }], equipment: [{ heroId: "orin", defId: "ARTI-01" }, { heroId: "orin", defId: "ARTI-02" }, { heroId: "orin", defId: "ARTI-03" }] }),
      diagnoseChamber({ heroes: ["orin"], enemies: [{ defId: "N01", hp: 6 }], treasures: [{ heroId: "orin", defId: "NO-SUCH" }] }),
      diagnoseChamber({ heroes: ["orin"], enemies: [{ defId: "N01", hp: 6 }], resources: { mana: 9, harmony: -1 } }),
    ].flatMap((result) => result.issues.map((issue) => issue.message)).join(" ");
    expect(messages).toMatch(/listed twice/i);
    expect(messages).toMatch(/not a boss/i);
    expect(messages).toMatch(/whole number from 1 to 80/i);
    expect(messages).toMatch(/No enemy or boss is named/i);
    expect(messages).toMatch(/belongs to Rowan/i);
    expect(messages).toMatch(/is equipment/i);
    expect(messages).toMatch(/at most two/i);
    expect(messages).toMatch(/No treasure is named/i);
    expect(messages).toMatch(/Mana must be a whole number/i);
    expect(messages).toMatch(/Harmony must be a whole number/i);
  });

  it("builds a real fight and restarts it without writing the Book", async () => {
    const orin = diagnoseChamber({ presetId: "orin" }).chamber!;
    const state = createGame({
      seed: "training-chamber-orin",
      settings: TRAINING_SETTINGS,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host" }],
      chamber: orin,
    });
    expect(state.practice).toBe(true);
    expect(state.chamber).toBe(true);
    expect(state.rooms[0]?.name).toBe("Training Chamber");
    expect(state.enemies.map((enemy) => enemy.defId)).toEqual(["N01"]);
    expect(state.enemies[0]?.hp).toBe(8);
    expect(state.enemies[0]?.intention).toBeTruthy();
    expect(state.players[0]?.petal).toBe(1);
    expect(state.players[0]?.essence).toBe(3);
    expect(state.players[0]?.equipped.map((iid) => state.cards[iid]?.defId)).toEqual(["ARTI-04"]);
    const struck = applyCommand(state, { id: "tap", type: "strike", enemyId: state.enemies[0]!.id }, "p1");
    expect(struck.ok, struck.message).toBe(true);
    expect(struck.state.enemies[0]?.hp).toBe(7);
    expect(struck.state.outcome).toBeNull();
    state.outcome = { kind: "victory", reason: "The lesson ends." };
    const ledger = emptyLedger("chamber", 1, "last-blossom", "2026-12-14T00:00:00.000Z", []);
    const back = await noteProgress({ ledger, before: null, after: state, events: [], command: null, seatId: null, outcome: "victory" });
    expect(back).toBe(ledger);

    const custom = diagnoseChamber({
      heroes: ["orin", "mira"],
      enemies: [{ defId: "hollow-king", boss: true, hp: 20 }],
      cards: [{ heroId: "orin", defId: "ORI-01", zone: "hand" }],
      equipment: [{ heroId: "mira", defId: "ARTI-02" }],
      treasures: [{ heroId: "mira", defId: "TRS-C03" }],
      resources: { mana: 4, ap: 1 },
    });
    expect(custom.issues).toEqual([]);
    const created = await createDigital({
      controllerId: "host",
      settings: TRAINING_SETTINGS,
      heroes: ["orin", "mira"],
      chamber: custom.chamber,
    });
    expect(created.view.practice).toBe(true);
    expect(created.view.training?.chamber).toBe(true);
    expect(created.view.training?.title).toBe("Custom chamber");
    expect(created.view.players.map((player) => player.heroId)).toEqual(["orin", "mira"]);
    const orinSeat = created.view.players.find((player) => player.heroId === "orin")!;
    const miraSeat = created.view.players.find((player) => player.heroId === "mira")!;
    expect(orinSeat.hand?.some((card) => card.name === "Wild Growth")).toBe(true);
    expect(miraSeat.equipped.map((item) => item.name)).toContain("Bulwark Plate");
    expect(created.view.enemies.some((enemy) => enemy.boss)).toBe(true);

    const defended = await commandDigital(created.id, "host", { id: "d1", type: "defend" }, orinSeat.id);
    expect(defended.ok, defended.message).toBe(true);
    expect(defended.view.players.find((player) => player.heroId === "orin")?.ap).toBe(0);
    const restarted = await resetDigital(created.id, "host");
    expect(restarted?.practice).toBe(true);
    expect(restarted?.training?.chamber).toBe(true);
    expect(restarted?.players.find((player) => player.heroId === "orin")?.ap).toBe(1);
    expect(restarted?.players.find((player) => player.heroId === "mira")?.equipped.map((item) => item.name)).toContain("Bulwark Plate");
    expect(restarted?.enemies.some((enemy) => enemy.boss && enemy.hp === 20)).toBe(true);
  });

  it("ends a cleared chamber as practice and leaves the Book unchanged", async () => {
    const chamber = diagnoseChamber({ heroes: ["orin"], enemies: [{ defId: "N01", hp: 1 }] }).chamber!;
    const state = createGame({
      seed: "training-chamber-clear",
      settings: TRAINING_SETTINGS,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host" }],
      chamber,
    });
    const cleared = applyCommand(state, { id: "end", type: "strike", enemyId: state.enemies[0]!.id }, "p1");
    expect(cleared.ok, cleared.message).toBe(true);
    expect(cleared.state.outcome).toEqual({ kind: "victory", reason: "The training fight is cleared." });
    expect(cleared.state.practice).toBe(true);
    expect(cleared.state.phase).toBe("result");
    const ledger = emptyLedger("chamber-clear", 1, "last-blossom", "2026-12-14T00:00:00.000Z", []);
    const back = await noteProgress({ ledger, before: null, after: cleared.state, events: [], command: null, seatId: null, outcome: "victory" });
    expect(back).toBe(ledger);
  });
});
