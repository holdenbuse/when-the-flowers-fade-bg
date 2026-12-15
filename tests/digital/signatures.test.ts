import { describe, expect, it } from "vitest";
import { diagnoseAdventure } from "@/digital/content/adventures";
import { SIGNATURES } from "@/digital/content/signatures";
import { applyCommand, createGame } from "@/digital/engine/game";
import { project } from "@/digital/server/view";
import { parseCommand } from "@/digital/server/command";
import type { Command, GameState } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };

function play(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

function adventure(heroes: string[], advancedMagic: boolean) {
  const diagnosed = diagnoseAdventure({ heroes, settings, advancedMagic, seed: "sig" });
  expect(diagnosed.adventure, diagnosed.issues.map((issue) => issue.message).join(" ")).not.toBeNull();
  return diagnosed.adventure!;
}

let growN = 0;

function grow(state: GameState, n: number) {
  for (let i = 0; i < n; i += 1) {
    const orin = state.players[0]!;
    const iid = [...orin.hand, ...orin.deck, ...orin.discard].find((card) => state.cards[card]!.defId === "ORI-01");
    expect(iid).toBeTruthy();
    state.cards[iid!]!.zone = "hand";
    orin.hand = [iid!, ...orin.hand.filter((card) => card !== iid)];
    orin.deck = orin.deck.filter((card) => card !== iid);
    orin.discard = orin.discard.filter((card) => card !== iid);
    orin.ap = 3;
    state.enemies[0]!.marks.growth = 0;
    growN += 1;
    state = play(state, { id: `grow-${growN}`, type: "play", cardIid: iid!, enemyId: state.enemies[0]!.id });
  }
  return state;
}

describe("signatures", () => {
  it("stays off without Advanced Magic and resolves once after three Growth applications", () => {
    expect(SIGNATURES).toHaveLength(7);
    expect(parseCommand({ seatId: "p1", command: { id: "s", type: "signature" } })).toEqual({ seatId: "p1", command: { id: "s", type: "signature" } });

    let quiet = createGame({
      seed: "sig-off",
      settings,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
      fixture: { enemies: [{ defId: "N01", hp: 40 }] },
      adventure: adventure(["orin"], false),
    });
    quiet = grow(quiet, 3);
    expect(quiet.players[0]?.signature).toBeUndefined();
    const refused = applyCommand(quiet, { id: "no-sig", type: "signature" }, "p1");
    expect(refused.ok).toBe(false);
    expect(project("session", quiet, "host", 0).players[0]?.signature).toBeNull();

    let state = createGame({
      seed: "sig-on",
      settings,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
      fixture: { enemies: [{ defId: "N01", hp: 40 }] },
      adventure: adventure(["orin"], true),
    });
    state = grow(state, 2);
    expect(state.players[0]?.signature?.progress).toBe(2);
    expect(state.players[0]?.signature?.ready).toBe(false);
    state.players[0]!.ap = 1;
    const defended = play(state, { id: "defend", type: "defend" });
    expect(defended.players[0]?.signature?.progress).toBe(2);
    state = grow(defended, 1);
    expect(state.players[0]?.signature?.ready).toBe(true);
    expect(state.players[0]?.signature?.progress).toBe(3);
    state.enemies[0]!.marks.growth = 0;
    const before = state.enemies[0]!.hp;
    state = play(state, { id: "cast", type: "signature" });
    expect(before - state.enemies[0]!.hp).toBe(4);
    expect(state.enemies[0]!.marks.growth).toBe(2);
    expect(state.players[0]?.essence).toBe(0);
    expect(state.players[0]?.signature?.used).toBe(true);
    expect(state.players[0]?.signature?.progress).toBe(3);
    expect(state.log.some((event) => event.text.includes("blooms for 4"))).toBe(true);
    const again = applyCommand(state, { id: "again", type: "signature" }, "p1");
    expect(again.ok).toBe(false);
    expect(project("session", state, "host", 0).players[0]?.signature?.used).toBe(true);
  });

  it("waits for every seated hero and ignores an open seat", () => {
    let state = createGame({
      seed: "sig-party",
      settings,
      seats: [
        { id: "p1", heroId: "orin", controllerId: "host", name: "Orin" },
        { id: "p2", heroId: "mira", controllerId: "guest", name: "Mira" },
        { id: "p3", heroId: "tilly", controllerId: "open", name: "Tilly" },
      ],
      fixture: { enemies: [{ defId: "N01", hp: 40 }] },
      adventure: adventure(["orin", "mira", "tilly"], true),
    });
    state = grow(state, 3);
    const before = state.enemies[0]!.hp;
    state = play(state, { id: "host", type: "signature" }, "p1");
    expect(state.enemies[0]!.hp).toBe(before);
    expect(state.players[0]?.signature?.used).toBe(false);
    expect(state.log.some((event) => event.text.includes("Mira") && event.text.includes("agree"))).toBe(true);
    state = play(state, { id: "guest", type: "signature" }, "p2");
    expect(before - state.enemies[0]!.hp).toBe(4);
    expect(state.players[0]?.signature?.used).toBe(true);
  });
});
