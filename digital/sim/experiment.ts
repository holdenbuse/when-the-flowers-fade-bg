import { CARD_BY_ID, HERO_ORDER } from "@/digital/content/cards";
import { effectSteps } from "@/digital/content/targets";
import { applyCommand, createGame, canForfeitRoom } from "@/digital/engine/game";
import { presentIntention } from "@/digital/engine/enemy";
import type { Command, GameState, PlayerState } from "@/digital/engine/types";
import { finalBell } from "@/digital/engine/ops";
import { actingSeat, chooseCommand } from "./policy";

export const STYLES = ["aggressive", "defensive", "supportive", "balanced", "random"] as const;
type Style = typeof STYLES[number];

/** All five policies see the same opening, seed, cards, bosses and route rules.
 * They use public combat information only. A refused candidate never commits. */
function decide(s: GameState, p: PlayerState, style: Style, random: () => number): Command {
  const id = "experiment-" + s.commandCount;
  const fallback = () => chooseCommand(s, p.id, s.commandCount, "aggressive") ?? { id, type: "finish" as const };
  if (s.pending || s.phase !== "action") return fallback();
  const here = s.rooms.find(r => r.id === p.roomId)!;
  const foes = s.enemies.filter(e => e.roomId === p.roomId && !e.defeated);
  const allowed = (cmd: Command) => applyCommand(s, cmd, p.id).ok;
  const rush = style === "aggressive";
  if (!foes.length) {
    if (here.treasure && !here.treasure.claimed && here.cleared && (here.kind === "elite" || (style !== "defensive" && canForfeitRoom(s)))) {
      const cmd = { id, type: "claim", optionId: here.treasure.offers[0]! } as const;
      if (allowed(cmd)) return cmd;
    }
    if (here.kind === "library" && p.purchases === 0 && p.essence >= 2) {
      const offers = s.market.flatMap(row => row.offers).filter(o => o.price <= p.essence);
      const preference = rush ? "damage" : style === "defensive" ? "ward" : style === "supportive" ? "heal" : "mark";
      const value = (defId: string) => Number(effectSteps(CARD_BY_ID.get(defId)!.steps).some(step => step.op === preference));
      for (const o of offers.sort((a, b) => value(b.defId) - value(a.defId))) {
        const def = CARD_BY_ID.get(o.defId)!;
        if (def.owner && def.owner !== p.heroId) continue;
        const cmd: Command = { id, type: def.kind === "evolution" ? "evolve" : "buy", offerId: o.id };
        if (allowed(cmd)) return cmd;
      }
    }
    return fallback();
  }
  const bell = finalBell(s, here);
  const threat = (hero: PlayerState) => foes.reduce((sum, e) => {
    if (!e.intention?.targetIds.includes(hero.id)) return sum;
    const text = presentIntention(s,e.intention,e.nextDamageBonus);
    return sum + Number(text?.match(/(\d+) damage/)?.[1] ?? 0);
  }, bell?.due === 1 ? bell.damage : 0);
  const friends = s.players.filter(h => h.roomId === p.roomId && !h.downed);
  const danger = (h: PlayerState) => h.hp + h.ward - threat(h);
  const ally = friends.sort((a,b) => danger(a)-danger(b))[0] ?? p;
  const foe = foes.sort((a,b) => a.hp + a.ward - b.hp - b.ward)[0]!;
  const incoming = threat(p);
  const defend = incoming > p.ward && (style === "defensive" || (style === "balanced" && p.hp <= 9) || (style === "supportive" && p.hp <= 6));
  const choices: { cmd: Command; score: number }[] = [];
  const add = (cmd: Command, score: number) => choices.push({ cmd, score: style === "random" ? random() : score });
  const down = s.players.find(h => h.downed && h.roomId === p.roomId && !p.rescued.includes(h.id));
  if (down && p.ap >= 2 && !rush) add({ id, type: "rescue", allyId: down.id }, 15);
  if (p.heroId === "old-stranger" && !p.inspectUsed && !rush) add({ id, type: "inspect" }, 14);
  if (p.heroId === "old-stranger" && p.fate && !p.delayUsed && incoming >= 3 && !rush) add({ id, type: "delay", enemyId: foe.id }, 13);
  if (!rush && s.harmony >= 3 && p.hp <= 8) add({ id, type: "harmony", amount: 3 }, 15);
  if (!rush && s.harmony >= 2 && defend) add({ id, type: "harmony", amount: 2 }, 10);
  for (const iid of p.hand) {
    const card = CARD_BY_ID.get(s.cards[iid]!.defId)!;
    if (card.ap > p.ap || card.mana > p.mana || card.essence > p.essence || card.timing === "reaction" || card.kind === "corruption") continue;
    const steps = effectSteps(card.steps);
    const hasDamage = steps.some(step => ["damage","echo","consume"].includes(step.op));
    if (rush && !hasDamage) continue;
    let score = hasDamage ? 4 : 0;
    for (const step of steps) {
      if (step.op === "damage") score += step.n + (step.n >= foe.hp + foe.ward ? 5 : 0);
      if (step.op === "heal" && (step.to === "ally" ? ally : p).hp <= 9) score += style === "supportive" ? 13 : 9;
      if (step.op === "ward" && (defend || style === "supportive" && danger(ally) <= 7)) score += 10;
      if (step.op === "mark" && !rush) score += 3;
      if (step.op === "consume" && foe.marks[step.kind]) score += 6;
      if (step.op === "draw" && p.hand.length < 4) score += 4;
    }
    add({ id, type: "play", cardIid: iid, enemyId: foe.id, allyId: ally.id, spendPetal: !rush }, score);
  }
  if (p.ap) {
    add({ id, type: "strike", enemyId: foe.id }, foe.hp + foe.ward === 1 ? 12 : 2);
    if (!rush) add({ id, type: "defend" }, defend && incoming - p.ward <= p.ap ? 8 : 0);
  }
  add({ id, type: "finish" }, 1);
  return choices.sort((a,b) => b.score - a.score).find(c => allowed(c.cmd))!.cmd;
}

export function sample(index: number, style: Style) {
  const party = 1 + index % 6;
  const lead = Math.floor(index / 6) % 7;
  const tier = Math.floor(index / 42);
  const difficulty = ([1,2,3,4,5] as const)[tier]!;
  const complexity = ([1,2,3,4,5] as const)[(2*lead + party + tier*3) % 5]!;
  const durationRooms = ([4,6,10,15,20] as const)[(lead + party*2 + tier*3) % 5]!;
  const seed = "orchard-" + index;
  const seats = Array.from({ length: party }, (_,i) => ({ id: "p" + (i+1), controllerId: "sim", heroId: HERO_ORDER[(lead+i)%7]! }));
  let rng = index + 1;
  const random = () => ((rng = (Math.imul(1664525,rng)+1013904223) >>> 0) / 4294967296);
  let state = createGame({ seed, settings: { difficulty, complexity, durationRooms }, seats });
  const row = { seed, style, difficulty, complexity, durationRooms, party, heroes: seats.map(h => h.heroId), boss: state.bossId, reached: false, outcome: "cutoff", rounds: 0, commands: 0, fights: 0, fightRounds: 0, ko: 0, earned: 0, spent: 0, fading: 0, rooms: {} as Record<string, number>, effects: {} as Record<string,number>, cards: {} as Record<string,number[]>, pairs: {} as Record<string,number> };
  const first = new Map<string, number>();
  const last = new Map<string, string>();
  while (!state.outcome && state.commandCount < 6400) {
    const seat = actingSeat(state);
    if (!seat) break;
    const hero = state.players.find(p => p.id === seat)!;
    const cmd = decide(state, hero, style, random);
    const result = applyCommand(state, cmd, seat);
    if (!result.ok) throw new Error([seed, style, seat, cmd.type, result.message].join(" "));
    const after = result.state;
    for (const [i,h] of after.players.entries()) {
      const change = h.essence - state.players[i]!.essence;
      row.earned += Math.max(0, change);
      row.spent += Math.max(0, -change);
    }
    const instance = cmd.type === "play" ? state.cards[cmd.cardIid]?.defId : null;
    if (instance) {
      const counts = row.cards[instance] ??= [0,0,0,0];
      counts[0]!++;
      const previous = last.get(seat);
      if (previous) {
        const pair = previous + "/" + instance;
        row.pairs[pair] = (row.pairs[pair] ?? 0) + 1;
      }
      last.set(seat,instance);
      for (const e of result.events) {
        if (e.type === "damage" && e.targetId?.startsWith("e")) counts[1]! += e.amount ?? 0;
        if (e.type === "heal") counts[2]! += e.amount ?? 0;
        if (e.type === "ward") counts[3]! += e.amount ?? 0;
      }
    }
    if (cmd.type === "move") {
      const room = after.rooms.find(r => r.id === cmd.roomId)!;
      row.rooms[room.kind] = (row.rooms[room.kind] ?? 0) + 1;
      if (room.threat !== "none" && !first.has(room.id)) first.set(room.id, state.round);
      if (room.kind === "final") row.reached = true;
    }
    for (const e of result.events) {
      row.effects[e.type] = (row.effects[e.type] ?? 0) + 1;
      if (e.type === "downed") row.ko++;
    }
    for (const [room, start] of first) {
      if (after.rooms.find(r => r.id === room)?.cleared || after.outcome) {
        row.fights++;
        row.fightRounds += after.round - start + 1;
        first.delete(room);
      }
    }
    state = after;
  }
  row.commands = state.commandCount;
  row.fading = state.fading;
  row.rounds = state.round;
  row.outcome = state.outcome?.kind ?? "cutoff";
  return row;
}
