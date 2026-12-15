/** One fusion for each pair. Both heroes prepare, both pay 1 Essence, and both agree. A third hero does not. */
export interface FusionDef {
  id: string;
  heroes: [string, string];
  name: string;
  text: string;
  damage: number;
  ward: number;
  heal: number;
  harmony: number;
  essence: number;
  mana: number;
  fading: number;
  growth: number;
}

function fusion(id: string, heroes: [string, string], name: string, text: string, effect: Partial<Omit<FusionDef, "id" | "heroes" | "name" | "text">>): FusionDef {
  return { id, heroes, name, text, damage: 0, ward: 0, heal: 0, harmony: 0, essence: 0, mana: 0, fading: 0, growth: 0, ...effect };
}

export const FUSIONS: FusionDef[] = [
  fusion("orin+rowan", ["orin", "rowan"], "Bloom Lens", "Each pays 1 Essence. Deal 3 and apply 1 Growth, once.", { damage: 3, growth: 1 }),
  fusion("orin+mira", ["orin", "mira"], "Garden Lantern", "Each pays 1 Essence. The more wounded heals 3 and gains 1 Ward, once.", { heal: 3, ward: 1 }),
  fusion("orin+tilly", ["orin", "tilly"], "Petal Chorus", "Each pays 1 Essence. Grant 2 Ward and 1 Harmony, once. The Harmony is not spent.", { ward: 2, harmony: 1 }),
  fusion("orin+white-prince", ["orin", "white-prince"], "Blooming Standard", "Each pays 1 Essence. Deal 4, once.", { damage: 4 }),
  fusion("orin+arthur", ["orin", "arthur"], "Pressed Flower", "Each pays 1 Essence. Heal 2 and apply 1 Growth, once.", { heal: 2, growth: 1 }),
  fusion("orin+old-stranger", ["orin", "old-stranger"], "Seeded Forecast", "Each pays 1 Essence. Each gains 1 Essence and Fading falls by 1, once.", { essence: 1, fading: -1 }),
  fusion("rowan+mira", ["rowan", "mira"], "Reflected Aegis", "Each pays 1 Essence. Each gains 2 Ward, once.", { ward: 2 }),
  fusion("rowan+tilly", ["rowan", "tilly"], "Bright Lattice", "Each pays 1 Essence. Each gains 1 Mana and 1 Harmony, once.", { mana: 1, harmony: 1 }),
  fusion("rowan+white-prince", ["rowan", "white-prince"], "Crystal Duel", "Each pays 1 Essence. Deal 3 and each gains 1 Ward, once.", { damage: 3, ward: 1 }),
  fusion("rowan+arthur", ["rowan", "arthur"], "Kept Refraction", "Each pays 1 Essence. Heal 4, once.", { heal: 4 }),
  fusion("rowan+old-stranger", ["rowan", "old-stranger"], "Far Lens", "Each pays 1 Essence. Deal 2 and Fading falls by 1, once.", { damage: 2, fading: -1 }),
  fusion("mira+tilly", ["mira", "tilly"], "Shared Lantern", "Each pays 1 Essence. Heal 3 and grant 1 Harmony, once.", { heal: 3, harmony: 1 }),
  fusion("mira+white-prince", ["mira", "white-prince"], "Guarded Heir", "Each pays 1 Essence. Each gains 1 Ward and 1 Mana, once.", { ward: 1, mana: 1 }),
  fusion("mira+arthur", ["mira", "arthur"], "Mended Record", "Each pays 1 Essence. Heal 2 and each gains 1 Essence, once.", { heal: 2, essence: 1 }),
  fusion("mira+old-stranger", ["mira", "old-stranger"], "Lantern Path", "Each pays 1 Essence. Each gains 2 Essence, once.", { essence: 2 }),
  fusion("tilly+white-prince", ["tilly", "white-prince"], "Familiar Standard", "Each pays 1 Essence. Grant 1 Ward and 2 Harmony, once.", { ward: 1, harmony: 2 }),
  fusion("tilly+arthur", ["tilly", "arthur"], "Bright Copy", "Each pays 1 Essence. Each gains 3 Ward, once.", { ward: 3 }),
  fusion("tilly+old-stranger", ["tilly", "old-stranger"], "Small Omen", "Each pays 1 Essence. Fading falls by 1 and each gains 1 Mana, once.", { fading: -1, mana: 1 }),
  fusion("white-prince+arthur", ["white-prince", "arthur"], "Royal Memory", "Each pays 1 Essence. Deal 2 and apply 2 Growth, once.", { damage: 2, growth: 2 }),
  fusion("white-prince+old-stranger", ["white-prince", "old-stranger"], "Heir's Warning", "Each pays 1 Essence. Deal 2 and each gains 1 Essence, once.", { damage: 2, essence: 1 }),
  fusion("arthur+old-stranger", ["arthur", "old-stranger"], "Written Path", "Each pays 1 Essence. Heal 2 and Fading falls by 1, once.", { heal: 2, fading: -1 }),
];

export function fusionById(id: string): FusionDef | undefined {
  return FUSIONS.find((entry) => entry.id === id);
}
