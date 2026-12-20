import type { RngState } from "@/lib/domain/rng";

export const RULES_VERSION = "digital-2";
export const CATALOG_VERSION = "digital-playtest-2";
export const SCHEMA_VERSION = 2;

export type HeroId = "orin" | "rowan" | "mira" | "tilly" | "white-prince" | "arthur" | "old-stranger";
export type Phase = "preparation" | "intention" | "action" | "library" | "enemy" | "cleanup" | "result";

/** The six round phases. Preparation, intention, and cleanup always finish inside the command that ended the previous decision. Enemy resolution does the same, and pauses only while a reaction window is open. Action and Library are the decision phases. Result is terminal and is not a seventh click. */
export const PHASE_FLOW: { id: Exclude<Phase, "result">; playerDecides: boolean }[] = [
  { id: "preparation", playerDecides: false },
  { id: "intention", playerDecides: false },
  { id: "action", playerDecides: true },
  { id: "library", playerDecides: true },
  { id: "enemy", playerDecides: false },
  { id: "cleanup", playerDecides: false },
];
export type MarkKind = "growth" | "radiance" | "resonance";
export type Category = "Damage" | "Ward" | "Heal" | "Mark";
export type Zone = "deck" | "hand" | "discard" | "resolving" | "equipped" | "attached" | "exhausted" | "retired";

export interface DigitalSettings {
  difficulty: 1 | 2 | 3 | 4 | 5;
  complexity: 1 | 2 | 3 | 4 | 5;
  durationRooms: 4 | 6 | 10 | 15 | 20;
}

export type Dest = "enemy" | "all-enemies-here" | "all-enemies" | "other-enemies" | "ally" | "self" | "all-standing" | "all-standing-here" | "lowest-here";

export type Step =
  | { op: "damage"; n: number; to: Dest; pierce?: boolean; global?: boolean }
  | { op: "heal"; n: number; to: Dest }
  | { op: "ward"; n: number; to: Dest }
  | { op: "gain"; res: "ap" | "mana" | "essence" | "harmony" | "petal" | "momentum" | "fate"; n: number; to?: "self" | "ally" }
  | { op: "lose"; res: "ap" | "mana" | "essence" | "ward"; n: number; to: Dest }
  | { op: "mark"; kind: MarkKind; n: number }
  | { op: "consume"; kind: MarkKind; upTo: number; bonusDamage?: number; fallbackDamage?: number }
  | { op: "convert"; from: MarkKind; to: MarkKind; upTo: number }
  | { op: "cleanse"; upTo: number; to?: "enemy" | "self-enemy" }
  | { op: "draw"; n: number }
  | { op: "discard"; n: number }
  | { op: "fading"; n: number }
  | { op: "harmony"; n: number }
  | { op: "spend-harmony"; n: number; then: Step[] }
  | { op: "echo" }
  | { op: "inspect" }
  | { op: "status"; id: "regen" | "barrier" | "prevent" | "reflect" | "tax" | "silence" | "preserve-ward"; n?: number; to?: Dest }
  | { op: "summon" }
  | { op: "copy-basic" }
  | { op: "extra-basic" }
  | { op: "if-ward"; who: "self" | "ally"; then: Step[]; else?: Step[] }
  | { op: "if-fate"; then: Step[]; else?: Step[] }
  | { op: "choice"; options: { id: string; label: string; steps: Step[] }[] }
  | { op: "exhaust" };

export interface CardDef {
  id: string;
  name: string;
  owner: HeroId | null;
  collection: "Foundations" | "Arcane Archives" | "Artificer's Collection" | "Forbidden Wing" | "Legendary Collection" | "Personal" | "Starter" | "Corruption" | null;
  kind: "action" | "evolution" | "equipment" | "enchant" | "corruption";
  minComplexity: number;
  ap: number;
  mana: number;
  essence: number;
  price: number;
  timing: "action" | "reaction";
  text: string;
  steps: Step[];
  replaces?: string;
  exhaust?: boolean;
  /** Extra damage dealt by the action this enchantment is attached to. */
  enchantBonus?: number;
  /** Uses remaining when the item is first equipped. Omitted items do not spend charges. */
  charges?: number;
  /** Resolves by itself at the start of a round or the enemy phase. */
  auto?: "round" | "enemy";
  provenance: "specified" | "candidate";
  opening?: boolean;
}

export interface EnemyActionDef {
  id: string;
  name: string;
  gate: 1 | 2 | 3 | 4 | 5;
  text: string;
  tags: string[];
  needsAlly: boolean;
  dealsDamage: boolean;
  basic: boolean;
  steps: Step[];
  fallback: string;
}

export interface CardInstance {
  iid: string;
  defId: string;
  ownerId: string;
  zone: Zone;
  attachedTo?: string;
  usedThisRound?: boolean;
  charges?: number;
  /** Echoing Grimoire has remembered a damaging action. */
  echo?: boolean;
}

export interface StatusInst {
  id: string;
  remaining: number;
  delayed: boolean;
  n: number;
}

export interface PlayerState {
  id: string;
  name: string;
  heroId: HeroId;
  controllerId: string;
  hp: number;
  maxHp: number;
  ward: number;
  ap: number;
  mana: number;
  essence: number;
  petal: number;
  momentum: number;
  echo: number;
  fate: number;
  downed: boolean;
  finished: boolean;
  reactionUsed: boolean;
  purchases: number;
  evolved: boolean;
  retiredOnce: boolean;
  gifted: boolean;
  inspectUsed: boolean;
  petalHealUsed: boolean;
  passiveSilenced: boolean;
  silencePending: boolean;
  nextApPenalty: number;
  nextManaPenalty: number;
  nextDrawPenalty: number;
  arcaneTax: boolean;
  taxPending: boolean;
  preventNext: boolean;
  reflection: number;
  barrierRound: number;
  preserveWard: boolean;
  recorded: Category | null;
  recordUsed: boolean;
  passiveUsed: { mira: boolean; tilly: boolean; rowan: boolean; orin: boolean; prince: boolean; arthur: boolean; stranger: boolean };
  rescued: string[];
  cannotActUntil: number;
  /** Revived at the end of a fight. Cards, strikes, and Defend wait for the next combat action. */
  combatLocked: boolean;
  discardedThisRound: boolean;
  delayUsed: boolean;
  roomId: string;
  hand: string[];
  deck: string[];
  discard: string[];
  equipped: string[];
  exhausted: string[];
  retired: string[];
  forecastSeen: boolean;
  /** Signature progress. Present only after Advanced Magic has recorded a meaningful use. */
  signature?: { progress: number; ready: boolean; used: boolean; consent: string[] };
}

export interface EnemyState {
  summoned?: boolean;
  attackers?: string[];
  pressure?: number;
  id: string;
  defId: string;
  name: string;
  family: string;
  hp: number;
  maxHp: number;
  ward: number;
  roomId: string;
  boss: boolean;
  minor: boolean;
  marks: Record<MarkKind, number>;
  genericMarks: number;
  defeated: boolean;
  intention: Intention | null;
  forecast: Intention | null;
  damagedBy: string[];
  nextDamageBonus: number;
  preventNext: boolean;
  reflection: number;
  regen: number;
  regenDelay: boolean;
  barrierRound: number;
  summonCredit: boolean;
  phaseId: string;
  phasesEntered: string[];
  acted: boolean;
  support: boolean;
  answered: boolean;
}

export interface Intention {
  actionId: string;
  targetIds: string[];
  copiedActionId?: string;
  global: boolean;
  text: string;
}

export type RoomKind = "entrance" | "library" | "combat" | "minor" | "elite" | "sanctuary" | "garden" | "treasury" | "discovery" | "research" | "risk" | "final";
export type RoomThreat = "none" | "minor" | "standard" | "elite" | "boss";
export type RoomDecision = "pending" | "restore" | "essence" | "recover" | "relic";

export interface RoomState {
  combatRounds?: number;
  retreated?: boolean;
  position?: { x: number; y: number };
  id: string;
  name: string;
  kind: RoomKind;
  links: string[];
  discovered: boolean;
  spawned: boolean;
  cleared: boolean;
  restored: boolean;
  lost: boolean;
  eligible: boolean;
  progress: number;
  progressNeed: number;
  rewardClaimed: boolean;
  family: string;
  threat: RoomThreat;
  rewardHint: string;
  decision: RoomDecision | null;
  /** Post-combat revival already happened. Entering again does not revive anyone. */
  recoveryDone: boolean;
  /** Offers rolled when the castle was built. A room can be claimed once. */
  treasure?: { offers: string[]; claimed: boolean };
}

export interface Offer {
  id: string;
  defId: string;
  row: string;
  price: number;
}

export interface MarketRow {
  id: string;
  title: string;
  stock: string[];
  offers: Offer[];
}

export interface GameEvent {
  n: number;
  type: string;
  text: string;
  amount?: number;
  absorbed?: number;
  hp?: number;
  sourceId?: string;
  targetId?: string;
}

export interface PendingOption {
  kind: "option";
  prompt: string;
  seatId: string;
  options: { id: string; label: string }[];
  context: PendingContext;
}

export interface PendingConsent {
  kind: "consent";
  prompt: string;
  seatIds: string[];
  answers: Record<string, "yes" | "no">;
  context: PendingContext;
}

export interface PendingReaction {
  kind: "reaction";
  prompt: string;
  seatIds: string[];
  passed: string[];
  cursor: number;
  enemyId: string;
  actionId: string;
  targetIds: string[];
  copiedActionId?: string;
}

export type Pending = PendingOption | PendingConsent | PendingReaction;

export type PendingContext =
  | { type: "f2"; enemyId: string }
  | { type: "pay"; enemyId: string; res: "essence" | "mana"; amount: number; fading: number }
  | { type: "gift"; enemyId: string }
  | { type: "familiar"; targetIds: string[] }
  | { type: "petal"; targetId: string }
  | { type: "redirect"; enemyId: string; allyId: string; cardIid: string; refund: { ap: number; mana: number; essence: number } }
  | { type: "choice"; cardIid: string; ownerId: string }
  | { type: "record" }
  | { type: "room"; roomId: string; optionId: string; actorId: string }
  | { type: "story"; encounterId: string; optionId: string; actorId: string; roomId: string | null }
  | { type: "bargain" };

export interface Streams {
  map: RngState;
  encounter: RngState;
  deck: RngState;
  market: RngState;
  ai: RngState;
  forecast: RngState;
}

export interface GameState {
  fightGoal?: number;
  schemaVersion: number;
  rulesVersion: string;
  catalogVersion: string;
  seed: string;
  settings: DigitalSettings;
  rng: Streams;
  round: number;
  phase: Phase;
  players: PlayerState[];
  enemies: EnemyState[];
  rooms: RoomState[];
  cards: Record<string, CardInstance>;
  market: MarketRow[];
  fading: number;
  fadingCrossed: number[];
  harmony: number;
  harmonyRuleUsed: boolean;
  /** A ward granted to another hero has already added Harmony this round. */
  harmonySupportUsed: boolean;
  /** The next Fading increase is reduced by 1. */
  fadingShield: boolean;
  corruptionReserve: string[];
  bossId: string;
  libraryDiscovered: boolean;
  encountersCleared: number;
  finalUnlocked: boolean;
  restoreGoal: number;
  outcome: { kind: "victory" | "defeat"; reason: string } | null;
  pending: Pending | null;
  enemyQueue: string[];
  log: GameEvent[];
  nextEvent: number;
  nextIid: number;
  seq: number;
  applied: Record<string, string>;
  commandCount: number;
  fixture: boolean;
  tutorial: boolean;
  practice: boolean;
  paused: boolean;
  activeMs: number;
  economy: "A" | "B" | "C";
  /** The Library phase was already offered for the current visit. */
  libraryVisitUsed: boolean;
  /** Narrative frame for this seed. Omitted by saves from before story encounters. */
  storyId?: string;
  /** Encounter ids already resolved. A replay or a second command cannot pay them again. */
  storySeen?: string[];
  /** Rooms that already offered a story moment. */
  storyRooms?: string[];
  /**
   * Single-use boss entrance effect on harder adventures.
   * Setup does not offer a control for it.
   */
  bossInfluence?: boolean;
  /** The influence already resolved once for this adventure. */
  bossInfluenceApplied?: boolean;
  /** Training lesson hero. Present only for a training sandbox, which is also practice. */
  training?: HeroId;
  /** Title shown for a training lesson or a training chamber. */
  trainingTitle?: string;
  /** Lesson text shown for a training lesson or a training chamber. */
  trainingLesson?: string;
  /** A configurable training chamber, which is also practice. */
  chamber?: boolean;
  /** Present for a custom adventure. Older saves omit it. */
  adventure?: AdventureSetup;
  /** Present for an endless run. Older saves omit it. A higher finished floor is kept in the Book of Memories. */
  endless?: EndlessState;
  /** A chosen blessing and curse already resolved. Older saves omit it. */
  magicResolved?: boolean;
  /** A discovery or sanctuary bargain was already offered. Older saves omit it. */
  bargainSeen?: boolean;
  /** Blessing and curse triggers that have already resolved. Older saves omit it. */
  magicSpent?: string[];
  /** True while a signature is resolving, so the cast cannot count as another use. */
  resolvingSignature?: boolean;
  /** True while a fusion is resolving, so the cast cannot count as a signature use. */
  resolvingFusion?: boolean;
  /** Pair ids that have already resolved. Older saves omit it. */
  fusionsUsed?: string[];
  /** Seat ids that have agreed to a pair that is not resolved yet. */
  fusionConsent?: Record<string, string[]>;
}

export interface CreateOptions {
  seed: string;
  settings: DigitalSettings;
  seats: { id: string; heroId: HeroId; controllerId: string; name?: string }[];
  bossId?: string;
  fixture?: { enemies: { defId: string; hp?: number; boss?: boolean }[] };
  tutorial?: boolean;
  practice?: boolean;
  /** Profile that opened the adventure. Omitted by older saves. */
  hostProfileId?: string;
  /**
   * Browser cookie -> seated controller.
   * The profile id is the seat. This cookie still opens that seat when a new
   * server process has not met the profile yet.
   */
  browserKeys?: Record<string, string>;
  economy?: "A" | "B" | "C";
  /**
   * Optional test override for the normal difficulty gate.
   * When true, six existing bosses apply one extra disclosed effect at the final chamber. No new boss is added.
   */
  bossInfluence?: boolean;
  /** Training sandbox for one hero. Forces practice so the Book of Memories stays unchanged. */
  training?: HeroId;
  /** Configurable training chamber. Forces practice. Reset rebuilds this same setup. */
  chamber?: TrainingChamber;
  /** Custom adventure. Reset rebuilds this same setup. A validated preset may be recorded in the Book of Memories. */
  adventure?: AdventureSetup;
  /** Endless floors. The same heroes, cards, and resources carry. A higher finished floor is kept in the Book of Memories. */
  endless?: boolean;
}

export interface TrainingFoe {
  defId: string;
  boss: boolean;
  hp: number;
}

export interface TrainingCardGrant {
  heroId: HeroId;
  defId: string;
  zone: "hand" | "deck";
}

export interface TrainingGrant {
  heroId: HeroId;
  defId: string;
}

export interface TrainingResources {
  hp: number;
  ward: number;
  ap: number;
  mana: number;
  essence: number;
  harmony: number;
  fading: number;
  petal: number;
  momentum: number;
  fate: number;
}

export type AdventureModifierId =
  | "abundant-magic"
  | "scarce-knowledge"
  | "treasure-hunters"
  | "glass-castle"
  | "master-artificers"
  | "boss-rush"
  | "endless-night"
  | "legendary-beginnings"
  | "perfect-harmony"
  | "unstable-magic";

/** One endless climb. Pending is the safe checkpoint after that floor's boss. */
export interface EndlessState {
  floor: number;
  pending: boolean;
  ready: string[];
  recovered: boolean;
  studied: boolean;
}

/** A custom adventure. Qualifying presets may be written into the Book of Memories. */
export interface AdventureSetup {
  presetId: string;
  title: string;
  summary: string;
  settings: DigitalSettings;
  seed: string;
  enemyScale: 1 | 2 | 3;
  advancedMagic: boolean;
  modifiers: AdventureModifierId[];
  heroes: HeroId[];
  open: number;
  qualifying: boolean;
  /** Set only when Advanced Magic is on. Null means no blessing. */
  blessingId: string | null;
  /** Set only when Advanced Magic is on. Null means no curse. */
  curseId: string | null;
}

/** A validated training chamber. Public adventures never store one. */
export interface TrainingChamber {
  presetId: string;
  title: string;
  lesson: string;
  heroes: HeroId[];
  enemies: TrainingFoe[];
  cards: TrainingCardGrant[];
  equipment: TrainingGrant[];
  treasures: TrainingGrant[];
  resources: TrainingResources;
}

export type Command =
  | { id: string; type: "play"; cardIid: string; enemyId?: string; allyId?: string; spendPetal?: boolean; choiceId?: string }
  | { id: string; type: "strike"; enemyId: string }
  | { id: string; type: "defend" }
  | { id: string; type: "move"; roomId: string }
  | { id: string; type: "restore" }
  | { id: string; type: "decide"; optionId: "restore" | "essence" | "recover" | "relic" }
  | { id: string; type: "endless"; optionId: "continue" | "recover" | "study" | "finish" }
  | { id: string; type: "signature" }
  | { id: string; type: "fusion"; optionId: string }
  | { id: string; type: "discard"; cardIid: string }
  | { id: string; type: "delay"; enemyId: string }
  | { id: string; type: "progress" }
  | { id: string; type: "rescue"; allyId: string }
  | { id: string; type: "finish" }
  | { id: string; type: "buy"; offerId: string }
  | { id: string; type: "retire"; cardIid: string }
  | { id: string; type: "evolve"; offerId: string }
  | { id: string; type: "trigger"; cardIid: string; enemyId?: string; allyId?: string }
  | { id: string; type: "inspect" }
  | { id: string; type: "react"; cardIid: string }
  | { id: string; type: "pass" }
  | { id: string; type: "answer"; optionId: "yes" | "no" | string }
  | { id: string; type: "risk"; optionId: "take" | "secure" | "abandon" }
  | { id: string; type: "cleanse"; cardIid: string }
  | { id: string; type: "gift"; allyId: string; amount?: number }
  | { id: string; type: "retreat" }
  | { id: string; type: "travel"; roomId: string }
  | { id: string; type: "unequip"; cardIid: string }
  | { id: string; type: "harmony"; amount: 2 | 3 | 5 | 6; enemyId?: string }
  | { id: string; type: "claim"; optionId: string }
  | { id: string; type: "story"; optionId: string }
  | { id: string; type: "browse"; open: boolean }
  | { id: string; type: "surrender" }
  | { id: string; type: "continue" }
  | { id: string; type: "pause"; paused: boolean };

export interface ApplyResult {
  ok: boolean;
  state: GameState;
  events: GameEvent[];
  error?: string;
  message?: string;
  replayed?: boolean;
}

export class RuleError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}
