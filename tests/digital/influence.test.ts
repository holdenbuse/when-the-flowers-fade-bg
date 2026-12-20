import { describe, expect, it } from "vitest";
import { applyBossInfluence } from "@/digital/engine/influence";
import { STARTING_MANA } from "@/digital/engine/economy";
import { applyCommand, createGame } from "@/digital/engine/game";
import { storyOffer } from "@/digital/engine/story";
import { runSeed } from "@/digital/sim/policy";
import { project } from "@/digital/server/view";
import type { Command, CreateOptions, GameState } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };
const SIX = ["thorn-matriarch", "green-eclipse", "memory-crown", "execution-bell", "color-eater", "unwritten-queen"] as const;

function options(seed: string, bossId?: string, bossInfluence?: boolean): CreateOptions {
  return {
    seed,
    settings,
    seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "orin" }],
    ...(bossId ? { bossId } : {}),
    ...(bossInfluence ? { bossInfluence: true } : {}),
  };
}

function play(state: GameState, command: Command) {
  const result = applyCommand(state, command, "p1");
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

function linksOf(state: GameState): string {
  return state.rooms.map((room) => `${room.id}:${room.kind}:${[...room.links].sort().join(",")}`).join("|");
}

function enter(bossId: string, influence: boolean): GameState {
  let state = createGame(options(`influence-${bossId}`, bossId, influence));
  const final = state.rooms.find((room) => room.kind === "final")!;
  const neighbor = state.rooms.find((room) => room.links.includes(final.id) && room.id !== final.id)!;
  state.finalUnlocked = true;
  state.players[0]!.roomId = neighbor.id;
  state.players[0]!.ap = 3;
  for (const enemy of state.enemies) enemy.defeated = true;
  const offer = storyOffer(state, state.players[0]!);
  const leave = offer?.choices.find((choice) => choice.effect.kind === "nothing");
  expect(leave).toBeTruthy();
  state = play(state, { id: `door-${bossId}-${influence}`, type: "story", optionId: leave!.id });
  return play(state, { id: `enter-${bossId}-${influence}`, type: "move", roomId: final.id });
}

describe("boss entrance effects", () => {
  it("stays off in a normal game and out of the public view", () => {
    const quiet = createGame(options("influence-off", "thorn-matriarch"));
    expect(quiet.bossInfluence).toBeUndefined();
    const view = project("session", quiet, "host", 0);
    expect(JSON.stringify(view)).not.toContain("bossInfluence");
    expect(JSON.stringify(view.settings)).toBe(JSON.stringify(settings));
    const fought = enter("thorn-matriarch", false);
    expect(fought.log.some((event) => event.type === "influence")).toBe(false);
    expect(fought.bossInfluenceApplied).toBeUndefined();
  });

  it("changes only the six named bosses, and leaves the castle plan alone", () => {
    const off = createGame(options("influence-plan", "hollow-king"));
    const on = createGame(options("influence-plan", "hollow-king", true));
    expect(on.bossId).toBe(off.bossId);
    expect(linksOf(on)).toBe(linksOf(off));
    const hollow = enter("hollow-king", true);
    expect(hollow.log.some((event) => event.type === "influence")).toBe(false);
    expect(linksOf(hollow)).toBe(linksOf(enter("hollow-king", false)));

    const thornOff = enter("thorn-matriarch", false);
    const thornOn = enter("thorn-matriarch", true);
    expect(linksOf(thornOn)).toBe(linksOf(thornOff));
    expect(thornOff.enemies.find((enemy) => enemy.boss)?.ward).toBe(4);
    expect(thornOn.enemies.find((enemy) => enemy.boss)?.ward).toBe(6);
    expect(thornOn.log.some((event) => event.type === "influence" && event.text.includes("2 more Ward"))).toBe(true);

    const eclipse = enter("green-eclipse", true);
    const court = eclipse.enemies.filter((enemy) => !enemy.boss && enemy.roomId === eclipse.players[0]!.roomId);
    expect(court.length).toBeGreaterThan(0);
    expect(court.every((enemy) => enemy.nextDamageBonus === 1)).toBe(true);
    expect(eclipse.enemies.find((enemy) => enemy.boss)?.nextDamageBonus).toBe(0);

    const crown = enter("memory-crown", true);
    expect(crown.enemies.find((enemy) => enemy.boss)?.nextDamageBonus).toBe(1);
    expect(crown.enemies.filter((enemy) => !enemy.boss).every((enemy) => enemy.nextDamageBonus === 0)).toBe(true);

    const bellOff = enter("execution-bell", false);
    const bellOn = enter("execution-bell", true);
    expect(bellOn.players[0]!.hp).toBe(bellOff.players[0]!.hp - 1);
    expect(bellOn.log.some((event) => event.text.includes("lowest life"))).toBe(true);

    const eater = enter("color-eater", true);
    expect(eater.players[0]!.mana).toBe(STARTING_MANA - 1);
    expect(eater.enemies.find((enemy) => enemy.boss)?.nextDamageBonus).toBe(0);
    expect(eater.log.some((event) => event.text.includes("No marks were present"))).toBe(true);

    const queen = enter("unwritten-queen", true);
    expect(queen.players[0]!.mana).toBe(STARTING_MANA - 1);
    expect(queen.enemies.find((enemy) => enemy.boss)?.nextDamageBonus).toBe(1);

    for (const id of SIX) {
      expect(enter(id, false).log.some((event) => event.type === "influence")).toBe(false);
    }
  });

  it("eats a mark once, then refuses a second application", () => {
    const state = createGame({
      ...options("influence-marks", "color-eater", true),
      fixture: { enemies: [{ defId: "color-eater", boss: true, hp: 10 }, { defId: "N01", hp: 6 }] },
    });
    const ally = state.enemies.find((enemy) => !enemy.boss)!;
    ally.marks.growth = 2;
    const boss = state.enemies.find((enemy) => enemy.boss)!;
    applyBossInfluence(state, boss);
    expect(ally.marks.growth).toBe(1);
    expect(state.players[0]!.mana).toBe(STARTING_MANA - 1);
    applyBossInfluence(state, boss);
    expect(ally.marks.growth).toBe(1);
    expect(state.players[0]!.mana).toBe(STARTING_MANA - 1);
    expect(state.rooms.map((room) => room.id)).toEqual(["room-0"]);
  });

  it("compares matched seeds with the flag off and on", () => {
    const open = ["match-a", "match-b", "match-c", "match-d"].map((seed) => ({ seed, bossId: undefined as string | undefined }));
    const pinned = SIX.map((bossId) => ({ seed: `pinned-${bossId}`, bossId }));
    const rows = [...open, ...pinned].map(({ seed, bossId }) => {
      const quiet = createGame(options(seed, bossId));
      const flagged = createGame(options(seed, bossId, true));
      expect(flagged.bossId).toBe(quiet.bossId);
      expect(linksOf(flagged)).toBe(linksOf(quiet));
      const off = runSeed(options(seed, bossId), 3200);
      const on = runSeed(options(seed, bossId, true), 3200);
      const influenced = SIX.includes(quiet.bossId as (typeof SIX)[number]);
      const row = {
        seed,
        bossId: quiet.bossId,
        influenced,
        off: off.outcome?.kind ?? off.error ?? "cutoff",
        on: on.outcome?.kind ?? on.error ?? "cutoff",
        offRounds: off.rounds,
        onRounds: on.rounds,
      };
      expect(row.off === "victory" || row.off === "defeat").toBe(true);
      expect(row.on === "victory" || row.on === "defeat").toBe(true);
      if (!influenced) {
        expect(row.on).toBe(row.off);
        expect(row.onRounds).toBe(row.offRounds);
      }
      return row;
    });
    expect(rows.filter((row) => row.influenced)).toHaveLength(SIX.length);
  }, 180000);
});
