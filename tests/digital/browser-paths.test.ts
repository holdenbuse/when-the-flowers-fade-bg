import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diagnoseAdventure } from "@/digital/content/adventures";
import { CARD_BY_ID } from "@/digital/content/cards";
import { applyCommand, createGame } from "@/digital/engine/game";
import type { AdventureSetup, Command, DigitalSettings, GameState, HeroId } from "@/digital/engine/types";

const settings = { difficulty: 1, complexity: 1, durationRooms: 4 } as const satisfies DigitalSettings;
const librarySettings = { difficulty: 1, complexity: 3, durationRooms: 4 } as const satisfies DigitalSettings;

type Step = { command: Command; seatId: string };

function play(state: GameState, steps: Step[], command: Command, seatId: string): GameState {
  const result = applyCommand(state, command, seatId);
  if (!result.ok) throw new Error(`${command.type}: ${result.message ?? result.error ?? "refused"}`);
  steps.push({ command, seatId });
  return result.state;
}

let serial = 0;
function uid(prefix: string): string {
  serial += 1;
  return `${prefix}-${serial}`;
}

function settle(state: GameState, steps: Step[]): GameState {
  for (let guard = 0; guard < 16 && state.pending && !state.outcome; guard += 1) {
    const pending = state.pending;
    if (pending.kind === "reaction") {
      const seat = pending.seatIds.find((id) => !pending.passed.includes(id));
      if (!seat) break;
      state = play(state, steps, { id: uid("pass"), type: "pass" }, seat);
    } else if (pending.kind === "option") {
      const option = pending.options[0];
      if (!option) break;
      state = play(state, steps, { id: uid("answer"), type: "answer", optionId: option.id }, pending.seatId);
    } else if (pending.kind === "consent") {
      const seat = pending.seatIds.find((id) => !pending.answers[id]);
      if (!seat) break;
      state = play(state, steps, { id: uid("yes"), type: "answer", optionId: "yes" }, seat);
    } else break;
  }
  return state;
}

function adventure(input: Record<string, unknown>): AdventureSetup {
  const diagnosed = diagnoseAdventure(input);
  if (!diagnosed.adventure) throw new Error(diagnosed.issues.map((issue) => issue.message).join(" "));
  return diagnosed.adventure;
}

function seats(heroes: HeroId[]) {
  return heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: "host", name: heroId }));
}

function route(state: GameState, from: string, to: string): string[] {
  const previous = new Map<string, string | null>([[from, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === to) break;
    for (const link of state.rooms.find((room) => room.id === current)?.links ?? []) {
      if (previous.has(link)) continue;
      previous.set(link, current);
      queue.push(link);
    }
  }
  const steps: string[] = [];
  let cursor: string | null = to;
  while (cursor && cursor !== from) {
    steps.push(cursor);
    cursor = previous.get(cursor) ?? null;
  }
  return steps.reverse();
}

function walk(state: GameState, steps: Step[], seatId: string, roomId: string): GameState {
  const player = state.players.find((entry) => entry.id === seatId);
  if (!player) throw new Error(seatId);
  for (const next of route(state, player.roomId, roomId)) {
    state = settle(play(state, steps, { id: uid("move"), type: "move", roomId: next }, seatId), steps);
  }
  return state;
}

function handId(state: GameState, seatId: string, defId: string): string | undefined {
  const player = state.players.find((entry) => entry.id === seatId);
  return player?.hand.find((iid) => state.cards[iid]?.defId === defId);
}

function libraryFixture() {
  for (let n = 0; n < 80; n += 1) {
    const seed = `library-confirm-${n}`;
    const setup = adventure({
      heroes: ["orin"],
      settings: librarySettings,
      modifiers: ["legendary-beginnings"],
      seed,
      advancedMagic: false,
    });
    let state = createGame({ seed, settings: librarySettings, seats: seats(["orin"]), adventure: setup });
    const foundations = state.market.find((row) => row.id === "Foundations")?.offers ?? [];
    const personal = state.market.find((row) => row.id === "orin")?.offers ?? [];
    const purchase = foundations.map((offer) => ({ offer, def: CARD_BY_ID.get(offer.defId) })).find((entry) => entry.def && entry.def.kind !== "evolution" && entry.def.price === 2);
    const evolution = personal.map((offer) => ({ offer, def: CARD_BY_ID.get(offer.defId) })).find((entry) => entry.def?.replaces === "ORI-01" || entry.def?.replaces === "ORI-02");
    const treasury = state.rooms.find((room) => room.kind === "treasury");
    const library = state.rooms.find((room) => room.kind === "library");
    if (!purchase?.def || !evolution?.def?.replaces || !treasury || !library) continue;
    const steps: Step[] = [];
    try {
      state = walk(state, steps, "p1", treasury.id);
      state = settle(play(state, steps, { id: uid("relic"), type: "decide", optionId: "relic" }, "p1"), steps);
      state = settle(play(state, steps, { id: uid("rest"), type: "finish" }, "p1"), steps);
      state = walk(state, steps, "p1", library.id);
    } catch {
      continue;
    }
    const player = state.players[0]!;
    const base = Object.values(state.cards).find((card) => card.ownerId === player.id && card.defId === evolution.def!.replaces);
    if (!base || player.essence < purchase.offer.price + evolution.offer.price) continue;
    if (state.rooms.find((room) => room.id === player.roomId)?.kind !== "library") continue;
    const handBefore = player.hand.length;
    const deckBefore = player.deck.length;
    const discardBefore = player.discard.length;
    const essenceBefore = player.essence;
    const bought = applyCommand(state, { id: "preview-buy", type: "buy", offerId: purchase.offer.id }, "p1");
    if (!bought.ok) continue;
    const evolved = applyCommand(bought.state, { id: "preview-evolve", type: "evolve", offerId: evolution.offer.id }, "p1");
    if (!evolved.ok) continue;
    const after = evolved.state.players[0]!;
    return {
      adventure: {
        heroes: ["orin"],
        settings: librarySettings,
        modifiers: ["legendary-beginnings"],
        seed,
        advancedMagic: false,
      },
      steps,
      purchaseName: purchase.def.name,
      evolutionName: evolution.def.name,
      replacesName: CARD_BY_ID.get(evolution.def.replaces)?.name ?? evolution.def.replaces,
      purchasePrice: purchase.offer.price,
      evolutionPrice: evolution.offer.price,
      essenceBefore,
      essenceAfterPurchase: bought.state.players[0]!.essence,
      essenceAfterEvolution: after.essence,
      handBefore,
      deckBefore,
      discardBefore,
      handAfter: after.hand.length,
      deckAfter: after.deck.length,
      discardAfter: after.discard.length,
    };
  }
  return null;
}

function magicFixture(advancedMagic: boolean, seed: string) {
  const heroes: HeroId[] = ["orin", "rowan"];
  const setup = adventure({
    heroes,
    settings,
    modifiers: ["legendary-beginnings", "boss-rush"],
    seed,
    advancedMagic,
  });
  let state = createGame({ seed, settings, seats: seats(heroes), adventure: setup });
  const fight = state.rooms.find((room) => room.kind === "minor" || room.kind === "combat");
  if (!fight) return null;
  const steps: Step[] = [];
  state = walk(state, steps, "p1", fight.id);
  state = walk(state, steps, "p2", fight.id);
  const foe = state.enemies.find((enemy) => !enemy.defeated && enemy.roomId === fight.id);
  if (!foe || foe.hp < 18) return null;
  const playGrowth = (defId: string) => {
    const iid = handId(state, "p1", defId);
    if (!iid) return false;
    state = settle(play(state, steps, { id: uid("grow"), type: "play", cardIid: iid, enemyId: foe.id }, "p1"), steps);
    return true;
  };
  if (!playGrowth("ORI-01")) return null;
  const convert = handId(state, "p2", "ROW-02");
  if (!convert) return null;
  state = settle(play(state, steps, { id: uid("convert"), type: "play", cardIid: convert, enemyId: foe.id }, "p2"), steps);
  if (!playGrowth("ORI-02")) return null;
  for (let round = 0; round < 4 && !handId(state, "p1", "ORI-08"); round += 1) {
    if (state.outcome) return null;
    state = settle(play(state, steps, { id: uid("end-orin"), type: "finish" }, "p1"), steps);
    if (state.outcome) return null;
    state = settle(play(state, steps, { id: uid("end-rowan"), type: "finish" }, "p2"), steps);
    state = settle(state, steps);
  }
  if (!playGrowth("ORI-08")) return null;
  const orin = state.players[0]!;
  const rowan = state.players[1]!;
  const living = state.enemies.some((enemy) => !enemy.defeated && enemy.roomId === fight.id && enemy.hp > 4);
  if (!living || orin.downed || rowan.downed) return null;
  if (advancedMagic) {
    if (!orin.signature?.ready || (rowan.signature?.progress ?? 0) < 1) return null;
    if (orin.essence < 2 || rowan.essence < 1) return null;
  } else if (orin.signature || rowan.signature) return null;
  return {
    adventure: {
      heroes,
      settings,
      modifiers: ["legendary-beginnings", "boss-rush"],
      seed,
      advancedMagic,
    },
    steps,
  };
}

describe("browser path fixtures", () => {
  it("prepares a library confirm and a ready signature beside a hidden one", () => {
    const library = libraryFixture();
    expect(library, "a library with a 2 Essence card and an owned evolution").toBeTruthy();
    expect(library!.essenceAfterPurchase).toBe(library!.essenceBefore - library!.purchasePrice);
    expect(library!.essenceAfterEvolution).toBe(library!.essenceAfterPurchase - library!.evolutionPrice);
    expect(library!.deckAfter).toBe(library!.deckBefore);
    expect(library!.discardAfter).toBe(library!.discardBefore + 2);
    expect(library!.handAfter).toBe(library!.handBefore - 1);

    let magicOn: ReturnType<typeof magicFixture> = null;
    let magicOff: ReturnType<typeof magicFixture> = null;
    for (let n = 0; n < 20 && (!magicOn || !magicOff); n += 1) {
      const seed = `magic-browser-${n}`;
      if (!magicOn) {
        try {
          magicOn = magicFixture(true, seed);
        } catch {
          magicOn = null;
        }
      }
      if (!magicOff) {
        try {
          magicOff = magicFixture(false, `${seed}-off`);
        } catch {
          magicOff = null;
        }
      }
    }
    expect(magicOn, "Advanced Magic ready for Bloom").toBeTruthy();
    expect(magicOff, "the same preparation with Advanced Magic off").toBeTruthy();
    writeFileSync("/tmp/browser-paths.json", JSON.stringify({ library, magicOn, magicOff }));
  }, 60_000);
});
