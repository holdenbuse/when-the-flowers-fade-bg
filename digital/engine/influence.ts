import { addWardEnemy, hurtPlayer, livingEnemies, livingPlayers, say } from "@/digital/engine/ops";
import type { EnemyState, GameState, MarkKind } from "@/digital/engine/types";

/** Existing boss identities. The prototype does not add a creature or a room. */
export const INFLUENCE_IDS = ["thorn-matriarch", "green-eclipse", "memory-crown", "execution-bell", "color-eater", "unwritten-queen"] as const;

export type InfluenceId = (typeof INFLUENCE_IDS)[number];

const MARKS: MarkKind[] = ["growth", "radiance", "resonance"];

export function influenceId(defId: string): InfluenceId | null {
  return (INFLUENCE_IDS as readonly string[]).includes(defId) ? (defId as InfluenceId) : null;
}

function eatOneMark(enemy: EnemyState): boolean {
  for (const kind of MARKS) {
    if (enemy.marks[kind] > 0) {
      enemy.marks[kind] -= 1;
      return true;
    }
  }
  return false;
}

function drainMana(state: GameState, sourceId: string): number {
  let lost = 0;
  for (const player of livingPlayers(state, state.enemies.find((enemy) => enemy.id === sourceId)?.roomId)) {
    const amount = Math.min(1, player.mana);
    if (amount <= 0) continue;
    player.mana -= amount;
    lost += amount;
    say(state, "mana", `${player.name} loses ${amount} Mana.`, { sourceId, targetId: player.id, amount });
  }
  return lost;
}

/**
 * One disclosed effect for six existing bosses. Public games leave `bossInfluence` unset, and this returns without a log line.
 * A second call does nothing. Rooms are not moved.
 */
export function applyBossInfluence(state: GameState, boss: EnemyState): void {
  if (!state.bossInfluence || state.bossInfluenceApplied || !boss.boss) return;
  const id = influenceId(boss.defId);
  if (!id) return;
  state.bossInfluenceApplied = true;
  const roomId = boss.roomId;
  if (id === "thorn-matriarch") {
    const gained = addWardEnemy(state, boss, 2);
    say(state, "influence", `Experimental influence: the Thorn Matriarch's bark takes ${gained} more Ward. No new creature appears, and no room moves.`, { sourceId: boss.id, amount: gained });
    return;
  }
  if (id === "green-eclipse") {
    const allies = livingEnemies(state, roomId).filter((enemy) => enemy.id !== boss.id);
    const targets = allies.length > 0 ? allies : [boss];
    for (const enemy of targets) enemy.nextDamageBonus += 1;
    const names = targets.map((enemy) => enemy.name).join(", ");
    say(state, "influence", `Experimental influence: the Green Eclipse's court strikes together. ${names} gain 1 damage on the next damaging action. No room moves.`, { sourceId: boss.id, amount: 1 });
    return;
  }
  if (id === "memory-crown") {
    boss.nextDamageBonus += 1;
    say(state, "influence", "Experimental influence: the Memory Crown points. Its next damaging action gains 1 damage. No room moves.", { sourceId: boss.id, amount: 1 });
    return;
  }
  if (id === "execution-bell") {
    const standing = livingPlayers(state, roomId);
    const lowest = standing.reduce<typeof standing[number] | undefined>((best, player) => (!best || player.hp < best.hp ? player : best), undefined);
    if (lowest) hurtPlayer(state, lowest, 1, boss.id);
    say(state, "influence", `Experimental influence: the Execution Bell finds ${lowest?.name ?? "no one"}, the lowest life, and deals 1 damage. No room moves.`, { sourceId: boss.id, targetId: lowest?.id, amount: 1 });
    return;
  }
  if (id === "color-eater") {
    let eaten = 0;
    for (const enemy of livingEnemies(state, roomId)) {
      if (eatOneMark(enemy)) eaten += 1;
    }
    drainMana(state, boss.id);
    const markNote = eaten > 0 ? ` ${eaten} mark is eaten first.` : " No marks were present to eat.";
    say(state, "influence", `Experimental influence: the Color Eater strips the room. Each standing hero loses 1 Mana.${markNote} No room moves.`, { sourceId: boss.id, amount: eaten });
    return;
  }
  boss.nextDamageBonus += 1;
  drainMana(state, boss.id);
  say(state, "influence", "Experimental influence: the Unwritten Queen borrows a blow and empties 1 Mana from each standing hero. She has no separate chronicle, and no room moves.", { sourceId: boss.id, amount: 1 });
}
