import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";

export interface CodexEnemy {
  id: string;
  name: string;
  family: string;
  rarity: string;
  baseHp: number;
  specialty: string;
  artKey: string;
}

export interface CodexBoss {
  id: string;
  name: string;
  family: string;
  baseHp: number;
  phases: number;
  publicBlurb: string;
}

/** Public fields only. Lore, support lists and action pools stay on the server. */
export function codexCatalog(): { enemies: CodexEnemy[]; bosses: CodexBoss[] } {
  return {
    enemies: ENEMIES.map((enemy) => ({ id: enemy.id, name: enemy.name, family: enemy.family, rarity: enemy.rarity, baseHp: enemy.baseHp, specialty: enemy.specialty, artKey: enemy.artKey })),
    bosses: BOSSES.map((boss) => ({ id: boss.id, name: boss.name, family: boss.family, baseHp: boss.baseHp, phases: boss.phases.length, publicBlurb: boss.publicBlurb })),
  };
}
