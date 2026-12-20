import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";
import { nextInt } from "@/lib/domain/rng";
import { ENEMY_ACTION_BY_ID } from "@/digital/content/enemy-actions";
import type { EnemyState, GameState, PlayerState } from "@/digital/engine/types";
import {
  addWardEnemy,
  changeFading,
  healEnemy,
  hurtPlayer,
  livingEnemies,
  livingPlayers,
  playerById,
  say,
} from "@/digital/engine/ops";

function here(state: GameState, enemy: EnemyState): PlayerState[] {
  return livingPlayers(state, enemy.roomId);
}

function allies(state: GameState, enemy: EnemyState): EnemyState[] {
  return livingEnemies(state, enemy.roomId).filter((entry) => entry.id !== enemy.id);
}

function pickPlayers(state: GameState, enemy: EnemyState, count: number): string[] {
  const pool = here(state, enemy);
  const ids: string[] = [];
  let rng = state.rng.ai;
  const copy = [...pool];
  while (ids.length < count && copy.length > 0) {
    const rolled = nextInt(rng, copy.length);
    rng = rolled.state;
    ids.push(copy.splice(rolled.n, 1)[0]!.id);
  }
  state.rng.ai = rng;
  return ids;
}

export function actionLegal(state: GameState, enemy: EnemyState, actionId: string): { ok: boolean; targetIds: string[]; copiedActionId?: string } {
  const action = ENEMY_ACTION_BY_ID[actionId];
  if (!action) return { ok: false, targetIds: [] };
  if (action.gate > state.settings.difficulty && action.gate !== 1) return { ok: false, targetIds: [] };
  const players = here(state, enemy);
  const friends = allies(state, enemy);
  if (action.needsAlly && friends.length === 0 && !["D07", "S08", "S10"].includes(actionId)) return { ok: false, targetIds: [] };
  if (["S01", "D02"].includes(actionId)) {
    const target = actionId === "D02" ? enemy : friends.find((entry) => entry.hp < entry.maxHp);
    if (!target || target.hp >= target.maxHp) return { ok: false, targetIds: [] };
    return { ok: true, targetIds: actionId === "D02" ? [] : [target.id] };
  }
  if (actionId === "A05") {
    const id = [...enemy.damagedBy].reverse().find((entry) => players.some((player) => player.id === entry));
    return id ? { ok: true, targetIds: [id] } : { ok: false, targetIds: [] };
  }
  if (actionId === "S06") {
    const copied = enemyBasic(state, enemy);
    return copied ? { ok: true, targetIds: copied.targetIds, copiedActionId: copied.actionId } : { ok: false, targetIds: [] };
  }
  if (["A01", "A06", "A07", "A08", "X01", "X02", "X03", "X04", "X05", "X07", "X08"].includes(actionId)) {
    if (players.length === 0) return { ok: false, targetIds: [] };
    return { ok: true, targetIds: [players[0]!.id] };
  }
  if (actionId === "A03" || actionId === "A09") return { ok: players.length > 0, targetIds: [] };
  if (actionId === "A04") {
    if (players.length === 0) return { ok: false, targetIds: [] };
    const lowest = [...players].sort((a, b) => a.hp - b.hp || a.id.localeCompare(b.id))[0]!;
    return { ok: true, targetIds: [lowest.id] };
  }
  if (["D03", "S02", "S05", "S07", "S09"].includes(actionId)) {
    const friend = friends.find((entry) => (actionId === "S05" ? true : entry.hp > 0));
    return friend ? { ok: true, targetIds: [friend.id] } : { ok: false, targetIds: [] };
  }
  if (actionId === "S03") {
    if (friends.length === 0) return { ok: false, targetIds: [] };
    return { ok: true, targetIds: friends.slice(0, 2).map((entry) => entry.id) };
  }
  if (["A02", "A10", "X06", "X09", "X10", "F02", "F03", "F04", "F05"].includes(actionId)) {
    return { ok: livingPlayers(state).length > 0, targetIds: livingPlayers(state).map((entry) => entry.id) };
  }
  return { ok: true, targetIds: [] };
}

function enemyBasic(state: GameState, enemy: EnemyState): { actionId: string; targetIds: string[] } | null {
  const def = ENEMIES.find((entry) => entry.id === enemy.defId);
  const pool = def?.actions ?? ["A01"];
  for (const actionId of pool) {
    const action = ENEMY_ACTION_BY_ID[actionId];
    if (!action?.basic || actionId === "S06" || actionId === "S09") continue;
    const legal = actionLegal(state, enemy, actionId);
    if (legal.ok) return { actionId, targetIds: legal.targetIds };
  }
  return null;
}

export function planEnemy(state: GameState, enemy: EnemyState, stream: "ai" | "forecast"): void {
  if (enemy.defeated) {
    enemy.intention = null;
    return;
  }
  const def = ENEMIES.find((entry) => entry.id === enemy.defId);
  const boss = state.enemies.find((entry) => entry.id === enemy.id && entry.boss);

  const pool = (boss ? bossActions(state, enemy) : def?.actions) ?? ["A01"];
  const legal = pool
    .map((actionId) => ({ actionId, ...actionLegal(state, enemy, actionId) }))
    .filter((entry) => entry.ok && (ENEMY_ACTION_BY_ID[entry.actionId]?.gate ?? 1) <= state.settings.difficulty);
  const options = legal;
  if (!options.length && here(state, enemy).length) options.push({ actionId: "A01", ...actionLegal(state, enemy, "A01") });
  if (options.length === 0) {
    const empty = { actionId: "A01", targetIds: [], global: false, text: "The action fizzles." };
    if (stream === "forecast") enemy.forecast = empty;
    else enemy.intention = empty;
    return;
  }
  let chosen = options[0]!;
  if (state.settings.difficulty > 1 && stream === "ai") {
    const rolled = nextInt(state.rng.ai, options.length);
    state.rng.ai = rolled.state;
    chosen = options[rolled.n]!;
  } else if (stream === "forecast") {
    const rolled = nextInt(state.rng.forecast, options.length);
    state.rng.forecast = rolled.state;
    chosen = options[rolled.n]!;
  }
  // Repeated support-only rolls must eventually threaten the party.
  if (!state.fixture && !state.tutorial && enemy.acted && state.round % 3 === 0 && !ENEMY_ACTION_BY_ID[chosen.actionId]?.dealsDamage && here(state, enemy).length) {
    chosen = options.find((entry) => ENEMY_ACTION_BY_ID[entry.actionId]?.dealsDamage) ?? { actionId: "A01", ...actionLegal(state, enemy, "A01") };
  }
  const action = ENEMY_ACTION_BY_ID[chosen.actionId];
  const text = chosen.copiedActionId ? `${action?.name ?? chosen.actionId} → ${ENEMY_ACTION_BY_ID[chosen.copiedActionId]?.name}` : action?.text ?? chosen.actionId;
  let targetIds = chosen.targetIds;
  if (["A01", "A06", "A07", "A08"].includes(chosen.actionId) && !state.fixture && here(state, enemy).length > 1) {
    const candidates = here(state, enemy);
    const slot = (state.round + state.enemies.indexOf(enemy) + (stream === "forecast" ? 1 : 0)) % candidates.length;
    targetIds = [candidates[slot]!.id];
  }
  if (chosen.actionId === "A03") targetIds = pickPlayers(state, enemy, 2);
  if (chosen.actionId === "A09") targetIds = pickPlayers(state, enemy, 3);
  const intention = { actionId: chosen.actionId, targetIds, copiedActionId: chosen.copiedActionId, global: Boolean(action?.steps.some((step) => "global" in step && step.global)), text };
  if (stream === "forecast") enemy.forecast = intention;
  else enemy.intention = intention;
}

function bossActions(_state: GameState, enemy: EnemyState): string[] {
  const def = BOSSES.find((entry) => entry.id === enemy.defId);
  const phase = def?.phases.find((entry) => entry.id === enemy.phaseId) ?? def?.phases[0];
  return phase?.actions ?? ["A01"];
}

export function resolveIntention(state: GameState, enemy: EnemyState): void {
  const plan = enemy.intention;
  enemy.acted = true;
  if (!plan || enemy.defeated) return;
  const stillLegal = actionLegal(state, enemy, plan.actionId);
  if (!stillLegal.ok && plan.actionId !== "S06") {
    say(state, "fizzle", `${enemy.name}'s ${ENEMY_ACTION_BY_ID[plan.actionId]?.name ?? "action"} fizzles.`, { sourceId: enemy.id });
    enemy.intention = null;
    return;
  }
  say(state, "enemy-action", `${enemy.name} uses ${ENEMY_ACTION_BY_ID[plan.actionId]?.name ?? plan.actionId}.`, { sourceId: enemy.id });
  runEnemyAction(state, enemy, plan.actionId, plan.targetIds, plan.copiedActionId);
  enemy.intention = null;
}

function playersOf(state: GameState, ids: string[]): PlayerState[] {
  return ids.map((id) => playerById(state, id)).filter((entry): entry is PlayerState => Boolean(entry && !entry.downed));
}

function damageStep(actionId: string | undefined) {
  const action = actionId ? ENEMY_ACTION_BY_ID[actionId] : undefined;
  const step = action?.steps.find((entry) => entry.op === "damage");
  return action?.dealsDamage && step?.op === "damage" ? step : null;
}

export function forecastQueuedBonus(enemy: EnemyState): number {
  const current = enemy.intention?.copiedActionId ?? enemy.intention?.actionId;
  return damageStep(current) ? 0 : enemy.nextDamageBonus;
}

/** The sentence the player sees. The damage number includes the same increase the strike will deal. */
export function presentIntention(state: GameState, plan: { actionId: string; copiedActionId?: string; text: string } | null, queuedBonus: number): string | null {
  if (!plan) return null;
  const actionId = plan.copiedActionId ?? plan.actionId;
  const step = damageStep(actionId);
  const copied = plan.copiedActionId ? ENEMY_ACTION_BY_ID[plan.copiedActionId] : undefined;
  const text = copied?.text ?? plan.text;
  if (!step) return plan.copiedActionId ? text : plan.text;
  const extra = Math.max(0, queuedBonus) + threatBonus(state);
  if (extra === 0) return text;
  return text.replace(`${step.n} damage`, `${step.n + extra} damage`);
}

/** Extra damage on difficulties 4–5 and when Fading is already high. 1.5× and 1.75× were not used: a 6-damage intention on 12 HP would skip the chance to answer. */
function threatBonus(state: GameState): number {
  // Blossom should be safer than the higher tiers, even when every legal
  // intention is a basic attack. Practice fixtures keep their printed values.
  let extra = state.settings.difficulty === 1 && !state.fixture && !state.tutorial && (state.endless?.floor ?? 1) === 1 && !state.training ? -1 : 0;
  if (state.settings.difficulty >= 4) extra += 1;
  if (state.fading >= 7) extra += 2;
  else if (state.fading >= 4) extra += 1;
  return extra;
}

function runEnemyAction(state: GameState, enemy: EnemyState, actionId: string, targetIds: string[], copied?: string): void {
  const bonus = enemy.nextDamageBonus + threatBonus(state);
  if (damageStep(copied ?? actionId)) enemy.nextDamageBonus = 0;
  const hit = (id: string, amount: number, pierce = false) => {
    const player = playerById(state, id);
    if (!player) return;
    hurtPlayer(state, player, amount + bonus, enemy.id, pierce);
  };
  if (actionId === "A03" || actionId === "A09") {
    const amount = actionId === "A03" ? 2 : 2;
    for (const id of targetIds) hit(id, amount);
    return;
  }
  if (actionId === "A05") {
    const id = targetIds[0];
    if (!id) say(state, "fizzle", `${enemy.name}'s retaliation fizzles.`, { sourceId: enemy.id });
    else hit(id, 3);
    return;
  }
  if (actionId === "A06") {
    const player = playerById(state, targetIds[0]);
    if (!player) return;
    player.ward = Math.max(0, player.ward - 3);
    hit(player.id, 2);
    return;
  }
  if (actionId === "D09") {
    const amount = enemy.hp < enemy.maxHp ? Math.max(1, Math.floor(enemy.maxHp * 0.25)) : 0;
    healEnemy(state, enemy, amount, enemy.id);
    return;
  }
  if (actionId === "S02" || actionId === "S07") {
    const ally = state.enemies.find((entry) => entry.id === targetIds[0] && !entry.defeated);
    if (!ally) say(state, "fizzle", `${enemy.name}'s empower fizzles.`, { sourceId: enemy.id });
    else ally.nextDamageBonus += actionId === "S02" ? 2 : 3;
    return;
  }
  if (actionId === "S03") {
    for (const id of targetIds) {
      const ally = state.enemies.find((entry) => entry.id === id && !entry.defeated);
      if (ally) addWardEnemy(state, ally, 2);
    }
    return;
  }
  if (actionId === "S06" && copied) {
    runEnemyAction(state, enemy, copied, targetIds);
    return;
  }
  if (actionId === "S09") {
    const ally = state.enemies.find((entry) => entry.id === targetIds[0] && !entry.defeated);
    const basic = ally ? enemyBasic(state, ally) : null;
    if (!ally || !basic) say(state, "fizzle", `${enemy.name}'s command fizzles.`, { sourceId: enemy.id });
    else runEnemyAction(state, ally, basic.actionId, basic.targetIds);
    return;
  }
  if (actionId === "S10") {
    for (const ally of allies(state, enemy)) {
      addWardEnemy(state, ally, 3);
      ally.nextDamageBonus += 1;
    }
    return;
  }
  if (actionId === "X02") {
    const player = playerById(state, targetIds[0]);
    if (player) player.nextApPenalty += 1;
    return;
  }
  if (actionId === "X04") {
    const player = playerById(state, targetIds[0]);
    if (player) player.silencePending = true;
    return;
  }
  if (actionId === "X08") {
    const player = playerById(state, targetIds[0]);
    if (player) player.nextDrawPenalty += 2;
    return;
  }
  if (actionId === "X06") {
    for (const player of livingPlayers(state)) player.taxPending = true;
    return;
  }
  if (actionId === "X09") {
    for (const player of livingPlayers(state)) player.nextManaPenalty += 1;
    return;
  }
  if (actionId === "X10") {
    for (const player of livingPlayers(state)) {
      player.essence = Math.max(0, player.essence - 1);
      player.nextApPenalty += 1;
    }
    return;
  }
  if (actionId === "F03" || actionId === "F05") {
    state.pending = {
      kind: "option",
      prompt: actionId === "F03" ? "Spend 5 Essence together, or Fading advances by 1." : "Spend 6 Mana together, or Fading advances by 1.",
      seatId: livingPlayers(state)[0]?.id ?? state.players[0]!.id,
      options: [
        { id: "pay", label: actionId === "F03" ? "Spend 5 Essence" : "Spend 6 Mana" },
        { id: "fading", label: "Advance Fading" },
      ],
      context: { type: "pay", enemyId: enemy.id, res: actionId === "F03" ? "essence" : "mana", amount: actionId === "F03" ? 5 : 6, fading: 1 },
    };
    return;
  }
  if (actionId === "F02" || actionId === "F04") {
    state.pending = {
      kind: "consent",
      prompt: actionId === "F02" ? "Cruel Choice: advance Fading by 1, or take 2 damage each in the room." : "Agree to +1 Fading so each standing character gains 2 Essence?",
      seatIds: livingPlayers(state).map((entry) => entry.id),
      answers: {},
      context: { type: actionId === "F02" ? "f2" : "gift", enemyId: enemy.id },
    };
    return;
  }
  const action = ENEMY_ACTION_BY_ID[actionId];
  if (!action) return;
  for (const step of action.steps) {
    if (step.op === "damage") {
      const targets = step.to === "all-standing" ? livingPlayers(state) : step.to === "all-standing-here" ? here(state, enemy) : playersOf(state, targetIds);
      targets.forEach((player) => hurtPlayer(state, player, step.n + bonus, enemy.id, step.pierce));
    } else if (step.op === "ward" && step.to === "self") addWardEnemy(state, enemy, step.n);
    else if (step.op === "ward" && step.to === "ally") {
      const ally = state.enemies.find((entry) => entry.id === targetIds[0]);
      if (ally) addWardEnemy(state, ally, step.n);
    } else if (step.op === "ward") {
      for (const ally of livingEnemies(state, enemy.roomId)) addWardEnemy(state, ally, step.n);
    } else if (step.op === "heal" && step.to === "self" && step.n > 0) healEnemy(state, enemy, step.n, enemy.id);
    else if (step.op === "heal" && step.to === "ally") {
      const ally = state.enemies.find((entry) => entry.id === targetIds[0]);
      if (ally) healEnemy(state, ally, step.n, enemy.id);
    } else if (step.op === "heal" && step.to === "all-enemies-here") {
      for (const ally of livingEnemies(state, enemy.roomId)) healEnemy(state, ally, step.n, enemy.id);
    } else if (step.op === "lose" && step.res === "mana") {
      for (const player of playersOf(state, step.to === "all-standing" ? livingPlayers(state).map((entry) => entry.id) : targetIds)) player.mana = Math.max(0, player.mana - step.n);
    } else if (step.op === "lose" && step.res === "essence") {
      for (const player of playersOf(state, step.to === "all-standing" ? livingPlayers(state).map((entry) => entry.id) : targetIds)) player.essence = Math.max(0, player.essence - step.n);
    } else if (step.op === "lose" && step.res === "ward") {
      for (const player of playersOf(state, targetIds)) player.ward = Math.max(0, player.ward - step.n);
    } else if (step.op === "discard") {
      const player = playerById(state, targetIds[0]);
      if (player && player.hand.length > 0) {
        const rolled = nextInt(state.rng.ai, player.hand.length);
        state.rng.ai = rolled.state;
        const iid = player.hand.splice(rolled.n, 1)[0]!;
        const inst = state.cards[iid];
        if (inst) inst.zone = "discard";
        player.discard.push(iid);
        say(state, "discard", `${player.name} discards a card.`, { targetId: player.id });
      }
    } else if (step.op === "fading") changeFading(state, step.n, enemy.id);
    else if (step.op === "summon") summonFor(state, enemy);
    else if (step.op === "status" && step.id === "regen") {
      enemy.regen += 2;
      enemy.regenDelay = true;
    } else if (step.op === "status" && step.id === "barrier") enemy.barrierRound = state.round + 1;
    else if (step.op === "status" && step.id === "prevent") enemy.preventNext = true;
    else if (step.op === "status" && step.id === "reflect") enemy.reflection = 2;
    else if (step.op === "cleanse") {
      const host = step.to === "enemy" ? state.enemies.find((entry) => entry.id === targetIds[0]) : enemy;
      if (host) clearMarks(host, step.upTo);
    }
  }
}

function clearMarks(enemy: EnemyState, upTo: number): void {
  let left = upTo;
  for (const kind of ["growth", "radiance", "resonance"] as const) {
    const used = Math.min(left, enemy.marks[kind]);
    enemy.marks[kind] -= used;
    left -= used;
  }
}

export function summonFor(state: GameState, enemy: EnemyState): void {
  const active = livingEnemies(state);
  const inRoom = livingEnemies(state, enemy.roomId);
  if (active.length >= 12 || inRoom.length >= 4) {
    say(state, "fizzle", "No room remains for a summon.", { sourceId: enemy.id });
    return;
  }
  const family = ENEMIES.find((entry) => entry.id === enemy.defId)?.family;
  const minor = ENEMIES.find((entry) => entry.minor && entry.family === family) ?? ENEMIES.find((entry) => entry.minor);
  if (!minor) return;
  const id = `e${state.seq}`;
  state.seq += 1;
  state.enemies.push({
    id,
    defId: minor.id,
    name: minor.name,
    family: minor.family,
    hp: minor.baseHp,
    maxHp: minor.baseHp,
    ward: 0,
    roomId: enemy.roomId,
    boss: false,
    minor: true,
    marks: { growth: 0, radiance: 0, resonance: 0 },
    genericMarks: 0,
    defeated: false,
    intention: null,
    forecast: null,
    damagedBy: [],
    nextDamageBonus: 0,
    preventNext: false,
    reflection: 0,
    regen: 0,
    regenDelay: false,
    barrierRound: 0,
    summonCredit: true,
    summoned: true,
    answered: false,
    phaseId: "high",
    phasesEntered: [],
    acted: true,
    support: false,
  });
  say(state, "summon", `${minor.name} is called. It acts next round.`, { sourceId: enemy.id, targetId: id });
}
