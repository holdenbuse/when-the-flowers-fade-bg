import { describe, expect, it } from "vitest";
import { diagnoseAdventure } from "@/digital/content/adventures";
import { HERO_ORDER } from "@/digital/content/cards";
import { FUSIONS } from "@/digital/content/fusions";
import { applyCommand, createGame } from "@/digital/engine/game";
import { parseCommand } from "@/digital/server/command";
import { project } from "@/digital/server/view";
import type { Command, GameState, HeroId } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };

function play(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

function adventure(heroes: string[], advancedMagic: boolean) {
  const diagnosed = diagnoseAdventure({ heroes, settings, advancedMagic, seed: "fuse" });
  expect(diagnosed.adventure, diagnosed.issues.map((issue) => issue.message).join(" ")).not.toBeNull();
  return diagnosed.adventure!;
}

function hold(state: GameState, seat: string, defId: string): string {
  const player = state.players.find((entry) => entry.id === seat)!;
  const iid = [...player.hand, ...player.deck, ...player.discard].find((card) => state.cards[card]!.defId === defId);
  expect(iid, defId).toBeTruthy();
  state.cards[iid!]!.zone = "hand";
  player.hand = [iid!, ...player.hand.filter((card) => card !== iid)];
  player.deck = player.deck.filter((card) => card !== iid);
  player.discard = player.discard.filter((card) => card !== iid);
  player.ap = 3;
  return iid!;
}

describe("fusions", () => {
  it("lists every pair once and stays hidden until both heroes have used their own mechanic", () => {
    const expected: string[] = [];
    for (let i = 0; i < HERO_ORDER.length; i += 1) {
      for (let j = i + 1; j < HERO_ORDER.length; j += 1) expected.push(`${HERO_ORDER[i]}+${HERO_ORDER[j]}`);
    }
    expect(FUSIONS.map((entry) => entry.id)).toEqual(expected);
    expect(new Set(FUSIONS.map((entry) => entry.name)).size).toBe(21);
    expect(new Set(FUSIONS.map((entry) => entry.text)).size).toBe(21);
    expect(FUSIONS.every((entry) => entry.text.startsWith("Each pays 1 Essence."))).toBe(true);
    expect(parseCommand({ seatId: "p1", command: { id: "f", type: "fusion", optionId: "orin+rowan" } })).toEqual({
      seatId: "p1",
      command: { id: "f", type: "fusion", optionId: "orin+rowan" },
    });

    const seats = [
      { id: "p1", heroId: "orin" as HeroId, controllerId: "host", name: "Orin" },
      { id: "p2", heroId: "rowan" as HeroId, controllerId: "guest", name: "Rowan" },
      { id: "p3", heroId: "tilly" as HeroId, controllerId: "open", name: "Tilly" },
    ];
    let quiet = createGame({
      seed: "fuse-off",
      settings,
      seats,
      fixture: { enemies: [{ defId: "N01", hp: 40 }] },
      adventure: adventure(["orin", "rowan", "tilly"], false),
    });
    quiet = play(quiet, { id: "g", type: "play", cardIid: hold(quiet, "p1", "ORI-01"), enemyId: quiet.enemies[0]!.id }, "p1");
    quiet = play(quiet, { id: "c", type: "play", cardIid: hold(quiet, "p2", "ROW-02"), enemyId: quiet.enemies[0]!.id }, "p2");
    expect(quiet.fusionsUsed).toBeUndefined();
    expect(project("session", quiet, "host", 0).fusions).toBeNull();
    const hidden = applyCommand(quiet, { id: "no", type: "fusion", optionId: "orin+rowan" }, "p1");
    expect(hidden.ok).toBe(false);

    let state = createGame({
      seed: "fuse-on",
      settings,
      seats,
      fixture: { enemies: [{ defId: "N01", hp: 80 }] },
      adventure: adventure(["orin", "rowan", "tilly"], true),
    });
    expect(project("session", state, "host", 0).fusions?.find((entry) => entry.id === "orin+rowan")?.ready).toBe(false);
    state = play(state, { id: "g", type: "play", cardIid: hold(state, "p1", "ORI-01"), enemyId: state.enemies[0]!.id }, "p1");
    expect(state.players[0]?.signature?.progress).toBe(1);
    state = play(state, { id: "c", type: "play", cardIid: hold(state, "p2", "ROW-02"), enemyId: state.enemies[0]!.id }, "p2");
    expect(state.players[1]?.signature?.progress).toBe(1);
    const before = state.enemies[0]!.hp;
    const progress = state.players[0]!.signature!.progress;
    state = play(state, { id: "agree-1", type: "fusion", optionId: "orin+rowan" }, "p1");
    expect(state.enemies[0]!.hp).toBe(before);
    expect(state.fusionsUsed ?? []).not.toContain("orin+rowan");
    state = play(state, { id: "agree-2", type: "fusion", optionId: "orin+rowan" }, "p2");
    expect(before - state.enemies[0]!.hp).toBe(3);
    expect(state.enemies[0]!.marks.growth).toBeGreaterThan(0);
    expect(state.players[0]?.essence).toBe(0);
    expect(state.players[1]?.essence).toBe(0);
    expect(state.fusionsUsed).toContain("orin+rowan");
    expect(state.players[0]?.signature?.progress).toBe(progress);
    expect(state.log.some((event) => event.text.includes("Bloom Lens") && event.text.includes("Deal 3"))).toBe(true);
    const again = applyCommand(state, { id: "again", type: "fusion", optionId: "orin+rowan" }, "p1");
    expect(again.ok).toBe(false);
    expect(project("session", state, "host", 0).fusions?.find((entry) => entry.id === "orin+rowan")?.used).toBe(true);
  });

  it("offers no fusion to a solo hero", () => {
    const state = createGame({
      seed: "fuse-solo",
      settings,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
      fixture: { enemies: [{ defId: "N01", hp: 20 }] },
      adventure: adventure(["orin"], true),
    });
    expect(project("session", state, "host", 0).fusions).toEqual([]);
    const refused = applyCommand(state, { id: "solo", type: "fusion", optionId: "orin+rowan" }, "p1");
    expect(refused.ok).toBe(false);
  });

  it("resolves when the two contributors agree and does not wait for a third hero", () => {
    const seats = [
      { id: "p1", heroId: "orin" as HeroId, controllerId: "host", name: "Orin" },
      { id: "p2", heroId: "rowan" as HeroId, controllerId: "guest", name: "Rowan" },
      { id: "p3", heroId: "mira" as HeroId, controllerId: "ally", name: "Mira" },
    ];
    let state = createGame({
      seed: "fuse-three",
      settings,
      seats,
      fixture: { enemies: [{ defId: "N01", hp: 80 }] },
      adventure: adventure(["orin", "rowan", "mira"], true),
    });
    const miraEssence = state.players[2]!.essence;
    state = play(state, { id: "g", type: "play", cardIid: hold(state, "p1", "ORI-01"), enemyId: state.enemies[0]!.id }, "p1");
    state = play(state, { id: "c", type: "play", cardIid: hold(state, "p2", "ROW-02"), enemyId: state.enemies[0]!.id }, "p2");
    state = play(state, { id: "agree-1", type: "fusion", optionId: "orin+rowan" }, "p1");
    expect(state.fusionsUsed ?? []).not.toContain("orin+rowan");
    state = play(state, { id: "agree-2", type: "fusion", optionId: "orin+rowan" }, "p2");
    expect(state.fusionsUsed).toContain("orin+rowan");
    expect(state.players[2]?.essence).toBe(miraEssence);
    const outsider = applyCommand(state, { id: "late", type: "fusion", optionId: "orin+mira" }, "p3");
    expect(outsider.ok).toBe(false);
  });
});
