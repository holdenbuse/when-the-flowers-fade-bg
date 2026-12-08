import type { BossDef } from "@/lib/domain/types";

/** The only specified boss. Other bosses are provisional and live in the catalog. */
export const HOLLOW_KING: BossDef = {
  id: "hollow-king",
  name: "Hollow King",
  baseHp: 36,
  baseWard: 0,
  family: "royal",
  publicBlurb: "A crowned absence on the final throne.",
  lore: "Volume I places the Hollow King in the final chamber. The crown is empty, and the hall still answers it.",
  appearance: "A tall royal silhouette in a cracked crown, with no face inside the gold.",
  minDifficulty: 1,
  minComplexity: 1,
  minDurationRooms: 4,
  storyVolume: 1,
  randomPool: true,
  treasureTier: "legendary",
  supportIds: [],
  personality: ["damage", "buffDamage", "fadingInstruction"],
  mappingStatus: "specified",
  phases: [
    {
      id: "high",
      label: "Above two thirds",
      minRatioExclusive: 0.66,
      passive: "The crown still answers.",
      actions: ["A01", "A02", "S02", "D01"],
    },
    {
      id: "mid",
      label: "From one third through two thirds",
      minRatioExclusive: 0.33,
      passive: "The hall grows quiet.",
      actions: ["A01", "A08", "F01", "S07"],
    },
    {
      id: "low",
      label: "At or below one third",
      minRatioExclusive: -1,
      passive: "Silence takes the throne.",
      actions: ["A01", "A10", "F06", "X10"],
    },
  ],
};

export function bossPhase(boss: BossDef, hp: number, maxHp: number) {
  const ratio = maxHp <= 0 ? 0 : hp / maxHp;
  const ordered = [...boss.phases].sort((a, b) => b.minRatioExclusive - a.minRatioExclusive);
  return ordered.find((phase) => ratio > phase.minRatioExclusive) ?? ordered[ordered.length - 1]!;
}
