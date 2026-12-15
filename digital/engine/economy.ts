/** Playtest economy. Configuration A is the live default. B and C stay selectable so matched seeds can be compared. None of these refresh Essence, and none of them redraw a full hand. */

export type EconomyId = "A" | "B" | "C";

export interface EconomyProfile {
  id: EconomyId;
  refreshAp: number;
  manaRegen: number;
  drawPerRound: number;
  manaCap: number;
}

export const ECONOMIES: Record<EconomyId, EconomyProfile> = {
  A: { id: "A", refreshAp: 3, manaRegen: 1, drawPerRound: 2, manaCap: 5 },
  B: { id: "B", refreshAp: 3, manaRegen: 2, drawPerRound: 3, manaCap: 5 },
  C: { id: "C", refreshAp: 4, manaRegen: 1, drawPerRound: 2, manaCap: 5 },
};

export const LIVE_ECONOMY: EconomyId = "A";

export const HAND_LIMIT = 6;
export const STARTING_HAND = 4;
export const STARTING_AP = 3;
export const STARTING_MANA = 2;
export const STARTING_ESSENCE = 1;
export const ESSENCE_ON_KILL = 1;
export const EXTRACT_ESSENCE = 2;
/**
 * Essence credited to the hero who successfully spends Harmony.
 * Generation, a failed action, and a replayed command pay nothing.
 * One per Harmony spent. A full bank of 6 funds the two-purchase visit cap at Foundations prices (2–3) and does not buy a third card.
 */
export const ESSENCE_PER_HARMONY = 1;
export const PURCHASE_CAP = 2;

export function harmonyEssenceReward(spent: number): number {
  if (!Number.isInteger(spent) || spent <= 0) return 0;
  return spent * ESSENCE_PER_HARMONY;
}
export const RECOVER_HEAL = 4;
export const AP_CAP = 6;

/** The length tier stays 4, 6, 10, 15, or 20. The generated castle has twice that many rooms. */
export function castleRooms(durationRooms: number): number {
  return durationRooms * 2;
}

/**
 * Doubled with the castle. Eligible rooms still exceed the goal, so a party can skip a route and finish.
 * Keys are the length tier, not the generated room count.
 */
export const RESTORE_GOALS: Record<number, number> = { 4: 2, 6: 4, 10: 8, 15: 14, 20: 20 };

/** Short castles are still lost at 10. Longer ones gain headroom so the extra rooms are not an automatic loss. */
export function fadingLimitFor(durationRooms: number): number {
  return Math.max(10, Math.ceil(castleRooms(durationRooms) * 0.6));
}

/**
 * Standing heroes in a cleared fight mend on an epic castle.
 * A win there takes about a dozen fights, and nothing else heals between them.
 * Shorter tiers, including the 30-room castle, are unchanged.
 */
export const LONG_ROAD_MEND = 3;

export function longRoadMend(durationRooms: number): number {
  return durationRooms >= 20 ? LONG_ROAD_MEND : 0;
}

export function economyOf(id: EconomyId | undefined): EconomyProfile {
  return ECONOMIES[id ?? LIVE_ECONOMY] ?? ECONOMIES[LIVE_ECONOMY];
}
