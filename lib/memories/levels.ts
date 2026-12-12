import { ACCOUNT_CURVE, MASTERY_CURVE } from "@/lib/memories/config";
import type { Curve } from "@/lib/memories/types";

/** XP required to advance from `level` to the next level. XP = base + linear·L + quadratic·L². */
export function xpForNextLevel(level: number, curve: Curve = ACCOUNT_CURVE): bigint {
  if (!Number.isInteger(level) || level < 1) throw new Error("Level must be a positive integer.");
  const L = BigInt(level);
  return curve.base + curve.linear * L + curve.quadratic * L * L;
}

/** Total XP required to be at `level` (level 1 costs nothing). Closed form, safe for very high levels. */
export function xpToReachLevel(level: number, curve: Curve = ACCOUNT_CURVE): bigint {
  if (level <= 1) return BigInt(0);
  const k = BigInt(level - 1);
  const sumL = (k * (k + BigInt(1))) / BigInt(2);
  const sumSq = (k * (k + BigInt(1)) * (BigInt(2) * k + BigInt(1))) / BigInt(6);
  return curve.base * k + curve.linear * sumL + curve.quadratic * sumSq;
}

export interface LevelProgress {
  level: number;
  into: bigint;
  need: bigint;
  total: bigint;
}

/**
 * Binary search over the closed-form cost. Excess XP stays in `into`.
 * A total that crosses several thresholds returns the final level in one step.
 */
export function levelFromXp(total: bigint, curve: Curve = ACCOUNT_CURVE): LevelProgress {
  if (total < BigInt(0)) total = BigInt(0);
  let lo = 1;
  let hi = 2;
  while (xpToReachLevel(hi, curve) <= total) {
    lo = hi;
    if (hi > 50_000_000) break;
    hi *= 2;
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (xpToReachLevel(mid, curve) <= total) lo = mid;
    else hi = mid - 1;
  }
  const base = xpToReachLevel(lo, curve);
  return { level: lo, into: total - base, need: xpForNextLevel(lo, curve), total };
}

export function masteryLevelFromXp(total: bigint): LevelProgress {
  return levelFromXp(total, MASTERY_CURVE);
}

/** Highest Eternal Prestige rank reached. Level 1,500 is I, 2,000 is II, and so on. */
export function prestigeRank(level: number): number {
  if (level < 1500) return 0;
  return Math.floor((level - 1000) / 500);
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function roman(value: number): string {
  let rest = Math.max(0, Math.floor(value));
  let out = "";
  for (const [amount, glyph] of ROMAN) {
    while (rest >= amount) {
      out += glyph;
      rest -= amount;
    }
  }
  return out || "I";
}

export function formatXp(value: string | bigint): string {
  const text = typeof value === "bigint" ? value.toString() : value;
  if (!/^\d+$/.test(text)) return "0";
  return text.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function shownLevel(totalXp: string, peakLevel: number, curve: Curve = ACCOUNT_CURVE): LevelProgress {
  const derived = levelFromXp(BigInt(totalXp || "0"), curve);
  if (peakLevel > derived.level) {
    const atPeak = xpToReachLevel(peakLevel, curve);
    const total = BigInt(totalXp || "0");
    const into = total > atPeak ? total - atPeak : BigInt(0);
    return { level: peakLevel, into, need: xpForNextLevel(peakLevel, curve), total };
  }
  return derived;
}
