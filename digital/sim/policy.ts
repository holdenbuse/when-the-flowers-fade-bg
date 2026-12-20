import { CARD_BY_ID } from "@/digital/content/cards";
import { applyCommand, createGame, fingerprint } from "@/digital/engine/game";
import { storyOffer } from "@/digital/engine/story";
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
  if (state.endless) {
    const rest = state.rooms.find(room => room.id === "floor-quiet");
    return rest && !rest.restored && !rest.lost ? rest.id : "floor-boss";
  }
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

export type SimPolicy = "aggressive" | "defensive" | "retain";

function firstCard(state: GameState, player: PlayerState, seatId: string, id: string, foeId: string, match: (steps: { op: string }[]) => boolean): Command | null {
  for (const iid of player.hand) {
    const def = CARD_BY_ID.get(state.cards[iid]?.defId ?? "");
    if (!def || !match(def.steps)) continue;
    const command: Command = { id, type: "play", cardIid: iid, enemyId: foeId, allyId: seatId };
    if (accepts(state, command, seatId)) return command;
  }
  return null;
}

export function chooseCommand(state: GameState, seatId: string, serial: number, policy: SimPolicy = "aggressive"): Command | null {
  if (state.outcome || state.paused) return null;
  const id = `auto-${serial}`;
  const player = state.players.find((entry) => entry.id === seatId);
  if (!player || player.downed) return null;
  if (state.endless?.pending) return { id, type: "endless", optionId: "finish" };
  if (state.pending?.kind === "reaction") return accepts(state, { id, type: "pass" }, seatId) ? { id, type: "pass" } : null;
  if (state.pending?.kind === "option" && state.pending.seatId === seatId) {
    if (state.pending.context.type === "record") {
      const keep = state.pending.options.find((entry) => entry.id.startsWith("keep:")) ?? state.pending.options[0];
      if (keep) return { id, type: "answer", optionId: keep.id };
    }
    if (state.pending.context.type === "bargain") return { id, type: "answer", optionId: state.pending.options[0]!.id };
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
    const heal = () => firstCard(state, player, seatId, id, foe.id, (steps) => steps.some((step) => step.op === "heal"));
    const ward = () => firstCard(state, player, seatId, id, foe.id, (steps) => steps.some((step) => step.op === "ward"));
    const attack = () => firstCard(state, player, seatId, id, foe.id, (steps) => steps.some((step) => step.op === "damage" || step.op === "consume" || step.op === "echo"));
    if (policy === "retain") {
      if (player.hp <= 6) {
        const card = heal();
        if (card) return card;
      }
      if (player.ap > 0 && accepts(state, { id, type: "strike", enemyId: foe.id }, seatId)) return { id, type: "strike", enemyId: foe.id };
      return accepts(state, { id, type: "finish" }, seatId) ? { id, type: "finish" } : null;
    }
    if ((policy === "defensive" && player.hp <= 10) || player.hp <= 8) {
      const card = heal();
      if (card) return card;
    }
    if (policy === "defensive" && player.hp <= 10) {
      const card = ward();
      if (card) return card;
    }
    if (player.ward === 0 && player.ap > 0 && player.hp <= (policy === "defensive" ? 10 : 6)) {
      const defend: Command = { id, type: "defend" };
      if (accepts(state, defend, seatId)) return defend;
    }
    const blow = attack();
    if (blow) return blow;
    if (player.ap > 0 && accepts(state, { id, type: "strike", enemyId: foe.id }, seatId)) return { id, type: "strike", enemyId: foe.id };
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
  if (foes.length === 0) {
    const offer = storyOffer(state, player);
    const picked = offer?.choices.find((choice) => choice.effect.kind === "fading" && choice.effect.n < 0)
      ?? offer?.choices.find((choice) => choice.effect.kind !== "nothing")
      ?? offer?.choices[0];
    if (picked) {
      const command: Command = { id, type: "story", optionId: picked.id };
      if (accepts(state, command, seatId)) return command;
    }
  }
  if (room?.decision === "pending" && foes.length === 0 && player.hp <= 6 && state.settings.complexity >= 3) {
    const command: Command = { id, type: "decide", optionId: "recover" };
    if (accepts(state, command, seatId)) return command;
  }
  if (room?.decision === "pending" && accepts(state, { id, type: "restore" }, seatId)) return { id, type: "restore" };
  if (room?.kind === "library" && foes.length === 0 && player.purchases < 1) {
    const offers = state.market.flatMap((row) => row.offers).sort((a, b) => a.price - b.price);
    for (const offer of offers) {
      if (offer.price > player.essence) continue;
      const command: Command = { id, type: "buy", offerId: offer.id };
      if (accepts(state, command, seatId)) return command;
    }
  }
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

export function runSeed(options: CreateOptions, limit = 800, policy: SimPolicy = "aggressive"): { outcome: GameState["outcome"]; rounds: number; commands: number; error?: string; hash: string; script: { command: Command; seatId: string }[]; trace?: string; played: number; drawn: number; restored: number; extracted: number; recovered: number; revived: number; defended: number } {
  let state = createGame(options);
  const script: { command: Command; seatId: string }[] = [];
  const tally = { played: 0, drawn: 0, restored: 0, extracted: 0, recovered: 0, revived: 0, defended: 0 };
  let commands = 0;
  while (!state.outcome && commands < limit) {
    const seat = actingSeat(state);
    if (!seat) return { outcome: state.outcome, rounds: state.round, commands, error: "no-seat", hash: fingerprint(state), script, ...tally };
    const command = chooseCommand(state, seat, commands, policy);
    const mark = state.nextEvent;
    if (!command) return { outcome: state.outcome, rounds: state.round, commands, error: "no-command", hash: fingerprint(state), script, ...tally };
    const result = applyCommand(state, command, seat);
    if (!result.ok) return { outcome: state.outcome, rounds: state.round, commands, error: result.message ?? result.error, hash: fingerprint(state), script, ...tally };
    for (const event of result.state.log) {
      if (event.n < mark) continue;
      if (event.type === "pay" && event.sourceId) tally.played += 1;
      if (event.type === "draw" && event.sourceId) tally.drawn += 1;
      if (event.type === "restore") tally.restored += 1;
      if (event.type === "reward" && event.text.includes("extracts")) tally.extracted += 1;
      if (event.type === "heal" && event.text.includes("spent on recovery")) tally.recovered += 1;
      if (event.type === "rescue" && event.text.includes("revived")) tally.revived += 1;
      if (event.type === "ward" && event.text.includes("defends")) tally.defended += 1;
    }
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
    return { outcome: null, rounds: state.round, commands, error: "cutoff", hash: fingerprint(state), script, trace, ...tally };
  }
  return { outcome: state.outcome, rounds: state.round, commands, hash: fingerprint(state), script, ...tally };
}
