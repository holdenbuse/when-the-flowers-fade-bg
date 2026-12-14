import type { DigitalSettings, HeroId } from "@/digital/engine/types";

/** Book of Memories rules version. Reward ownership is stored separately from this number. */
export const PROGRESSION_VERSION = "memories-1";

export const HERO_IDS: HeroId[] = ["orin", "rowan", "mira", "tilly", "white-prince", "arthur", "old-stranger"];

export interface Curve {
  base: bigint;
  linear: bigint;
  quadratic: bigint;
}

export interface Preferences {
  /** Other players may see the chosen display name. Off until the player allows it. */
  shareDisplayName: boolean;
  sharePortrait: boolean;
  shareAccountLevel: boolean;
}

export interface Equipped {
  titleId: string | null;
  badgeIds: string[];
  portraitId: string;
  backgroundId: string | null;
  borderId: string | null;
  cardBackId: string | null;
  themeId: string | null;
  /** One equipped outfit cosmetic id per hero. Absent on profiles saved before outfits. */
  outfits?: Partial<Record<HeroId, string | null>>;
  /** Account cursor cosmetic id. */
  cursorId?: string | null;
  /** Tilly familiar id. Opens only after Best Friends Forever is earned. */
  familiarId?: string | null;
}

export interface LifetimeStats {
  adventures: number;
  victories: number;
  defeats: number;
  abandoned: number;
  playtimeMs: number;
  enemiesDefeated: number;
  bossesDefeated: number;
  roomsRestored: number;
  highestCompletedDifficulty: number;
  fadeVictories: number;
  epicFadeVictories: number;
  soloVictories: number;
  sixPlayerVictories: number;
  charactersWon: string[];
  storiesWon: string[];
  perfectGardens: number;
  revivalsAllStanding: number;
  lastHopeEncounters: number;
}

export interface MasteryRecord {
  xp: string;
  peakLevel: number;
  adventures: number;
  victories: number;
  defeats: number;
  abandoned: number;
  playtimeMs: number;
  highestCompletedDifficulty: number;
  cardsPlayed: number;
  damageDealt: number;
  healingPerformed: number;
  damagePrevented: number;
  passiveActivations: number;
  /** Only keys the engine can actually verify are incremented. */
  specific: Record<string, number>;
}

export interface AchievementState {
  progress: number;
  goal: number;
  completedAt: string | null;
  rulesetVersion: string;
  catalogStamp: string;
}

export interface CosmeticOwnership {
  unlockedAt: string;
  source: string;
}

export interface DiscoveryRecord {
  category: string;
  entryId: string;
  at: string;
  rulesetVersion: string;
}

export interface ProfileRecord {
  id: string;
  publicCode: string;
  displayName: string;
  createdAt: string;
  deletedAt: string | null;
  accountXp: string;
  peakLevel: number;
  preferences: Preferences;
  equipped: Equipped;
  lifetime: LifetimeStats;
  mastery: Record<HeroId, MasteryRecord>;
  achievements: Record<string, AchievementState>;
  cosmetics: Record<string, CosmeticOwnership>;
  discoveries: Record<string, DiscoveryRecord>;
  flags: Record<string, true>;
  /**
   * Highest endless floor this profile has finished or fallen on.
   * Older profiles omit it. It does not change combat.
   */
  endlessBest?: { floor: number; at: string; outcome: AdventureOutcome; seed: string };
}

export interface DeviceRecord {
  id: string;
  secretHash: string;
  label: string;
  createdAt: string;
  lastSeenAt: string;
  revokedAt: string | null;
}

export interface RecoveryRecord {
  id: string;
  profileId: string;
  lookupHash: string;
  secretHash: string;
  createdAt: string;
  revokedAt: string | null;
  failedAttempts: number;
  lockedUntil: string | null;
}

export interface TransferRecord {
  id: string;
  profileId: string;
  lookupHash: string;
  secretHash: string;
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
  createdByDevice: string;
}

export interface AwardCharacter {
  characterId: HeroId;
  xp: string;
  specific?: Record<string, number>;
  cardsPlayed?: number;
  damageDealt?: number;
  healingPerformed?: number;
  damagePrevented?: number;
  passiveActivations?: number;
  playtimeMs?: number;
}

export interface StoredAward {
  id: string;
  profileId: string;
  sessionKey: string;
  kind: string;
  label: string;
  accountXp: string;
  characters: AwardCharacter[];
  enemiesDefeated?: number;
  bossesDefeated?: number;
  roomsRestored?: number;
  playtimeMs?: number;
  discoveries?: { category: string; entryId: string }[];
  flags?: string[];
  createdAt: string;
}

export type AdventureOutcome = "victory" | "defeat" | "abandoned";

export interface XpLine {
  id: string;
  kind: string;
  label: string;
  accountXp: string;
  mastery: { characterId: string; xp: string }[];
}

export interface AdventureJournal {
  sessionKey: string;
  sessionId: string;
  run: number;
  profileId: string;
  rulesetVersion: string;
  catalogStamp: string;
  startedAt: string;
  completedAt: string | null;
  outcome: AdventureOutcome;
  settings: DigitalSettings;
  storyId: string | null;
  controlledCharacters: HeroId[];
  partyCharacters: HeroId[];
  playerCount: number;
  characterCount: number;
  deviceCount: number | null;
  playtimeMs: number;
  roomsVisited: string[];
  roomsRestored: number;
  eligibleRooms: number;
  enemiesDefeated: number;
  bossesDefeated: number;
  finalBossId: string | null;
  finalFading: number | null;
  acquiredAbilities: string[];
  personal: {
    damageDealt: number;
    healingPerformed: number;
    damagePrevented: number;
    cardsPlayed: number;
  };
  party: {
    damageDealt: number;
    healingPerformed: number;
    enemiesDefeated: number;
    roomsRestored: number;
  };
  xp: XpLine[];
  accountXp: string;
  masteryXp: { characterId: string; xp: string; levelBefore: number; levelAfter: number }[];
  levelBefore: number;
  levelAfter: number;
  achievements: string[];
  discoveries: { category: string; entryId: string }[];
  titles: string[];
  badges: string[];
  cosmetics: string[];
  participantNames: { profileId: string; displayName: string | null }[];
  credited: boolean;
}

export interface LobbySeat {
  id: string;
  characterId: HeroId | null;
  profileId: string | null;
  ready: boolean;
  /** Host-controlled extra character. Still one real player. */
  local: boolean;
}

export interface LobbyMember {
  profileId: string;
  joinedAt: string;
  lastSeenAt: string;
}

export interface LobbyState {
  id: string;
  code: string;
  hostProfileId: string;
  settings: DigitalSettings;
  partySize: number;
  seats: LobbySeat[];
  members: LobbyMember[];
  status: "open" | "starting" | "started" | "closed";
  revision: number;
  gameId: string | null;
  notice: string | null;
  createdAt: string;
}

export interface Assignment {
  profileId: string;
  characterId: HeroId;
  seatId: string;
  startedAt: string;
  endedAt: string | null;
}

export interface SessionLedger {
  sessionId: string;
  run: number;
  startedAt: string;
  storyId: string;
  processedCommands: string[];
  awarded: string[];
  pending: StoredAward[];
  journaled: boolean;
  lastCommandAt: string | null;
  assignments: Assignment[];
  flags: Record<string, true>;
  /** Rounds in which a profile spent Fate after reading the forecast. */
  predictionRounds: Record<string, number[]>;
  inspectRound: Record<string, number>;
  wardThisRound: Record<string, { round: number; amount: number }>;
  restores: Record<string, number>;
  fateRounds: Record<string, number[]>;
  rescuedBy: Record<string, string[]>;
  echoes: Record<string, number>;
  converted: Record<string, number>;
  visitedRooms: Record<string, string[]>;
  /**
   * A finished custom adventure that is not a validated preset.
   * It is not a Book of Memories journal and it grants no awards.
   */
  /** A finished endless run. A higher floor is also kept on the profile. It grants no combat awards. */
  endlessRecord?: {
    at: string;
    outcome: AdventureOutcome;
    floor: number;
    seed: string;
    settings: DigitalSettings;
  };
  customRecord?: {
    at: string;
    outcome: AdventureOutcome;
    title: string;
    seed: string;
    settings: DigitalSettings;
    modifiers: string[];
    enemyScale: number;
  };
}

export interface RateBucket {
  count: number;
  resetAt: number;
}

export class MemoriesError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export class RevisionConflict extends MemoriesError {
  constructor() {
    super("revision", "The lobby changed. Try that again.", 409);
  }
}
