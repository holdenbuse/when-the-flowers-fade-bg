import type { RngState } from "@/lib/domain/rng";
import type { AdventureSettings, Phase, SessionStatus } from "@/lib/domain/public";

export type ActionTag =
  | "buffDamage"
  | "damage"
  | "protect"
  | "heal"
  | "cleanse"
  | "summon"
  | "copy"
  | "resourceDrain"
  | "fadingInstruction"
  | "mark";

export type TargetKind =
  | "self"
  | "one-player"
  | "all-players"
  | "lowest-player"
  | "two-players"
  | "three-players"
  | "retaliator"
  | "one-enemy"
  | "two-enemies"
  | "all-enemies"
  | "summon"
  | "none";

export interface ActionDef {
  id: string;
  name: string;
  gate: 1 | 2 | 3 | 4 | 5;
  instruction: string;
  tags: ActionTag[];
  target: TargetKind;
  fallback: string;
  baseUtility: number;
  cooldown: number;
  durationText: string | null;
  needsAlly: boolean;
}

export type Family = "nature" | "crystal" | "spirit" | "royal" | "fading";
export type Rarity = "common" | "uncommon" | "rare" | "elite";

export interface EnemyDef {
  id: string;
  name: string;
  family: Family;
  baseHp: number;
  specialty: string;
  publicBlurb: string;
  artKey: string;
  role: string;
  rarity: Rarity;
  budget: number;
  personality: ActionTag[];
  actions: string[];
  mappingStatus: "specified" | "proposed";
  minor: boolean;
}

export interface BossPhaseDef {
  id: string;
  label: string;
  /** This phase applies while current HP divided by maximum HP is greater than this ratio. */
  minRatioExclusive: number;
  passive: string;
  actions: string[];
}

export interface BossDef {
  id: string;
  name: string;
  baseHp: number;
  baseWard: number;
  family: Family;
  /** Shown to the table once the boss is revealed. */
  publicBlurb: string;
  /** Developer reference only. Never copied onto the public snapshot. */
  lore: string;
  appearance: string;
  minDifficulty: 1 | 2 | 3 | 4 | 5;
  minComplexity: 1 | 2 | 3 | 4 | 5;
  minDurationRooms: 4 | 6 | 10 | 15 | 20;
  storyVolume: 1 | null;
  randomPool: boolean;
  treasureTier: "common" | "rare" | "epic" | "legendary" | null;
  supportIds: string[];
  personality: ActionTag[];
  phases: BossPhaseDef[];
  mappingStatus: "specified" | "proposed";
}

export interface RoomTemplate {
  id: string;
  name: string;
  theme: Family;
}

export interface TreasureDef {
  id: string;
  name: string;
  tier: "common" | "rare" | "epic" | "legendary";
  instruction: string;
  complexityMin: ComplexityMin;
}

type ComplexityMin = 3 | 4 | 5;

export interface ResolvedConfig {
  movementAp: number;
  restoreAp: number;
  restoreMana: number;
  startingHp: number;
  startingWard: number;
  startingAp: number;
  startingMana: number;
  startingEssence: number;
  refreshAp: number;
  refreshMana: number;
  essencePerRound: number;
  essenceShortMode: number;
  shortModeRooms: number;
  openingHand: number;
  laterHand: number;
  restoreGoals: Record<string, number>;
  entranceCountsAsEligible: boolean;
  libraryCountsAsEligible: boolean;
  enableImpossibilityCheck: boolean;
  hpMultipliers: Record<number, number>;
  coordinationChance: Record<number, number>;
  maxChain: Record<number, number>;
  rarityWeights: Record<Rarity, number>;
  encounterBudget: Record<number, number>;
  maxSummonsPerRound: number;
  maxActiveEnemies: number;
  maxEnemiesPerRoom: number;
  treasureChance: number;
  downedConfirms: boolean;
  unanimousOverride: boolean;
}

export interface Catalogs {
  enemies: EnemyDef[];
  actions: ActionDef[];
  rooms: RoomTemplate[];
  boss: BossDef;
  treasures: TreasureDef[];
  config: ResolvedConfig;
}

export interface Membership {
  authUserId: string;
  playerId: string | null;
  /** Every seat this device plays. One person can play more than one character. */
  seatIds?: string[];
  role: "player" | "display" | "table";
  isHost: boolean;
  recoveryHash: string;
  lastSeen: string;
  displayName: string;
  skipUntilSeen: boolean;
}

export interface PlayerState {
  id: string;
  characterId: string | null;
  ready: boolean;
  phaseReady: boolean;
  hp: number;
  maxHp: number;
  ward: number;
  ap: number;
  mana: number;
  essence: number;
  counters: Record<string, number>;
  notes: string;
  roomId: string | null;
  downed: boolean;
}

export interface HiddenRoomContents {
  spawned: boolean;
  enemyDefIds: string[];
  boss: boolean;
  treasure: { id: string; name: string; tier: string; instruction: string } | null;
}

export interface RoomState {
  id: string;
  templateId: string;
  templateName: string;
  theme: Family;
  x: number;
  y: number;
  discovery: "undiscovered" | "discovered";
  restoreStatus: "unrestored" | "restored" | "lost";
  isEntrance: boolean;
  isLibrary: boolean;
  isFinal: boolean;
  hidden: HiddenRoomContents;
}

export interface EnemyInstance {
  id: string;
  definitionId: string;
  name: string;
  family: Family;
  artKey: string;
  blurb: string;
  roomId: string;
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
  phaseId: string | null;
  phaseLabel: string | null;
  passiveText: string | null;
  transitionNote: string | null;
  lastActionId: string | null;
}

export interface Intention {
  id: string;
  round: number;
  order: number;
  enemyInstanceId: string;
  actionId: string;
  text: string;
  targetLabel: string;
  fallbackText: string;
  dependencyNote: string | null;
  resolution: "pending" | "resolved" | "cancelled" | "fizzled";
  confirmedBy: string[];
  durationText: string | null;
  targetPlayerIds: string[];
  targetEnemyId: string | null;
  fizzle: boolean;
}

export interface TreasureInstance {
  id: string;
  roomId: string;
  name: string;
  tier: string;
  instruction: string;
  claimed: boolean;
}

export interface DamageCredit {
  round: number;
  enemyId: string;
  playerId: string;
}

export interface UndoSlice {
  players: PlayerState[];
  enemies: EnemyInstance[];
  intentions: Intention[];
  treasures: TreasureInstance[];
  rooms: RoomState[];
  pendingRoomLoss: { roomId: string } | null;
  damageCredits: DamageCredit[];
  summonsThisRound: number;
}

export interface LogEntry {
  id: string;
  commandId: string;
  actorAuthUserId: string;
  actorName: string;
  summary: string;
  at: string;
  revision: number;
  reversible: boolean;
  undo?: UndoSlice;
}

export interface Outcome {
  kind: "victory" | "defeat";
  reason: string;
  at: string;
}

export interface SessionState {
  id: string;
  joinCode: string;
  seed: string;
  rng: RngState;
  settings: AdventureSettings | null;
  status: SessionStatus;
  paused: boolean;
  round: number;
  phase: Phase;
  revision: number;
  contentVersion: number;
  generatorVersion: number;
  createdAt: string;
  config: ResolvedConfig | null;
  memberships: Membership[];
  players: PlayerState[];
  rooms: RoomState[];
  edges: { a: string; b: string }[];
  enemies: EnemyInstance[];
  intentions: Intention[];
  treasures: TreasureInstance[];
  log: LogEntry[];
  pendingRoomLoss: { roomId: string } | null;
  outcome: Outcome | null;
  summonsThisRound: number;
  damageCredits: DamageCredit[];
  /** Chosen once at start. Refresh uses this id and does not draw again. */
  bossId: string | null;
}

export interface Actor {
  authUserId: string;
  playerId: string | null;
  role: "player" | "display" | "table";
  isHost: boolean;
}

export interface PlayerDelta {
  mode: "delta" | "set";
  hp?: number;
  maxHp?: number;
  ward?: number;
  ap?: number;
  mana?: number;
  essence?: number;
  counters?: Record<string, number>;
  notes?: string;
}

export interface EnemyDelta {
  mode: "delta" | "set";
  hp?: number;
  ward?: number;
  marks?: number;
  growth?: number;
  resonance?: number;
  radiance?: number;
  effects?: string[];
}

export type BatchOp =
  | { kind: "player"; playerId: string; cooperative?: boolean; delta: PlayerDelta }
  | { kind: "enemy"; enemyId: string; delta: EnemyDelta };

export type GameCommand =
  | { type: "update_settings"; settings: AdventureSettings }
  | { type: "claim_character"; characterId: string }
  | { type: "switch_seat"; playerId: string }
  | { type: "set_ready"; ready: boolean }
  | { type: "start_adventure" }
  | { type: "set_phase_ready"; ready: boolean }
  | { type: "host_pause"; paused: boolean }
  | { type: "host_recover_seat"; playerId: string }
  | { type: "adjust_player"; playerId: string; cooperative?: boolean; delta: PlayerDelta }
  | { type: "adjust_enemy"; enemyId: string; delta: EnemyDelta }
  | { type: "submit_batch"; ops: BatchOp[] }
  | { type: "move"; roomId: string; payCost?: boolean }
  | { type: "restore"; roomId: string; payCost?: boolean }
  | { type: "confirm_room_loss"; roomId: string }
  | { type: "dismiss_room_loss" }
  | { type: "confirm_intention"; intentionId: string }
  | { type: "claim_treasure"; treasureId: string; delta?: PlayerDelta }
  | { type: "spawn_confirmed"; definitionId: string }
  | { type: "declare_defeat"; kind: "fading" | "table" }
  | { type: "play_again" }
  | { type: "confirm_victory"; manual?: boolean; note?: string }
  | { type: "undo_latest" }
  | { type: "correct"; note: string; ops?: BatchOp[] };

export type ReduceResult =
  | { ok: true; state: SessionState; unchanged?: boolean }
  | { ok: false; error: { code: string; message: string } };
