import type { Curve } from "@/lib/memories/types";

/**
 * Migration policy: stored XP, unlocked cosmetics, titles, badges, and achievement
 * completions are never deleted when these numbers change. Levels shown to the
 * player never fall below the highest level that profile already reached.
 * Newly reached rewards use the current tables. Old ownership stays.
 */
export const MIGRATION_POLICY =
  "Stored experience and unlocked rewards are kept when the formulas change. Displayed level never drops below a level the player already reached. Completing a collection achievement stays complete if the catalog later grows.";

/** Account and mastery curves start identical and are configured separately. */
export const ACCOUNT_CURVE: Curve = { base: BigInt(100), linear: BigInt(25), quadratic: BigInt(5) };
export const MASTERY_CURVE: Curve = { base: BigInt(100), linear: BigInt(25), quadratic: BigInt(5) };

/** Basis points. 115 means 1.15×. Integer math avoids binary floating error. */
export const DIFFICULTY_MULTIPLIERS: Record<number, number> = {
  1: 100,
  2: 115,
  3: 130,
  4: 150,
  5: 175,
};

export const DIFFICULTY_NAMES: Record<number, string> = {
  1: "Blossom",
  2: "Bloom",
  3: "Thorn",
  4: "Wither",
  5: "Fade",
};

export const XP_REWARDS = {
  "minor-encounter": 10,
  "standard-encounter": 20,
  "elite-encounter": 40,
  "room-restored": 15,
  "mini-boss": 50,
  "final-boss": 100,
  victory: 100,
  "mastery-challenge": 150,
  "empty-round": 0,
  "revisit-room": 0,
} as const;

export type XpKind = keyof typeof XP_REWARDS;

/** Mastery XP per participating character, as a percent of the account award. */
export const MASTERY_XP_PERCENT = 100;

export const PLAYTIME_CAP_MS = 60_000;
export const TRANSFER_TTL_MS = 10 * 60 * 1000;
export const RECOVERY_LOCK_MS = 15 * 60 * 1000;
export const RATE_WINDOW_MS = 15 * 60 * 1000;
export const RECOVERY_ATTEMPT_LIMIT = 8;
export const TRANSFER_ATTEMPT_LIMIT = 8;
export const MAX_FEATURED_BADGES = 3;
export const DISPLAY_NAME_MAX = 24;

export const CONNECTION_FRESH_MS = 45_000;
