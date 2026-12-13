import { describe, expect, it } from "vitest";
import { applyCommand, createGame } from "@/digital/engine/game";
import { resolveIntention } from "@/digital/engine/enemy";
import { hurtEnemy } from "@/digital/engine/ops";
import type { Command, CreateOptions, GameState } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 3 as const, durationRooms: 10 as const };

function options(seed: string, heroes: CreateOptions["seats"][number]["heroId"][] = ["orin"], extra: Partial<CreateOptions> = {}): CreateOptions {
  return { seed, settings, seats: heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: "host", name: heroId })), ...extra };
}

function play(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

function refuse(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok).toBe(false);
  return result;
}

function hold(state: GameState, defId: string, zone: "hand" | "discard" = "hand") {
  const player = state.players[0]!;
  const iid = `c${state.nextIid++}`;
  state.cards[iid] = { iid, defId, ownerId: player.id, zone };
  player[zone].push(iid);
  return iid;
}

describe("castle equipment, travel, essence, harmony, and treasure", () => {
  it("equips two items, replaces a chosen one, and refuses a duplicate", () => {
    let state = createGame(options("equip"));
    const first = hold(state, "ARTI-01");
    const second = hold(state, "ARTI-02");
    state = play(state, { id: "e1", type: "play", cardIid: first });
    state = play(state, { id: "e2", type: "play", cardIid: second });
    expect(state.players[0]!.equipped).toEqual([first, second]);
    const third = hold(state, "ARTI-05");
    expect(refuse(state, { id: "e3", type: "play", cardIid: third }).message).toMatch(/replace/i);
    state = play(state, { id: "e4", type: "play", cardIid: third, choiceId: first });
    expect(state.players[0]!.equipped).toEqual([second, third]);
    expect(state.players[0]!.discard).toContain(first);
    const copy = hold(state, "ARTI-02");
    expect(refuse(state, { id: "e5", type: "play", cardIid: copy, choiceId: second }).message).toMatch(/already wear/i);
  });

  it("triggers an item once a round, and unequipping does not refresh it", () => {
    let state = createGame(options("trigger", ["orin"], { fixture: { enemies: [{ defId: "N01", hp: 20 }] } }));
    const iid = hold(state, "ARTI-01");
    state = play(state, { id: "e", type: "play", cardIid: iid });
    expect(refuse(state, { id: "t0", type: "trigger", cardIid: iid, enemyId: state.enemies[0]!.id }).ok).toBe(false);
    state.cards[iid]!.usedThisRound = false;
    const before = state.enemies[0]!.hp;
    state = play(state, { id: "t1", type: "trigger", cardIid: iid, enemyId: state.enemies[0]!.id });
    expect(state.enemies[0]!.hp).toBe(before - 2);
    expect(refuse(state, { id: "t2", type: "trigger", cardIid: iid, enemyId: state.enemies[0]!.id }).ok).toBe(false);
    state.enemies[0]!.defeated = true;
    state.enemies[0]!.hp = 0;
    state = play(state, { id: "off", type: "unequip", cardIid: iid });
    expect(state.cards[iid]!.usedThisRound).toBe(true);
    expect(state.cards[iid]!.zone).toBe("discard");
  });

  it("spends a Prismatic Lens charge", () => {
    let state = createGame(options("lens", ["orin"], { fixture: { enemies: [{ defId: "N01", hp: 30 }] } }));
    const iid = hold(state, "ARTI-13");
    state = play(state, { id: "e", type: "play", cardIid: iid });
    state.cards[iid]!.usedThisRound = false;
    const before = state.enemies[0]!.hp;
    state = play(state, { id: "t", type: "trigger", cardIid: iid, enemyId: state.enemies[0]!.id });
    expect(state.enemies[0]!.hp).toBe(before - 5);
    expect(state.cards[iid]!.charges).toBe(2);
  });

  it("fast travel spends the whole turn and refuses a partial turn or a fight", () => {
    let state = createGame(options("travel"));
    const library = state.rooms.find((room) => room.kind === "library")!;
    expect(refuse(state, { id: "early", type: "travel", roomId: library.id }).message).toMatch(/already found/i);
    state = play(state, { id: "walk", type: "move", roomId: library.id });
    expect(refuse(state, { id: "short", type: "travel", roomId: "room-0" }).message).toMatch(/full 3 AP/i);
    state = play(state, { id: "fin", type: "finish" });
    state = play(state, { id: "leave", type: "finish" });
    expect(state.players[0]!.ap).toBe(3);
    state = play(state, { id: "back", type: "travel", roomId: "room-0" });
    expect(state.players[0]!.roomId).toBe("room-0");
    expect(state.players[0]!.ap).toBe(0);
    expect(refuse(state, { id: "twice", type: "travel", roomId: library.id }).ok).toBe(false);
    state.players[0]!.ap = 3;
    state.players[0]!.downed = true;
    expect(refuse(state, { id: "down", type: "travel", roomId: library.id }).message).toMatch(/down/i);
  });

  it("refuses a Library purchase from a hero who is not standing there", () => {
    let state = createGame(options("shop", ["orin"], { settings: { difficulty: 1, complexity: 1, durationRooms: 4 } }));
    const library = state.rooms.find((room) => room.kind === "library")!;
    state = play(state, { id: "walk", type: "move", roomId: library.id });
    state = play(state, { id: "fin", type: "finish" });
    expect(state.phase).toBe("library");
    state.players[0]!.roomId = "room-0";
    state.players[0]!.essence = 15;
    const offer = state.market[0]!.offers[0]!;
    expect(refuse(state, { id: "buy", type: "buy", offerId: offer.id }).message).toMatch(/standing in the Library/i);
  });

  it("moves Essence without creating any", () => {
    let state = createGame(options("gift", ["orin", "rowan"]));
    state.players[0]!.essence = 5;
    state.players[1]!.essence = 4;
    state = play(state, { id: "g", type: "gift", allyId: "p2", amount: 2 });
    expect(state.players[0]!.essence).toBe(3);
    expect(state.players[1]!.essence).toBe(6);
    state.players[1]!.essence = 14;
    expect(refuse(state, { id: "cap", type: "gift", allyId: "p2", amount: 2 }).message).toMatch(/Only 1 Essence/);
    expect(refuse(state, { id: "self", type: "gift", allyId: "p1", amount: 1 }).message).toMatch(/another hero/i);
    expect(state.players[0]!.essence + state.players[1]!.essence).toBe(17);
  });

  it("spends Harmony and clears it when the encounter ends", () => {
    let state = createGame(options("harmony", ["orin"], { fixture: { enemies: [{ defId: "N01", hp: 3 }] } }));
    state.harmony = 6;
    const ward = state.players[0]!.ward;
    state = play(state, { id: "h", type: "harmony", amount: 2 });
    expect(state.harmony).toBe(4);
    expect(state.players[0]!.ward).toBe(ward + 2);
    expect(refuse(state, { id: "h2", type: "harmony", amount: 6 }).ok).toBe(false);
    hurtEnemy(state, state.enemies[0]!, 3, "p1");
    expect(state.harmony).toBe(0);
  });

  it("claims one treasure from a treasury and refuses a second claim", () => {
    let state = createGame(options("treasure"));
    const room = state.rooms.find((entry) => entry.kind === "treasury")!;
    expect(room.treasure?.offers).toHaveLength(2);
    state.players[0]!.roomId = room.id;
    const first = room.treasure!.offers[0]!;
    state = play(state, { id: "c1", type: "claim", optionId: first });
    const claimed = state.rooms.find((entry) => entry.id === room.id)!;
    expect(claimed.treasure!.claimed).toBe(true);
    expect(refuse(state, { id: "c2", type: "claim", optionId: claimed.treasure!.offers[1]! }).message).toMatch(/no unclaimed/i);
    const elite = state.rooms.find((entry) => entry.kind === "elite")!;
    elite.cleared = false;
    state.players[0]!.roomId = elite.id;
    expect(refuse(state, { id: "c3", type: "claim", optionId: elite.treasure!.offers[0]! }).message).toMatch(/Clear the room/i);
  });

  it("adds enemy damage on high difficulty and high Fading", () => {
    const loss = (difficulty: 1 | 5, fading: number) => {
      const state = createGame(options(`pressure-${difficulty}-${fading}`, ["orin"], {
        settings: { difficulty, complexity: 1, durationRooms: 4 },
        fixture: { enemies: [{ defId: "N01", hp: 8 }] },
      }));
      state.fading = fading;
      const enemy = state.enemies[0]!;
      enemy.intention = { actionId: "A01", targetIds: ["p1"], global: false, text: "Strike." };
      const before = state.players[0]!.hp;
      resolveIntention(state, enemy);
      return before - state.players[0]!.hp;
    };
    const calm = loss(1, 0);
    expect(loss(5, 0)).toBe(calm + 1);
    expect(loss(1, 4)).toBe(calm + 1);
    expect(loss(1, 7)).toBe(calm + 2);
  });
});
