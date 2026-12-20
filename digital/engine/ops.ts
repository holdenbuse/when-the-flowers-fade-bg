import { BOSS_TACTICS, TACTICS } from "@/digital/content/boss-tactics";
import { bossPhase } from "@/content/bosses/hollow-king";
import { BOSSES } from "@/content/bosses/catalog";
import { CARD_BY_ID } from "@/digital/content/cards";
import { ESSENCE_ON_KILL, fadingLimitFor, HAND_LIMIT, longRoadMend } from "@/digital/engine/economy";
import { nextInt } from "@/lib/domain/rng";
import type { CardDef, EnemyState, GameEvent, GameState, PlayerState, RoomState } from "@/digital/engine/types";
import { RuleError } from "@/digital/engine/types";

export const PLAYER_WARD_CAP = 6;
export const ENEMY_WARD_CAP = 8;
export const BOSS_WARD_CAP = 10;
export const AP_CAP = 6;
export const MANA_CAP = 5;
export const ESSENCE_CAP = 15;
export const HARMONY_CAP = 6;
export const MARK_CAP = 3;
export const COUNTER_CAP = 3;
export const FADING_LIMIT = 10;

export type MagicWhen = "heal" | "ward" | "kill" | "restore" | "buy" | "fading" | "round" | "move" | "play" | "claim";

let magicTrigger: ((state: GameState, when: MagicWhen) => void) | null = null;

/** The engine registers the Advanced Magic trigger. Combat code does not import it back. */
export function bindMagicTrigger(fn: (state: GameState, when: MagicWhen) => void): void {
  magicTrigger = fn;
}

function noteMagicWhen(state: GameState, when: MagicWhen): void {
  magicTrigger?.(state, when);
}

export function say(state: GameState, type: string, text: string, extra: Omit<GameEvent, "n" | "type" | "text"> = {}): GameEvent {
  const event: GameEvent = { n: state.nextEvent, type, text, ...extra };
  state.nextEvent += 1;
  state.log.push(event);
  if (state.log.length > 80) state.log.splice(0, state.log.length - 80);
  return event;
}

export function livingPlayers(state: GameState, roomId?: string): PlayerState[] {
  return state.players.filter((player) => !player.downed && player.hp > 0 && (roomId ? player.roomId === roomId : true));
}

export function livingEnemies(state: GameState, roomId?: string): EnemyState[] {
  return state.enemies.filter((enemy) => !enemy.defeated && enemy.hp > 0 && (roomId ? enemy.roomId === roomId : true));
}

export function playerById(state: GameState, id: string | undefined): PlayerState | undefined {
  return state.players.find((player) => player.id === id);
}

export function enemyById(state: GameState, id: string | undefined): EnemyState | undefined {
  return state.enemies.find((enemy) => enemy.id === id);
}

function finishIfWiped(state: GameState): void {
  if (state.outcome) return;
  if (state.players.length > 0 && state.players.every((player) => player.downed || player.hp <= 0)) {
    state.outcome = { kind: "defeat", reason: "Everyone is down." };
    state.phase = "result";
    say(state, "defeat", "Everyone is down. The adventure is lost.");
  }
}

export function hurtPlayer(state: GameState, player: PlayerState, raw: number, sourceId: string, pierce = false): { absorbed: number; hp: number } {
  if (player.downed || player.hp <= 0) return { absorbed: 0, hp: 0 };
  if (player.preventNext) {
    player.preventNext = false;
    say(state, "prevent", `${player.name} prevents the damage.`, { sourceId, targetId: player.id });
    return { absorbed: 0, hp: 0 };
  }
  let remaining = Math.max(0, raw);
  let absorbed = 0;
  if (!pierce && player.ward > 0 && remaining > 0) {
    absorbed = Math.min(player.ward, remaining);
    player.ward -= absorbed;
    remaining -= absorbed;
  }
  const hp = Math.min(player.hp, remaining);
  player.hp -= hp;
  if (player.barrierRound === state.round) {
    const gained = addWardPlayer(state, player, 2);
    player.barrierRound = 0;
    say(state, "barrier", `${player.name}'s barrier grants ${gained} Ward.`, { targetId: player.id, amount: gained });
  }
  if (player.hp <= 0) {
    player.hp = 0;
    player.downed = true;
    say(state, "downed", `${player.name} is down.`, { targetId: player.id, sourceId, amount: hp, absorbed });
  } else if (hp === 0 && absorbed > 0) {
    say(state, "damage", `${player.name}'s Ward absorbs ${absorbed}. No HP is lost.`, { targetId: player.id, sourceId, amount: 0, absorbed });
  } else {
    say(state, "damage", `${player.name} takes ${hp} damage${absorbed ? ` (${absorbed} absorbed by Ward)` : ""}.`, { targetId: player.id, sourceId, amount: hp, absorbed });
  }
  // Defend and Ward spells both counter an attack that is completely blocked.
  const attacker = enemyById(state, sourceId);
  if (!state.fixture && !state.tutorial && hp === 0 && absorbed > 0 && attacker && !attacker.defeated && state.phase === "enemy") {
    const counter = player.heroId === "rowan" && !player.passiveSilenced ? 3 : 2;
    say(state, "counter", `${player.name} blocks the hit and counters for ${counter}.`, { sourceId: player.id, targetId: sourceId, amount: counter });
    hurtEnemy(state, attacker, counter, player.id);
  }
  if (player.reflection > 0) {
    const reflected = player.reflection;
    player.reflection = 0;
    const attacker = enemyById(state, sourceId);
    if (attacker && !attacker.defeated) hurtEnemy(state, attacker, reflected, player.id);
  }
  finishIfWiped(state);
  return { absorbed, hp };
}

export function hurtEnemy(state: GameState, enemy: EnemyState, raw: number, sourceId: string, pierce = false): { absorbed: number; hp: number } {
  if (enemy.defeated || enemy.hp <= 0) return { absorbed: 0, hp: 0 };
  if (enemy.preventNext) {
    enemy.preventNext = false;
    say(state, "prevent", `${enemy.name} prevents the damage.`, { sourceId, targetId: enemy.id });
    return { absorbed: 0, hp: 0 };
  }
  let remaining = Math.max(0, raw);
  const hero = playerById(state, sourceId);
  if (hero && !state.fixture && !state.tutorial && state.phase === "action" && remaining > 0) {
    const heavy = enemy.boss || state.rooms.find((room) => room.id === enemy.roomId)?.kind === "elite";
    const attackers = enemy.attackers ??= [];
    const marked = Object.values(enemy.marks).some((n) => n > 0);
    // Repeated unsupported attacks empower a dangerous foe. A mark, Ward,
    // or taking turns between heroes breaks the chain.
    if (heavy && attackers.at(-1) === sourceId && !marked && !hero.ward && state.settings.difficulty >= 2 && (enemy.pressure ?? 0) < 2) {
      enemy.pressure = (enemy.pressure ?? 0) + 1;
      enemy.nextDamageBonus++;
      say(state, "pressure", `${enemy.name} readies +1 damage. Alternate heroes, use Ward or mark it before repeating a hit.`, { targetId: enemy.id });
    }
    if (marked && attackers.length && !attackers.includes(sourceId) && state.settings.complexity >= 2) {
      remaining++;
      say(state, "combo", `${hero.name} follows a companion's mark for 1 extra damage.`, { targetId: enemy.id, sourceId });
    }
    if (attackers.at(-1) !== sourceId) attackers.push(sourceId);
  }
  let absorbed = 0;
  if (!pierce && enemy.ward > 0 && remaining > 0) {
    absorbed = Math.min(enemy.ward, remaining);
    enemy.ward -= absorbed;
    remaining -= absorbed;
  }
  const hp = Math.min(enemy.hp, remaining);
  enemy.hp -= hp;
  const credit = playerById(state, sourceId);
  if (credit && hp + absorbed > 0 && !enemy.damagedBy.includes(credit.id)) enemy.damagedBy.push(credit.id);
  if (enemy.boss && enemy.defId === "hollow-king" && enemy.phaseId === "high" && !enemy.answered && hp + absorbed > 0) {
    enemy.answered = true;
    addWardEnemy(state, enemy, 2);
    say(state, "passive", "The crown answers the first blow with 2 Ward.", { targetId: enemy.id, amount: 2 });
  }
  if (enemy.barrierRound === state.round) {
    const gained = addWardEnemy(state, enemy, 2);
    enemy.barrierRound = 0;
    say(state, "barrier", `${enemy.name} gains ${gained} Ward from its barrier.`, { targetId: enemy.id, amount: gained });
  }
  say(state, "damage", `${enemy.name} takes ${hp} damage${absorbed ? ` (${absorbed} absorbed by Ward)` : ""}.`, { targetId: enemy.id, sourceId, amount: hp, absorbed });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.defeated = true;
    enemy.intention = null;
    enemy.marks = { growth: 0, radiance: 0, resonance: 0 };
    say(state, "defeat-enemy", `${enemy.name} is defeated.`, { targetId: enemy.id, sourceId });
    if (credit && !enemy.summoned) {
      let gained = 0;
      for (const member of state.players) gained += gainEssence(member, ESSENCE_ON_KILL);
      if (gained > 0) say(state, "reward", `The party gains ${ESSENCE_ON_KILL} Essence for defeating ${enemy.name}.`, { amount: ESSENCE_ON_KILL, sourceId: enemy.id });
    }
    closeRoomIfClear(state, enemy.roomId);
    noteMagicWhen(state, "kill");
  }
  if (enemy.reflection > 0 && credit) {
    const reflected = enemy.reflection;
    enemy.reflection = 0;
    hurtPlayer(state, credit, reflected, enemy.id);
  }
  if (enemy.boss) syncBossPhase(state, enemy);
  return { absorbed, hp };
}

export function healPlayer(state: GameState, player: PlayerState, amount: number, sourceId: string): number {
  if (player.downed || amount <= 0) {
    say(state, "heal", `${player.name} receives no healing.`, { targetId: player.id, sourceId, amount: 0 });
    return 0;
  }
  const before = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + amount);
  const gained = player.hp - before;
  const wasted = amount - gained;
  say(state, "heal", `${player.name} heals ${gained}${wasted ? ` (${wasted} wasted)` : ""}.`, { targetId: player.id, sourceId, amount: gained });
  if (gained > 0) noteMagicWhen(state, "heal");
  return gained;
}

export function healEnemy(state: GameState, enemy: EnemyState, amount: number, sourceId: string): number {
  if (enemy.defeated || enemy.hp <= 0 || amount <= 0) return 0;
  if (enemy.hp >= enemy.maxHp) {
    say(state, "heal", `${enemy.name} is already at full health.`, { targetId: enemy.id, sourceId, amount: 0 });
    return 0;
  }
  const before = enemy.hp;
  enemy.hp = Math.min(enemy.maxHp, enemy.hp + amount);
  const gained = enemy.hp - before;
  say(state, "heal", `${enemy.name} heals ${gained}.`, { targetId: enemy.id, sourceId, amount: gained });
  if (enemy.boss) syncBossPhase(state, enemy);
  return gained;
}

export function addWardPlayer(state: GameState, player: PlayerState, amount: number): number {
  const before = player.ward;
  player.ward = Math.min(PLAYER_WARD_CAP, player.ward + Math.max(0, amount));
  const gained = player.ward - before;
  if (gained > 0) noteMagicWhen(state, "ward");
  return gained;
}

export function addWardEnemy(state: GameState, enemy: EnemyState, amount: number): number {
  const cap = enemy.boss ? BOSS_WARD_CAP : ENEMY_WARD_CAP;
  const before = enemy.ward;
  enemy.ward = Math.min(cap, enemy.ward + Math.max(0, amount));
  return enemy.ward - before;
}

export function gainEssence(player: PlayerState, amount: number): number {
  const before = player.essence;
  player.essence = Math.min(ESSENCE_CAP, player.essence + amount);
  return player.essence - before;
}

export function fadingLimit(state: GameState) {
  const base = fadingLimitFor(state.settings.durationRooms);
  return state.adventure?.modifiers.includes("glass-castle") ? Math.max(6, base - 2) : Math.max(base, state.endless ? 8 + state.endless.floor : 0);
}

export function changeFading(state: GameState, amount: number, sourceId: string): number {
  let next = amount;
  if (next > 0 && state.fadingShield) {
    next -= 1;
    state.fadingShield = false;
    say(state, "relic", "The Unfading Lantern softens this rise in Fading.", { sourceId, amount: 1 });
  }
  if (next === 0 && amount > 0) {
    say(state, "fading", "Fading does not advance.", { sourceId, amount: 0 });
    return 0;
  }
  const before = state.fading;
  state.fading = Math.max(0, state.fading + next);
  const delta = state.fading - before;
  say(state, "fading", delta >= 0 ? `Fading advances by ${delta} to ${state.fading}.` : `Fading falls by ${-delta} to ${state.fading}.`, { sourceId, amount: delta });
  if (delta > 0) noteMagicWhen(state, "fading");
  if (next > 0 && state.settings.complexity >= 4) {
    for (const threshold of [2, 4]) {
      if (before < threshold && state.fading >= threshold && !state.fadingCrossed.includes(threshold)) {
        state.fadingCrossed.push(threshold);
        drawCorruption(state);
      }
    }
  }
  const limit = fadingLimit(state);
  if (state.fading >= limit && !state.outcome) {
    state.outcome = { kind: "defeat", reason: `Fading reached ${limit}.` };
    state.phase = "result";
    say(state, "defeat", `Fading reaches ${limit}. The adventure is lost.`, { amount: state.fading });
  }
  return delta;
}

function drawCorruption(state: GameState): void {
  const next = state.corruptionReserve.shift();
  if (!next) {
    say(state, "corruption", "The corruption reserve is empty.");
    return;
  }
  const seat = livingPlayers(state)[0] ?? state.players[0];
  if (!seat) return;
  const iid = `c${state.nextIid}`;
  state.nextIid += 1;
  const full = seat.hand.length >= HAND_LIMIT;
  state.cards[iid] = { iid, defId: next, ownerId: seat.id, zone: full ? "discard" : "hand" };
  if (full) seat.discard.push(iid);
  else seat.hand.push(iid);
  say(state, "corruption", full ? `${seat.name}'s hand is full. ${next} goes to the discard. Its curse still applies.` : `${seat.name} draws ${next}.`, { targetId: seat.id, sourceId: next });
  const def = CARD_BY_ID.get(next);
  if (def) applyCorruption(state, seat, def);
}

export function applyCorruption(state: GameState, player: PlayerState, def: CardDef): void {
  say(state, "corruption", def.text, { targetId: player.id, sourceId: def.id });
  if (def.id === "COR-01") player.hp = Math.max(0, player.hp - 1);
  if (def.id === "COR-02") player.nextManaPenalty += 1;
  if (def.id === "COR-03") {
    const others = player.hand.filter((iid) => state.cards[iid]?.defId !== def.id);
    if (others.length > 0) {
      const rolled = nextInt(state.rng.ai, others.length);
      state.rng.ai = rolled.state;
      const iid = others[rolled.n]!;
      player.hand = player.hand.filter((entry) => entry !== iid);
      const card = state.cards[iid];
      if (card) {
        card.zone = "discard";
        player.discard.push(iid);
      }
      say(state, "discard", `${player.name} discards a card to ${def.name}.`, { targetId: player.id, sourceId: def.id });
    }
  }
  if (def.id === "COR-04") player.ap = Math.max(0, player.ap - 1);
  if (def.id === "COR-05") player.nextDrawPenalty += 1;
  if (def.id === "COR-06") player.essence = Math.max(0, player.essence - 1);
  if (def.id === "COR-07") player.ward = Math.max(0, player.ward - 2);
  if (def.id === "COR-08") player.silencePending = true;
  if (def.id === "COR-09") {
    player.hp = Math.max(0, player.hp - 1);
    player.ward = Math.max(0, player.ward - 1);
  }
  if (def.id === "COR-10") player.taxPending = true;
  if (def.id === "COR-11") changeFading(state, 1, player.id);
  if (def.id === "COR-12") player.hp = Math.max(0, player.hp - 2);
  if (player.hp <= 0) {
    player.hp = 0;
    player.downed = true;
    finishIfWiped(state);
  }
}

const FIGHTS = new Set(["combat", "minor", "elite", "final"]);

/** When every enemy in the room is gone, revive downed allies once and open the room's decision. A full party wipe is not revived. */
export function closeRoomIfClear(state: GameState, roomId: string): void {
  const room = state.rooms.find((entry) => entry.id === roomId);
  if (!room || !FIGHTS.has(room.kind)) return;
  if (livingEnemies(state, room.id).length > 0) return;
  if (state.players.every((player) => player.downed || player.hp <= 0)) return;
  if (!room.recoveryDone) {
    room.recoveryDone = true;
    for (const player of state.players.filter((entry) => entry.roomId === room.id && entry.downed)) {
      player.downed = false;
      if (!state.fixture && !state.tutorial && !state.endless && state.settings.difficulty >= 3 && room.kind !== "final") {
        player.mana = Math.max(0, player.mana - 1);
        say(state, "fatigue", `${player.name} returns exhausted and loses up to 1 Mana. Rescue during combat avoids this.`, { targetId: player.id });
      }
      player.hp = Math.ceil(player.maxHp / 2);
      player.cannotActUntil = 0;
      player.combatLocked = true;
      player.finished = true;
      say(state, "rescue", `${player.name} is revived at ${player.hp} HP and can act again next turn.`, { targetId: player.id, amount: player.hp, sourceId: room.id });
    }
  }
  if (state.endless) {
    if (!room.cleared) {
      room.cleared = true;
      state.encountersCleared += 1;
      state.harmony = 0;
      say(state, "harmony", "Harmony fades as the encounter ends.", { sourceId: room.id });
      if (room.id === "floor-boss") {
        state.endless.pending = true;
        state.endless.ready = [];
        state.endless.recovered = false;
        state.endless.studied = false;
        say(state, "endless", `Floor ${state.endless.floor} is clear. The checkpoint is safe. Continue climbs. Recovery and study each cost 2 Essence, once. Finish keeps this floor in the Book of Memories when it is a new best. Every seated hero agrees before the climb.`);
      }
    }
    return;
  }
  if (room.kind === "final") {
    room.cleared = true;
    state.harmony = 0;
    room.restored = true;
    room.decision = "restore";
    if (!state.outcome) {
      state.outcome = { kind: "victory", reason: "The final chamber is cleared." };
      state.phase = "result";
      say(state, "victory", "The final chamber is still. The adventure is won.");
    }
    return;
  }
  if (!room.cleared) {
    room.cleared = true;
    state.encountersCleared += 1;
    if (room.kind === "combat" && !state.fixture) {
      for (const member of livingPlayers(state, room.id)) {
        const iid = member.hand.length < HAND_LIMIT ? member.deck.shift() : undefined;
        if (!iid) continue;
        member.hand.push(iid);
        state.cards[iid]!.zone = "hand";
        say(state, "draw", `${member.name} draws a card for clearing the room.`, { targetId: member.id, amount: 1 });
        const card = CARD_BY_ID.get(state.cards[iid]!.defId);
        if (card?.kind === "corruption") applyCorruption(state, member, card);
      }
    }
    state.harmony = 0;
    say(state, "harmony", "Harmony fades as the encounter ends.", { sourceId: room.id });
    const mend = longRoadMend(state.settings.durationRooms);
    if (mend > 0) {
      for (const ally of state.players.filter((entry) => entry.roomId === room.id && !entry.downed && entry.hp > 0 && entry.hp < entry.maxHp)) {
        healPlayer(state, ally, mend, room.id);
      }
    }
    if (room.eligible && !room.decision) room.decision = "pending";
    if (state.chamber && !state.outcome) {
      state.outcome = { kind: "victory", reason: "The training fight is cleared." };
      state.phase = "result";
      say(state, "victory", "The training fight is cleared. Practice is not written into the Book of Memories.");
    }
  }
}

export function grantRoomReward(state: GameState, room: RoomState): void {
  if (room.rewardClaimed || room.kind === "entrance" || room.kind === "final") return;
  room.rewardClaimed = true;
  if (room.eligible && !room.decision && room.cleared) room.decision = "pending";
}

/** Display and resolution share the same clock. It advances only in an
 * occupied final chamber. A dead boss cannot ring the bell for its escorts. */
export function finalBell(state: GameState, room: RoomState) {
  if (room.kind !== "final" || state.fixture || state.tutorial || state.training || state.settings.difficulty < 2) return null;
  const boss = livingEnemies(state, room.id).find(e => e.boss);
  if (!boss) return null;
  const difficulty = state.settings.difficulty;
  const damage = (difficulty >= 4 ? 3 : 2) + (state.players.length >= 4 ? 1 : 0);
  const period = state.players.length === 1 ? 3 : 2;
  return { damage, due: period - (room.combatRounds ?? 0) % period, bossId: boss.id };
}

export function syncBossPhase(state: GameState, enemy: EnemyState): void {
  if (!enemy.boss || enemy.defeated) return;
  const def = BOSSES.find((boss) => boss.id === enemy.defId);
  if (!def) return;
  const phase = bossPhase(def, enemy.hp, enemy.maxHp);
  if (!phase) return;
  const order = ["high", "mid", "low"];
  const from = Math.max(0, order.indexOf(enemy.phaseId));
  const to = Math.max(from, order.indexOf(phase.id));
  for (let cursor = from + (enemy.phasesEntered.includes(enemy.phaseId) ? 1 : 0); cursor <= to; cursor += 1) {
    const id = order[cursor]!;
    if (enemy.phasesEntered.includes(id)) continue;
    const defPhase = def.phases.find((entry) => entry.id === id);
    enemy.phaseId = id;
    enemy.phasesEntered.push(id);
    const index = order.indexOf(id);
    say(state, "phase", `${enemy.name} enters ${defPhase?.label ?? id}. ${phaseRule(enemy.defId, index)}`, { targetId: enemy.id });
    applyBossEntry(state, enemy, index);
  }
  enemy.phaseId = phase.id;
}

function phaseRule(bossId: string, index: number): string {
  if (bossId === "hollow-king" && index === 0) return "The first blow each round is answered with Ward.";
  if (bossId === "hollow-king" && index === 1) return "Each standing character will refresh 1 less Mana next round.";
  if (bossId === "hollow-king" && index === 2) return "Innate abilities are silenced while this phase lasts.";
  const pair = BOSS_TACTICS[bossId];
  if (pair && index > 0) return TACTICS[pair[index - 1]!] + ".";
  if (index === 0) return "Allies in the room gain 1 Ward.";
  if (index === 1) return "Its next damaging action gains 2 damage.";
  return "Fading advances by 1.";
}

function applyBossEntry(state: GameState, enemy: EnemyState, index: number): void {
  if (enemy.defId === "hollow-king") {
    if (index === 1) {
      for (const player of livingPlayers(state)) player.nextManaPenalty += 1;
    }
    if (index === 2) {
      for (const player of state.players) player.passiveSilenced = true;
    }
    return;
  }
  const allies = livingEnemies(state, enemy.roomId).filter((unit) => unit.id !== enemy.id);
  const heroes = livingPlayers(state, enemy.roomId);
  const exposed = heroes.filter((hero) => !hero.ward);
  const tactic = BOSS_TACTICS[enemy.defId]?.[index - 1];
  switch (tactic) {
    case "bark": addWardEnemy(state, enemy, 3); break;
    case "cover": for (const ally of allies) addWardEnemy(state, ally, 2); break;
    case "thorns": enemy.reflection = Math.max(enemy.reflection, 1); break;
    case "regrow": enemy.regen = 1; enemy.regenDelay = false; break;
    case "unmake": for (const hero of heroes) hero.ward = Math.max(0, hero.ward - 1); break;
    case "hunger": for (const hero of exposed) hero.mana = Math.max(0, hero.mana - 1); break;
    case "toll": for (const hero of exposed) hero.essence = Math.max(0, hero.essence - 1); break;
    case "echo": enemy.nextDamageBonus++; break;
    case "strike": enemy.nextDamageBonus += 2; break;
    case "order": for (const ally of allies) ally.nextDamageBonus++; break;
    case "dusk": changeFading(state, 1, enemy.id); break;
    case "hush": for (const hero of exposed) hero.silencePending = true; break;
    case "prism": enemy.preventNext = true; break;
    case "snare": for (const hero of exposed) hero.nextDrawPenalty++; break;
    case "harvest":
      addWardEnemy(state, enemy, Math.min(3, Object.values(enemy.marks).reduce((a, b) => a + b, 0)));
      enemy.marks = { growth: 0, radiance: 0, resonance: 0 };
      break;
    case "shatter":
      enemy.nextDamageBonus += Math.min(enemy.ward, 3);
      enemy.ward = 0;
      break;
  }
}

export function requirePlay(state: GameState): void {
  if (state.paused) throw new RuleError("paused", "The adventure is paused.");
  if (state.outcome || state.phase === "result") throw new RuleError("over", "This adventure is already over.");
}
