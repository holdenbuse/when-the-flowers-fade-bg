import { selectBoss } from "@/content/bosses/catalog";
import { bossPhase } from "@/content/bosses/hollow-king";
import { CONTENT_VERSION, GENERATOR_VERSION } from "@/content/config/defaults";
import { characterById } from "@/lib/domain/characters";
import { generateCastle } from "@/lib/domain/generator";
import { planRound } from "@/lib/domain/planner";
import { adjacentIds, finalChamberUnlocked, isRoomLocked } from "@/lib/domain/projection";
import type {
  Actor,
  BatchOp,
  Catalogs,
  EnemyDelta,
  EnemyInstance,
  GameCommand,
  LogEntry,
  PlayerDelta,
  PlayerState,
  ReduceResult,
  RoomState,
  SessionState,
  UndoSlice,
} from "@/lib/domain/types";

const NUMBER_KEYS = ["hp", "maxHp", "ward", "ap", "mana", "essence"] as const;

function fail(code: string, message: string): ReduceResult {
  return { ok: false, error: { code, message } };
}

function actorName(state: SessionState, actor: Actor): string {
  if (actor.role === "display") return "Shared display";
  if (actor.role === "table") return "Table";
  const player = state.players.find((entry) => entry.id === actor.playerId);
  return characterById(player?.characterId)?.name ?? "Player";
}

function pushLog(state: SessionState, actor: Actor, summary: string, reversible: boolean, undo?: UndoSlice): void {
  const entry: LogEntry = {
    id: `log-${state.revision + 1}-${state.log.length + 1}-${Math.random().toString(36).slice(2, 8)}`,
    commandId: "",
    actorAuthUserId: actor.authUserId,
    actorName: actorName(state, actor),
    summary,
    at: new Date().toISOString(),
    revision: -1,
    reversible,
    ...(undo ? { undo } : {}),
  };
  state.log.push(entry);
  if (state.log.length > 200) state.log.splice(0, state.log.length - 200);
}

function undoSlice(state: SessionState): UndoSlice {
  return {
    players: structuredClone(state.players),
    enemies: structuredClone(state.enemies),
    intentions: structuredClone(state.intentions),
    treasures: structuredClone(state.treasures),
    rooms: structuredClone(state.rooms),
    pendingRoomLoss: structuredClone(state.pendingRoomLoss),
    damageCredits: structuredClone(state.damageCredits),
    summonsThisRound: state.summonsThisRound,
  };
}

function controlledPlayers(state: SessionState, actor: Actor): PlayerState[] {
  const membership = state.memberships.find((entry) => entry.authUserId === actor.authUserId);
  const ids = membership?.seatIds?.length ? membership.seatIds : actor.playerId ? [actor.playerId] : [];
  return ids.flatMap((id) => {
    const player = state.players.find((entry) => entry.id === id);
    return player ? [player] : [];
  });
}

function requirePlayer(state: SessionState, actor: Actor): PlayerState | ReduceResult {
  if (actor.role === "table") return fail("not_a_seat", "This device runs the table and does not take a seat.");
  if (actor.role === "display" || !actor.playerId) return fail("display_readonly", "The shared display cannot change the adventure.");
  const player = state.players.find((entry) => entry.id === actor.playerId);
  if (!player) return fail("not_seated", "You do not have a seat at this table.");
  return player;
}

function isPlayer(value: PlayerState | ReduceResult): value is PlayerState {
  return "id" in value && "hp" in value;
}

function relevantPlayers(state: SessionState): PlayerState[] {
  return state.players.filter((player) => {
    if (!player.characterId) return false;
    const membership = state.memberships.find((entry) => entry.playerId === player.id || entry.seatIds?.includes(player.id));
    if (membership?.skipUntilSeen) return false;
    if (player.downed && !state.config?.downedConfirms) return false;
    return true;
  });
}

function applyPlayerDelta(player: PlayerState, delta: PlayerDelta): string | null {
  for (const key of NUMBER_KEYS) {
    const value = delta[key];
    if (value === undefined) continue;
    if (!Number.isInteger(value)) return "Resources must be integers.";
    const next = delta.mode === "set" ? value : player[key] + value;
    if (next < 0) return "That edit would make a resource negative.";
    player[key] = next;
  }
  if (player.maxHp < 1) return "Maximum HP must be at least 1.";
  if (player.hp > player.maxHp) return "HP cannot exceed maximum HP. Raise maximum HP in the same edit if the table allows it.";
  player.downed = player.hp <= 0;
  return null;
}

function applyEnemyDelta(enemy: EnemyInstance, delta: EnemyDelta): string | null {
  const keys = ["hp", "ward", "marks"] as const;
  for (const key of keys) {
    const value = delta[key];
    if (value === undefined) continue;
    if (!Number.isInteger(value)) return "Enemy numbers must be integers.";
    const next = delta.mode === "set" ? value : enemy[key] + value;
    if (next < 0) return "That edit would make an enemy number negative.";
    enemy[key] = next;
  }
  if (enemy.hp > enemy.maxHp) return "Enemy HP cannot exceed maximum HP.";
  return null;
}

function syncBoss(enemy: EnemyInstance, catalogs: Catalogs): void {
  if (!enemy.boss) return;
  const phase = bossPhase(catalogs.boss, enemy.hp, enemy.maxHp);
  if (enemy.phaseId && enemy.phaseId !== phase.id) {
    enemy.transitionNote = `Phase is now “${phase.label}”. ${phase.passive} Resolve any physical transition on the table. This app did not apply it.`;
  }
  enemy.phaseId = phase.id;
  enemy.phaseLabel = phase.label;
  enemy.passiveText = phase.passive;
}

function lowersHp(enemy: EnemyInstance, delta: EnemyDelta): boolean {
  if (delta.hp === undefined) return false;
  const next = delta.mode === "set" ? delta.hp : enemy.hp + delta.hp;
  return next < enemy.hp;
}

function damageFromAnotherRoom(state: SessionState, actor: Actor, enemy: EnemyInstance, delta: EnemyDelta): string | null {
  if (!lowersHp(enemy, delta)) return null;
  const player = state.players.find((entry) => entry.id === actor.playerId);
  if (player && player.roomId === enemy.roomId) return null;
  const room = state.rooms.find((entry) => entry.id === enemy.roomId);
  const name = room?.templateName.replace(/^Placeholder — /, "") ?? "that room";
  return `You can only damage ${enemy.name} while you are in ${name}.`;
}

function partyWiped(state: SessionState): boolean {
  const party = state.players.filter((player) => player.characterId);
  return party.length > 0 && party.every((player) => player.downed);
}

function finishIfWiped(state: SessionState, actor: Actor): void {
  if (state.outcome || state.status === "lobby" || !state.config) return;
  if (!partyWiped(state)) return;
  state.outcome = {
    kind: "defeat",
    reason: "Every player is downed.",
    at: new Date().toISOString(),
  };
  state.phase = "results";
  state.status = "completed";
  pushLog(state, actor, "Every player is downed. The adventure is over.", false);
}

function markDefeat(state: SessionState, enemy: EnemyInstance): void {
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.defeated = true;
    for (const intention of state.intentions) {
      if (intention.enemyInstanceId === enemy.id && intention.resolution === "pending") intention.resolution = "cancelled";
    }
  } else if (enemy.defeated) {
    enemy.defeated = false;
  }
}

function noteDamage(state: SessionState, actor: Actor, enemy: EnemyInstance, beforeHp: number): void {
  if (!actor.playerId || enemy.hp >= beforeHp) return;
  state.damageCredits.push({ round: state.round, enemyId: enemy.id, playerId: actor.playerId });
}

function checkRoomLoss(state: SessionState, player: PlayerState): void {
  if (!player.downed || !player.roomId) return;
  const room = state.rooms.find((entry) => entry.id === player.roomId);
  if (!room || room.restoreStatus !== "restored") return;
  const standing = state.players.some((entry) => entry.id !== player.id && entry.roomId === room.id && !entry.downed);
  if (!standing) state.pendingRoomLoss = { roomId: room.id };
}

function activeEnemies(state: SessionState): number {
  return state.enemies.filter((enemy) => !enemy.defeated).length;
}

function scaledHp(base: number, catalogs: Catalogs, difficulty: number): number {
  const multiplier = catalogs.config.hpMultipliers[difficulty] ?? 1;
  return Math.max(1, Math.round(base * multiplier));
}

function spawnDefinition(state: SessionState, catalogs: Catalogs, definitionId: string, roomId: string, boss = false): string | null {
  if (activeEnemies(state) >= catalogs.config.maxActiveEnemies) return "The active enemy limit for this adventure is full.";
  const difficulty = state.settings?.difficulty ?? 1;
  if (boss) {
    const maxHp = scaledHp(catalogs.boss.baseHp, catalogs, difficulty);
    const phase = bossPhase(catalogs.boss, maxHp, maxHp);
    state.enemies.push({
      id: `en-${roomId}-boss`,
      definitionId: catalogs.boss.id,
      name: catalogs.boss.name,
      family: catalogs.boss.family,
      artKey: catalogs.boss.id,
      blurb: catalogs.boss.publicBlurb,
      roomId,
      hp: maxHp,
      maxHp,
      ward: catalogs.boss.baseWard,
      marks: 0,
      growth: 0,
      resonance: 0,
      radiance: 0,
      effects: [],
      defeated: false,
      boss: true,
      phaseId: phase.id,
      phaseLabel: phase.label,
      passiveText: phase.passive,
      transitionNote: null,
      lastActionId: null,
    });
    return null;
  }
  const definition = catalogs.enemies.find((entry) => entry.id === definitionId);
  if (!definition) return "That enemy is not in this adventure.";
  const maxHp = scaledHp(definition.baseHp, catalogs, difficulty);
  state.enemies.push({
    id: `en-${roomId}-${definition.id}-${state.enemies.length + 1}`,
    definitionId: definition.id,
    name: definition.name,
    family: definition.family,
    artKey: definition.id,
    blurb: definition.publicBlurb,
    roomId,
    hp: maxHp,
    maxHp,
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
  });
  return null;
}

function revealRoom(state: SessionState, catalogs: Catalogs, room: RoomState): string | null {
  if (room.discovery === "discovered") return null;
  room.discovery = "discovered";
  if (room.hidden.spawned) return null;
  room.hidden.spawned = true;
  if (room.hidden.boss) {
    const error = spawnDefinition(state, catalogs, catalogs.boss.id, room.id, true);
    if (error) return error;
  }
  for (const definitionId of room.hidden.enemyDefIds) {
    const error = spawnDefinition(state, catalogs, definitionId, room.id, false);
    if (error) return error;
  }
  if (room.hidden.treasure && !state.treasures.some((treasure) => treasure.id === room.hidden.treasure?.id)) {
    state.treasures.push({ ...room.hidden.treasure, roomId: room.id, claimed: false });
  }
  return null;
}

function recheckIntentions(state: SessionState): void {
  for (const intention of state.intentions) {
    if (intention.round !== state.round || intention.resolution !== "pending") continue;
    const enemy = state.enemies.find((entry) => entry.id === intention.enemyInstanceId);
    if (!enemy || enemy.defeated) {
      intention.resolution = "cancelled";
      continue;
    }
    const playersGone = intention.targetPlayerIds.length > 0 && intention.targetPlayerIds.every((id) => {
      const player = state.players.find((entry) => entry.id === id);
      return !player || player.downed;
    });
    const enemyGone = intention.targetEnemyId
      ? state.enemies.some((entry) => entry.id === intention.targetEnemyId && entry.defeated)
      : false;
    if ((playersGone || enemyGone) && !intention.fizzle) {
      intention.text = intention.fallbackText;
      intention.fizzle = true;
    }
  }
}

function ensureIntentions(state: SessionState, catalogs: Catalogs): number {
  if (state.phase === "lobby" || state.phase === "setup" || state.phase === "results") return 0;
  const missing = state.enemies.filter((enemy) => {
    if (enemy.defeated) return false;
    return !state.intentions.some((intention) => intention.round === state.round && intention.enemyInstanceId === enemy.id);
  });
  if (missing.length === 0) return 0;
  const plan = planRound(state, catalogs, new Set(missing.map((enemy) => enemy.id)));
  state.rng = plan.rng;
  state.intentions.push(...plan.intentions);
  for (const [enemyId, actionId] of Object.entries(plan.lastActions)) {
    const enemy = state.enemies.find((entry) => entry.id === enemyId);
    if (enemy) enemy.lastActionId = actionId;
  }
  return plan.intentions.length;
}

function refreshResources(state: SessionState): void {
  if (!state.config) return;
  const grant = state.settings && state.settings.durationRooms <= state.config.shortModeRooms
    ? state.config.essenceShortMode
    : state.config.essencePerRound;
  for (const player of state.players) {
    if (!player.characterId) continue;
    player.ap = state.config.refreshAp;
    player.mana = state.config.refreshMana;
    player.essence += grant;
  }
}

function maybeAdvance(state: SessionState, catalogs: Catalogs, actor: Actor): void {
  if (state.paused || state.outcome) return;
  const relevant = relevantPlayers(state);
  if (relevant.length === 0 || !relevant.every((player) => player.phaseReady)) return;
  if (state.phase === "enemy" && state.intentions.some((intention) => intention.round === state.round && intention.resolution === "pending")) {
    return;
  }
  for (const player of state.players) player.phaseReady = false;
  if (state.phase === "setup") {
    state.status = "active";
    state.round = 1;
    state.phase = "preparation";
    ensureIntentions(state, catalogs);
    pushLog(state, actor, "Round 1. You are in the Grand Hall. Draw an opening hand when you are ready to take your turn.", false);
    return;
  }
  if (state.phase === "preparation" || state.phase === "intention") {
    state.phase = "action";
    ensureIntentions(state, catalogs);
    pushLog(state, actor, "Your turn. Play cards, move, and restore cleared rooms. There is no turn order.", false);
    return;
  }
  if (state.phase === "library") {
    state.phase = "enemy";
    recheckIntentions(state);
    pushLog(state, actor, "Enemy phase. Resolve each intention, then confirm it.", false);
    return;
  }
  if (state.phase === "action") {
    state.phase = "enemy";
    recheckIntentions(state);
    ensureIntentions(state, catalogs);
    pushLog(state, actor, "Enemy phase. Resolve each intention in order. Confirming does not change the numbers.", false);
    return;
  }
  if ((state.phase === "enemy" || state.phase === "cleanup") && state.config) {
    state.round += 1;
    state.summonsThisRound = 0;
    refreshResources(state);
    state.phase = "preparation";
    ensureIntentions(state, catalogs);
    pushLog(state, actor, `Round ${state.round}. AP and Mana were refreshed, and Essence was added once. Discard as the cards instruct.`, false);
  }
}

function applyBatch(state: SessionState, actor: Actor, ops: BatchOp[], catalogs: Catalogs): string | null {
  for (const op of ops) {
    if (op.kind === "player") {
      const target = state.players.find((player) => player.id === op.playerId);
      if (!target) return "A player in that batch is not at the table.";
      if (op.playerId !== actor.playerId && !op.cooperative) return "Editing a teammate requires an explicit cooperative action.";
      const error = applyPlayerDelta(target, op.delta);
      if (error) return error;
      checkRoomLoss(state, target);
    } else {
      const enemy = state.enemies.find((entry) => entry.id === op.enemyId);
      if (!enemy) return "An enemy in that batch is not in the fight.";
      const blocked = damageFromAnotherRoom(state, actor, enemy, op.delta);
      if (blocked) return blocked;
      const before = enemy.hp;
      const error = applyEnemyDelta(enemy, op.delta);
      if (error) return error;
      noteDamage(state, actor, enemy, before);
      markDefeat(state, enemy);
      syncBoss(enemy, catalogs);
    }
  }
  return null;
}

function layCastle(next: SessionState, catalogs: Catalogs): string | null {
  if (!next.settings) return "Choose adventure settings first.";
  const config = structuredClone(next.config ?? catalogs.config);
  const selected = selectBoss(next.rng, next.settings);
  next.bossId = selected.boss.id;
  next.rng = selected.rng;
  const playing = { ...catalogs, config, boss: selected.boss };
  const generated = generateCastle(next.rng, playing, next.settings);
  const finalRoom = generated.rooms.find((room) => room.isFinal);
  if (finalRoom) {
    finalRoom.hidden.enemyDefIds = selected.boss.supportIds.filter((id) => playing.enemies.some((enemy) => enemy.id === id)).slice(0, 2);
    const reward = playing.treasures.find((treasure) => treasure.tier === selected.boss.treasureTier && treasure.complexityMin <= next.settings!.complexity);
    if (reward) {
      finalRoom.hidden.treasure = { id: `tr-${finalRoom.id}-boss`, name: reward.name, tier: reward.tier, instruction: reward.instruction };
    }
  }
  next.config = config;
  next.rng = generated.rng;
  next.rooms = generated.rooms;
  next.edges = generated.edges;
  next.enemies = [];
  next.intentions = [];
  next.treasures = [];
  next.damageCredits = [];
  next.summonsThisRound = 0;
  next.pendingRoomLoss = null;
  next.outcome = null;
  next.paused = false;
  next.contentVersion = CONTENT_VERSION;
  next.generatorVersion = GENERATOR_VERSION;
  const entrance = next.rooms.find((room) => room.isEntrance);
  for (const player of next.players) {
    player.hp = config.startingHp;
    player.maxHp = config.startingHp;
    player.ward = config.startingWard;
    player.ap = config.startingAp;
    player.mana = config.startingMana;
    player.essence = config.startingEssence;
    player.downed = false;
    player.ready = false;
    player.phaseReady = false;
    player.counters = {};
    player.roomId = entrance?.id ?? null;
  }
  if (entrance) {
    const error = revealRoom(next, { ...catalogs, config }, entrance);
    if (error) return error;
  }
  next.status = "setup";
  next.phase = "setup";
  next.round = 1;
  return null;
}

function materialChange(before: SessionState["settings"], after: SessionState["settings"]): boolean {
  if (!before || !after) return true;
  return before.difficulty !== after.difficulty
    || before.complexity !== after.complexity
    || before.durationRooms !== after.durationRooms
    || before.playerCount !== after.playerCount
    || before.adventureSource !== after.adventureSource;
}

export function reduce(state: SessionState, actor: Actor, command: GameCommand, catalogs: Catalogs): ReduceResult {
  if (actor.role === "display") return fail("display_readonly", "The shared display cannot change the adventure.");
  if (state.status === "abandoned") return fail("expired", "That adventure has expired.");
  const next = structuredClone(state);
  const reversible = command.type === "adjust_player" || command.type === "adjust_enemy" || command.type === "submit_batch" || command.type === "claim_treasure" || command.type === "correct";
  const undo = reversible ? undoSlice(state) : undefined;

  if (next.outcome && command.type !== "undo_latest" && command.type !== "correct" && command.type !== "play_again") {
    return fail("game_over", "This adventure has already been recorded.");
  }

  if (command.type === "update_settings") {
    if (!actor.isHost) return fail("not_host", "Only the host can change adventure settings.");
    if (next.status !== "lobby") return fail("settings_locked", "Settings lock when the adventure starts.");
    if (command.settings.playerCount < next.players.length) return fail("player_count", "Player count cannot drop below the seats already taken.");
    const changed = materialChange(next.settings, command.settings);
    next.settings = command.settings;
    if (changed) for (const player of next.players) player.ready = false;
    pushLog(next, actor, "Host updated adventure settings. Ready was cleared.", false);
    return { ok: true, state: next };
  }

  if (command.type === "claim_character") {
    const player = requirePlayer(next, actor);
    if (!isPlayer(player)) return player;
    if (next.status !== "lobby" && player.characterId) {
      return fail("settings_locked", "Characters lock once claimed. A player who joins later can still choose one.");
    }
    if (next.players.some((entry) => entry.characterId === command.characterId && entry.id !== player.id)) {
      return fail("character_taken", "Another player already claimed that character.");
    }
    const character = characterById(command.characterId);
    if (!character) return fail("invalid_character", "That character is not part of this adventure.");
    player.characterId = character.id;
    if (next.status === "lobby") {
      player.ready = false;
      player.counters = {};
    }
    pushLog(next, actor, next.status === "lobby" ? `${character.name} was claimed.` : `${character.name} joined the adventure in the Grand Hall.`, false);
    return { ok: true, state: next };
  }

  if (command.type === "switch_seat") {
    const membership = next.memberships.find((entry) => entry.authUserId === actor.authUserId);
    const seats = membership?.seatIds?.length ? membership.seatIds : actor.playerId ? [actor.playerId] : [];
    if (!membership || !seats.includes(command.playerId)) return fail("not_seated", "That character is not one you are playing.");
    if (membership.playerId === command.playerId) return { ok: true, state: next, unchanged: true };
    membership.playerId = command.playerId;
    return { ok: true, state: next };
  }

  if (command.type === "set_ready") {
    if (next.status !== "lobby") return fail("wrong_phase", "Lobby ready is only used before the adventure starts.");
    const mine = controlledPlayers(next, actor);
    if (mine.length === 0) return fail("not_a_seat", "This device runs the table and does not take a seat.");
    if (command.ready && mine.some((player) => !player.characterId)) {
      return fail("needs_character", "Claim a character for each seat you are playing.");
    }
    for (const player of mine) player.ready = command.ready;
    return { ok: true, state: next, unchanged: false };
  }

  if (command.type === "start_adventure") {
    if (!actor.isHost) return fail("not_host", "Only the host can start the adventure.");
    if (next.status !== "lobby") return { ok: true, state, unchanged: true };
    if (!next.settings) return fail("settings", "Choose adventure settings first.");
    if (next.players.some((player) => !player.characterId || !player.ready)) return fail("not_ready", "Every seated player must claim a character and ready. Empty seats can join after the adventure begins.");
    const error = layCastle(next, catalogs);
    if (error) return fail("spawn", error);
    pushLog(next, actor, "The castle is generated. Everyone starts in the Grand Hall, which is empty. The map will not be rerolled.", false);
    return { ok: true, state: next };
  }

  if (command.type === "play_again") {
    if (!actor.isHost) return fail("not_host", "Only the host can start the adventure again.");
    if (next.status !== "completed") return fail("not_over", "The adventure is still going.");
    const error = layCastle(next, catalogs);
    if (error) return fail("spawn", error);
    pushLog(next, actor, "The party plays again. A new castle is generated, and everyone starts in the Grand Hall.", false);
    return { ok: true, state: next };
  }

  if (!next.config || next.status === "lobby") return fail("not_started", "The adventure has not started.");

  if (command.type === "host_pause") {
    if (!actor.isHost) return fail("not_host", "Only the host can pause.");
    next.paused = command.paused;
    pushLog(next, actor, command.paused ? "Host paused the adventure." : "Host resumed the adventure.", false);
    return { ok: true, state: next };
  }

  if (command.type === "host_recover_seat") {
    if (!actor.isHost) return fail("not_host", "Only the host can recover a seat.");
    const membership = next.memberships.find((entry) => entry.playerId === command.playerId);
    if (!membership) return fail("not_seated", "That seat is not in this adventure.");
    membership.skipUntilSeen = true;
    membership.lastSeen = new Date().toISOString();
    const player = next.players.find((entry) => entry.id === command.playerId);
    if (player) player.phaseReady = false;
    pushLog(next, actor, "Host recovered a seat so a missing player does not block the phase.", false);
    return { ok: true, state: next };
  }

  if (command.type === "set_phase_ready") {
    if (next.paused) return fail("paused", "The host has paused the adventure.");
    const mine = controlledPlayers(next, actor);
    if (mine.length === 0) return fail("not_a_seat", "This device runs the table and does not take a seat.");
    for (const player of mine) player.phaseReady = command.ready;
    if (command.ready) maybeAdvance(next, catalogs, actor);
    return { ok: true, state: next };
  }

  if (command.type === "adjust_player") {
    const target = next.players.find((player) => player.id === command.playerId);
    if (!target) return fail("not_seated", "That player is not at the table.");
    const mine = controlledPlayers(next, actor).some((player) => player.id === command.playerId);
    if (!mine && !command.cooperative) {
      return fail("needs_cooperative", "Editing a teammate requires an explicit cooperative action.");
    }
    const error = applyPlayerDelta(target, command.delta);
    if (error) return fail("invalid_resource", error);
    checkRoomLoss(next, target);
    pushLog(next, actor, `Updated ${characterById(target.characterId)?.name ?? "a player"}.`, true, undo);
    finishIfWiped(next, actor);
    return { ok: true, state: next };
  }

  if (command.type === "adjust_enemy") {
    const enemy = next.enemies.find((entry) => entry.id === command.enemyId);
    if (!enemy) return fail("missing_enemy", "That enemy is not in the fight.");
    const blocked = damageFromAnotherRoom(next, actor, enemy, command.delta);
    if (blocked) return fail("wrong_room", blocked);
    const before = enemy.hp;
    const error = applyEnemyDelta(enemy, command.delta);
    if (error) return fail("invalid_resource", error);
    noteDamage(next, actor, enemy, before);
    markDefeat(next, enemy);
    syncBoss(enemy, catalogs);
    recheckIntentions(next);
    pushLog(next, actor, `Updated ${enemy.name}${enemy.defeated ? ". Defeated enemies lose unresolved intentions." : "."}`, true, undo);
    return { ok: true, state: next };
  }

  if (command.type === "submit_batch") {
    const error = applyBatch(next, actor, command.ops, catalogs);
    if (error) return fail("invalid_resource", error);
    recheckIntentions(next);
    pushLog(next, actor, `Applied a batch of ${command.ops.length} manual edits.`, true, undo);
    finishIfWiped(next, actor);
    return { ok: true, state: next };
  }

  if (command.type === "move") {
    const player = requirePlayer(next, actor);
    if (!isPlayer(player)) return player;
    if (next.phase === "lobby" || next.phase === "results") return fail("wrong_phase", "The map is closed.");
    const room = next.rooms.find((entry) => entry.id === command.roomId);
    if (!room || !player.roomId) return fail("missing_room", "That room is not on this map.");
    if (!adjacentIds(next, player.roomId).includes(room.id)) return fail("not_adjacent", "You can move only to a neighboring room. You can leave before a room is restored.");
    if (isRoomLocked(next, room)) {
      return fail("locked", "The final chamber stays locked until the restore goal is met. Other rooms can be entered and left freely.");
    }
    const cost = command.payCost === false ? 0 : next.config.movementAp;
    if (player.ap < cost) {
      return fail("cost", `Moving costs ${next.config.movementAp} AP. You have ${player.ap}. AP refreshes at the start of the next round.`);
    }
    player.ap -= cost;
    player.roomId = room.id;
    const error = revealRoom(next, catalogs, room);
    if (error) return fail("spawn", error);
    const planned = ensureIntentions(next, catalogs);
    const spent = cost > 0 ? ` ${cost} AP spent, ${player.ap} AP left.` : "";
    const intent = planned > 0 ? ` ${planned === 1 ? "Its enemy has" : "Its enemies have"} an intention for this round.` : "";
    pushLog(next, actor, `Moved to ${room.templateName}.${spent}${intent}`, false);
    return { ok: true, state: next };
  }

  if (command.type === "restore") {
    const player = requirePlayer(next, actor);
    if (!isPlayer(player)) return player;
    const room = next.rooms.find((entry) => entry.id === command.roomId);
    if (!room || player.roomId !== room.id) return fail("missing_room", "Restore the room you are standing in.");
    if (room.discovery !== "discovered") return fail("hidden", "Enter the room before restoring it.");
    if (room.restoreStatus === "lost") return fail("lost", "A lost room cannot be restored again.");
    if (room.restoreStatus === "restored") return fail("already_restored", "That room is already restored.");
    const standing = next.enemies.filter((enemy) => enemy.roomId === room.id && !enemy.defeated);
    if (standing.length > 0) {
      const names = standing.map((enemy) => enemy.name).join(", ");
      return fail("enemies_remain", `Defeat ${names} in this room before restoring it. Defeated enemies stay defeated if you leave and come back.`);
    }
    const restoreAp = command.payCost === false ? 0 : next.config.restoreAp;
    const restoreMana = command.payCost === false ? 0 : next.config.restoreMana;
    if (player.ap < restoreAp || player.mana < restoreMana) {
      return fail("cost", `Restoring costs ${next.config.restoreAp} AP and ${next.config.restoreMana} Mana. You have ${player.ap} AP and ${player.mana} Mana.`);
    }
    player.ap -= restoreAp;
    player.mana -= restoreMana;
    room.restoreStatus = "restored";
    pushLog(next, actor, `Restored ${room.templateName}.`, false);
    return { ok: true, state: next };
  }

  if (command.type === "confirm_room_loss") {
    if (!next.pendingRoomLoss || next.pendingRoomLoss.roomId !== command.roomId) return fail("no_loss", "There is no room-loss confirmation waiting.");
    const room = next.rooms.find((entry) => entry.id === command.roomId);
    if (!room) return fail("missing_room", "That room is not on this map.");
    if (room.restoreStatus === "restored") room.restoreStatus = "lost";
    next.pendingRoomLoss = null;
    pushLog(next, actor, `${room.templateName} is lost. It stays on the map so the castle remains connected. Active enemies remain.`, false);
    return { ok: true, state: next };
  }

  if (command.type === "dismiss_room_loss") {
    next.pendingRoomLoss = null;
    pushLog(next, actor, "Room-loss confirmation dismissed.", false);
    return { ok: true, state: next };
  }

  if (command.type === "confirm_intention") {
    if (next.phase !== "enemy") return fail("wrong_phase", "Intentions are confirmed during the enemy phase.");
    recheckIntentions(next);
    const intention = next.intentions.find((entry) => entry.id === command.intentionId);
    if (!intention || intention.round !== next.round) return fail("missing_intention", "That intention is not part of this round.");
    if (intention.resolution !== "pending") {
      if (actor.playerId && intention.confirmedBy.includes(actor.playerId)) return { ok: true, state, unchanged: true };
      return fail("not_pending", "That intention is no longer waiting for confirmation.");
    }
    const current = next.intentions
      .filter((entry) => entry.round === next.round && entry.resolution === "pending")
      .sort((a, b) => a.order - b.order)[0];
    if (!current || current.id !== intention.id) return fail("not_current_intention", "Confirm the current intention before the next one.");
    const player = requirePlayer(next, actor);
    if (!isPlayer(player)) return player;
    if (intention.confirmedBy.includes(player.id)) return { ok: true, state, unchanged: true };
    if (player.downed && !next.config.downedConfirms && relevantPlayers(next).some((entry) => !entry.downed)) {
      return fail("downed", "A downed player is not confirming intentions under the current proposed rule.");
    }
    intention.confirmedBy.push(player.id);
    const relevant = relevantPlayers(next);
    if (relevant.length === 0 || relevant.every((entry) => intention.confirmedBy.includes(entry.id))) {
      intention.resolution = intention.fizzle ? "fizzled" : "resolved";
      pushLog(next, actor, `Confirmed ${intention.resolution === "fizzled" ? "a fizzled" : "an"} intention. No stats were changed by the confirmation.`, false);
      maybeAdvance(next, catalogs, actor);
    } else {
      pushLog(next, actor, "Confirmed the current intention. Waiting for the other players.", false);
    }
    return { ok: true, state: next };
  }

  if (command.type === "claim_treasure") {
    const treasure = next.treasures.find((entry) => entry.id === command.treasureId);
    if (!treasure) return fail("missing_treasure", "That treasure is not revealed.");
    if (treasure.claimed) return fail("already_claimed", "That treasure was already claimed.");
    const room = next.rooms.find((entry) => entry.id === treasure.roomId);
    if (!room || room.discovery !== "discovered") return fail("hidden", "That treasure is not revealed.");
    const player = requirePlayer(next, actor);
    if (!isPlayer(player)) return player;
    if (command.delta) {
      const error = applyPlayerDelta(player, command.delta);
      if (error) return fail("invalid_resource", error);
    }
    treasure.claimed = true;
    pushLog(next, actor, `Claimed ${treasure.name}. ${treasure.instruction}`, true, undo);
    finishIfWiped(next, actor);
    return { ok: true, state: next };
  }

  if (command.type === "spawn_confirmed") {
    const definition = catalogs.enemies.find((entry) => entry.id === command.definitionId);
    if (!definition?.minor) return fail("not_minor", "Confirmed summons use a minor enemy.");
    if (next.summonsThisRound >= next.config.maxSummonsPerRound) return fail("summon_cap", "The proposed summon limit for this round is reached.");
    const player = requirePlayer(next, actor);
    if (!isPlayer(player)) return player;
    if (!player.roomId) return fail("missing_room", "You are not in a room.");
    const error = spawnDefinition(next, catalogs, definition.id, player.roomId, false);
    if (error) return fail("spawn", error);
    next.summonsThisRound += 1;
    ensureIntentions(next, catalogs);
    pushLog(next, actor, `A minor enemy, ${definition.name}, entered after confirmation and has an intention for this round. No other effect was applied.`, false);
    return { ok: true, state: next };
  }

  if (command.type === "declare_defeat") {
    if ("value" in command) return fail("fading_value_forbidden", "Do not enter the physical Fading tracker's value.");
    next.outcome = {
      kind: "defeat",
      reason: command.kind === "fading" ? "The table declared defeat from the physical Fading tracker." : "The table declared defeat.",
      at: new Date().toISOString(),
    };
    next.phase = "results";
    next.status = "completed";
    pushLog(next, actor, next.outcome.reason, false);
    return { ok: true, state: next };
  }

  if (command.type === "confirm_victory") {
    const bossDown = next.enemies.some((enemy) => enemy.boss && enemy.defeated);
    const finalRoom = next.rooms.find((room) => room.isFinal);
    const derived = bossDown && finalRoom?.restoreStatus === "restored";
    if (!derived && !command.manual) {
      return fail("not_won", "The derived win is boss defeated and the final room restored. Use manual confirmation if the table has another physical prerequisite.");
    }
    const unlocked = finalChamberUnlocked(next);
    next.outcome = {
      kind: "victory",
      reason: derived
        ? `${catalogs.boss.name} is defeated and the final room is restored.`
        : `Players confirmed the result manually.${command.note ? ` ${command.note}` : ""}${unlocked ? "" : ""}`,
      at: new Date().toISOString(),
    };
    next.phase = "results";
    next.status = "completed";
    pushLog(next, actor, next.outcome.reason, false);
    return { ok: true, state: next };
  }

  if (command.type === "undo_latest") {
    const last = next.log[next.log.length - 1];
    if (!last?.reversible || !last.undo) return fail("not_reversible", "That event cannot be rewound. Add a correction instead. Physical cards and the Fading tracker must be fixed on the table.");
    next.players = structuredClone(last.undo.players);
    next.enemies = structuredClone(last.undo.enemies);
    next.intentions = structuredClone(last.undo.intentions);
    next.treasures = structuredClone(last.undo.treasures);
    next.rooms = structuredClone(last.undo.rooms);
    next.pendingRoomLoss = structuredClone(last.undo.pendingRoomLoss);
    next.damageCredits = structuredClone(last.undo.damageCredits);
    next.summonsThisRound = last.undo.summonsThisRound;
    pushLog(next, actor, `Undid: ${last.summary} If the physical table changed, put it back by hand.`, false);
    return { ok: true, state: next };
  }

  if (command.type === "correct") {
    if (!command.note.trim()) return fail("note", "A correction needs a short note.");
    if (command.ops?.length) {
      const error = applyBatch(next, actor, command.ops, catalogs);
      if (error) return fail("invalid_resource", error);
    }
    pushLog(next, actor, `Correction: ${command.note.trim()}`, true, undo);
    finishIfWiped(next, actor);
    return { ok: true, state: next };
  }

  return fail("unknown_command", "That command is not part of this adventure.");
}
