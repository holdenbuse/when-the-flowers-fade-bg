export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;
export type ComplexityLevel = 1 | 2 | 3 | 4 | 5;
export type DurationRooms = 4 | 6 | 10 | 15 | 20;

export type Phase =
  | "lobby"
  | "setup"
  | "preparation"
  | "intention"
  | "action"
  | "library"
  | "enemy"
  | "cleanup"
  | "results";

export type SessionStatus = "lobby" | "setup" | "active" | "completed" | "abandoned";

export interface AdventureSettings {
  adventureSource: "volume-1" | "random";
  difficulty: DifficultyLevel;
  complexity: ComplexityLevel;
  durationRooms: DurationRooms;
  playerCount: number;
}

export interface PublicSettings extends AdventureSettings {
  difficultyName: string;
  complexityName: string;
  durationName: string;
  durationLabel: string;
}

export interface PublicCounter {
  id: string;
  label: string;
  value: number;
}

export interface PublicPlayer {
  id: string;
  seat: number;
  characterId: string | null;
  characterName: string | null;
  isHost: boolean;
  ready: boolean;
  phaseReady: boolean;
  hp: number;
  maxHp: number;
  ward: number;
  ap: number;
  mana: number;
  essence: number;
  counters: PublicCounter[];
  notes: string;
  roomId: string | null;
  roomName: string | null;
  downed: boolean;
  connected: "online" | "stale";
}

export interface PublicTreasure {
  id: string;
  name: string;
  tier: string;
  instruction: string;
  claimed: boolean;
  roomId: string;
}

export interface PublicRoom {
  id: string;
  templateId: string;
  templateName: string;
  theme: string;
  x: number;
  y: number;
  discovery: "undiscovered" | "discovered";
  restoreStatus: "unrestored" | "restored" | "lost";
  locked: boolean;
  isEntrance: boolean;
  isLibrary: boolean;
  isFinal: boolean;
  adjacentIds: string[];
  enemyIds: string[];
  treasure: PublicTreasure | null;
}

export interface PublicEnemy {
  id: string;
  name: string;
  family: string;
  artKey: string;
  blurb: string;
  roomId: string;
  roomName: string;
  hp: number;
  maxHp: number;
  ward: number;
  marks: number;
  growth: number;
  resonance: number;
  radiance: number;
  effects: string[];
  defeated: boolean;
  boss: boolean;
  phaseLabel: string | null;
  passiveText: string | null;
  transitionNote: string | null;
}

export interface PublicIntention {
  id: string;
  round: number;
  order: number;
  enemyInstanceId: string;
  enemyName: string;
  text: string;
  targetLabel: string;
  fallbackText: string;
  dependencyNote: string | null;
  resolution: "pending" | "resolved" | "cancelled" | "fizzled";
  confirmedBy: string[];
  durationText: string | null;
}

export interface PublicLogEntry {
  id: string;
  revision: number;
  actorName: string;
  summary: string;
  at: string;
}

export interface PublicProposals {
  movementAp: number;
  restoreAp: number;
  restoreMana: number;
  refreshAp: number;
  refreshMana: number;
  essenceGrant: number;
  openingHand: number;
  laterHand: number;
}

export interface PublicSnapshot {
  sessionId: string;
  joinCode: string;
  status: SessionStatus;
  paused: boolean;
  round: number;
  phase: Phase;
  revision: number;
  contentVersion: number;
  generatorVersion: number;
  settings: PublicSettings | null;
  seatedPlayers: number;
  displayCount: number;
  restoredCount: number;
  restoreGoal: number | null;
  finalChamberUnlocked: boolean;
  libraryDiscovered: boolean;
  players: PublicPlayer[];
  rooms: PublicRoom[];
  enemies: PublicEnemy[];
  intentions: PublicIntention[];
  currentIntentionId: string | null;
  recentLog: PublicLogEntry[];
  pendingRoomLoss: { roomId: string; roomName: string } | null;
  outcome: { kind: "victory" | "defeat"; reason: string; at: string } | null;
  collections: string[];
  fadingInstruction: string;
  phasePrompt: string;
  proposals: PublicProposals | null;
  bossDefeated: boolean;
  finalRoomRestored: boolean;
}

export interface Viewer {
  playerId: string | null;
  role: "player" | "display" | "table";
  isHost: boolean;
}

export interface DomainError {
  code: string;
  message: string;
}

export const FORBIDDEN_PUBLIC_KEYS = [
  "seed",
  "rng",
  "hidden",
  "actionId",
  "actions",
  "weights",
  "personality",
  "actionPool",
  "fadingValue",
  "currentFading",
  "hand",
  "deck",
  "libraryInventory",
  "cardId",
  "cardCost",
  "equipment",
  "comboLabel",
  "payloadHash",
  "appliedCommands",
  "recoveryHash",
  "authUserId",
  "specialty",
  "budget",
  "coordinationChance",
  "hpMultipliers",
  "rarityWeights",
  "damageCredits",
  "undo",
  "privateState",
] as const;

export function forbiddenKeysIn(value: unknown, found = new Set<string>()): string[] {
  if (!value || typeof value !== "object") return [...found];
  if (Array.isArray(value)) {
    for (const entry of value) forbiddenKeysIn(entry, found);
    return [...found];
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if ((FORBIDDEN_PUBLIC_KEYS as readonly string[]).includes(key)) found.add(key);
    forbiddenKeysIn(child, found);
  }
  return [...found];
}
