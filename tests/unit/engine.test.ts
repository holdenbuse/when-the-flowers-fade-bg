import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ACTIONS } from "@/content/actions/catalog";
import { BOSSES, selectBoss } from "@/content/bosses/catalog";
import { ENEMIES, FIXTURE_ENEMY_IDS } from "@/content/enemies/catalog";
import { loadCatalogs } from "@/content/index";
import { castleValid, generateCastle } from "@/lib/domain/generator";
import { planRound } from "@/lib/domain/planner";
import { forbiddenKeysIn } from "@/lib/domain/public";
import { makeRng } from "@/lib/domain/rng";
import type { SessionState } from "@/lib/domain/types";
import { MemoryStore } from "@/lib/server/store";
import { startTable, testSettings } from "@/tests/helpers";

const catalogs = loadCatalogs();

describe("resources and public projection", () => {
  it("rejects negative resources, allows AP above the start, and keeps batches atomic", async () => {
    const { store, sessionId, started } = await startTable(1);
    expect(started.ok).toBe(true);
    const revision = started.snapshot!.revision;
    const playerId = started.snapshot!.players[0]!.id;
    const negative = await store.command(sessionId, "user-1", "neg", revision, {
      type: "adjust_player",
      playerId,
      delta: { mode: "delta", ap: -100 },
    });
    expect(negative.ok).toBe(false);
    expect(negative.snapshot!.players[0]!.ap).toBe(4);
    const raised = await store.command(sessionId, "user-1", "up", revision, {
      type: "adjust_player",
      playerId,
      delta: { mode: "delta", ap: 5 },
    });
    expect(raised.snapshot!.players[0]!.ap).toBe(9);
    const batch = await store.command(sessionId, "user-1", "batch", raised.snapshot!.revision, {
      type: "submit_batch",
      ops: [
        { kind: "player", playerId, delta: { mode: "delta", essence: 1 } },
        { kind: "player", playerId, delta: { mode: "delta", hp: -100 } },
      ],
    });
    expect(batch.ok).toBe(false);
    expect(batch.snapshot!.players[0]!.essence).toBe(2);
  });

  it("omits hidden fields from the public snapshot", async () => {
    const { started } = await startTable(1, { difficulty: 3, complexity: 5, durationRooms: 6 });
    const keys = forbiddenKeysIn(started.snapshot);
    expect(keys).toEqual([]);
    expect(JSON.stringify(started.snapshot)).not.toContain("fadingValue");
    expect(JSON.stringify(started.snapshot)).not.toContain("actionPool");
    const hidden = started.snapshot!.rooms.filter((room) => room.discovery === "undiscovered");
    expect(hidden.every((room) => room.enemyIds.length === 0 && room.treasure === null)).toBe(true);
    expect(started.snapshot!.rooms.some((room) => room.templateName.length > 0)).toBe(true);
  });
});

describe("lobby and castle", () => {
  it("starts in an empty Grand Hall, spends AP on a move, and keeps a cleared room cleared", async () => {
    const table = await startTable(1, { difficulty: 2, durationRooms: 6, complexity: 3 });
    const started = table.started.snapshot!;
    const hall = started.rooms.find((room) => room.isEntrance);
    expect(hall?.templateName).toBe("Grand Hall");
    expect(hall?.discovery).toBe("discovered");
    expect(hall?.countsTowardRestore).toBe(true);
    expect(started.players[0]?.roomId).toBe(hall?.id);
    expect(started.enemies.filter((enemy) => enemy.roomId === hall?.id)).toEqual([]);
    expect(started.players[0]?.ap).toBe(4);

    const began = await table.store.command(table.sessionId, "user-1", "begin", started.revision, { type: "set_phase_ready", ready: true });
    expect(began.snapshot?.phase).toBe("preparation");
    let snapshot = began.snapshot!;
    let roomId = hall!.id;
    let found: string | null = null;
    for (let step = 0; step < 4 && !found; step += 1) {
      const next = snapshot.rooms.find((room) => room.adjacentIds.includes(roomId) && !room.locked && room.discovery === "undiscovered");
      expect(next).toBeTruthy();
      const moved = await table.store.command(table.sessionId, "user-1", `enter-${step}`, snapshot.revision, { type: "move", roomId: next!.id });
      expect(moved.ok).toBe(true);
      snapshot = moved.snapshot!;
      expect(snapshot.players[0]?.ap).toBe(4 - (step + 1));
      roomId = next!.id;
      if (snapshot.enemies.some((enemy) => enemy.roomId === roomId)) found = roomId;
    }
    expect(found).toBeTruthy();
    const spawned = snapshot.enemies.filter((enemy) => enemy.roomId === found);
    expect(spawned.length).toBeGreaterThan(0);
    for (const enemy of spawned) {
      expect(snapshot.intentions.some((intention) => intention.enemyInstanceId === enemy.id && intention.round === snapshot.round && intention.resolution === "pending")).toBe(true);
    }
    const enemy = spawned[0]!;
    const cleared = await table.store.command(table.sessionId, "user-1", "clear-room", snapshot.revision, {
      type: "adjust_enemy",
      enemyId: enemy.id,
      delta: { mode: "set", hp: 0 },
    });
    expect(cleared.snapshot?.enemies.find((entry) => entry.id === enemy.id)?.defeated).toBe(true);
    const before = cleared.snapshot!.enemies.filter((entry) => entry.roomId === found).map((entry) => [entry.id, entry.defeated]);
    const left = await table.store.command(table.sessionId, "user-1", "leave", cleared.snapshot!.revision, { type: "move", roomId: hall!.id });
    expect(left.ok).toBe(true);
    const returned = await table.store.command(table.sessionId, "user-1", "return", left.snapshot!.revision, { type: "move", roomId: found! });
    expect(returned.ok).toBe(true);
    expect(returned.snapshot!.enemies.filter((entry) => entry.roomId === found).map((entry) => [entry.id, entry.defeated])).toEqual(before);
    const broke = await table.store.command(table.sessionId, "user-1", "no-ap-set", returned.snapshot!.revision, {
      type: "adjust_player",
      playerId: returned.snapshot!.players[0]!.id,
      delta: { mode: "set", ap: 0 },
    });
    const blocked = await table.store.command(table.sessionId, "user-1", "no-ap", broke.snapshot!.revision, { type: "move", roomId: hall!.id });
    expect(blocked.ok).toBe(false);
    expect(blocked.error?.message).toContain("AP");
    expect(blocked.snapshot?.players[0]?.roomId).toBe(found);
  });

  it("lets the host play on one device without giving the table a seat", async () => {
    const store = new MemoryStore({ persist: false });
    const created = await store.create("host", testSettings({ playerCount: 1 }), true);
    expect(created.viewer?.role).toBe("player");
    expect(created.viewer?.isHost).toBe(true);
    expect(created.snapshot?.players).toHaveLength(1);
    expect(created.snapshot?.seatedPlayers).toBe(1);
    const sessionId = created.snapshot!.sessionId;
    const claimed = await store.command(sessionId, "host", "claim", created.snapshot!.revision, {
      type: "claim_character",
      characterId: "orin",
    });
    expect(claimed.ok).toBe(true);
    const readied = await store.command(sessionId, "host", "ready", claimed.snapshot!.revision, { type: "set_ready", ready: true });
    const started = await store.command(sessionId, "host", "start", readied.snapshot!.revision, { type: "start_adventure" });
    expect(started.snapshot?.phase).toBe("setup");
    expect(started.snapshot?.players[0]?.essence).toBe(2);
    const layout = started.snapshot!.rooms.map((room) => room.id);
    let guard = 0;
    while (guard < 24) {
      const current = store.snapshot(sessionId, "host").snapshot!;
      if (current.round >= 2 && current.phase === "preparation") break;
      guard += 1;
      if (current.phase === "enemy" && current.currentIntentionId) {
        const confirmed = await store.command(sessionId, "host", `confirm-${guard}`, current.revision, {
          type: "confirm_intention",
          intentionId: current.currentIntentionId,
        });
        expect(confirmed.ok).toBe(true);
        continue;
      }
      const ready = await store.command(sessionId, "host", `phase-${guard}`, current.revision, { type: "set_phase_ready", ready: true });
      expect(ready.ok).toBe(true);
    }
    const next = store.snapshot(sessionId, "host").snapshot!;
    expect(next.round).toBe(2);
    expect(next.phase).toBe("preparation");
    expect(next.players[0]?.essence).toBe(5);
    expect(next.rooms.map((room) => room.id)).toEqual(layout);
    const left = await store.command(sessionId, "host", "leave-prep", next.revision, { type: "set_phase_ready", ready: true });
    expect(left.snapshot?.round).toBe(2);
    expect(left.snapshot?.players[0]?.essence).toBe(5);
  });

  it("lets one device play several characters and leaves the other seats open", async () => {
    const store = new MemoryStore({ persist: false });
    const created = await store.create("host", testSettings({ playerCount: 3 }), true, 2);
    expect(created.viewer?.seatIds).toEqual(["p1", "p2"]);
    expect(created.viewer?.playerId).toBe("p1");
    expect(created.snapshot?.players).toHaveLength(2);
    const ignored = await store.create("table", testSettings({ playerCount: 3 }), false, 2);
    expect(ignored.snapshot?.players).toEqual([]);
    const sessionId = created.snapshot!.sessionId;
    const early = await store.command(sessionId, "host", "ready-early", created.snapshot!.revision, { type: "set_ready", ready: true });
    expect(early.ok).toBe(false);
    expect(early.error?.code).toBe("needs_character");
    const first = await store.command(sessionId, "host", "claim-1", created.snapshot!.revision, { type: "claim_character", characterId: "orin" });
    const stolen = await store.command(sessionId, "host", "steal", first.snapshot!.revision, { type: "switch_seat", playerId: "p3" });
    expect(stolen.ok).toBe(false);
    const switched = await store.command(sessionId, "host", "switch", first.snapshot!.revision, { type: "switch_seat", playerId: "p2" });
    expect(switched.viewer?.playerId).toBe("p2");
    const second = await store.command(sessionId, "host", "claim-2", switched.snapshot!.revision, { type: "claim_character", characterId: "rowan" });
    expect(second.snapshot?.players.map((player) => player.characterId).sort()).toEqual(["orin", "rowan"]);
    const readied = await store.command(sessionId, "host", "ready", second.snapshot!.revision, { type: "set_ready", ready: true });
    expect(readied.snapshot?.players.every((player) => player.ready)).toBe(true);
    const started = await store.command(sessionId, "host", "start", readied.snapshot!.revision, { type: "start_adventure" });
    expect(started.ok).toBe(true);
    expect(started.snapshot?.players.every((player) => player.roomName === "Grand Hall")).toBe(true);
    const joined = await store.join("late", created.snapshot!.joinCode, "player");
    expect(joined.ok).toBe(true);
    expect(joined.snapshot?.players).toHaveLength(3);
    const full = await store.join("extra", created.snapshot!.joinCode, "player");
    expect(full.ok).toBe(false);
    const back = await store.command(sessionId, "host", "back", joined.snapshot!.revision, { type: "switch_seat", playerId: "p1" });
    expect(back.viewer?.playerId).toBe("p1");
  });

  it("keeps the opening device off the player seats", async () => {
    const store = new MemoryStore({ persist: false });
    const created = await store.create("table", testSettings({ playerCount: 3 }));
    expect(created.viewer?.role).toBe("table");
    expect(created.viewer?.isHost).toBe(true);
    expect(created.viewer?.playerId).toBeNull();
    expect(created.snapshot?.players).toEqual([]);
    expect(created.snapshot?.seatedPlayers).toBe(0);
    const joined = await store.join("user-1", created.snapshot!.joinCode, "player");
    expect(joined.snapshot?.players).toHaveLength(1);
    expect(joined.snapshot?.players[0]?.isHost).toBe(false);
    expect(joined.snapshot?.seatedPlayers).toBe(1);
    const claim = await store.command(created.snapshot!.sessionId, "table", "claim-table", joined.snapshot!.revision, {
      type: "claim_character",
      characterId: "orin",
    });
    expect(claim.ok).toBe(false);
    expect(claim.error?.code).toBe("not_a_seat");
  });

  it("begins with open seats and lets a player join in the Grand Hall", async () => {
    const store = new MemoryStore({ persist: false });
    const created = await store.create("host", testSettings({ playerCount: 2 }), true);
    const sessionId = created.snapshot!.sessionId;
    const claimed = await store.command(sessionId, "host", "claim", created.snapshot!.revision, { type: "claim_character", characterId: "orin" });
    const readied = await store.command(sessionId, "host", "ready", claimed.snapshot!.revision, { type: "set_ready", ready: true });
    const started = await store.command(sessionId, "host", "start", readied.snapshot!.revision, { type: "start_adventure" });
    expect(started.ok).toBe(true);
    expect(started.snapshot?.status).toBe("setup");
    expect(started.snapshot?.players).toHaveLength(1);
    const hall = started.snapshot!.rooms.find((room) => room.isEntrance);
    expect(hall?.templateName).toBe("Grand Hall");
    const joined = await store.join("late", started.snapshot!.joinCode, "player");
    expect(joined.ok).toBe(true);
    const late = joined.snapshot!.players.find((player) => player.characterId === null);
    expect(late?.roomId).toBe(hall?.id);
    expect(late?.hp).toBe(12);
    expect(late?.downed).toBe(false);
    const chosen = await store.command(sessionId, "late", "claim-late", joined.snapshot!.revision, { type: "claim_character", characterId: "rowan" });
    expect(chosen.ok).toBe(true);
    expect(chosen.snapshot?.players.find((player) => player.id === late?.id)?.characterId).toBe("rowan");
    expect(chosen.snapshot?.players.find((player) => player.id === late?.id)?.hp).toBe(12);
    const locked = await store.command(sessionId, "late", "swap", chosen.snapshot!.revision, { type: "claim_character", characterId: "mira" });
    expect(locked.ok).toBe(false);
    expect(locked.error?.code).toBe("settings_locked");
    const full = await store.join("extra", started.snapshot!.joinCode, "player");
    expect(full.ok).toBe(false);
    expect(full.error?.code).toBe("full");
  });

  it("gives one character to one player and starts once", async () => {
    const { store, sessionId } = await startTable(3);
    const second = await store.command(sessionId, "user-2", "steal", store.snapshot(sessionId, "user-2").snapshot!.revision, {
      type: "claim_character",
      characterId: "orin",
    });
    expect(second.ok).toBe(false);
    const again = await store.command(sessionId, "table", "start-again", store.snapshot(sessionId, "table").snapshot!.revision, { type: "start_adventure" });
    expect(again.ok).toBe(true);
    expect(again.snapshot!.rooms.map((room) => room.id)).toEqual(store.snapshot(sessionId, "user-1").snapshot!.rooms.map((room) => room.id));
    const display = await store.join("display-1", again.snapshot!.joinCode, "display");
    expect(display.ok).toBe(true);
    const denied = await store.command(sessionId, "display-1", "nope", display.snapshot!.revision, {
      type: "adjust_player",
      playerId: "p1",
      delta: { mode: "delta", hp: -1 },
    });
    expect(denied.error?.code).toBe("display_readonly");
  });

  it("builds a valid castle for many seeds", () => {
    for (const rooms of [4, 6, 10, 15, 20] as const) {
      for (const difficulty of [1, 2, 3, 4, 5] as const) {
        for (let seed = 0; seed < 100; seed += 1) {
          const settings = { adventureSource: "volume-1" as const, difficulty, complexity: 3 as const, durationRooms: rooms, playerCount: 3 };
          const first = generateCastle(makeRng(`seed-${seed}-${difficulty}-${rooms}`), catalogs, settings);
          const second = generateCastle(makeRng(`seed-${seed}-${difficulty}-${rooms}`), catalogs, settings);
          expect(castleValid(first, settings, catalogs)).toBe(true);
          expect(first.rooms.map((room) => [room.id, room.x, room.y, room.templateId, room.isFinal, room.hidden.enemyDefIds])).toEqual(
            second.rooms.map((room) => [room.id, room.x, room.y, room.templateId, room.isFinal, room.hidden.enemyDefIds]),
          );
        }
      }
    }
  });
});

describe("manual enemy resolution", () => {
  it("does not change stats when an intention is confirmed", async () => {
    const table = await startTable(3, { difficulty: 2, durationRooms: 4 });
    const sessionId = table.sessionId;
    await readyAll(table.store, sessionId, 3);
    let snapshot = table.store.snapshot(sessionId, "user-1").snapshot!;
    expect(snapshot.phase).toBe("preparation");
    const before = snapshot.players.map((player) => player.hp);
    await readyAll(table.store, sessionId, 3);
    snapshot = table.store.snapshot(sessionId, "user-1").snapshot!;
    expect(snapshot.phase).toBe("action");
    expect(snapshot.players.map((player) => player.hp)).toEqual(before);
    await readyAll(table.store, sessionId, 3);
    snapshot = table.store.snapshot(sessionId, "user-1").snapshot!;
    expect(snapshot.phase).toBe("enemy");
    const hpBefore = snapshot.players.map((player) => [player.hp, player.ward]);
    if (snapshot.currentIntentionId) {
      for (const user of ["user-1", "user-2", "user-3"]) {
        const current = table.store.snapshot(sessionId, user).snapshot!;
        await table.store.command(sessionId, user, `confirm-${user}`, current.revision, {
          type: "confirm_intention",
          intentionId: snapshot.currentIntentionId,
        });
      }
      const duplicate = await table.store.command(sessionId, "user-1", "confirm-user-1", table.store.snapshot(sessionId, "user-1").snapshot!.revision, {
        type: "confirm_intention",
        intentionId: snapshot.currentIntentionId,
      });
      expect(duplicate.ok).toBe(true);
    }
    const after = table.store.snapshot(sessionId, "user-1").snapshot!;
    expect(after.players.map((player) => [player.hp, player.ward])).toEqual(hpBefore);
    const players = after.players;
    const edited = await table.store.command(sessionId, "user-1", "manual-batch", after.revision, {
      type: "submit_batch",
      ops: [
        { kind: "player", playerId: players[0]!.id, delta: { mode: "set", hp: 10, ward: 0 } },
        { kind: "player", playerId: players[1]!.id, cooperative: true, delta: { mode: "set", hp: 11, ward: 0 } },
        { kind: "player", playerId: players[2]!.id, cooperative: true, delta: { mode: "set", hp: 7, ward: 0 } },
      ],
    });
    expect(edited.ok).toBe(true);
    expect(edited.snapshot!.players.map((player) => player.hp)).toEqual([10, 11, 7]);
    expect(edited.snapshot!.players.every((player) => player.ward === 0)).toBe(true);
    expect(JSON.stringify(edited.snapshot)).not.toContain("fadingValue");
  });
});

describe("planner and catalog", () => {
  it("keeps plans deterministic, varied, and free of hidden pools", async () => {
    const table = await startTable(3, { difficulty: 4, durationRooms: 6, complexity: 3 });
    await readyAll(table.store, table.sessionId, 3);
    await readyAll(table.store, table.sessionId, 3);
    const snapshot = table.store.snapshot(table.sessionId, "user-1").snapshot!;
    expect(snapshot.phase).toBe("action");
    expect(forbiddenKeysIn(snapshot)).toEqual([]);
    expect(snapshot.intentions.every((intention) => !("actionId" in intention))).toBe(true);
    const privateState = (table.store as unknown as { sessions: Map<string, { state: SessionState }> }).sessions.get(table.sessionId)!.state;
    const again = planRound(privateState, catalogs);
    const repeat = planRound(privateState, catalogs);
    expect(again.intentions.map((intention) => intention.text)).toEqual(repeat.intentions.map((intention) => intention.text));
  });

  it("excludes heals for healthy allies and caps chains", () => {
    const healthy = synthetic();
    healthy.enemies.forEach((enemy) => {
      enemy.hp = enemy.maxHp;
    });
    const plan = planRound(healthy, catalogs);
    expect(plan.intentions.some((intention) => intention.text.includes("Restore 3 HP"))).toBe(false);
    const wounded = synthetic();
    wounded.settings = { ...wounded.settings!, difficulty: 4 };
    wounded.enemies[0]!.hp = 4;
    const config = structuredClone(catalogs.config);
    config.coordinationChance[4] = 1;
    config.maxChain[4] = 2;
    const coordinated = planRound(wounded, { ...catalogs, config });
    const buffs = coordinated.intentions.filter((intention) => intention.dependencyNote);
    expect(buffs.length).toBeLessThanOrEqual(1);
  });

  it("lists 50 enemies and 46 actions, with a difficulty I fallback", () => {
    expect(ENEMIES).toHaveLength(50);
    expect(ACTIONS).toHaveLength(46);
    expect(new Set(ENEMIES.map((enemy) => enemy.id)).size).toBe(50);
    expect(new Set(ACTIONS.map((action) => action.id)).size).toBe(46);
    for (const enemy of ENEMIES) {
      const basics = enemy.actions.filter((id) => ACTIONS.find((action) => action.id === id)?.gate === 1);
      expect(basics.length).toBeGreaterThan(0);
    }
    for (const id of FIXTURE_ENEMY_IDS) expect(ENEMIES.some((enemy) => enemy.id === id && enemy.mappingStatus === "specified")).toBe(true);
    expect(ENEMIES.filter((enemy) => enemy.mappingStatus === "proposed")).toHaveLength(44);
    expect(BOSSES).toHaveLength(30);
    expect(new Set(BOSSES.map((boss) => boss.id)).size).toBe(30);
    for (const family of ["nature", "crystal", "spirit", "royal", "fading"]) {
      expect(BOSSES.filter((boss) => boss.family === family).length).toBeGreaterThanOrEqual(5);
    }
    for (const boss of BOSSES) {
      expect(boss.phases.length).toBeGreaterThan(0);
      for (const phase of boss.phases) {
        for (const id of phase.actions) expect(ACTIONS.some((action) => action.id === id)).toBe(true);
      }
      for (const support of boss.supportIds) expect(ENEMIES.some((enemy) => enemy.id === support)).toBe(true);
    }
    const rng = makeRng("boss-pool");
    const again = makeRng("boss-pool");
    const settings = testSettings({ adventureSource: "random", difficulty: 1, durationRooms: 4, playerCount: 1 });
    expect(selectBoss(rng, settings).boss.id).toBe(selectBoss(again, settings).boss.id);
    const preset = testSettings();
    const open = testSettings({ adventureSource: "random" });
    expect(selectBoss(makeRng("same-castle"), preset).boss.id).toBe(selectBoss(makeRng("same-castle"), open).boss.id);
    const manual = readFileSync(path.join(process.cwd(), "ENEMY_MANUAL.md"), "utf8");
    const guide = readFileSync(path.join(process.cwd(), "ARTWORK_GUIDE.md"), "utf8");
    for (const enemy of ENEMIES) expect(manual).toContain(enemy.id);
    for (const boss of BOSSES) {
      expect(manual).toContain(boss.id);
      expect(guide).toContain(`public/art/bosses/${boss.id}.webp`);
    }
  });

  it("stores one boss and does not draw another on a later command", async () => {
    const table = await startTable(1, { adventureSource: "random", difficulty: 5, complexity: 5, durationRooms: 20 });
    const state = (table.store as unknown as { sessions: Map<string, { state: SessionState }> }).sessions.get(table.sessionId)!.state;
    expect(state.bossId).toBeTruthy();
    const before = state.bossId;
    const edited = await table.store.command(table.sessionId, "user-1", "touch", table.started.snapshot!.revision, {
      type: "adjust_player",
      playerId: table.started.snapshot!.players[0]!.id,
      delta: { mode: "delta", essence: 1 },
    });
    expect(edited.ok).toBe(true);
    const after = (table.store as unknown as { sessions: Map<string, { state: SessionState }> }).sessions.get(table.sessionId)!.state.bossId;
    expect(after).toBe(before);
    expect(forbiddenKeysIn(edited.snapshot)).toEqual([]);
    expect(JSON.stringify(edited.snapshot)).not.toContain("supportIds");
    expect(JSON.stringify(edited.snapshot)).not.toContain(before!);
  });
});

describe("client boundary", () => {
  it("keeps private catalogs out of interface files", () => {
    const roots = ["app", "components"];
    const offenders: string[] = [];
    for (const root of roots) walk(path.join(process.cwd(), root), offenders);
    expect(offenders).toEqual([]);
  });
});

function walk(directory: string, offenders: string[]) {
  for (const entry of readdirSync(directory)) {
    const full = path.join(directory, entry);
    if (statSync(full).isDirectory()) {
      if (full.includes(`${path.sep}api`)) continue;
      walk(full, offenders);
      continue;
    }
    if (!full.endsWith(".ts") && !full.endsWith(".tsx")) continue;
    const source = readFileSync(full, "utf8");
    if (source.includes("@/content") || source.includes("@/lib/server") || source.includes("actionPool")) offenders.push(full);
  }
}

async function readyAll(store: Awaited<ReturnType<typeof startTable>>["store"], sessionId: string, count: number) {
  await Promise.all(Array.from({ length: count }, async (_, index) => {
    const user = `user-${index + 1}`;
    const revision = store.snapshot(sessionId, user).snapshot!.revision;
    return store.command(sessionId, user, `phase-${user}-${revision}-${Math.random()}`, revision, { type: "set_phase_ready", ready: true });
  }));
}

function synthetic(): SessionState {
  const { enemies } = catalogs;
  const picked = ["C03", "S07", "R06"].map((id, index) => {
    const definition = enemies.find((enemy) => enemy.id === id)!;
    return {
      id: `en-${index}`,
      definitionId: definition.id,
      name: definition.name,
      family: definition.family,
      artKey: definition.artKey,
      blurb: definition.publicBlurb,
      roomId: "room-1",
      hp: definition.baseHp,
      maxHp: definition.baseHp,
      ward: 0,
      marks: 0,
      growth: 0,
      resonance: 0,
      radiance: 0,
      effects: [],
      defeated: false,
      boss: false,
      phaseId: null,
      phaseLabel: null,
      passiveText: null,
      transitionNote: null,
      lastActionId: null,
    };
  });
  return {
    id: "synthetic",
    joinCode: "TEST01",
    seed: "synthetic",
    rng: makeRng("synthetic-plan"),
    settings: { adventureSource: "volume-1", difficulty: 2, complexity: 1, durationRooms: 4, playerCount: 3 },
    status: "active",
    paused: false,
    round: 1,
    phase: "intention",
    revision: 1,
    contentVersion: 1,
    generatorVersion: 1,
    createdAt: new Date().toISOString(),
    config: catalogs.config,
    memberships: [],
    players: [
      player("p1", "orin", 10),
      player("p2", "rowan", 12),
      player("p3", "mira", 8),
    ],
    rooms: [],
    edges: [],
    enemies: picked,
    intentions: [],
    treasures: [],
    log: [],
    pendingRoomLoss: null,
    outcome: null,
    summonsThisRound: 0,
    damageCredits: [],
    bossId: null,
  };
}

describe("combat rooms and a party wipe", () => {
  it("damages an enemy only from the room that enemy is in", async () => {
    const table = await startTable(1, { difficulty: 2, durationRooms: 6, complexity: 3 });
    const started = table.started.snapshot!;
    const hall = started.rooms.find((room) => room.isEntrance)!;
    const began = await table.store.command(table.sessionId, "user-1", "begin-fight", started.revision, { type: "set_phase_ready", ready: true });
    let snapshot = began.snapshot!;
    let roomId = hall.id;
    let enemyRoom: string | null = null;
    for (let step = 0; step < 4 && !enemyRoom; step += 1) {
      const next = snapshot.rooms.find((room) => room.adjacentIds.includes(roomId) && !room.locked && room.discovery === "undiscovered");
      const moved = await table.store.command(table.sessionId, "user-1", `seek-${step}`, snapshot.revision, { type: "move", roomId: next!.id });
      snapshot = moved.snapshot!;
      roomId = next!.id;
      if (snapshot.enemies.some((enemy) => enemy.roomId === roomId && !enemy.defeated)) enemyRoom = roomId;
    }
    const enemy = snapshot.enemies.find((entry) => entry.roomId === enemyRoom && !entry.defeated)!;
    const hit = await table.store.command(table.sessionId, "user-1", "hit", snapshot.revision, {
      type: "adjust_enemy",
      enemyId: enemy.id,
      delta: { mode: "delta", hp: -1 },
    });
    expect(hit.ok).toBe(true);
    expect(hit.snapshot!.enemies.find((entry) => entry.id === enemy.id)?.hp).toBe(enemy.hp - 1);
    const left = await table.store.command(table.sessionId, "user-1", "step-out", hit.snapshot!.revision, { type: "move", roomId: hall.id });
    const away = await table.store.command(table.sessionId, "user-1", "hit-away", left.snapshot!.revision, {
      type: "adjust_enemy",
      enemyId: enemy.id,
      delta: { mode: "delta", hp: -1 },
    });
    expect(away.ok).toBe(false);
    expect(away.error?.code).toBe("wrong_room");
    expect(away.snapshot!.enemies.find((entry) => entry.id === enemy.id)?.hp).toBe(enemy.hp - 1);
  });

  it("ends the adventure when every player is downed and lets the host play again", async () => {
    const table = await startTable(2);
    const started = table.started.snapshot!;
    const [first, second] = started.players;
    const one = await table.store.command(table.sessionId, "user-1", "down-one", started.revision, {
      type: "adjust_player",
      playerId: first!.id,
      delta: { mode: "set", hp: 0 },
    });
    expect(one.snapshot?.status).toBe("setup");
    expect(one.snapshot?.outcome).toBeNull();
    const wiped = await table.store.command(table.sessionId, "user-1", "down-two", one.snapshot!.revision, {
      type: "adjust_player",
      playerId: second!.id,
      cooperative: true,
      delta: { mode: "set", hp: 0 },
    });
    expect(wiped.snapshot?.status).toBe("completed");
    expect(wiped.snapshot?.phase).toBe("results");
    expect(wiped.snapshot?.outcome).toMatchObject({ kind: "defeat", reason: "Every player is downed." });
    const guest = await table.store.command(table.sessionId, "user-1", "guest-again", wiped.snapshot!.revision, { type: "play_again" });
    expect(guest.ok).toBe(false);
    const again = await table.store.command(table.sessionId, table.tableUserId, "play-again", wiped.snapshot!.revision, { type: "play_again" });
    expect(again.ok).toBe(true);
    const hall = again.snapshot!.rooms.find((room) => room.isEntrance);
    expect(again.snapshot?.status).toBe("setup");
    expect(again.snapshot?.phase).toBe("setup");
    expect(again.snapshot?.round).toBe(1);
    expect(again.snapshot?.outcome).toBeNull();
    expect(hall?.templateName).toBe("Grand Hall");
    expect(again.snapshot?.players.map((player) => player.characterId)).toEqual([first!.characterId, second!.characterId]);
    expect(again.snapshot?.players.every((player) => player.roomId === hall?.id && player.hp === 12 && !player.downed)).toBe(true);
  });
});

function player(id: string, characterId: string, hp: number): SessionState["players"][number] {
  return {
    id,
    characterId,
    ready: true,
    phaseReady: false,
    hp,
    maxHp: 12,
    ward: 2,
    ap: 4,
    mana: 2,
    essence: 2,
    counters: {},
    notes: "",
    roomId: "room-1",
    downed: false,
  };
}
