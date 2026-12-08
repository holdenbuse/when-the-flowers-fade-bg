import { PROPOSED_RESTORE_GOALS } from "@/lib/domain/presets";
import type { ResolvedConfig } from "@/lib/domain/types";

export const CONTENT_VERSION = 2;
export const GENERATOR_VERSION = 1;

/**
 * Every number here is a proposed default from the development manual.
 * Sessions copy this object at start. Later edits do not change a game in progress.
 * See docs/decisions/0001-open-questions.md before treating any value as approved.
 */
export function proposedConfig(): ResolvedConfig {
  const restoreGoals: Record<string, number> = {};
  for (const [difficulty, row] of Object.entries(PROPOSED_RESTORE_GOALS)) {
    for (const [rooms, goal] of Object.entries(row)) {
      restoreGoals[`${difficulty}:${rooms}`] = goal;
    }
  }
  return {
    movementAp: 1,
    restoreAp: 1,
    restoreMana: 3,
    startingHp: 12,
    startingWard: 0,
    startingAp: 4,
    startingMana: 2,
    startingEssence: 2,
    refreshAp: 4,
    refreshMana: 2,
    essencePerRound: 2,
    essenceShortMode: 3,
    shortModeRooms: 4,
    openingHand: 4,
    laterHand: 5,
    restoreGoals,
    entranceCountsAsEligible: true,
    libraryCountsAsEligible: true,
    enableImpossibilityCheck: false,
    hpMultipliers: { 1: 1, 2: 1.15, 3: 1.3, 4: 1.45, 5: 1.6 },
    coordinationChance: { 1: 0, 2: 0.15, 3: 0.35, 4: 0.55, 5: 0.75 },
    maxChain: { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 },
    rarityWeights: { common: 50, uncommon: 30, rare: 15, elite: 5 },
    encounterBudget: { 1: 6, 2: 10, 3: 14, 4: 18, 5: 24 },
    maxSummonsPerRound: 2,
    maxActiveEnemies: 12,
    maxEnemiesPerRoom: 4,
    treasureChance: 0.45,
    downedConfirms: false,
    unanimousOverride: false,
  };
}
