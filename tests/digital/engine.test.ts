import { describe, expect, it } from "vitest";
import { ENEMY_ACTIONS } from "@/digital/content/enemy-actions";
import { CARDS, CARD_BY_ID, HERO_ORDER, openingIds } from "@/digital/content/cards";
import { librarySignature } from "@/digital/content/library-cards";
import { applyCommand, cardCount, createGame, fingerprint, replay, zonesOf } from "@/digital/engine/game";
import type { Command, CreateOptions, GameState } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };

function options(seed = "m1", heroes: CreateOptions["seats"][number]["heroId"][] = ["orin"]): CreateOptions {
  return {
    seed,
    settings,
    seats: heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: "local", name: heroId })),
  };
}

function play(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

describe("milestone 01 rules state", () => {
  it("replays the same seed and commands to the same hash", () => {
    const created = options("replay");
    const first = createGame(created);
    const combat = first.rooms.find((room) => room.kind === "minor" || room.kind === "combat" || room.kind === "elite");
    expect(combat).toBeTruthy();
    const commands = [
      { command: { id: "m1", type: "move" as const, roomId: combat!.id }, seatId: "p1" },
      { command: { id: "d1", type: "defend" as const }, seatId: "p1" },
    ];
    const left = replay(created, commands);
    const right = replay(created, commands);
    expect(left.hash).toBe(right.hash);
    expect(left.state.players[0]!.ward).toBe(2);
    expect(left.state.players[0]!.ap).toBe(2);
  });

  it("rejects an illegal command without changing the state", () => {
    const state = createGame(options("illegal"));
    const before = fingerprint(state);
    const result = applyCommand(state, { id: "bad", type: "strike", enemyId: "missing" }, "p1");
    expect(result.ok).toBe(false);
    expect(fingerprint(result.state)).toBe(before);
    expect(result.state.players[0]!.ap).toBe(3);
  });

  it("does not spend twice when the same command id is repeated", () => {
    const state = createGame({ ...options("idem"), fixture: { enemies: [{ defId: "N01", hp: 8 }] } });
    const once = play(state, { id: "same", type: "defend" });
    const twice = applyCommand(once, { id: "same", type: "defend" }, "p1");
    expect(twice.replayed).toBe(true);
    expect(twice.state.players[0]!.ap).toBe(2);
  });

  it("keeps resources inside their caps and refuses a negative spend", () => {
    const state = createGame({ ...options("caps"), fixture: { enemies: [{ defId: "N01", hp: 8 }] } });
    const broke = applyCommand(state, { id: "x", type: "defend" }, "p1");
    expect(broke.ok).toBe(true);
    const spent = broke.state;
    spent.players[0]!.ap = 0;
    const refused = applyCommand(spent, { id: "y", type: "defend" }, "p1");
    expect(refused.ok).toBe(false);
    expect(refused.state.players[0]!.ap).toBe(0);
  });

  it("round-trips a saved state", () => {
    const state = createGame(options("save"));
    const copy = structuredClone(state) as GameState;
    expect(fingerprint(copy)).toBe(fingerprint(state));
    expect(zonesOf(state)).toBe(8);
  });
});

describe("milestone 02 and 03 cards", () => {
  it("builds a catalog of distinct card effects", () => {
    const counts = cardCount();
    expect(counts.starters).toBe(56);
    expect(counts.personal).toBe(84);
    expect(counts.evolutions).toBe(28);
    expect(counts.corruption).toBe(12);
    expect(counts.shared).toBeGreaterThan(40);
    expect(counts.total).toBe(CARDS.length);
    expect(new Set(CARDS.map((entry) => entry.id)).size).toBe(CARDS.length);
    const shared = CARDS.filter((entry) => ["Foundations", "Arcane Archives", "Artificer's Collection", "Forbidden Wing", "Legendary Collection"].includes(entry.collection ?? ""));
    const signatures = shared.map(librarySignature);
    expect(new Set(signatures).size).toBe(signatures.length);
    expect(ENEMY_ACTIONS).toHaveLength(46);
  });

  it("deals the fixed opening and conserves cards across shuffles", () => {
    for (const hero of HERO_ORDER) {
      const state = createGame(options(`open-${hero}`, [hero]));
      const hand = state.players[0]!.hand.map((iid) => state.cards[iid]!.defId);
      expect(hand).toEqual(openingIds(hero).slice(0, 4));
    }
    let state = createGame({ ...options("shuffle"), fixture: { enemies: [{ defId: "N01", hp: 3 }] } });
    for (let round = 0; round < 12 && !state.outcome; round += 1) {
      expect(zonesOf(state)).toBe(8);
      const finished = applyCommand(state, { id: `f${round}`, type: "finish" }, "p1");
      if (!finished.ok) break;
      state = finished.state;
      if (state.phase === "library" && !state.outcome) {
        const library = applyCommand(state, { id: `l${round}`, type: "finish" }, "p1");
        if (!library.ok) break;
        state = library.state;
      }
    }
    expect(zonesOf(state)).toBe(8);
  });

  it("resolves the specified Orin, Rowan, and Prince clauses", () => {
    let state = createGame({ ...options("combo", ["orin", "rowan", "white-prince"]), fixture: { enemies: [{ defId: "N03", hp: 40 }] } });
    const enemy = state.enemies[0]!.id;
    const orinWild = state.players[0]!.hand.find((iid) => state.cards[iid]!.defId === "ORI-01")!;
    const orinCraft = state.players[0]!.hand.find((iid) => state.cards[iid]!.defId === "ORI-03")!;
    state = play(state, { id: "w", type: "play", cardIid: orinWild, enemyId: enemy }, "p1");
    expect(state.enemies[0]!.marks.growth).toBe(2);
    expect(state.players[0]!.petal).toBe(1);
    expect(state.enemies[0]!.maxHp - state.enemies[0]!.hp).toBe(2);
    state = play(state, { id: "c", type: "play", cardIid: orinCraft, enemyId: enemy }, "p1");
    expect(state.enemies[0]!.marks.growth).toBe(0);
    expect(state.enemies[0]!.maxHp - state.enemies[0]!.hp).toBe(8);
    const rowan = state.players[1]!.hand.find((iid) => state.cards[iid]!.defId === "ROW-02")!;
    state.enemies[0]!.marks.growth = 1;
    const beforeMana = state.players[1]!.mana;
    state = play(state, { id: "r", type: "play", cardIid: rowan, enemyId: enemy }, "p2");
    expect(state.enemies[0]!.marks.growth).toBe(0);
    expect(state.enemies[0]!.marks.resonance).toBe(1);
    expect(state.players[1]!.mana).toBe(beforeMana + 1);
    state.enemies[0]!.marks.resonance = 2;
    const prince = state.players[2]!.hand.find((iid) => state.cards[iid]!.defId === "WPR-01")!;
    const before = state.enemies[0]!.hp;
    state = play(state, { id: "p", type: "play", cardIid: prince, enemyId: enemy }, "p3");
    expect(before - state.enemies[0]!.hp).toBe(7);
    expect(state.players[2]!.momentum).toBe(1);
  });

  it("checks Ward before granting it, and echoes a recorded category", () => {
    let state = createGame({ ...options("ward", ["mira"]), fixture: { enemies: [{ defId: "N01", hp: 20 }] } });
    const lantern = state.players[0]!.hand.find((iid) => state.cards[iid]!.defId === "MIR-05");
    expect(lantern).toBeUndefined();
    const deckId = state.players[0]!.deck.find((iid) => state.cards[iid]!.defId === "MIR-05")!;
    expect(CARD_BY_ID.get("MIR-05")?.text).toMatch(/before/i);
    state.players[0]!.deck = state.players[0]!.deck.filter((iid) => iid !== deckId);
    state.cards[deckId]!.zone = "hand";
    state.players[0]!.hand.push(deckId);
    const iid = deckId;
    state.players[0]!.ward = 0;
    state = play(state, { id: "no", type: "play", cardIid: iid, allyId: "p1" });
    expect(state.log.some((event) => event.type === "heal" && event.amount === 2)).toBe(false);
    expect(state.players[0]!.ward).toBe(2);
  });
});

describe("milestone 04 through 06 combat", () => {
  it("absorbs damage with Ward, cancels a dead enemy, and advances five rounds", () => {
    let state = createGame({ ...options("combat"), fixture: { enemies: [{ defId: "C03", hp: 8 }] } });
    state = play(state, { id: "def", type: "defend" });
    expect(state.players[0]!.ward).toBe(2);
    const card = state.players[0]!.hand.find((iid) => CARD_BY_ID.get(state.cards[iid]!.defId)?.steps.some((step) => step.op === "damage"));
    expect(card).toBeTruthy();
    state = play(state, { id: "hit", type: "play", cardIid: card!, enemyId: state.enemies[0]!.id });
    state = play(state, { id: "fin", type: "finish" });
    expect(["library", "enemy", "action", "result"]).toContain(state.phase);
    for (let round = 0; round < 5; round += 1) {
      if (state.outcome) break;
      if (state.phase === "action" || state.phase === "library") state = play(state, { id: `go-${round}`, type: "finish" });
      else break;
    }
    expect(state.round).toBeGreaterThan(1);
    expect(state.players[0]!.hp).toBeGreaterThanOrEqual(0);
    expect(state.players[0]!.essence).toBeLessThanOrEqual(15);
  });

  it("gives Tilly's familiar one Ward and does not chain passives into a second trigger", () => {
    let state = createGame({ ...options("tilly", ["tilly"]), fixture: { enemies: [{ defId: "N01", hp: 20 }] } });
    const card = [...state.players[0]!.hand, ...state.players[0]!.deck].find((iid) => state.cards[iid]!.defId === "TIL-01");
    expect(card).toBeTruthy();
    if (!state.players[0]!.hand.includes(card!)) state.players[0]!.hand.push(card!);
    state = play(state, { id: "rad", type: "play", cardIid: card!, enemyId: state.enemies[0]!.id });
    expect(state.enemies[0]!.marks.radiance).toBe(1);
    expect(state.harmony).toBeGreaterThanOrEqual(1);
    expect(state.players[0]!.ward).toBe(1);
    expect(state.players[0]!.passiveUsed.tilly).toBe(true);
  });
});

describe("milestone 07 castle", () => {
  it("starts in the Grand Hall, spends AP to move, and restores a cleared library", () => {
    let state = createGame(options("castle"));
    expect(state.rooms[0]!.name).toBe("Grand Hall");
    expect(state.players[0]!.roomId).toBe(state.rooms[0]!.id);
    const library = state.rooms.find((room) => room.kind === "library")!;
    state = play(state, { id: "mv", type: "move", roomId: library.id });
    expect(state.players[0]!.ap).toBe(2);
    expect(state.libraryDiscovered).toBe(true);
    state = play(state, { id: "rs", type: "restore" });
    expect(state.rooms.find((room) => room.id === library.id)!.restored).toBe(true);
    expect(state.players[0]!.mana).toBe(2);
    const again = applyCommand(state, { id: "again", type: "restore" }, "p1");
    expect(again.ok).toBe(false);
  });

  it("keeps combat turns going after End Turn once the Library has been found", () => {
    const state = createGame({ ...options("softlock"), fixture: { enemies: [{ defId: "N01", hp: 40 }] } });
    expect(state.libraryDiscovered).toBe(true);
    const first = play(state, { id: "fin", type: "finish" });
    expect(first.phase).not.toBe("library");
    expect(["action", "enemy", "result"]).toContain(first.phase);
    if (!first.outcome && first.phase === "action") {
      const second = play(first, { id: "fin2", type: "finish" });
      expect(second.phase).not.toBe("library");
      expect(second.round).toBeGreaterThan(1);
    }
  });

  it("lets a hero buy in the Library during the action phase and refuses a purchase from a fight", () => {
    let state = createGame(options("shelves"));
    const library = state.rooms.find((room) => room.kind === "library")!;
    state = play(state, { id: "mv", type: "move", roomId: library.id });
    state = play(state, { id: "rs", type: "restore" });
    const ap = state.players[0]!.ap;
    state.players[0]!.essence = 15;
    const offer = state.market[0]!.offers[0]!;
    state = play(state, { id: "buy", type: "buy", offerId: offer.id });
    expect(state.phase).toBe("action");
    expect(state.players[0]!.ap).toBe(ap);
    expect(state.round).toBe(1);
    const fight = createGame({ ...options("fight-shop"), fixture: { enemies: [{ defId: "N01", hp: 8 }] } });
    fight.phase = "library";
    const closed = play(fight, { id: "close", type: "browse", open: false });
    expect(closed.phase).not.toBe("library");
    const quiet = createGame(options("quiet-close"));
    quiet.phase = "library";
    const quietAp = quiet.players[0]!.ap;
    const returned = play(quiet, { id: "back", type: "browse", open: false });
    expect(returned.phase).toBe("action");
    expect(returned.players[0]!.ap).toBe(quietAp);
  });

  it("offers two treasures on treasury, discovery, and elite rooms, and none on a skirmish", () => {
    const castle = createGame({ ...options("hoard"), settings: { difficulty: 1, complexity: 1, durationRooms: 10 } });
    const stocked = castle.rooms.filter((room) => room.kind === "treasury" || room.kind === "discovery" || room.kind === "elite");
    expect(stocked.length).toBeGreaterThan(0);
    for (const room of stocked) expect(room.treasure?.offers).toHaveLength(2);
    const treasury = castle.rooms.find((room) => room.kind === "treasury")!;
    expect(treasury.cleared).toBe(true);
    const elite = castle.rooms.find((room) => room.kind === "elite")!;
    elite.discovered = true;
    castle.players[0]!.roomId = elite.id;
    expect(applyCommand(castle, { id: "early-claim", type: "claim", optionId: elite.treasure!.offers[0]! }, "p1").ok).toBe(false);
    treasury.discovered = true;
    castle.players[0]!.roomId = treasury.id;
    const claimed = play(castle, { id: "claim", type: "claim", optionId: treasury.treasure!.offers[0]! });
    expect(claimed.rooms.find((room) => room.id === treasury.id)!.treasure?.claimed).toBe(true);
    expect(claimed.log.some((event) => event.type === "treasure")).toBe(true);
    const skirmish = createGame(options("short-castle"));
    expect(skirmish.rooms.some((room) => room.treasure)).toBe(false);
  });

  it("lets every hero buy shared library cards", () => {
    const collections = ["Foundations", "Arcane Archives", "Artificer's Collection", "Forbidden Wing", "Legendary Collection"];
    const shared = CARDS.filter((card) => collections.includes(card.collection ?? ""));
    expect(shared.length).toBeGreaterThan(0);
    expect(shared.every((card) => card.owner === null)).toBe(true);
    const fate = shared.filter((card) => card.steps.some((step) => step.op === "if-fate")).map((card) => card.id).sort();
    expect(fate).toEqual(["LEG-02", "LEG-12"]);
  });
});
