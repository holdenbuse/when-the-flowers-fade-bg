import { validateSettings } from "@/lib/domain/presets";
import type { BatchOp, EnemyDelta, GameCommand, PlayerDelta } from "@/lib/domain/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function integerField(source: Record<string, unknown>, key: string, target: Record<string, number>): string | null {
  if (source[key] === undefined) return null;
  if (typeof source[key] !== "number" || !Number.isInteger(source[key])) return "Numbers must be integers.";
  target[key] = source[key] as number;
  return null;
}

function parsePlayerDelta(value: unknown): PlayerDelta | null {
  if (!isRecord(value) || (value.mode !== "delta" && value.mode !== "set")) return null;
  const delta: PlayerDelta = { mode: value.mode };
  for (const key of ["hp", "maxHp", "ward", "ap", "mana", "essence"] as const) {
    const error = integerField(value, key, delta as unknown as Record<string, number>);
    if (error) return null;
  }
  if (isRecord(value.counters)) {
    const counters: Record<string, number> = {};
    for (const [id, amount] of Object.entries(value.counters)) {
      if (!Number.isInteger(amount)) return null;
      counters[id] = amount as number;
    }
    delta.counters = counters;
  }
  if (value.notes !== undefined) {
    if (typeof value.notes !== "string") return null;
    delta.notes = value.notes;
  }
  return delta;
}

function parseEnemyDelta(value: unknown): EnemyDelta | null {
  if (!isRecord(value) || (value.mode !== "delta" && value.mode !== "set")) return null;
  const delta: EnemyDelta = { mode: value.mode };
  for (const key of ["hp", "ward", "marks", "growth", "resonance", "radiance"] as const) {
    const error = integerField(value, key, delta as unknown as Record<string, number>);
    if (error) return null;
  }
  if (value.effects !== undefined) {
    if (!Array.isArray(value.effects) || value.effects.some((effect) => typeof effect !== "string")) return null;
    delta.effects = value.effects;
  }
  return delta;
}

function parseOp(value: unknown): BatchOp | null {
  if (!isRecord(value)) return null;
  if (value.kind === "player" && typeof value.playerId === "string") {
    const delta = parsePlayerDelta(value.delta);
    if (!delta) return null;
    return { kind: "player", playerId: value.playerId, cooperative: value.cooperative === true, delta };
  }
  if (value.kind === "enemy" && typeof value.enemyId === "string") {
    const delta = parseEnemyDelta(value.delta);
    if (!delta) return null;
    return { kind: "enemy", enemyId: value.enemyId, delta };
  }
  return null;
}

export function parseCommand(input: unknown): GameCommand | { error: string } {
  if (!isRecord(input) || typeof input.type !== "string") return { error: "Missing command type." };
  if ("fadingValue" in input || "currentFading" in input) return { error: "The physical Fading tracker is not stored." };
  switch (input.type) {
    case "update_settings": {
      const settings = validateSettings(input.settings);
      return settings ? { type: "update_settings", settings } : { error: "Settings are not valid." };
    }
    case "claim_character":
      return typeof input.characterId === "string" ? { type: "claim_character", characterId: input.characterId } : { error: "Choose a character." };
    case "set_ready":
      return typeof input.ready === "boolean" ? { type: "set_ready", ready: input.ready } : { error: "Ready must be true or false." };
    case "start_adventure":
      return { type: "start_adventure" };
    case "set_phase_ready":
      return typeof input.ready === "boolean" ? { type: "set_phase_ready", ready: input.ready } : { error: "Ready must be true or false." };
    case "host_pause":
      return typeof input.paused === "boolean" ? { type: "host_pause", paused: input.paused } : { error: "Pause must be true or false." };
    case "host_recover_seat":
      return typeof input.playerId === "string" ? { type: "host_recover_seat", playerId: input.playerId } : { error: "Choose a seat." };
    case "adjust_player": {
      if (typeof input.playerId !== "string") return { error: "Choose a player." };
      const delta = parsePlayerDelta(input.delta);
      return delta ? { type: "adjust_player", playerId: input.playerId, cooperative: input.cooperative === true, delta } : { error: "That resource edit is not valid." };
    }
    case "adjust_enemy": {
      if (typeof input.enemyId !== "string") return { error: "Choose an enemy." };
      const delta = parseEnemyDelta(input.delta);
      return delta ? { type: "adjust_enemy", enemyId: input.enemyId, delta } : { error: "That enemy edit is not valid." };
    }
    case "submit_batch": {
      if (!Array.isArray(input.ops) || input.ops.length === 0 || input.ops.length > 24) return { error: "A batch needs 1 to 24 edits." };
      const ops: BatchOp[] = [];
      for (const op of input.ops) {
        const parsed = parseOp(op);
        if (!parsed) return { error: "A batch edit is not valid." };
        ops.push(parsed);
      }
      return { type: "submit_batch", ops };
    }
    case "move":
      return typeof input.roomId === "string"
        ? { type: "move", roomId: input.roomId, payCost: input.payCost !== false }
        : { error: "Choose a room." };
    case "restore":
      return typeof input.roomId === "string"
        ? { type: "restore", roomId: input.roomId, payCost: input.payCost !== false }
        : { error: "Choose a room." };
    case "confirm_room_loss":
      return typeof input.roomId === "string" ? { type: "confirm_room_loss", roomId: input.roomId } : { error: "Choose a room." };
    case "dismiss_room_loss":
      return { type: "dismiss_room_loss" };
    case "confirm_intention":
      return typeof input.intentionId === "string" ? { type: "confirm_intention", intentionId: input.intentionId } : { error: "Choose an intention." };
    case "claim_treasure": {
      if (typeof input.treasureId !== "string") return { error: "Choose a treasure." };
      const delta = input.delta === undefined ? undefined : parsePlayerDelta(input.delta);
      if (input.delta !== undefined && !delta) return { error: "That treasure adjustment is not valid." };
      return { type: "claim_treasure", treasureId: input.treasureId, ...(delta ? { delta } : {}) };
    }
    case "spawn_confirmed":
      return typeof input.definitionId === "string" ? { type: "spawn_confirmed", definitionId: input.definitionId } : { error: "Choose a minor enemy." };
    case "declare_defeat":
      if ("value" in input) return { error: "Do not enter the physical Fading tracker's value." };
      return input.kind === "fading" || input.kind === "table" ? { type: "declare_defeat", kind: input.kind } : { error: "Choose how the table is declaring defeat." };
    case "confirm_victory":
      return {
        type: "confirm_victory",
        manual: input.manual === true,
        ...(typeof input.note === "string" ? { note: input.note.slice(0, 280) } : {}),
      };
    case "undo_latest":
      return { type: "undo_latest" };
    case "correct": {
      if (typeof input.note !== "string") return { error: "A correction needs a note." };
      if (input.ops === undefined) return { type: "correct", note: input.note };
      if (!Array.isArray(input.ops)) return { error: "Correction edits are not valid." };
      const ops: BatchOp[] = [];
      for (const op of input.ops) {
        const parsed = parseOp(op);
        if (!parsed) return { error: "A correction edit is not valid." };
        ops.push(parsed);
      }
      return { type: "correct", note: input.note, ops };
    }
    default:
      return { error: "Unknown command." };
  }
}

export function isRetryable(command: GameCommand): boolean {
  if (command.type === "adjust_player" || command.type === "adjust_enemy") return command.delta.mode === "delta";
  if (command.type === "submit_batch" || command.type === "correct") return (command.ops ?? []).every((op) => op.delta.mode === "delta");
  return command.type === "set_ready" || command.type === "set_phase_ready";
}
