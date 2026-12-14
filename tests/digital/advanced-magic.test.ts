import { describe, expect, it } from "vitest";
import { BLESSINGS, CURSES, MAGIC_WHENS, blessingById, curseById, type MagicWhen } from "@/digital/content/advanced-magic";
import { diagnoseAdventure } from "@/digital/content/adventures";
import { MANUAL } from "@/digital/content/manual";
import { applyCommand, createGame } from "@/digital/engine/game";
import { addWardPlayer, changeFading, healPlayer, hurtEnemy } from "@/digital/engine/ops";
import type { GameState } from "@/digital/engine/types";

function adventure() {
  const diagnosed = diagnoseAdventure({
    heroes: ["orin"],
    settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
    advancedMagic: true,
  });
  expect(diagnosed.issues).toEqual([]);
  return diagnosed.adventure!;
}

let step = 0;

function walkTo(state: GameState, kind: string): GameState {
  let next = state;
  const target = next.rooms.find((room) => room.kind === kind);
  expect(target).toBeTruthy();
  const seen = new Set<string>();
  const path: string[] = [];
  const from = next.players[0]!.roomId;
  const queue = [[from]];
  while (queue.length > 0) {
    const route = queue.shift()!;
    const here = route[route.length - 1]!;
    if (seen.has(here)) continue;
    seen.add(here);
    if (here === target!.id) {
      path.push(...route.slice(1));
      break;
    }
    const room = next.rooms.find((entry) => entry.id === here);
    for (const link of room?.links ?? []) queue.push([...route, link]);
  }
  expect(path.length).toBeGreaterThan(0);
  for (const roomId of path) {
    const moved = applyCommand(next, { id: `walk-${step++}-${roomId}`, type: "move", roomId }, "p1");
    expect(moved.ok, moved.message).toBe(true);
    next = moved.state;
  }
  return next;
}

function fire(state: GameState, when: MagicWhen): GameState {
  const player = state.players[0]!;
  player.ap = 3;
  if (when === "heal") {
    player.hp = Math.max(1, player.hp - 2);
    healPlayer(state, player, 1, player.id);
    return state;
  }
  if (when === "ward") {
    addWardPlayer(state, player, 1);
    return state;
  }
  if (when === "kill") {
    const enemy = state.enemies.find((entry) => !entry.defeated);
    expect(enemy).toBeTruthy();
    hurtEnemy(state, enemy!, enemy!.hp + 5, player.id);
    return state;
  }
  if (when === "fading") {
    changeFading(state, 1, player.id);
    return state;
  }
  if (when === "restore") {
    const library = state.rooms.find((room) => room.kind === "library");
    expect(library).toBeTruthy();
    const stood = walkTo(state, "library");
    const restored = applyCommand(stood, { id: "restore-library", type: "decide", optionId: "restore" }, "p1");
    expect(restored.ok, restored.message).toBe(true);
    return restored.state;
  }
  if (when === "move") {
    const library = state.rooms.find((room) => room.kind === "library");
    return walkTo(state, library && state.players[0]?.roomId === library.id ? "sanctuary" : "library");
  }
  if (when === "round") {
    const finished = applyCommand(state, { id: "end-round", type: "finish" }, "p1");
    expect(finished.ok, finished.message).toBe(true);
    return finished.state;
  }
  if (when === "play") {
    const here = state.players[0]!.roomId;
    const localFight = state.enemies.some((entry) => !entry.defeated && entry.roomId === here);
    const stood = localFight ? state : walkTo(state, "combat");
    const player = stood.players[0]!;
    player.ap = 3;
    const foe = stood.enemies.find((entry) => !entry.defeated && entry.roomId === player.roomId);
    const iid = [...player.hand, ...player.deck, ...player.discard].find((card) => stood.cards[card]?.defId === "ORI-01");
    expect(foe).toBeTruthy();
    expect(iid).toBeTruthy();
    stood.cards[iid!]!.zone = "hand";
    player.hand = [iid!, ...player.hand.filter((card) => card !== iid)];
    player.deck = player.deck.filter((card) => card !== iid);
    player.discard = player.discard.filter((card) => card !== iid);
    const played = applyCommand(stood, { id: "play-magic", type: "play", cardIid: iid!, enemyId: foe!.id }, "p1");
    expect(played.ok, played.message).toBe(true);
    return played.state;
  }
  if (when === "buy") {
    const stood = state.players[0]?.roomId === state.rooms.find((room) => room.kind === "library")?.id ? state : walkTo(state, "library");
    stood.players[0]!.essence = 8;
    const offer = stood.market.flatMap((row) => row.offers)[0];
    expect(offer).toBeTruthy();
    const bought = applyCommand(stood, { id: "buy-magic", type: "buy", offerId: offer!.id }, "p1");
    expect(bought.ok, bought.message).toBe(true);
    return bought.state;
  }
  const stood = walkTo(state, "treasury");
  const offer = stood.rooms.find((room) => room.kind === "treasury")?.treasure?.offers[0];
  expect(offer).toBeTruthy();
  const claimed = applyCommand(stood, { id: "claim-magic", type: "claim", optionId: offer! }, "p1");
  expect(claimed.ok, claimed.message).toBe(true);
  return claimed.state;
}

describe("advanced magic", () => {
  it("finds blessings and curses in the castle and resolves each on its own trigger", () => {
    expect(BLESSINGS).toHaveLength(30);
    expect(CURSES).toHaveLength(30);
    expect(new Set(BLESSINGS.map((entry) => entry.when))).toEqual(new Set(MAGIC_WHENS));
    expect(new Set(CURSES.map((entry) => entry.when))).toEqual(new Set(MAGIC_WHENS));
    expect(BLESSINGS.every((entry) => entry.text.includes("resolves"))).toBe(true);
    expect(CURSES.every((entry) => entry.text.includes("The cost resolves"))).toBe(true);
    expect(MANUAL.filter((entry) => entry.category === "Advanced Magic").length).toBe(89);

    const refused = diagnoseAdventure({
      heroes: ["orin"],
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      advancedMagic: true,
      blessingId: "bless-02",
      curseId: "curse-01",
    });
    expect(refused.adventure).toBeNull();
    expect(refused.issues.map((issue) => issue.message).join(" ")).toMatch(/not chosen at the start/i);

    const chosen = adventure();
    expect(chosen.blessingId).toBeNull();
    expect(chosen.curseId).toBeNull();
    let state = createGame({
      seed: "magic-found",
      settings: chosen.settings,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
      adventure: chosen,
    });
    expect(state.players[0]?.ward).toBe(0);
    expect(state.fading).toBe(0);
    expect(state.magicResolved).toBeUndefined();

    state = walkTo(state, "sanctuary");
    const restored = applyCommand(state, { id: "restore-sanctuary", type: "decide", optionId: "restore" }, "p1");
    expect(restored.ok, restored.message).toBe(true);
    state = restored.state;
    expect(state.pending?.kind).toBe("option");
    if (state.pending?.kind !== "option") return;
    expect(state.pending.context.type).toBe("bargain");
    const blessingChoice = state.pending.options.find((option) => option.id.startsWith("bless:"));
    const curseChoice = state.pending.options.find((option) => option.id.startsWith("curse:"));
    expect(blessingChoice).toBeTruthy();
    expect(curseChoice).toBeTruthy();

    const accepted = applyCommand(state, { id: "take-blessing", type: "answer", optionId: blessingChoice!.id }, "p1");
    expect(accepted.ok, accepted.message).toBe(true);
    state = accepted.state;
    const blessing = blessingById(state.adventure?.blessingId ?? "");
    expect(blessing).toBeTruthy();
    expect(state.magicSpent ?? []).not.toContain(blessing!.id);
    state = fire(state, blessing!.when);
    expect(state.magicSpent).toContain(blessing!.id);
    expect(state.log.some((event) => event.text.includes(blessing!.name))).toBe(true);
    const spent = state.magicSpent?.length ?? 0;
    fire(state, blessing!.when);
    expect(state.magicSpent?.length).toBe(spent);

    const cursedSetup = adventure();
    let cursed = createGame({
      seed: "magic-curse",
      settings: cursedSetup.settings,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
      adventure: cursedSetup,
    });
    cursed = walkTo(cursed, "sanctuary");
    const bargain = applyCommand(cursed, { id: "restore-for-curse", type: "decide", optionId: "restore" }, "p1");
    expect(bargain.ok, bargain.message).toBe(true);
    cursed = bargain.state;
    if (cursed.pending?.kind !== "option") throw new Error("The sanctuary did not offer a bargain.");
    const curseOption = cursed.pending.options.find((option) => option.id.startsWith("curse:"));
    const before = cursed.players[0]!.essence + cursed.players[0]!.mana + cursed.players[0]!.hp + cursed.fading;
    const took = applyCommand(cursed, { id: "take-curse", type: "answer", optionId: curseOption!.id }, "p1");
    expect(took.ok, took.message).toBe(true);
    cursed = took.state;
    const curse = curseById(cursed.adventure?.curseId ?? "");
    expect(curse).toBeTruthy();
    const afterGain = cursed.players[0]!.essence + cursed.players[0]!.mana + cursed.players[0]!.hp + cursed.fading + cursed.players[0]!.hand.length;
    expect(afterGain).not.toBe(before);
    expect(cursed.magicSpent ?? []).not.toContain(`${curse!.id}:cost`);
    cursed = fire(cursed, curse!.when);
    expect(cursed.magicSpent).toContain(`${curse!.id}:cost`);
  });

  it("does not offer a bargain or a treasure blessing when Advanced Magic is off", () => {
    let state = createGame({
      seed: "magic-off",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
    });
    state = walkTo(state, "sanctuary");
    const restored = applyCommand(state, { id: "restore-plain", type: "decide", optionId: "restore" }, "p1");
    expect(restored.ok, restored.message).toBe(true);
    expect(restored.state.pending).toBeNull();
    expect(restored.state.adventure).toBeUndefined();
    const treasure = walkTo(restored.state, "treasury");
    const offer = treasure.rooms.find((room) => room.kind === "treasury")?.treasure?.offers[0];
    const claimed = applyCommand(treasure, { id: "claim-plain", type: "claim", optionId: offer! }, "p1");
    expect(claimed.ok, claimed.message).toBe(true);
    expect(claimed.state.adventure?.blessingId ?? null).toBeNull();
  });
});
