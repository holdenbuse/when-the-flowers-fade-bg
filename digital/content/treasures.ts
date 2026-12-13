export type TreasureRarity = "common" | "uncommon" | "rare" | "epic" | "legendary";

export type TreasureEffect =
  | { kind: "essence"; n: number }
  | { kind: "heal"; n: number; who: "self" | "party" }
  | { kind: "ward"; n: number; who: "self" | "party" }
  | { kind: "mana"; n: number }
  | { kind: "fate"; n: number }
  | { kind: "harmony"; n: number }
  | { kind: "card"; defId: string }
  | { kind: "fading"; n: number }
  | { kind: "lantern" };

export interface TreasureDef {
  id: string;
  name: string;
  rarity: TreasureRarity;
  text: string;
  effects: TreasureEffect[];
}

/** Distinct adventure rewards. Counts stay short of 60 so identical effects are not copied under new names. */
export const TREASURES: TreasureDef[] = [
  { id: "TRS-C01", name: "Petal Cache", rarity: "common", text: "Gain 2 Essence.", effects: [{ kind: "essence", n: 2 }] },
  { id: "TRS-C02", name: "Cup of Rain", rarity: "common", text: "Heal 4.", effects: [{ kind: "heal", n: 4, who: "self" }] },
  { id: "TRS-C03", name: "Door Wreath", rarity: "common", text: "Gain 3 Ward.", effects: [{ kind: "ward", n: 3, who: "self" }] },
  { id: "TRS-C04", name: "Spare Wick", rarity: "common", text: "Gain 1 Mana.", effects: [{ kind: "mana", n: 1 }] },
  { id: "TRS-C05", name: "Traveler's Coin", rarity: "common", text: "Gain 1 Essence.", effects: [{ kind: "essence", n: 1 }] },
  { id: "TRS-C06", name: "Quiet Salve", rarity: "common", text: "Heal 2 and gain 1 Ward.", effects: [{ kind: "heal", n: 2, who: "self" }, { kind: "ward", n: 1, who: "self" }] },
  { id: "TRS-U01", name: "Locked Coffer", rarity: "uncommon", text: "Gain 3 Essence.", effects: [{ kind: "essence", n: 3 }] },
  { id: "TRS-U02", name: "Garden Spring", rarity: "uncommon", text: "Heal every standing hero in the room 3.", effects: [{ kind: "heal", n: 3, who: "party" }] },
  { id: "TRS-U03", name: "Shared Cloak", rarity: "uncommon", text: "Every standing hero in the room gains 1 Ward.", effects: [{ kind: "ward", n: 1, who: "party" }] },
  { id: "TRS-U04", name: "Second Candle", rarity: "uncommon", text: "Gain 2 Mana.", effects: [{ kind: "mana", n: 2 }] },
  { id: "TRS-U05", name: "Folded Hour", rarity: "uncommon", text: "Gain 1 Fate.", effects: [{ kind: "fate", n: 1 }] },
  { id: "TRS-U06", name: "Lantern Nail, found", rarity: "uncommon", text: "Add Lantern Nail to your discard. Equip it from the Library or from your hand.", effects: [{ kind: "card", defId: "ARTI-01" }] },
  { id: "TRS-R01", name: "Deep Coffer", rarity: "rare", text: "Gain 4 Essence and 2 Ward.", effects: [{ kind: "essence", n: 4 }, { kind: "ward", n: 2, who: "self" }] },
  { id: "TRS-R02", name: "Chorus Cup", rarity: "rare", text: "The party gains 2 Harmony.", effects: [{ kind: "harmony", n: 2 }] },
  { id: "TRS-R03", name: "Living Wreath, found", rarity: "rare", text: "Add Living Wreath to your discard.", effects: [{ kind: "card", defId: "ARTI-14" }] },
  { id: "TRS-R04", name: "Cooling Rain", rarity: "rare", text: "Fading falls by 1.", effects: [{ kind: "fading", n: -1 }] },
  { id: "TRS-R05", name: "Pierce Drill, found", rarity: "rare", text: "Add Pierce Drill to your discard.", effects: [{ kind: "card", defId: "ARTI-07" }] },
  { id: "TRS-E01", name: "Royal Standard, found", rarity: "epic", text: "Add Royal Standard to your discard.", effects: [{ kind: "card", defId: "ARTI-16" }] },
  { id: "TRS-E02", name: "Crystal Reservoir, found", rarity: "epic", text: "Add Crystal Reservoir to your discard.", effects: [{ kind: "card", defId: "ARTI-19" }] },
  { id: "TRS-E03", name: "The Remembered Hour", rarity: "epic", text: "Gain 2 Fate and 2 Essence.", effects: [{ kind: "fate", n: 2 }, { kind: "essence", n: 2 }] },
  { id: "TRS-E04", name: "Sanctuary Pendant, found", rarity: "epic", text: "Add Sanctuary Pendant to your discard.", effects: [{ kind: "card", defId: "ARTI-20" }] },
  { id: "TRS-L01", name: "The Last Seed", rarity: "legendary", text: "Heal every standing hero in the room 6.", effects: [{ kind: "heal", n: 6, who: "party" }] },
  { id: "TRS-L02", name: "Crown of Accord", rarity: "legendary", text: "The party gains 3 Harmony, and you gain 2 Ward.", effects: [{ kind: "harmony", n: 3 }, { kind: "ward", n: 2, who: "self" }] },
  { id: "TRS-L03", name: "The Unfading Lantern", rarity: "legendary", text: "The next time Fading would rise, it rises by 1 less.", effects: [{ kind: "lantern" }] },
  { id: "TRS-L04", name: "Prism of Seven Colors", rarity: "legendary", text: "Gain 2 Essence, 1 Fate, and 1 Mana.", effects: [{ kind: "essence", n: 2 }, { kind: "fate", n: 1 }, { kind: "mana", n: 1 }] },
  { id: "TRS-L05", name: "Heart of the Castle", rarity: "legendary", text: "Fading falls by 1, and every standing hero in the room heals 4.", effects: [{ kind: "fading", n: -1 }, { kind: "heal", n: 4, who: "party" }] },
];

const BY_ID = new Map(TREASURES.map((entry) => [entry.id, entry]));

export function treasureById(id: string): TreasureDef | undefined {
  return BY_ID.get(id);
}

const POOLS: Record<"treasury" | "discovery" | "elite", TreasureRarity[]> = {
  treasury: ["common", "common", "uncommon", "rare"],
  discovery: ["uncommon", "rare", "epic"],
  elite: ["rare", "epic", "legendary"],
};

export function treasuresOf(rarity: TreasureRarity): TreasureDef[] {
  return TREASURES.filter((entry) => entry.rarity === rarity);
}

export function offerRarities(kind: "treasury" | "discovery" | "elite"): TreasureRarity[] {
  return POOLS[kind];
}
