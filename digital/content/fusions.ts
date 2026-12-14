/** One fusion for each pair of heroes. Each resolves once, only while Advanced Magic is on, and only after both heroes have used their own mechanic. */
export type FusionEffect = "damage" | "ward" | "heal" | "harmony" | "essence" | "fading";

export interface FusionDef {
  id: string;
  heroes: [string, string];
  name: string;
  effect: FusionEffect;
  text: string;
}

const damage = "Deal 2 damage to one enemy here, once.";
const ward = "Each of these two heroes gains 1 Ward, once.";
const heal = "The more wounded of these two heals 2, once.";
const harmony = "The party gains 1 Harmony, once. It is not spent, so it credits no Essence.";
const essence = "Each of these two heroes gains 1 Essence, once.";
const fading = "Fading lowers by 1, once. At 0 it stays 0.";

export const FUSIONS: FusionDef[] = [
  { id: "orin+rowan", heroes: ["orin", "rowan"], name: "Bloom Lens", effect: "damage", text: damage },
  { id: "orin+mira", heroes: ["orin", "mira"], name: "Garden Lantern", effect: "ward", text: ward },
  { id: "orin+tilly", heroes: ["orin", "tilly"], name: "Petal Chorus", effect: "harmony", text: harmony },
  { id: "orin+white-prince", heroes: ["orin", "white-prince"], name: "Blooming Standard", effect: "damage", text: damage },
  { id: "orin+arthur", heroes: ["orin", "arthur"], name: "Pressed Flower", effect: "heal", text: heal },
  { id: "orin+old-stranger", heroes: ["orin", "old-stranger"], name: "Seeded Forecast", effect: "essence", text: essence },
  { id: "rowan+mira", heroes: ["rowan", "mira"], name: "Reflected Aegis", effect: "ward", text: ward },
  { id: "rowan+tilly", heroes: ["rowan", "tilly"], name: "Bright Lattice", effect: "harmony", text: harmony },
  { id: "rowan+white-prince", heroes: ["rowan", "white-prince"], name: "Crystal Duel", effect: "damage", text: damage },
  { id: "rowan+arthur", heroes: ["rowan", "arthur"], name: "Kept Refraction", effect: "heal", text: heal },
  { id: "rowan+old-stranger", heroes: ["rowan", "old-stranger"], name: "Far Lens", effect: "fading", text: fading },
  { id: "mira+tilly", heroes: ["mira", "tilly"], name: "Shared Lantern", effect: "heal", text: heal },
  { id: "mira+white-prince", heroes: ["mira", "white-prince"], name: "Guarded Heir", effect: "ward", text: ward },
  { id: "mira+arthur", heroes: ["mira", "arthur"], name: "Mended Record", effect: "heal", text: heal },
  { id: "mira+old-stranger", heroes: ["mira", "old-stranger"], name: "Lantern Path", effect: "essence", text: essence },
  { id: "tilly+white-prince", heroes: ["tilly", "white-prince"], name: "Familiar Standard", effect: "harmony", text: harmony },
  { id: "tilly+arthur", heroes: ["tilly", "arthur"], name: "Bright Copy", effect: "ward", text: ward },
  { id: "tilly+old-stranger", heroes: ["tilly", "old-stranger"], name: "Small Omen", effect: "fading", text: fading },
  { id: "white-prince+arthur", heroes: ["white-prince", "arthur"], name: "Royal Memory", effect: "damage", text: damage },
  { id: "white-prince+old-stranger", heroes: ["white-prince", "old-stranger"], name: "Heir's Warning", effect: "essence", text: essence },
  { id: "arthur+old-stranger", heroes: ["arthur", "old-stranger"], name: "Written Path", effect: "heal", text: heal },
];

export function fusionById(id: string): FusionDef | undefined {
  return FUSIONS.find((entry) => entry.id === id);
}
