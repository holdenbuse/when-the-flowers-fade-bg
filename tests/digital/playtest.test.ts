import { describe, expect, it } from "vitest";
import { CARDS } from "@/digital/content/cards";
import { librarySignature } from "@/digital/content/library-cards";
import { applyCommand, canForfeitRoom, createGame } from "@/digital/engine/game";
import { changeFading, hurtEnemy } from "@/digital/engine/ops";
import type { Command, CreateOptions, GameState } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 3 as const, durationRooms: 6 as const };

function options(seed: string, heroes: CreateOptions["seats"][number]["heroId"][] = ["orin", "mira"]): CreateOptions {
  return { seed, settings, seats: heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: "local", name: heroId })) };
}

function play(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

describe("playtest corrections", () => {
  it("keeps one mechanical effect out of two collections", () => {
    const groups = new Map<string, string[]>();
    for (const card of CARDS) {
      if (card.kind === "corruption" || card.kind === "evolution") continue;
      const list = groups.get(librarySignature(card)) ?? [];
      list.push(`${card.collection}:${card.id}`);
      groups.set(librarySignature(card), list);
    }
    const clones = [...groups.values()].filter((list) => new Set(list.map((entry) => entry.split(":")[0])).size > 1);
    expect(clones, clones.map((list) => list.join(" | ")).join("\n")).toEqual([]);
  });

  it("puts a corruption card in the discard when the hand is already full", () => {
    const state = createGame({ ...options("corrupt-cap", ["orin"]), settings: { difficulty: 1, complexity: 4, durationRooms: 4 } });
    const player = state.players[0]!;
    while (player.hand.length < 6 && player.deck.length > 0) {
      const iid = player.deck.pop()!;
      player.hand.push(iid);
      state.cards[iid]!.zone = "hand";
    }
    expect(player.hand).toHaveLength(6);
    state.fading = 1;
    changeFading(state, 1, "p1");
    expect(player.hand).toHaveLength(6);
    expect(player.discard.some((iid) => state.cards[iid]?.defId.startsWith("COR-"))).toBe(true);
  });

  it("revives downed heroes at half health when the fight ends, once", () => {
    let state = createGame({ ...options("revive", ["orin", "mira"]), fixture: { enemies: [{ defId: "N01", hp: 1 }, { defId: "N02", hp: 4 }] } });
    state.players[1]!.hp = 0;
    state.players[1]!.downed = true;
    state = play(state, { id: "kill", type: "strike", enemyId: state.enemies[0]!.id });
    expect(state.players[1]!.downed).toBe(true);
    expect(state.enemies[1]!.defeated).toBe(false);
    state.enemies[1]!.hp = 1;
    state = play(state, { id: "kill-2", type: "strike", enemyId: state.enemies[1]!.id });
    expect(state.players[1]!.downed).toBe(false);
    expect(state.players[1]!.hp).toBe(6);
    expect(state.players[1]!.combatLocked).toBe(true);
    expect(state.players[0]!.hp).toBe(12);
    const locked = applyCommand(state, { id: "early", type: "strike", enemyId: "none" }, "p2");
    expect(locked.ok).toBe(false);
    state.players[1]!.hp = 0;
    state.players[1]!.downed = true;
    state = play(state, { id: "rest", type: "finish" });
    expect(state.players[1]!.downed).toBe(true);
  });

  it("does not revive a party that is already wiped", () => {
    const state = createGame({ ...options("wipe", ["orin"]), fixture: { enemies: [{ defId: "N01", hp: 3 }] } });
    state.players[0]!.hp = 0;
    state.players[0]!.downed = true;
    hurtEnemy(state, state.enemies[0]!, 3, "p1");
    expect(state.players[0]!.downed).toBe(true);
    expect(state.players[0]!.hp).toBe(0);
    expect(state.outcome?.kind).not.toBe("victory");
  });

  it("keeps cards between rounds and does not mint Essence for waiting", () => {
    let state = createGame({ ...options("hand", ["orin"]), settings: { difficulty: 1, complexity: 1, durationRooms: 4 } });
    const before = state.players[0]!.hand.length;
    const essence = state.players[0]!.essence;
    state = play(state, { id: "f1", type: "finish" });
    state = play(state, { id: "f2", type: "finish" });
    expect(state.players[0]!.hand.length).toBe(before);
    expect(state.players[0]!.essence).toBe(essence);
    expect(state.players[0]!.mana).toBe(2);
  });

  it("branches, stays reachable, and blocks a forfeit that would strand the castle", () => {
    let state = createGame(options("fork", ["orin"]));
    const hall = state.rooms[0]!;
    expect(hall.links.length).toBeGreaterThan(1);
    const seen = new Set<string>();
    const queue = [hall.id];
    while (queue.length > 0) {
      const id = queue.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const link of state.rooms.find((room) => room.id === id)!.links) queue.push(link);
    }
    expect(seen.size).toBe(state.rooms.length);
    expect(state.rooms.some((room) => room.kind === "final")).toBe(true);
    const library = state.rooms.find((room) => room.kind === "library")!;
    state = play(state, { id: "in", type: "move", roomId: library.id });
    expect(canForfeitRoom(state)).toBe(true);
    state = play(state, { id: "take", type: "decide", optionId: "essence" });
    expect(state.rooms.find((room) => room.id === library.id)!.lost).toBe(true);
    expect(state.players[0]!.essence).toBe(3);
    let guard = 0;
    while (canForfeitRoom(state) && guard < 30) {
      const next = state.rooms.find((room) => room.decision === "pending" && !room.lost && room.id !== library.id);
      if (!next) break;
      state.players[0]!.roomId = next.id;
      state = play(state, { id: `take-${guard}`, type: "decide", optionId: "essence" });
      guard += 1;
    }
    expect(guard).toBeGreaterThan(0);
    while (canForfeitRoom(state)) {
      const spare = state.rooms.find((room) => room.eligible && !room.lost && !room.restored && room.kind !== "combat");
      expect(spare, "an eligible room remains to give up").toBeTruthy();
      spare!.lost = true;
    }
    expect(canForfeitRoom(state)).toBe(false);
    const fight = state.rooms.find((room) => room.kind === "combat")!;
    fight.cleared = true;
    fight.spawned = true;
    fight.decision = "pending";
    state.players[0]!.roomId = fight.id;
    const blocked = applyCommand(state, { id: "no", type: "decide", optionId: "essence" }, "p1");
    expect(blocked.ok).toBe(false);
    expect(blocked.message).toMatch(/rooms/i);
    const kept = applyCommand(state, { id: "yes", type: "decide", optionId: "restore" }, "p1");
    expect(kept.ok).toBe(true);
  });

  it("asks the whole party before an irreversible room choice", () => {
    let state = createGame(options("party", ["orin", "mira"]));
    const library = state.rooms.find((room) => room.kind === "library")!;
    state = play(state, { id: "in", type: "move", roomId: library.id });
    state = play(state, { id: "ask", type: "decide", optionId: "essence" });
    expect(state.pending?.kind).toBe("consent");
    expect(state.rooms.find((room) => room.id === library.id)!.lost).toBe(false);
    state = play(state, { id: "yes-1", type: "answer", optionId: "yes" }, "p1");
    expect(state.rooms.find((room) => room.id === library.id)!.lost).toBe(false);
    state = play(state, { id: "yes-2", type: "answer", optionId: "yes" }, "p2");
    expect(state.rooms.find((room) => room.id === library.id)!.lost).toBe(true);
  });
});
