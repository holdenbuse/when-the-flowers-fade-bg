import { describe, expect, it } from "vitest";
import { CARD_BY_ID } from "@/digital/content/cards";
import { MANUAL } from "@/digital/content/manual";
import { ESSENCE_PER_HARMONY, harmonyEssenceReward, PURCHASE_CAP, STARTING_ESSENCE } from "@/digital/engine/economy";
import { applyCommand, createGame } from "@/digital/engine/game";
import { hurtEnemy } from "@/digital/engine/ops";
import { commandDigital, createDigital, readDigital } from "@/digital/server/sessions";
import type { Command, CreateOptions, GameState } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };

function options(seed: string, heroes: CreateOptions["seats"][number]["heroId"][] = ["orin"], extra: Partial<CreateOptions> = {}): CreateOptions {
  return {
    seed,
    settings,
    seats: heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: index === 0 ? "host" : `guest-${index}`, name: heroId })),
    ...extra,
  };
}

function play(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

function hold(state: GameState, ownerId: string, defId: string) {
  const player = state.players.find((entry) => entry.id === ownerId)!;
  const iid = `c${state.nextIid++}`;
  state.cards[iid] = { iid, defId, ownerId, zone: "hand" };
  player.hand.push(iid);
  return iid;
}

function credit(state: GameState, playerId = "p1") {
  return state.log.filter((event) => event.type === "reward" && event.targetId === playerId && event.text.includes("for spending"));
}

describe("Harmony spend credits Essence once", () => {
  it("documents the formula the Codex uses", () => {
    expect(ESSENCE_PER_HARMONY).toBe(1);
    expect(harmonyEssenceReward(2)).toBe(2);
    expect(harmonyEssenceReward(6)).toBe(6);
    expect(harmonyEssenceReward(0)).toBe(0);
    const harmony = MANUAL.find((entry) => entry.id === "harmony")!.text;
    const essence = MANUAL.find((entry) => entry.id === "essence")!.text;
    expect(harmony).toContain(`${ESSENCE_PER_HARMONY} Essence per Harmony spent`);
    expect(essence).toContain("only the hero who spent it");
    expect(harmony).toContain("Gaining it does not grant Essence");
  });

  it("credits the acting hero for a small spend and a full bank, and not the rest of the party", () => {
    let state = createGame(options("coop", ["orin", "rowan"], { fixture: { enemies: [{ defId: "N01", hp: 30 }] } }));
    state.harmony = 6;
    const start = state.players.map((player) => player.essence);
    state = play(state, { id: "small", type: "harmony", amount: 2 });
    expect(state.harmony).toBe(4);
    expect(state.players[0]!.essence).toBe(start[0]! + harmonyEssenceReward(2));
    expect(state.players[1]!.essence).toBe(start[1]);
    expect(state.players[1]!.ward).toBe(0);
    expect(credit(state)[0]!.text).toContain("orin is credited 2 Essence");
    expect(credit(state)[0]!.text).toContain("Only orin receives it");

    let banked = createGame(options("bank", ["orin", "rowan"], { fixture: { enemies: [{ defId: "N01", hp: 30 }] } }));
    banked.harmony = 6;
    const bankStart = banked.players.map((player) => player.essence);
    banked = play(banked, { id: "bank", type: "harmony", amount: 6 });
    expect(banked.harmony).toBe(0);
    expect(banked.players[0]!.essence).toBe(bankStart[0]! + harmonyEssenceReward(6));
    expect(banked.players[1]!.essence).toBe(bankStart[1]);
    expect(banked.players[1]!.ward).toBe(2);
    expect(credit(banked)[0]!.text).toContain("credited 6 Essence");
  });

  it("credits only what fits under the cap", () => {
    let state = createGame(options("cap", ["orin"], { fixture: { enemies: [{ defId: "N01", hp: 20 }] } }));
    state.harmony = 6;
    state.players[0]!.essence = 14;
    state = play(state, { id: "fit", type: "harmony", amount: 2 });
    expect(state.players[0]!.essence).toBe(15);
    expect(credit(state)[0]!.text).toMatch(/credited 1 of 2 Essence/);
    state.harmony = 2;
    state = play(state, { id: "full", type: "harmony", amount: 2 });
    expect(state.players[0]!.essence).toBe(15);
    expect(state.harmony).toBe(0);
    expect(credit(state).at(-1)!.text).toMatch(/credited 0 of 2 Essence/);
  });

  it("pays nothing for generation, a rejected spend, or a replay", () => {
    let state = createGame(options("generate", ["tilly"], { fixture: { enemies: [{ defId: "N01", hp: 20 }] } }));
    const card = hold(state, "p1", "TIL-01");
    const before = state.players[0]!.essence;
    state = play(state, { id: "glow", type: "play", cardIid: card, enemyId: state.enemies[0]!.id });
    expect(state.harmony).toBeGreaterThanOrEqual(1);
    expect(state.players[0]!.essence).toBe(before);
    expect(credit(state)).toHaveLength(0);

    const short = applyCommand(state, { id: "no", type: "harmony", amount: 6 }, "p1");
    expect(short.ok).toBe(false);
    expect(short.state.players[0]!.essence).toBe(before);
    expect(short.state.harmony).toBe(state.harmony);

    const quiet = createGame(options("quiet", ["orin"]));
    const refused = applyCommand(quiet, { id: "peace", type: "harmony", amount: 2 }, "p1");
    expect(refused.ok).toBe(false);
    expect(refused.state.players[0]!.essence).toBe(STARTING_ESSENCE);

    state.harmony = 4;
    state = play(state, { id: "once", type: "harmony", amount: 2 });
    const paid = state.players[0]!.essence;
    const again = applyCommand(state, { id: "once", type: "harmony", amount: 2 }, "p1");
    expect(again.replayed).toBe(true);
    expect(again.state.players[0]!.essence).toBe(paid);
    const clash = applyCommand(state, { id: "once", type: "harmony", amount: 3 }, "p1");
    expect(clash.ok).toBe(false);
    expect(clash.error).toBe("idempotency");
    expect(clash.state.players[0]!.essence).toBe(paid);

    const saved = JSON.parse(JSON.stringify(state)) as GameState;
    const restored = applyCommand(saved, { id: "once", type: "harmony", amount: 2 }, "p1");
    expect(restored.replayed).toBe(true);
    expect(restored.state.players[0]!.essence).toBe(paid);
    expect(restored.state.harmony).toBe(saved.harmony);
  });

  it("credits a card spend once, and rolls a failed card back", () => {
    let state = createGame(options("bell", ["mira", "orin"], { fixture: { enemies: [{ defId: "N01", hp: 20 }] } }));
    const bell = hold(state, "p1", "MIR-23");
    const ap = state.players[0]!.ap;
    const broke = applyCommand(state, { id: "bell", type: "play", cardIid: bell, allyId: "p2" }, "p1");
    expect(broke.ok).toBe(false);
    expect(broke.state.harmony).toBe(0);
    expect(broke.state.players[0]!.ap).toBe(ap);
    expect(broke.state.players[0]!.essence).toBe(STARTING_ESSENCE);
    expect(broke.state.players[1]!.essence).toBe(STARTING_ESSENCE);

    state.harmony = 1;
    state = play(state, { id: "bell", type: "play", cardIid: bell, allyId: "p2" });
    expect(state.harmony).toBe(0);
    expect(state.players[0]!.essence).toBe(STARTING_ESSENCE + 1);
    expect(state.players[1]!.essence).toBe(STARTING_ESSENCE);
    expect(state.players[1]!.hp).toBeGreaterThan(0);
    const replayed = applyCommand(state, { id: "bell", type: "play", cardIid: bell, allyId: "p2" }, "p1");
    expect(replayed.replayed).toBe(true);
    expect(replayed.state.players[0]!.essence).toBe(STARTING_ESSENCE + 1);

    state.harmony = 3;
    const chorus = hold(state, "p1", "LEG-11");
    state.players[0]!.mana = 5;
    const before = state.players[0]!.essence;
    state = play(state, { id: "chorus", type: "play", cardIid: chorus, enemyId: state.enemies[0]!.id });
    expect(state.harmony).toBe(0);
    expect(state.players[0]!.essence).toBe(before + 3);
    expect(state.players[1]!.essence).toBe(STARTING_ESSENCE);
  });

  it("cannot farm a cleared pool, and a 2-point spend adds at most one extra purchase", () => {
    let state = createGame(options("farm", ["orin"], { fixture: { enemies: [{ defId: "N01", hp: 8 }] } }));
    state.harmony = 4;
    state = play(state, { id: "a", type: "harmony", amount: 2 });
    state = play(state, { id: "b", type: "harmony", amount: 2 });
    expect(state.players[0]!.essence).toBe(STARTING_ESSENCE + 4);
    hurtEnemy(state, state.enemies[0]!, 8, "p1");
    expect(state.harmony).toBe(0);
    const afterClear = state.players[0]!.essence;
    const farm = applyCommand(state, { id: "c", type: "harmony", amount: 2 }, "p1");
    expect(farm.ok).toBe(false);
    expect(farm.state.players[0]!.essence).toBe(afterClear);

    const buysOf = (seed: string, spend: boolean) => {
      let game = createGame(options(seed, ["orin"]));
      const fight = game.rooms.find((room) => room.kind === "minor")!;
      game = play(game, { id: "walk", type: "move", roomId: fight.id });
      if (spend) {
        game.harmony = 2;
        game = play(game, { id: "spend", type: "harmony", amount: 2 });
      }
      for (const enemy of game.enemies.filter((entry) => entry.roomId === fight.id && !entry.defeated)) hurtEnemy(game, enemy, enemy.hp, "p1");
      const library = game.rooms.find((room) => room.kind === "library")!;
      game = play(game, { id: "shop", type: "move", roomId: library.id });
      const before = game.players[0]!.essence;
      let bought = 0;
      while (game.players[0]!.purchases < PURCHASE_CAP) {
        const offer = game.market.flatMap((row) => row.offers).filter((entry) => {
          const def = CARD_BY_ID.get(entry.defId);
          return Boolean(def && def.kind !== "evolution" && !def.owner && game.players[0]!.essence >= entry.price);
        }).sort((left, right) => left.price - right.price)[0];
        if (!offer) break;
        game = play(game, { id: `buy-${bought}`, type: "buy", offerId: offer.id });
        bought += 1;
      }
      return { bought, before, essence: game.players[0]!.essence, discard: game.players[0]!.discard.length };
    };

    const samples = Array.from({ length: 12 }, (_, index) => {
      const seed = `matched-${index}`;
      const quiet = buysOf(seed, false);
      const spent = buysOf(seed, true);
      return { seed, quiet, spent, extra: spent.bought - quiet.bought, essenceGap: spent.before - quiet.before };
    });
    for (const sample of samples) {
      expect(sample.essenceGap).toBe(harmonyEssenceReward(2));
      expect(sample.spent.bought).toBeLessThanOrEqual(PURCHASE_CAP);
      expect(sample.extra).toBeGreaterThanOrEqual(0);
      expect(sample.extra).toBeLessThanOrEqual(1);
    }
    const extraPurchases = samples.reduce((sum, sample) => sum + sample.extra, 0);
    expect(extraPurchases).toBeGreaterThan(0);
  });

  it("keeps a rejected Harmony command from changing a saved adventure", async () => {
    const created = await createDigital({
      controllerId: "host",
      heroes: ["orin"],
      settings,
      seed: "harmony-persist",
    });
    const fight = created.view.rooms.find((room) => room.kind === "minor");
    expect(fight?.id).toBeTruthy();
    const moved = await commandDigital(created.id, "host", { id: "walk", type: "move", roomId: fight!.id }, "p1");
    expect(moved.ok, moved.message).toBe(true);
    const before = moved.view.players[0]!.essence;
    const failed = await commandDigital(created.id, "host", { id: "h", type: "harmony", amount: 2 }, "p1");
    expect(failed.ok).toBe(false);
    const loaded = await readDigital(created.id, "host");
    expect(loaded?.players[0]?.essence).toBe(before);
    expect(loaded?.harmony).toBe(0);
  });
});
