import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BOSSES } from "@/content/bosses/catalog";
import { ENEMY_ACTIONS } from "@/digital/content/enemy-actions";
import { actionLegal, resolveIntention, summonFor } from "@/digital/engine/enemy";
import { applyCommand, createGame, fingerprint, replay } from "@/digital/engine/game";
import { changeFading, healEnemy, hurtEnemy } from "@/digital/engine/ops";
import { parseCommand } from "@/digital/server/command";
import { readJson } from "@/lib/client/read-json";
import { commandDigital, createDigital, deleteDigital, joinDigital, listDigital, readDigital } from "@/digital/server/sessions";
import { project } from "@/digital/server/view";
import { PHASE_FLOW, type Command, type CreateOptions, type GameState } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 4 as const, durationRooms: 4 as const };

function options(seed: string, heroes: CreateOptions["seats"][number]["heroId"][] = ["orin"], extra: Partial<CreateOptions> = {}): CreateOptions {
  return {
    seed,
    settings,
    seats: heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: index === 0 ? "host" : "guest", name: heroId })),
    ...extra,
  };
}

function play(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

describe("library, corruption, bosses, and seats", () => {
  it("gives defeat Essence to every party member, including a downed hero in another room", () => {
    const state = createGame(options("party-essence", ["orin", "rowan", "mira"], {
      settings: { difficulty: 1, complexity: 4, durationRooms: 4 },
      fixture: { enemies: [{ defId: "N01", hp: 1 }] },
    }));
    state.players[1]!.roomId = "room-away";
    state.players[2]!.downed = true;
    state.players[2]!.hp = 0;
    const before = state.players[0]!.essence;
    hurtEnemy(state, state.enemies[0]!, 5, "p1");
    expect(state.enemies[0]!.defeated).toBe(true);
    expect(state.players.map((player) => player.essence)).toEqual([before + 1, before + 1, before + 1]);
    expect(state.log.some((event) => event.type === "reward" && event.text.includes("The party gains 1 Essence"))).toBe(true);
    hurtEnemy(state, state.enemies[0]!, 5, "p2");
    expect(state.players.map((player) => player.essence)).toEqual([before + 1, before + 1, before + 1]);
  });

  it("buys a card into the discard and refuses a second buyer of the same offer", () => {
    let state = createGame(options("market", ["orin"]));
    state = play(state, { id: "move", type: "move", roomId: "room-1" });
    expect(state.phase).toBe("action");
    expect(state.rooms.find((room) => room.id === "room-1")?.kind).toBe("library");
    const row = state.market[0]!;
    state.players[0]!.essence = 15;
    const offer = row.offers.find((entry) => entry.price <= 15);
    expect(offer).toBeTruthy();
    const before = row.stock.length + row.offers.length;
    state = play(state, { id: "buy", type: "buy", offerId: offer!.id });
    const after = state.market[0]!;
    expect(after.stock.length + after.offers.length).toBe(before - 1);
    expect(after.offers.some((entry) => entry.id === offer!.id)).toBe(false);
    expect(state.players[0]!.discard.some((iid) => state.cards[iid]?.defId === offer!.defId)).toBe(true);
    const again = applyCommand(state, { id: "buy-2", type: "buy", offerId: offer!.id }, "p1");
    expect(again.ok).toBe(false);
  });

  it("rejects retirement that would leave fewer than 8 drawable cards", () => {
    const state = createGame(options("retire", ["orin"], { settings: { difficulty: 1, complexity: 1, durationRooms: 4 } }));
    const library = play(state, { id: "move", type: "move", roomId: "room-1" });
    const iid = library.players[0]!.hand[0]!;
    const result = applyCommand(library, { id: "retire", type: "retire", cardIid: iid }, "p1");
    expect(result.ok).toBe(false);
    expect(result.state.players[0]!.hand).toContain(iid);
  });

  it("draws corruption at the first crossing of 2 and will not play it", () => {
    const state = createGame(options("corrupt"));
    state.fading = 1;
    changeFading(state, 1, "p1");
    expect(state.fading).toBe(2);
    const drawn = state.players[0]!.hand.map((iid) => state.cards[iid]?.defId).find((id) => id?.startsWith("COR-"));
    expect(drawn).toBeTruthy();
    const iid = state.players[0]!.hand.find((entry) => state.cards[entry]?.defId === drawn)!;
    const played = applyCommand(state, { id: "nope", type: "play", cardIid: iid }, "p1");
    expect(played.ok).toBe(false);
    state.players[0]!.essence = 2;
    const library = state.rooms.find((room) => room.kind === "library")!;
    const opened = play(state, { id: "to-library", type: "move", roomId: library.id });
    expect(opened.phase).toBe("action");
    const cleansed = play(opened, { id: "clean", type: "cleanse", cardIid: iid });
    expect(cleansed.players[0]!.hand.includes(iid)).toBe(false);
    expect(cleansed.corruptionReserve).toContain(drawn);
  });

  it("enters skipped boss phases once and does not repeat them after a heal", () => {
    const state = createGame(options("boss", ["white-prince"], { fixture: { enemies: [{ defId: "hollow-king", hp: 12, boss: true }] } }));
    const king = state.enemies[0]!;
    hurtEnemy(state, king, 9, "p1");
    expect(king.phasesEntered).toEqual(["high", "mid", "low"]);
    expect(state.players[0]!.nextManaPenalty).toBe(1);
    expect(state.players[0]!.passiveSilenced).toBe(true);
    healEnemy(state, king, 12, "p1");
    expect(king.phasesEntered).toEqual(["high", "mid", "low"]);
    expect(state.players[0]!.nextManaPenalty).toBe(1);
  });

  it("keeps ally support in the room and caps summons", () => {
    const state = createGame(options("local", ["orin"], { settings: { difficulty: 5, complexity: 1, durationRooms: 4 }, fixture: { enemies: [{ defId: "N01", hp: 4 }, { defId: "N02", hp: 4 }] } }));
    state.enemies[1]!.roomId = "other-room";
    expect(actionLegal(state, state.enemies[0]!, "S03").ok).toBe(false);
    state.enemies[1]!.roomId = "room-0";
    const legal = actionLegal(state, state.enemies[0]!, "S03");
    expect(legal.targetIds).toEqual([state.enemies[1]!.id]);
    for (let n = 0; n < 5; n += 1) summonFor(state, state.enemies[0]!);
    expect(state.enemies.filter((enemy) => !enemy.defeated && enemy.roomId === "room-0").length).toBeLessThanOrEqual(4);
  });

  it("resolves every enemy action that is legal in a two-hero room", () => {
    const state = createGame(options("actions", ["orin", "mira"], { settings: { difficulty: 5, complexity: 5, durationRooms: 4 }, fixture: { enemies: [{ defId: "N01", hp: 8 }, { defId: "N02", hp: 6 }] } }));
    state.players[0]!.essence = 8;
    state.players[0]!.mana = 4;
    state.players[1]!.mana = 4;
    state.enemies[0]!.damagedBy = ["p1"];
    for (const action of ENEMY_ACTIONS) {
      const legal = actionLegal(state, state.enemies[0]!, action.id);
      if (!legal.ok) continue;
      state.enemies[0]!.intention = { actionId: action.id, targetIds: legal.targetIds, copiedActionId: legal.copiedActionId, text: action.text, global: false };
      state.pending = null;
      expect(() => resolveIntention(state, state.enemies[0]!)).not.toThrow();
    }
  });

  it("hides the forecast and the other hand, and rejects a foreign seat", async () => {
    const hidden = createGame(options("hidden", ["orin", "mira"], { settings: { difficulty: 1, complexity: 1, durationRooms: 4 } }));
    const fight = hidden.rooms.find((room) => room.kind === "minor")!;
    const library = play(hidden, { id: "move", type: "move", roomId: "room-1" });
    const spawned = play(library, { id: "move-2", type: "move", roomId: fight.id });
    const secret = project("hidden", spawned, "host", 0);
    expect(secret.enemies.length).toBeGreaterThan(0);
    expect(secret.enemies.every((enemy) => enemy.forecast === undefined)).toBe(true);
    expect(secret.players.find((player) => player.id === "p2")?.hand).toBeUndefined();
    expect(secret.players.find((player) => player.id === "p1")?.hand?.length).toBeGreaterThan(0);
    const created = await createDigital({ controllerId: "aaa", settings: { difficulty: 1, complexity: 1, durationRooms: 4 }, heroes: ["orin"], open: 1, seed: "seat" });
    const joined = await joinDigital(created.id, "bbb");
    expect(joined.ok).toBe(true);
    expect(joined.view.you).toEqual(["p2"]);
    expect(joined.view.players.find((player) => player.id === "p1")?.hand).toBeUndefined();
    expect(JSON.stringify(joined.view.enemies)).not.toContain("forecast");
    const stolen = await commandDigital(created.id, "bbb", { id: "x", type: "defend" }, "p1");
    expect(stolen.ok).toBe(false);
    const before = stolen.hash;
    const own = await commandDigital(created.id, "aaa", { id: "d", type: "move", roomId: "room-1" }, "p1");
    expect(own.ok).toBe(true);
    expect(own.hash).not.toBe(before);
    const replayed = replay(own.view ? {
      seed: "seat",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [
        { id: "p1", heroId: "orin", controllerId: "aaa", name: "Orin" },
        { id: "p2", heroId: "rowan", controllerId: "bbb", name: "Rowan" },
      ],
    } : options("no"), [{ command: { id: "d", type: "move", roomId: "room-1" }, seatId: "p1" }]);
    expect(replayed.hash).toBe(own.hash);
  });

  it("opens on the action phase and keeps bosses inside the chosen complexity", () => {
    expect(PHASE_FLOW.map((phase) => phase.id)).toEqual(["preparation", "intention", "action", "library", "enemy", "cleanup"]);
    expect(PHASE_FLOW.filter((phase) => phase.playerDecides).map((phase) => phase.id)).toEqual(["action", "library"]);
    const state = createGame(options("phase"));
    expect(state.phase).toBe("action");
    for (let index = 0; index < 30; index += 1) {
      const game = createGame(options(`boss-gate-${index}`, ["orin"], { settings: { difficulty: 1, complexity: 1, durationRooms: 4 } }));
      const boss = BOSSES.find((entry) => entry.id === game.bossId);
      expect(boss?.minComplexity).toBeLessThanOrEqual(1);
      expect(boss?.minDifficulty).toBeLessThanOrEqual(1);
      expect(boss?.minDurationRooms).toBeLessThanOrEqual(4);
    }
  });

  it("does not load a save written for another catalog", async () => {
    const created = await createDigital({ controllerId: "host", settings, heroes: ["orin"] });
    const bag = globalThis as unknown as { __wtffDigital?: Map<string, unknown> };
    bag.__wtffDigital?.delete(created.id);
    const file = [join(process.cwd(), "digital", "store", "runtime", `${created.id}.json`), join(tmpdir(), "wtff-digital", `${created.id}.json`)].find((path) => existsSync(path));
    expect(file).toBeTruthy();
    const saved = JSON.parse(readFileSync(file!, "utf8")) as { state: { catalogVersion: string } };
    saved.state.catalogVersion = "not-this-catalog";
    writeFileSync(file!, JSON.stringify(saved));
    expect(await readDigital(created.id, "host")).toBeNull();
    expect(JSON.parse(readFileSync(file!, "utf8")).state.catalogVersion).toBe("not-this-catalog");
  });

  it("deletes an adventure for a seated player and leaves it for anyone else", async () => {
    const created = await createDigital({ controllerId: "host", settings, heroes: ["orin"], open: 1 });
    await joinDigital(created.id, "guest");
    expect((await listDigital("host")).some((entry) => entry.id === created.id)).toBe(true);
    expect(await deleteDigital(created.id, "stranger")).toBe(false);
    expect(await readDigital(created.id, "host")).not.toBeNull();
    expect(await deleteDigital("not-an-id", "host")).toBe(false);
    expect(await deleteDigital(created.id, "guest")).toBe(true);
    expect(await readDigital(created.id, "host")).toBeNull();
    expect(existsSync(join(process.cwd(), "digital", "store", "runtime", `${created.id}.json`))).toBe(false);
    expect(existsSync(join(tmpdir(), "wtff-digital", `${created.id}.json`))).toBe(false);
    expect((await listDigital("host")).some((entry) => entry.id === created.id)).toBe(false);
    expect((await listDigital("guest")).some((entry) => entry.id === created.id)).toBe(false);
  });

  it("still opens the adventure for the browser that started it after this process forgets it", async () => {
    const created = await createDigital({ controllerId: "profile-1", browserId: "browser-1", settings, heroes: ["orin"], seed: "seat-browser" });
    expect(created.view.you).toEqual(["p1"]);
    const bag = globalThis as unknown as { __wtffDigital?: Map<string, unknown> };
    bag.__wtffDigital?.delete(created.id);
    const view = await readDigital(created.id, "browser-1");
    expect(view?.you).toEqual(["p1"]);
    expect(await readDigital(created.id, "stranger")).toBeNull();
    const moved = await commandDigital(created.id, "browser-1", { id: "walk", type: "move", roomId: "room-1" }, "p1");
    expect(moved.ok).toBe(true);
    expect(moved.view.you).toEqual(["p1"]);
  });

  it("opens an older save that omits the new optional fields", async () => {
    const created = await createDigital({ controllerId: "host", settings, heroes: ["orin"], seed: "old-save" });
    const bag = globalThis as unknown as { __wtffDigital?: Map<string, unknown> };
    bag.__wtffDigital?.delete(created.id);
    const file = [join(process.cwd(), "digital", "store", "runtime", `${created.id}.json`), join(tmpdir(), "wtff-digital", `${created.id}.json`)].find((path) => existsSync(path));
    expect(file).toBeTruthy();
    const saved = JSON.parse(readFileSync(file!, "utf8")) as { state: GameState };
    delete saved.state.endless;
    delete saved.state.bargainSeen;
    delete saved.state.magicSpent;
    delete saved.state.fusionsUsed;
    delete saved.state.fusionConsent;
    delete saved.state.adventure;
    for (const player of saved.state.players) delete player.signature;
    writeFileSync(file!, JSON.stringify(saved));
    const view = await readDigital(created.id, "host");
    expect(view?.phase).toBe("action");
    expect(view?.endless).toBeNull();
    const moved = await commandDigital(created.id, "host", { id: "old-walk", type: "move", roomId: "room-1" }, "p1");
    expect(moved.ok, moved.message).toBe(true);
    expect(await readDigital(created.id, "stranger")).toBeNull();
  });

  it("names an empty reply instead of a parse error", async () => {
    await expect(readJson(new Response("", { status: 500 }))).rejects.toThrow("The castle did not answer. Try again.");
    await expect(readJson(new Response("not json", { status: 500 }))).rejects.toThrow("The castle did not answer. Try again.");
  });

  it("parses a move and refuses a command with no seat", () => {
    const parsed = parseCommand({ seatId: "p1", command: { id: "m", type: "move", roomId: "room-1" } });
    expect("command" in parsed && parsed.command.type).toBe("move");
    expect(parseCommand({ command: { id: "m", type: "defend" } })).toEqual({ error: "Choose a seat." });
    const state = createGame(options("hash"));
    expect(fingerprint(state)).toBe(fingerprint(structuredClone(state)));
  });
});
