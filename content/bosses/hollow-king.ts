import type { BossDef } from "@/lib/domain/types";

/** Fixture boss only. Phase actions are test proposals, not a finished roster. */
export const HOLLOW_KING: BossDef = {
  id: "hollow-king",
  name: "Hollow King",
  baseHp: 36,
  artKey: "boss-hollow-king",
  family: "royal",
  publicBlurb: "A crowned absence on the final throne. This fixture boss is for play, not a finished roster.",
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
