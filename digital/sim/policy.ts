import { CARD_BY_ID } from "@/digital/content/cards";
import { applyCommand, createGame, fingerprint } from "@/digital/engine/game";
import type { Command, CreateOptions, GameState, PlayerState } from "@/digital/engine/types";

function path(state: GameState, from: string, to: string): string[] {
  const queue = [from];
  const prev = new Map<string, string | null>([[from, null]]);
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === to) break;
    const room = state.rooms.find((entry) => entry.id === current);
    for (const link of room?.links ?? []) {
      if (prev.has(link)) continue;
      const next = state.rooms.find((entry) => entry.id === link);
      if (next?.kind === "final" && !state.finalUnlocked) continue;
      prev.set(link, current);
      queue.push(link);
    }
  }
  if (!prev.has(to)) return [];
  const steps: string[] = [];
  let cursor: string | null = to;
  while (cursor && cursor !== from) {
    steps.push(cursor);
    cursor = prev.get(cursor) ?? null;
  }
  return steps.reverse();
}

function destination(state: GameState, player: PlayerState): string | null {
  if (state.finalUnlocked) return state.rooms.find((room) => room.kind === "final")?.id ?? null;
  const goals = state.rooms.filter((room) => room.eligible && !room.restored && !room.lost);
  const ranked = goals
    .map((room) => ({ room, distance: path(state, player.roomId, room.id).length }))
    .filter((entry) => entry.distance > 0 || entry.room.id === player.roomId)
    .sort((a, b) => a.distance - b.distance || a.room.id.localeCompare(b.room.id));
  return ranked[0]?.room.id ?? null;
}

function accepts(state: GameState, command: Command, seatId: string): boolean {
  return applyCommand(state, command, seatId).ok;
}

export function chooseCommand(state: GameState, seatId: string, serial: number): Command | null {
  if (state.outcome || state.paused) return null;
  const id = `auto-${serial}`;
  const player = state.players.find((entry) => entry.id === seatId);
  if (!player || player.downed) return null;
  if (state.pending?.kind === "reaction") return accepts(state, { id, type: "pass" }, seatId) ? { id, type: "pass" } : null;
  if (state.pending?.kind === "option" && state.pending.seatId === seatId) {
    const pay = { id, type: "answer" as const, optionId: "pay" };
    if (state.pending.context.type === "pay" && accepts(state, pay, seatId)) return pay;
    return { id, type: "answer", optionId: "fading" };
  }
  if (state.pending?.kind === "consent" && state.pending.seatIds.includes(seatId) && !state.pending.answers[seatId]) {
    return { id, type: "answer", optionId: "yes" };
  }
  if (state.pending) return null;
  if (state.phase === "library") {
    if (player.purchases < 1) {
      const offers = state.market.flatMap((row) => row.offers).sort((a, b) => a.price - b.price);
      for (const offer of offers) {
        if (offer.price > player.essence) continue;
        const command: Command = { id, type: "buy", offerId: offer.id };
        if (accepts(state, command, seatId)) return command;
      }
    }
    return accepts(state, { id, type: "finish" }, seatId) ? { id, type: "finish" } : null;
  }
  if (state.phase !== "action" || player.finished) return null;
  const foes = state.enemies.filter((enemy) => !enemy.defeated && enemy.roomId === player.roomId);
  if (foes.length > 0 && player.cannotActUntil <= state.round) {
    const foe = [...foes].sort((a, b) => a.hp - b.hp)[0]!;
    if (player.hp <= 8) {
      for (const iid of player.hand) {
        const def = CARD_BY_ID.get(state.cards[iid]?.defId ?? "");
        if (!def?.steps.some((step) => step.op === "heal")) continue;
        const command: Command = { id, type: "play", cardIid: iid, enemyId: foe.id, allyId: seatId };
        if (accepts(state, command, seatId)) return command;
      }
    }
    for (const iid of player.hand) {
      const def = CARD_BY_ID.get(state.cards[iid]?.defId ?? "");
      if (!def?.steps.some((step) => step.op === "damage" || step.op === "consume" || step.op === "echo")) continue;
      const command: Command = { id, type: "play", cardIid: iid, enemyId: foe.id, allyId: seatId };
      if (accepts(state, command, seatId)) return command;
    }
    if (player.ap > 0) {
      const command: Command = { id, type: "strike", enemyId: foe.id };
      if (accepts(state, command, seatId)) return command;
    }
    return accepts(state, { id, type: "finish" }, seatId) ? { id, type: "finish" } : null;
  }
  const room = state.rooms.find((entry) => entry.id === player.roomId);
  if (room?.kind === "risk" && !room.cleared) {
    const command: Command = { id, type: "risk", optionId: "secure" };
    if (accepts(state, command, seatId)) return command;
  }
  if (room && room.progress < room.progressNeed) {
    const command: Command = { id, type: "progress" };
    if (accepts(state, command, seatId)) return command;
  }
  if (accepts(state, { id, type: "restore" }, seatId)) return { id, type: "restore" };
  const goal = destination(state, player);
  if (goal && goal !== player.roomId && player.ap > 0) {
    const step = path(state, player.roomId, goal)[0];
    if (step) {
      const command: Command = { id, type: "move", roomId: step };
      if (accepts(state, command, seatId)) return command;
    }
  }
  return accepts(state, { id, type: "finish" }, seatId) ? { id, type: "finish" } : null;
}

export function actingSeat(state: GameState): string | null {
  if (state.outcome) return null;
  if (state.pending?.kind === "option") return state.pending.seatId;
  if (state.pending?.kind === "consent") return state.pending.seatIds.find((id) => !state.pending || state.pending.kind !== "consent" || !state.pending.answers[id]) ?? null;
  if (state.pending?.kind === "reaction") return state.pending.seatIds.find((id) => !state.pending || state.pending.kind !== "reaction" || !state.pending.passed.includes(id)) ?? null;
  const ready = state.players.find((player) => !player.downed && !player.finished && player.cannotActUntil <= state.round);
  return ready?.id ?? state.players.find((player) => !player.downed)?.id ?? null;
}

export function runSeed(options: CreateOptions, limit = 800): { outcome: GameState["outcome"]; rounds: number; commands: number; error?: string; hash: string; script: { command: Command; seatId: string }[]; trace?: string } {
  let state = createGame(options);
  const script: { command: Command; seatId: string }[] = [];
  let commands = 0;
  while (!state.outcome && commands < limit) {
    const seat = actingSeat(state);
    if (!seat) return { outcome: state.outcome, rounds: state.round, commands, error: "no-seat", hash: fingerprint(state), script };
    const command = chooseCommand(state, seat, commands);
    if (!command) return { outcome: state.outcome, rounds: state.round, commands, error: "no-command", hash: fingerprint(state), script };
    const result = applyCommand(state, command, seat);
    if (!result.ok) return { outcome: state.outcome, rounds: state.round, commands, error: result.message ?? result.error, hash: fingerprint(state), script };
    script.push({ command, seatId: seat });
    state = result.state;
    commands += 1;
  }
  if (!state.outcome) {
    const trace = [
      `phase ${state.phase} fading ${state.fading} final ${state.finalUnlocked} goal ${state.rooms.filter((room) => room.restored).length}/${state.restoreGoal}`,
      state.players.map((player) => `${player.name} hp${player.hp} ap${player.ap} mana${player.mana} @${player.roomId}${player.downed ? " down" : ""}`).join("; "),
      state.enemies.filter((enemy) => !enemy.defeated).map((enemy) => `${enemy.name} ${enemy.hp}/${enemy.maxHp} w${enemy.ward} @${enemy.roomId}`).join("; "),
      state.log.slice(-5).map((event) => event.text).join(" | "),
    ].join("\n");
    return { outcome: null, rounds: state.round, commands, error: "cutoff", hash: fingerprint(state), script, trace };
  }
  return { outcome: state.outcome, rounds: state.round, commands, hash: fingerprint(state), script };
}
