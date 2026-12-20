import { spellTargets } from "@/digital/content/targets";
import { branchCastle, revealPassage } from "./routes";
import { createHash } from "node:crypto";
import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";
import { ROOM_TEMPLATES } from "@/content/rooms/templates";
import { makeRng, nextInt, shuffle } from "@/lib/domain/rng";
import { BLESSINGS, CURSES, blessingById, curseById, type MagicEffect, type MagicWhen } from "@/digital/content/advanced-magic";
import { fusionById, FUSIONS } from "@/digital/content/fusions";
import { CARD_BY_ID, CARDS, HERO_NAME, openingIds } from "@/digital/content/cards";
import { ENDLESS_RULE } from "@/digital/content/endless";
import { offerRarities, treasureById, treasuresOf } from "@/digital/content/treasures";
import { planEnemy, resolveIntention } from "@/digital/engine/enemy";
import { applyBossInfluence } from "@/digital/engine/influence";
import { bossEncounter, isPersonalEffect, storyChoice, storyEncounterById, storyIdForSeed, storyOffer, storySeen } from "@/digital/engine/story";
import { castleRooms, economyOf, EXTRACT_ESSENCE, HAND_LIMIT, harmonyEssenceReward, PURCHASE_CAP, RECOVER_HEAL, RESTORE_GOALS, STARTING_AP, STARTING_ESSENCE, STARTING_MANA, type EconomyId } from "@/digital/engine/economy";
import {
  AP_CAP,
  COUNTER_CAP,
  ESSENCE_CAP,
  HARMONY_CAP,
  MANA_CAP,
  MARK_CAP,
  addWardPlayer,
  applyCorruption,
  bindMagicTrigger,
  changeFading,
  finalBell,
  gainEssence,
  healPlayer,
  hurtEnemy,
  hurtPlayer,
  livingEnemies,
  livingPlayers,
  playerById,
  requirePlay,
  say,
  syncBossPhase,
} from "@/digital/engine/ops";
import {
  CATALOG_VERSION,
  RULES_VERSION,
  SCHEMA_VERSION,
  RuleError,
  type AdventureModifierId,
  type ApplyResult,
  type CardDef,
  type CardInstance,
  type Category,
  type Command,
  type CreateOptions,
  type EnemyState,
  type GameState,
  type MarkKind,
  type PlayerState,
  type RoomKind,
  type RoomState,
  type Step,
} from "@/digital/engine/types";

interface Bag {
  self?: PlayerState;
  ally?: PlayerState;
  foe?: EnemyState;
  foes: EnemyState[];
  categories: Set<Category>;
  damage: number;
  wardTo?: string;
  growth: number;
  radiance: boolean;
  consumed: boolean;
  consumer?: PlayerState;
  converted: number;
  skipFading: boolean;
  enchant: number;
  reaction: boolean;
  spendPetal: boolean;
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((entry) => stable(entry)).join(",")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stable(record[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export function fingerprint(state: GameState): string {
  const body = {
    seed: state.seed,
    round: state.round,
    phase: state.phase,
    fading: state.fading,
    harmony: state.harmony,
    outcome: state.outcome,
    rng: state.rng,
    players: state.players.map((player) => ({
      id: player.id, hp: player.hp, ward: player.ward, ap: player.ap, mana: player.mana, essence: player.essence,
      petal: player.petal, momentum: player.momentum, fate: player.fate, downed: player.downed, roomId: player.roomId,
      hand: player.hand, deck: player.deck, discard: player.discard, equipped: player.equipped, exhausted: player.exhausted, retired: player.retired,
      recorded: player.recorded, nextApPenalty: player.nextApPenalty, nextManaPenalty: player.nextManaPenalty,
    })),
    enemies: state.enemies.map((enemy) => ({
      id: enemy.id, hp: enemy.hp, ward: enemy.ward, defeated: enemy.defeated, marks: enemy.marks, roomId: enemy.roomId,
      intention: enemy.intention?.actionId ?? null, forecast: enemy.forecast?.actionId ?? null, phaseId: enemy.phaseId,
    })),
    rooms: state.rooms.map((room) => ({ id: room.id, cleared: room.cleared, restored: room.restored, lost: room.lost, discovered: room.discovered, progress: room.progress })),
    market: state.market.map((row) => ({ id: row.id, stock: row.stock, offers: row.offers.map((offer) => offer.defId) })),
  };
  return createHash("sha256").update(stable(body)).digest("hex");
}

function commandHash(command: Command): string {
  return stable(command);
}

function blankPlayer(seat: CreateOptions["seats"][number], roomId: string): PlayerState {
  return {
    id: seat.id, name: seat.name ?? HERO_NAME[seat.heroId], heroId: seat.heroId, controllerId: seat.controllerId,
    hp: 12, maxHp: 12, ward: 0, ap: STARTING_AP, mana: STARTING_MANA, essence: STARTING_ESSENCE, petal: 0, momentum: 0, echo: 0, fate: 0,
    downed: false, finished: false, reactionUsed: false, purchases: 0, evolved: false, retiredOnce: false, gifted: false,
    inspectUsed: false, petalHealUsed: false, passiveSilenced: false, silencePending: false,
    nextApPenalty: 0, nextManaPenalty: 0, nextDrawPenalty: 0, arcaneTax: false, taxPending: false,
    preventNext: false, reflection: 0, barrierRound: 0, preserveWard: false, recorded: null, recordUsed: false,
    passiveUsed: { mira: false, tilly: false, rowan: false, orin: false, prince: false, arthur: false, stranger: false },
    rescued: [], cannotActUntil: 0, combatLocked: false, discardedThisRound: false, delayUsed: false, roomId, hand: [], deck: [], discard: [], equipped: [], exhausted: [], retired: [], forecastSeen: false,
  };
}

function makeCard(state: GameState, ownerId: string, defId: string, zone: CardInstance["zone"]): string {
  const iid = `c${state.nextIid}`;
  state.nextIid += 1;
  state.cards[iid] = { iid, defId, ownerId, zone };
  return iid;
}

function scale(base: number, difficulty: number, players: number, boss: boolean): number {
  const diff = [1, 1.07, 1.15, 1.22, 1.3][difficulty - 1] ?? 1;
  const party = boss ? [0.84, 1.3, 1.75, 2.2, 2.7, 3.2][players - 1] ?? 1 : [0.93, 1.16, 1.4, 1.66, 1.96, 2.22][players - 1] ?? 1;
  return Math.max(1, Math.round(base * diff * party));
}

function hasMod(state: GameState, id: AdventureModifierId): boolean {
  return state.adventure?.modifiers.includes(id) ?? false;
}

function offerPrice(state: GameState, defId: string, fallback: number): number {
  let price = CARD_BY_ID.get(defId)?.price ?? fallback;
  if (hasMod(state, "scarce-knowledge")) price += 1;
  if (hasMod(state, "master-artificers") && CARD_BY_ID.get(defId)?.kind === "equipment") price = Math.max(1, price - 1);
  return price;
}

function pushEnemy(state: GameState, defId: string, roomId: string, boss = false, hp?: number): EnemyState {
  const def = ENEMIES.find((entry) => entry.id === defId);
  const bossDef = BOSSES.find((entry) => entry.id === defId);
  const name = bossDef?.name ?? def?.name ?? defId;
  const base = hp ?? bossDef?.baseHp ?? def?.baseHp ?? 6;
  const maxHp = state.fixture || state.tutorial ? base : scale(base, state.settings.difficulty, state.players.length, boss);
  const enemy: EnemyState = {
    id: `e${state.seq}`, defId, name, family: bossDef?.family ?? def?.family ?? "royal", hp: maxHp, maxHp, ward: bossDef?.baseWard ?? 0,
    roomId, boss, minor: Boolean(def?.minor), marks: { growth: 0, radiance: 0, resonance: 0 }, genericMarks: 0, defeated: false,
    intention: null, forecast: null, damagedBy: [], nextDamageBonus: 0, preventNext: false, reflection: 0, regen: 0, regenDelay: false,
    barrierRound: 0, summonCredit: false, phaseId: "high", phasesEntered: boss ? ["high"] : [],     acted: false, support: false, answered: false,
  };
  if (!state.fixture && state.adventure && state.adventure.enemyScale > 1) {
    const factor = state.adventure.enemyScale === 3 ? 1.5 : 1.25;
    enemy.maxHp = Math.max(1, Math.round(enemy.maxHp * factor));
    enemy.hp = enemy.maxHp;
  }
  state.seq += 1;
  state.enemies.push(enemy);
  return enemy;
}

function connect(left: RoomState, right: RoomState): void {
  if (!left.links.includes(right.id)) left.links.push(right.id);
  if (!right.links.includes(left.id)) right.links.push(left.id);
}

function planKinds(count: number): RoomKind[] {
  const mix: RoomKind[] = ["minor", "combat", "garden", "research", "elite", "discovery", "risk", "combat", "sanctuary", "garden"];
  const kinds: RoomKind[] = ["entrance", "library", "sanctuary", "treasury"];
  const middle = Math.max(0, count - kinds.length - 1);
  for (let index = 0; index < middle; index += 1) kinds.push(mix[index % mix.length] ?? "combat");
  kinds.push("final");
  return kinds;
}

function threatFor(kind: RoomKind): RoomState["threat"] {
  if (kind === "minor") return "minor";
  if (kind === "combat") return "standard";
  if (kind === "elite") return "elite";
  if (kind === "final") return "boss";
  return "none";
}

function hintFor(kind: RoomKind): string {
  const hints: Partial<Record<RoomKind, string>> = {
    library: "The Library. Open the shelves here. Ending the turn does not open them.",
    minor: "Light resistance. Win to earn Essence and advance the seal.",
    combat: "Win for Essence and a fresh card for the next fight.",
    elite: "Break an elite guard for a relic and a restoration.",
    sanctuary: "Restore to heal each hero here by 2 HP.",
    garden: "Restore to replenish 1 Mana for each hero here.",
    treasury: "Choose a treasure or restore the room. Taking a treasure spends this room.",
    discovery: "Claim one treasure or restore the room. A bargain may await you.",
    research: "Spend 2 AP on research. Restore to remove 1 Fading.",
    risk: "Restore safely or take 2 Essence for 1 Fading and lose the room.",
    final: "The final chamber. It opens once enough rooms are restored.",
  };
  return hints[kind] ?? "";
}

function buildRooms(state: GameState): void {
  const count = castleRooms(state.settings.durationRooms);
  const names = ROOM_TEMPLATES.map((entry) => entry.name.replace(/^Placeholder — /, ""));
  const kinds = planKinds(count);
  for (let index = 0; index < count; index += 1) {
    const kind = kinds[index] ?? "combat";
    const peaceful = kind === "entrance" || kind === "library" || kind === "sanctuary" || kind === "garden" || kind === "treasury" || kind === "discovery";
    state.rooms.push({
      id: `room-${index}`,
      name: index === 0 ? "Grand Hall" : kind === "final" ? "Final Chamber" : kind === "library" ? "Library" : names[index % names.length] ?? `Room ${index}`,
      kind,
      links: [],
      discovered: index === 0,
      spawned: peaceful,
      cleared: peaceful,
      restored: false,
      lost: false,
      eligible: kind !== "entrance" && kind !== "final",
      progress: 0,
      progressNeed: kind === "research" ? 2 : 0,
      rewardClaimed: false,
      family: ROOM_TEMPLATES[index % ROOM_TEMPLATES.length]?.theme ?? "royal",
      threat: threatFor(kind),
      rewardHint: hintFor(kind),
      decision: peaceful && kind !== "entrance" ? "pending" : null,
      recoveryDone: peaceful,
    });
    if (kind === "treasury" || kind === "discovery" || kind === "elite") {
      state.rooms[state.rooms.length - 1]!.treasure = { offers: rollTreasure(state, kind), claimed: false };
    }
  }
  branchCastle(state);
}

function rollTreasure(state: GameState, kind: "treasury" | "discovery" | "elite"): string[] {
  const ids: string[] = [];
  const rarities = offerRarities(kind);
  for (let slot = 0; slot < 2; slot += 1) {
    const rarityRoll = nextInt(state.rng.map, rarities.length);
    state.rng.map = rarityRoll.state;
    const pool = treasuresOf(rarities[rarityRoll.n]!).map((entry) => entry.id).filter((id) => !ids.includes(id));
    if (pool.length === 0) continue;
    const choice = nextInt(state.rng.map, pool.length);
    state.rng.map = choice.state;
    const id = pool[choice.n];
    if (id) ids.push(id);
  }
  return ids;
}

function rollOneTreasure(state: GameState, kind: "treasury" | "discovery" | "elite", taken: string[]): string | null {
  const rarities = offerRarities(kind);
  const rarityRoll = nextInt(state.rng.map, rarities.length);
  state.rng.map = rarityRoll.state;
  const pool = treasuresOf(rarities[rarityRoll.n]!).map((entry) => entry.id).filter((id) => !taken.includes(id));
  if (pool.length === 0) return null;
  const choice = nextInt(state.rng.map, pool.length);
  state.rng.map = choice.state;
  return pool[choice.n] ?? null;
}

function applyAdventure(state: GameState): void {
  const adventure = state.adventure;
  if (!adventure) return;
  if (hasMod(state, "scarce-knowledge")) {
    for (const row of state.market) {
      if (row.offers.length > 1) {
        const removed = row.offers.pop();
        if (removed) row.stock.unshift(removed.defId);
      }
    }
  }
  if (hasMod(state, "abundant-magic")) {
    for (const row of state.market) {
      const defId = row.stock.shift();
      if (!defId) continue;
      row.offers.push({ id: `o${state.nextIid}`, defId, row: row.id, price: offerPrice(state, defId, 2) });
      state.nextIid += 1;
    }
  }
  if (hasMod(state, "treasure-hunters")) {
    for (const room of state.rooms) {
      if (room.kind !== "treasury" && room.kind !== "discovery") continue;
      const offers = room.treasure?.offers ?? [];
      const extra = rollOneTreasure(state, room.kind, offers);
      if (!extra) continue;
      if (room.treasure) room.treasure.offers.push(extra);
      else room.treasure = { offers: [extra], claimed: false };
    }
  }
  if (hasMod(state, "glass-castle")) {
    const eligible = state.rooms.filter((room) => room.eligible).length;
    state.restoreGoal = Math.min(eligible, state.restoreGoal + 1);
    for (const player of state.players) {
      player.maxHp = 8;
      player.hp = 8;
    }
  }
  for (const player of state.players) {
    if (hasMod(state, "abundant-magic")) player.mana = Math.min(MANA_CAP, player.mana + 1);
    if (hasMod(state, "legendary-beginnings")) player.essence = Math.min(ESSENCE_CAP, player.essence + 2);
    if (hasMod(state, "unstable-magic")) {
      player.mana = Math.min(MANA_CAP, player.mana + 2);
      player.hp = Math.max(1, player.hp - 1);
      player.maxHp = Math.max(1, player.maxHp - 1);
    }
  }
  if (hasMod(state, "perfect-harmony")) state.harmony = Math.min(HARMONY_CAP, state.harmony + 2);
  if (hasMod(state, "endless-night")) state.fading += 2;
  if (hasMod(state, "unstable-magic")) state.fading += 1;
  say(state, "begin", `${adventure.title}. ${adventure.summary} ${adventure.qualifying ? "The Book of Memories records this setup." : "The Book of Memories does not record this setup."}`);
}

function applyMagicEffect(state: GameState, effect: MagicEffect): void {
  if (effect.kind === "fading") {
    if (effect.n < 0) state.fading = Math.max(0, state.fading + effect.n);
    else changeFading(state, effect.n, "magic");
    return;
  }
  if (effect.kind === "harmony") {
    state.harmony = Math.max(0, Math.min(HARMONY_CAP, state.harmony + effect.n));
    return;
  }
  for (const player of state.players) {
    if (player.downed) continue;
    if (effect.kind === "heal" && effect.n > 0) healPlayer(state, player, effect.n, "magic");
    if (effect.kind === "ward" && effect.n > 0) addWardPlayer(state, player, effect.n);
    if (effect.kind === "ward" && effect.n < 0) player.ward = Math.max(0, player.ward + effect.n);
    if (effect.kind === "essence") player.essence = Math.max(0, Math.min(ESSENCE_CAP, player.essence + effect.n));
    if (effect.kind === "mana") player.mana = Math.max(0, Math.min(MANA_CAP, player.mana + effect.n));
    if (effect.kind === "hp") {
      player.maxHp = Math.max(1, player.maxHp + effect.n);
      player.hp = Math.max(1, Math.min(player.maxHp, player.hp + effect.n));
    }
    if (effect.kind === "draw" && effect.n > 0) drawTo(state, player, effect.n);
  }
}

function noteMagic(state: GameState, when: MagicWhen): void {
  const adventure = state.adventure;
  if (!adventure?.advancedMagic || state.outcome) return;
  if (!state.magicSpent) state.magicSpent = [];
  const blessing = adventure.blessingId ? blessingById(adventure.blessingId) : undefined;
  if (blessing && blessing.when === when && !state.magicSpent.includes(blessing.id)) {
    state.magicSpent.push(blessing.id);
    applyMagicEffect(state, blessing.effect);
    say(state, "magic", `${blessing.name}. ${blessing.text}`, { sourceId: blessing.id });
  }
  const curse = adventure.curseId ? curseById(adventure.curseId) : undefined;
  if (curse && curse.when === when && !state.magicSpent.includes(`${curse.id}:cost`)) {
    state.magicSpent.push(`${curse.id}:cost`);
    applyMagicEffect(state, curse.cost);
    say(state, "magic", `${curse.name}. ${curse.text}`, { sourceId: curse.id });
  }
}

bindMagicTrigger(noteMagic);

function rollHeld(state: GameState, count: number): number {
  const rolled = nextInt(state.rng.market, count);
  state.rng.market = rolled.state;
  return rolled.n;
}

function offerBargain(state: GameState, player: PlayerState): void {
  if (!state.adventure?.advancedMagic || state.bargainSeen || state.pending || state.outcome) return;
  const blessing = BLESSINGS[rollHeld(state, BLESSINGS.length)];
  const curse = CURSES[rollHeld(state, CURSES.length)];
  if (!blessing || !curse) return;
  state.bargainSeen = true;
  state.pending = {
    kind: "option",
    prompt: `${player.name} finds a bargain. ${blessing.name} waits for its moment. ${curse.name} pays its gain now and its cost later.`,
    seatId: player.id,
    options: [
      { id: `bless:${blessing.id}`, label: blessing.name },
      { id: `curse:${curse.id}`, label: curse.name },
      { id: "leave", label: "Leave it" },
    ],
    context: { type: "bargain" },
  };
}

function grantFoundBlessing(state: GameState, player: PlayerState): void {
  const adventure = state.adventure;
  if (!adventure?.advancedMagic || adventure.blessingId || state.outcome) return;
  const blessing = BLESSINGS[rollHeld(state, BLESSINGS.length)];
  if (!blessing) return;
  adventure.blessingId = blessing.id;
  say(state, "magic", `${player.name} finds ${blessing.name} in the treasure. ${blessing.text}`, { sourceId: blessing.id, targetId: player.id });
}

function acceptBargain(state: GameState, player: PlayerState, optionId: string): void {
  const adventure = state.adventure;
  if (!adventure?.advancedMagic) return;
  if (optionId.startsWith("bless:")) {
    const blessing = blessingById(optionId.slice(6));
    if (!blessing || adventure.blessingId) return;
    adventure.blessingId = blessing.id;
    say(state, "magic", `${player.name} accepts ${blessing.name}. ${blessing.text}`, { sourceId: blessing.id, targetId: player.id });
    return;
  }
  if (optionId.startsWith("curse:")) {
    const curse = curseById(optionId.slice(6));
    if (!curse || adventure.curseId) return;
    adventure.curseId = curse.id;
    applyMagicEffect(state, curse.gain);
    say(state, "magic", `${player.name} accepts ${curse.name}. ${curse.text}`, { sourceId: curse.id, targetId: player.id });
  }
}

function stockMarket(state: GameState): void {
  const collections = ["Foundations", "Arcane Archives", "Artificer's Collection", "Forbidden Wing", "Legendary Collection"].slice(0, state.settings.complexity);
  for (const name of collections) {
    let rng = state.rng.market;
    const ids = CARDS.filter((entry) => entry.collection === name && entry.minComplexity <= state.settings.complexity).map((entry) => entry.id);
    const shuffled = shuffle(rng, ids);
    rng = shuffled.state;
    const row = { id: name, title: name, stock: shuffled.items, offers: [] as GameState["market"][number]["offers"] };
    for (let slot = 0; slot < 3; slot += 1) {
      const defId = row.stock.shift();
      if (!defId) break;
      row.offers.push({ id: `o${state.nextIid}`, defId, row: name, price: offerPrice(state, defId, 2) });
      state.nextIid += 1;
    }
    state.market.push(row);
    state.rng.market = rng;
  }
  for (const player of state.players) {
    let rng = state.rng.market;
    const ids = CARDS.filter((entry) => entry.owner === player.heroId && (entry.collection === "Personal" || entry.kind === "evolution") && entry.minComplexity <= state.settings.complexity).map((entry) => entry.id);
    const shuffled = shuffle(rng, ids);
    rng = shuffled.state;
    const row = { id: player.heroId, title: `${player.name} personal`, stock: shuffled.items, offers: [] as GameState["market"][number]["offers"] };
    for (let slot = 0; slot < 2; slot += 1) {
      const defId = row.stock.shift();
      if (!defId) break;
      row.offers.push({ id: `o${state.nextIid}`, defId, row: player.heroId, price: offerPrice(state, defId, 3) });
      state.nextIid += 1;
    }
    state.market.push(row);
    state.rng.market = rng;
  }
  state.corruptionReserve = shuffle(state.rng.market, CARDS.filter((entry) => entry.kind === "corruption").map((entry) => entry.id)).items;
}

function dealOpening(state: GameState, player: PlayerState): void {
  const ids = openingIds(player.heroId);
  player.hand = ids.slice(0, 4).map((defId) => makeCard(state, player.id, defId, "hand"));
  const rest = shuffle(state.rng.deck, ids.slice(4));
  state.rng.deck = rest.state;
  player.deck = rest.items.map((defId) => makeCard(state, player.id, defId, "deck"));
}

function grantTreasureEffects(state: GameState, player: PlayerState, defId: string): void {
  const def = treasureById(defId);
  if (!def) return;
  const here = state.players.filter((entry) => entry.roomId === player.roomId && !entry.downed);
  for (const effect of def.effects) {
    if (effect.kind === "essence") gainEssence(player, effect.n);
    if (effect.kind === "mana") player.mana = Math.min(MANA_CAP, player.mana + effect.n);
    if (effect.kind === "fate") player.fate = Math.min(COUNTER_CAP, player.fate + effect.n);
    if (effect.kind === "harmony") state.harmony = Math.min(HARMONY_CAP, state.harmony + effect.n);
    if (effect.kind === "fading") changeFading(state, effect.n, player.id);
    if (effect.kind === "lantern") state.fadingShield = true;
    if (effect.kind === "card") player.discard.push(makeCard(state, player.id, effect.defId, "discard"));
    if (effect.kind === "heal") {
      for (const ally of effect.who === "party" ? here : [player]) healPlayer(state, ally, effect.n, player.id);
    }
    if (effect.kind === "ward") {
      for (const ally of effect.who === "party" ? here : [player]) addWardPlayer(state, ally, effect.n);
    }
  }
  say(state, "treasure", `${player.name} claims ${def.name}. ${def.text}`, { sourceId: def.id, targetId: player.id });
}

function applyChamber(state: GameState, chamber: NonNullable<CreateOptions["chamber"]>): void {
  state.practice = true;
  state.chamber = true;
  state.training = chamber.heroes[0];
  state.trainingTitle = chamber.title;
  state.trainingLesson = chamber.lesson;
  state.libraryDiscovered = false;
  const room = state.rooms[0];
  if (room) room.name = "Training Chamber";
  beginFight(state, "room-0");
  for (const player of state.players) {
    const resources = chamber.resources;
    player.maxHp = 12;
    player.hp = resources.hp;
    player.ward = resources.ward;
    player.ap = resources.ap;
    player.mana = resources.mana;
    player.essence = resources.essence;
    player.petal = resources.petal;
    player.momentum = resources.momentum;
    player.fate = resources.fate;
    for (const card of chamber.cards.filter((entry) => entry.heroId === player.heroId)) {
      const iid = makeCard(state, player.id, card.defId, card.zone);
      player[card.zone].push(iid);
    }
    for (const item of chamber.equipment.filter((entry) => entry.heroId === player.heroId)) {
      const def = CARD_BY_ID.get(item.defId);
      const iid = makeCard(state, player.id, item.defId, "equipped");
      const inst = state.cards[iid];
      if (inst && typeof def?.charges === "number") inst.charges = def.charges;
      player.equipped.push(iid);
    }
  }
  state.harmony = chamber.resources.harmony;
  state.fading = chamber.resources.fading;
  for (const treasure of chamber.treasures) {
    const player = state.players.find((entry) => entry.heroId === treasure.heroId);
    if (player) grantTreasureEffects(state, player, treasure.defId);
  }
  for (const enemy of livingEnemies(state, "room-0")) planEnemy(state, enemy, "ai");
  say(state, "begin", `${chamber.title}. ${chamber.lesson}`);
}

const ENDLESS_FAMILIES = ["nature", "crystal", "spirit", "royal", "fading"] as const;

function tuneEndless(enemy: EnemyState, floor: number, party: number): void {
  const growth = 1 + (floor - 1) * 0.1;
  const partyScale = 1 + (party - 1) * 0.25;
  enemy.maxHp = Math.max(enemy.boss ? 8 : 4, Math.round(enemy.maxHp * growth * partyScale));
  enemy.hp = enemy.maxHp;
}

function endlessRoom(id: string, name: string, kind: RoomState["kind"], family: string): RoomState {
  const peaceful = kind === "entrance" || kind === "library" || kind === "sanctuary" || kind === "treasury";
  return {
    id, name, kind, links: [], discovered: true, spawned: peaceful, cleared: peaceful, restored: false, lost: false,
    eligible: kind !== "entrance", progress: 0, progressNeed: 0, rewardClaimed: peaceful && kind !== "entrance",
    family, threat: kind === "entrance" ? "none" : peaceful ? "minor" : "standard", rewardHint: hintFor(kind),
    decision: peaceful && kind !== "entrance" ? "pending" : null, recoveryDone: peaceful,
  };
}

function placeEndlessFoes(state: GameState, room: RoomState, bossRoom: boolean): void {
  const endless = state.endless;
  if (!endless || room.spawned) return;
  const floor = endless.floor;
  const family = ENDLESS_FAMILIES[(floor - 1) % ENDLESS_FAMILIES.length] ?? "nature";
  room.family = family;
  room.threat = bossRoom ? "boss" : floor % 4 === 0 ? "elite" : "standard";
  const wasFixture = state.fixture;
  state.fixture = true;
  const party = Math.max(1, state.players.length);
  let pool = ENEMIES.filter((entry) => entry.family === family);
  if (pool.length === 0) pool = [...ENEMIES];
  const supports = pool.filter((entry) => entry.personality.some((tag) => tag === "heal" || tag === "protect" || tag === "summon"));
  const place = (id: string, boss = false) => {
    const enemy = pushEnemy(state, id, room.id, boss);
    tuneEndless(enemy, floor, party);
  };
  let tactic = "one smaller foe";
  if (bossRoom) {
    const bosses = BOSSES.filter((entry) => entry.randomPool);
    const boss = bosses[(floor - 1) % Math.max(1, bosses.length)];
    if (boss) place(boss.id, true);
    const support = supports[0] ?? pool[0];
    if (support && (floor > 1 || party > 1 || state.settings.difficulty > 1)) {
      place(support.id, false);
      tactic = "the floor boss and a supporter";
    } else {
      tactic = "the floor boss alone";
    }
  } else if (floor % 4 === 0) {
    const leader = [...pool].sort((left, right) => right.budget - left.budget)[0];
    if (leader) place(leader.id, false);
    tactic = "an elite";
  } else if (floor % 4 === 3) {
    const support = supports[0] ?? pool[0];
    const striker = pool.find((entry) => entry.id !== support?.id && !entry.minor) ?? pool[0];
    if (support) place(support.id, false);
    if (striker && striker.id !== support?.id) place(striker.id, false);
    tactic = "a protector and a striker";
  } else if (floor % 4 === 2) {
    const first = pool.find((entry) => !entry.minor) ?? pool[0];
    const second = pool.find((entry) => entry.id !== first?.id && !entry.minor) ?? pool.find((entry) => entry.id !== first?.id);
    if (first) place(first.id, false);
    if (second) place(second.id, false);
    tactic = "two fighters";
  } else {
    const minor = pool.find((entry) => entry.minor) ?? pool[0];
    if (minor) place(minor.id, false);
  }
  state.fixture = wasFixture;
  room.spawned = true;
  for (const enemy of livingEnemies(state, room.id)) planEnemy(state, enemy, "ai");
  say(state, "spawn", `${room.name} sends ${tactic}: ${livingEnemies(state, room.id).map((enemy) => enemy.name).join(", ")}.`, { sourceId: room.id, amount: floor });
}

function buildEndlessFloor(state: GameState): void {
  const endless = state.endless;
  if (!endless) return;
  const floor = endless.floor;
  const family = ENDLESS_FAMILIES[(floor - 1) % ENDLESS_FAMILIES.length] ?? "nature";
  const quietKind = (["library", "treasury", "sanctuary"] as const)[(floor - 1) % 3] ?? "library";
  const quietName = quietKind === "library" ? "Floor Library" : quietKind === "treasury" ? "Floor Treasury" : "Floor Sanctuary";
  const gate = endlessRoom("floor-gate", `Floor ${floor}`, "entrance", family);
  const way = endlessRoom("floor-way", "Floor Fight", "combat", family);
  const quiet = endlessRoom("floor-quiet", quietName, quietKind, family);
  const boss = endlessRoom("floor-boss", "Floor Boss", "combat", family);
  way.cleared = false;
  way.spawned = false;
  way.recoveryDone = false;
  way.eligible = false;
  boss.cleared = false;
  boss.spawned = false;
  boss.recoveryDone = false;
  boss.eligible = false;
  if (quietKind === "treasury") quiet.treasure = { offers: rollTreasure(state, "treasury"), claimed: false };
  if (quietKind === "library") state.libraryDiscovered = true;
  connect(gate, way);
  connect(gate, quiet);
  connect(way, boss);
  connect(quiet, boss);
  state.rooms = [gate, way, quiet, boss];
  state.enemies = [];
  state.phase = "action";
  for (const player of state.players) {
    if (player.downed) continue;
    player.roomId = gate.id;
    player.finished = false;
    player.combatLocked = false;
    player.ap = Math.max(player.ap, economyProfile(state).refreshAp);
  }
  placeEndlessFoes(state, way, false);
  placeEndlessFoes(state, boss, true);
}

function endlessClimbers(state: GameState): PlayerState[] {
  return state.players.filter((player) => player.controllerId !== "open" && !player.downed && player.hp > 0);
}

function climbEndless(state: GameState): void {
  const endless = state.endless;
  if (!endless) return;
  endless.floor += 1;
  endless.pending = false;
  endless.ready = [];
  endless.recovered = false;
  endless.studied = false;
  state.round += 1;
  buildEndlessFloor(state);
}

function studyEndless(state: GameState, player: PlayerState): void {
  const names = ["Foundations", "Arcane Archives", "Artificer's Collection", "Forbidden Wing", "Legendary Collection"].slice(0, state.settings.complexity);
  const pool = CARDS.filter((card) => card.kind === "action" && card.minComplexity <= state.settings.complexity && card.collection !== null && names.includes(card.collection) && (card.owner === null || card.owner === player.heroId));
  if (pool.length === 0) throw new RuleError("library", "No card in the open Library fits this floor.");
  const rolled = nextInt(state.rng.market, pool.length);
  state.rng.market = rolled.state;
  const def = pool[rolled.n];
  if (!def) throw new RuleError("library", "No card in the open Library fits this floor.");
  player.essence -= 2;
  player.discard.push(makeCard(state, player.id, def.id, "discard"));
  state.endless!.studied = true;
  say(state, "reward", `${player.name} studies ${def.name}. It enters the discard.`, { sourceId: def.id, targetId: player.id });
}

function resolveEndless(state: GameState, player: PlayerState, optionId: "continue" | "recover" | "study" | "finish"): void {
  const endless = state.endless;
  if (!endless?.pending) throw new RuleError("endless", "This floor is not waiting for a choice.");
  if (state.outcome) throw new RuleError("ended", "This run is already over.");
  ready(player, state);
  if (optionId === "recover") {
    if (endless.recovered) throw new RuleError("endless", "Recovery was already taken on this floor.");
    if (player.essence < 2) throw new RuleError("cost", "Recovery costs 2 Essence.");
    player.essence -= 2;
    healPlayer(state, player, 4, player.id);
    if (state.fading > 0) changeFading(state, -1, player.id);
    endless.recovered = true;
    say(state, "heal", `${player.name} spends 2 Essence to recover.`, { targetId: player.id });
    return;
  }
  if (optionId === "study") {
    if (endless.studied) throw new RuleError("endless", "Study was already taken on this floor.");
    if (player.essence < 2) throw new RuleError("cost", "Study costs 2 Essence.");
    studyEndless(state, player);
    return;
  }
  if (optionId === "finish") {
    endless.pending = false;
    state.outcome = { kind: "victory", reason: `The party finished on floor ${endless.floor}.` };
    state.phase = "result";
    say(state, "victory", `The party finishes on floor ${endless.floor}. A higher floor is kept in the Book of Memories.`, { amount: endless.floor });
    return;
  }
  if (endless.ready.includes(player.id)) throw new RuleError("endless", "You have already agreed to climb.");
  endless.ready.push(player.id);
  const needed = endlessClimbers(state);
  const waiting = needed.filter((entry) => !endless.ready.includes(entry.id));
  if (waiting.length > 0) {
    say(state, "endless", `${player.name} agrees to climb. Waiting for ${waiting.map((entry) => entry.name).join(", ")}.`, { targetId: player.id });
    return;
  }
  say(state, "endless", "The party agrees. The next floor begins.", { targetId: player.id });
  climbEndless(state);
}

function applyEndlessStart(state: GameState): void {
  state.restoreGoal = 0;
  for (const player of state.players) dealOpening(state, player);
  stockMarket(state);
  buildEndlessFloor(state);
  say(state, "begin", ENDLESS_RULE);
}

export function createGame(options: CreateOptions): GameState {
  const seed = options.seed || "flowers";
  const state: GameState = {
    schemaVersion: SCHEMA_VERSION, rulesVersion: RULES_VERSION, catalogVersion: CATALOG_VERSION, seed, settings: options.settings, economy: options.economy ?? "A", libraryVisitUsed: false,
    rng: { map: makeRng(`${seed}:map`), encounter: makeRng(`${seed}:encounter`), deck: makeRng(`${seed}:deck`), market: makeRng(`${seed}:market`), ai: makeRng(`${seed}:ai`), forecast: makeRng(`${seed}:forecast`) },
    round: 1, phase: "action", players: [], enemies: [], rooms: [], cards: {}, market: [], fading: 0, fadingCrossed: [], harmony: 0, harmonySupportUsed: false, fadingShield: false,
    harmonyRuleUsed: false, corruptionReserve: [], bossId: options.bossId ?? "hollow-king", libraryDiscovered: false, encountersCleared: 0,
    finalUnlocked: false, restoreGoal: RESTORE_GOALS[options.settings.durationRooms] ?? 1, outcome: null, pending: null, enemyQueue: [], log: [],
    nextEvent: 1, nextIid: 1, seq: 1, applied: {}, commandCount: 0, fixture: Boolean(options.fixture), tutorial: Boolean(options.tutorial),
    practice: Boolean(options.practice || options.training), paused: false, activeMs: 0,
    storyId: storyIdForSeed(seed), storySeen: [], storyRooms: [],
  };
  if (options.adventure) state.adventure = { ...options.adventure, seed: options.adventure.seed || seed };
  if (options.endless) state.endless = { floor: 1, pending: false, ready: [], recovered: false, studied: false };
  if (options.bossInfluence ?? (options.settings.difficulty >= 3 && !options.fixture && !options.chamber)) state.bossInfluence = true;
  if (options.training) state.training = options.training;
  state.players = options.seats.map((seat) => blankPlayer(seat, "room-0"));
  if (!options.bossId) {
    const pool = BOSSES.filter((boss) => boss.randomPool && options.settings.difficulty >= boss.minDifficulty && options.settings.complexity >= boss.minComplexity && options.settings.durationRooms >= boss.minDurationRooms);
    const source = pool.length > 0 ? pool : BOSSES.filter((boss) => boss.id === "hollow-king");
    const pick = nextInt(state.rng.map, source.length);
    state.rng.map = pick.state;
    state.bossId = source[pick.n]!.id;
  }
  const fixtureEnemies = options.fixture?.enemies ?? options.chamber?.enemies.map((enemy) => ({ defId: enemy.defId, hp: enemy.hp, boss: enemy.boss }));
  if (fixtureEnemies) {
    state.fixture = true;
    state.rooms.push({ id: "room-0", name: options.chamber ? "Training Chamber" : "Duel", kind: "combat", links: [], discovered: true, spawned: true, cleared: false, restored: false, lost: false, eligible: true, progress: 0, progressNeed: 0, rewardClaimed: true, family: "royal", threat: "standard", rewardHint: "", decision: null, recoveryDone: false });
    state.libraryDiscovered = !options.chamber;
    for (const enemy of fixtureEnemies) pushEnemy(state, enemy.defId, "room-0", Boolean(enemy.boss), enemy.hp);
    for (const player of state.players) dealOpening(state, player);
    if (options.chamber) applyChamber(state, options.chamber);
    return state;
  }
  if (state.endless) {
    applyEndlessStart(state);
    return state;
  }
  buildRooms(state);
  stockMarket(state);
  for (const player of state.players) dealOpening(state, player);
  say(state, "begin", "Round 1 begins in the Grand Hall.");
  applyAdventure(state);
  return state;
}

function roomOf(state: GameState, id: string) {
  const room = state.rooms.find((entry) => entry.id === id);
  if (!room) throw new RuleError("room", "That room is not in this castle.");
  return room;
}

function actorOf(state: GameState, seatId: string): PlayerState {
  const player = playerById(state, seatId);
  if (!player) throw new RuleError("seat", "That seat is not in this adventure.");
  return player;
}

function ready(player: PlayerState, state: GameState): void {
  if (player.downed) throw new RuleError("downed", `${player.name} is down.`);
  if (player.cannotActUntil > state.round) throw new RuleError("reviving", `${player.name} cannot act until next round.`);
  if (state.phase !== "action" && state.phase !== "library") throw new RuleError("phase", "That action waits for the action phase.");
  if (state.pending) throw new RuleError("pending", "Resolve the current choice first.");
  if (player.finished) throw new RuleError("finished", "This character has finished the current phase.");
}

function fightReady(player: PlayerState, state: GameState): void {
  ready(player, state);
  if (player.combatLocked) throw new RuleError("reviving", `${player.name} is catching their breath and cannot fight yet.`);
  if (livingEnemies(state, player.roomId).length === 0) throw new RuleError("peace", "There is no encounter in this room.");
}

function inLibrary(state: GameState, player: PlayerState): boolean {
  return roomOf(state, player.roomId).kind === "library";
}

/** The shelves are a place you stand, not a phase that End Turn can open. */
function shelvesOpen(state: GameState, player: PlayerState): boolean {
  return (state.phase === "action" || state.phase === "library") && inLibrary(state, player) && livingEnemies(state, player.roomId).length === 0;
}

function equippedGear(state: GameState, player: PlayerState): string[] {
  return player.equipped.filter((iid) => CARD_BY_ID.get(state.cards[iid]?.defId ?? "")?.kind === "equipment");
}

function emptyBag(player: PlayerState, foe?: EnemyState): Bag {
  return { self: player, foe, foes: foe ? [foe] : [], categories: new Set(), damage: 0, growth: 0, radiance: false, consumed: false, converted: 0, skipFading: false, enchant: 0, reaction: false, spendPetal: false };
}

function combatContinues(state: GameState): boolean {
  return state.players.some((player) => livingEnemies(state, player.roomId).length > 0);
}

function economyProfile(state: GameState) {
  return economyOf(state.economy as EconomyId);
}

function moveZone(state: GameState, player: PlayerState, iid: string, zone: CardInstance["zone"]): void {
  const card = state.cards[iid];
  if (!card) throw new RuleError("card", "That card is not in the adventure.");
  for (const key of ["hand", "deck", "discard", "equipped", "exhausted", "retired"] as const) {
    player[key] = player[key].filter((entry) => entry !== iid);
  }
  card.zone = zone;
  if (zone === "hand") player.hand.push(iid);
  if (zone === "deck") player.deck.push(iid);
  if (zone === "discard") player.discard.push(iid);
  if (zone === "equipped") player.equipped.push(iid);
  if (zone === "exhausted") player.exhausted.push(iid);
  if (zone === "retired") player.retired.push(iid);
}

function drawTo(state: GameState, player: PlayerState, count: number, overflow: "stop" | "discard" = "discard"): void {
  for (let index = 0; index < count; index += 1) {
    const full = player.hand.length >= HAND_LIMIT;
    if (full && overflow === "stop") {
      say(state, "draw", `${player.name}'s hand is full (${HAND_LIMIT}). The rest stays in the deck.`, { targetId: player.id });
      return;
    }
    if (player.deck.length === 0) {
      const pile = player.discard.filter((iid) => state.cards[iid]?.zone === "discard");
      if (pile.length === 0) return;
      const shuffled = shuffle(state.rng.deck, pile);
      state.rng.deck = shuffled.state;
      player.discard = [];
      player.deck = shuffled.items;
      for (const iid of player.deck) {
        const card = state.cards[iid];
        if (card) card.zone = "deck";
      }
      say(state, "shuffle", `${player.name} shuffles the discard into the deck.`, { targetId: player.id });
    }
    const iid = player.deck.shift();
    if (!iid) return;
    const card = state.cards[iid];
    if (!card) continue;
    const def = CARD_BY_ID.get(card.defId);
    if (full) {
      card.zone = "discard";
      player.discard.push(iid);
      say(state, "draw", `${player.name}'s hand is full. ${def?.name ?? card.defId} goes to the discard.`, { targetId: player.id, sourceId: card.defId });
    } else {
      card.zone = "hand";
      player.hand.push(iid);
      say(state, "draw", `${player.name} draws ${def?.name ?? card.defId}.`, { targetId: player.id, sourceId: card.defId });
    }
    if (def?.kind === "corruption") applyCorruption(state, player, def);
  }
}

function needsEnemy(def: CardDef): boolean {
  return spellTargets(def).enemy;
}

function manaCost(player: PlayerState, def: CardDef): number {
  return def.mana + (player.arcaneTax && def.kind !== "corruption" ? 1 : 0);
}

function canPay(player: PlayerState, def: CardDef): boolean {
  return player.ap >= def.ap && player.mana >= manaCost(player, def) && player.essence >= def.essence;
}

function pay(state: GameState, player: PlayerState, def: CardDef): void {
  if (!canPay(player, def)) throw new RuleError("cost", `${def.name} costs more than ${player.name} has.`);
  player.ap -= def.ap;
  const mana = manaCost(player, def);
  if (player.arcaneTax && def.mana >= 0 && def.kind !== "equipment") player.arcaneTax = false;
  player.mana -= mana;
  player.essence -= def.essence;
  say(state, "pay", `${player.name} pays ${def.ap} AP, ${mana} Mana, ${def.essence} Essence for ${def.name}.`, { sourceId: def.id, targetId: player.id });
}

function takeMarks(enemy: EnemyState, kind: MarkKind | "any", upTo: number): number {
  if (kind === "any") {
    let left = upTo;
    let used = 0;
    for (const name of ["growth", "radiance", "resonance"] as const) {
      const bite = Math.min(left, enemy.marks[name]);
      enemy.marks[name] -= bite;
      left -= bite;
      used += bite;
    }
    return used;
  }
  const used = Math.min(upTo, enemy.marks[kind]);
  enemy.marks[kind] -= used;
  return used;
}

function runSteps(state: GameState, player: PlayerState, steps: Step[], bag: Bag): void {
  for (const step of steps) {
    if (step.op === "damage") {
      const bonus = bag.enchant;
      bag.enchant = 0;
      const foes = step.to === "all-enemies-here" ? livingEnemies(state, player.roomId) : bag.foe ? [bag.foe] : [];
      for (const foe of foes) {
        const result = hurtEnemy(state, foe, step.n + bonus, player.id, step.pierce);
        bag.damage += result.hp;
        bag.categories.add("Damage");
      }
    } else if (step.op === "heal") {
      const target = step.to === "ally" ? bag.ally ?? player : player;
      const healed = healPlayer(state, target, step.n, player.id);
      if (healed > 0 && player.heroId === "mira") noteSignature(state, player);
      bag.categories.add("Heal");
    } else if (step.op === "ward") {
      const target = step.to === "ally" ? bag.ally ?? player : player;
      const amount = step.n === 0 && player.heroId === "white-prince" ? Math.min(COUNTER_CAP, player.momentum) : step.n;
      const gained = addWardPlayer(state, target, amount);
      if (gained > 0) {
        bag.wardTo = target.id;
        bag.categories.add("Ward");
        if (step.n === 0 && player.heroId === "white-prince" && player.momentum > 0) noteSignature(state, player);
        say(state, "ward", `${target.name} gains ${gained} Ward.`, { targetId: target.id, sourceId: player.id, amount: gained });
        if (step.to === "ally" && target.id !== player.id && !state.harmonySupportUsed) {
          state.harmonySupportUsed = true;
          state.harmony = Math.min(HARMONY_CAP, state.harmony + 1);
          say(state, "harmony", `${player.name} supports ${target.name}. The party gains 1 Harmony.`, { amount: 1, targetId: target.id, sourceId: player.id });
        }
      } else say(state, "ward", `${target.name} gains no Ward.`, { targetId: target.id, amount: 0 });
    } else if (step.op === "gain") {
      if (step.res === "mana") player.mana = Math.min(MANA_CAP, player.mana + step.n);
      if (step.res === "ap") player.ap = Math.min(AP_CAP, player.ap + step.n);
      if (step.res === "essence") gainEssence(player, step.n);
      if (step.res === "momentum") player.momentum = Math.min(COUNTER_CAP, player.momentum + step.n);
      if (step.res === "petal") player.petal = Math.min(COUNTER_CAP, player.petal + step.n);
      if (step.res === "fate") player.fate = Math.min(COUNTER_CAP, player.fate + step.n);
      if (step.res === "harmony") state.harmony = Math.min(HARMONY_CAP, state.harmony + step.n);
    } else if (step.op === "harmony") state.harmony = Math.min(HARMONY_CAP, state.harmony + step.n);
    else if (step.op === "mark" && bag.foe && !bag.foe.defeated) {
      const before = bag.foe.marks[step.kind];
      bag.foe.marks[step.kind] = Math.min(MARK_CAP, before + step.n);
      const gained = bag.foe.marks[step.kind] - before;
      if (step.kind === "growth") bag.growth += gained;
      if (step.kind === "radiance" && gained > 0) bag.radiance = true;
      bag.categories.add("Mark");
      say(state, "mark", `${bag.foe.name} receives ${gained} ${step.kind}.`, { targetId: bag.foe.id, amount: gained });
    } else if (step.op === "consume" && bag.foe) {

      const used = takeMarks(bag.foe, step.kind, step.upTo);
      if (used > 0) {
        bag.consumed = true;
        bag.consumer = player;
        if (step.kind === "radiance") bag.radiance = true;
        if (step.bonusDamage) {
          const result = hurtEnemy(state, bag.foe, step.bonusDamage * used, player.id);
          bag.damage += result.hp;
          bag.categories.add("Damage");
        }
        bag.categories.add("Mark");
        say(state, "consume", `${player.name} consumes ${used} ${step.kind}.`, { amount: used, targetId: bag.foe.id });
      } else if (step.fallbackDamage != null) {
        bag.skipFading = true;
        if (step.fallbackDamage > 0) {
          const result = hurtEnemy(state, bag.foe, step.fallbackDamage, player.id);
          bag.damage += result.hp;
          bag.categories.add("Damage");
        } else addWardPlayer(state, player, 1);
        say(state, "fallback", `${player.name}'s mark effect uses its no-mark fallback.`, { targetId: bag.foe.id });
      }
    } else if (step.op === "convert" && bag.foe) {
      const used = Math.min(step.upTo, bag.foe.marks[step.from]);
      bag.foe.marks[step.from] -= used;
      const before = bag.foe.marks[step.to];
      bag.foe.marks[step.to] = Math.min(MARK_CAP, before + used);
      const accepted = bag.foe.marks[step.to] - before;
      if (accepted < used) bag.foe.marks[step.from] += used - accepted;
      if (step.to === "resonance") bag.converted += accepted;
      if (accepted > 0) storeLensCharge(state, player);
      bag.categories.add("Mark");
      say(state, "convert", `${accepted} ${step.from} becomes ${step.to}.`, { amount: accepted, targetId: bag.foe.id });
    } else if (step.op === "draw") drawTo(state, player, step.n);
    else if (step.op === "fading") {
      if (bag.skipFading && step.n < 0) {
        bag.skipFading = false;
        say(state, "fading", "Fading does not change.", { targetId: player.id });
      } else changeFading(state, step.n, player.id);
    } else if (step.op === "spend-harmony") {
      if (state.harmony < step.n) throw new RuleError("harmony", "The party does not have that much Harmony.");
      state.harmony -= step.n;
      say(state, "harmony", `${player.name} spends ${step.n} party Harmony.`, { amount: step.n, targetId: player.id });
      runSteps(state, player, step.then, bag);
      creditHarmonySpend(state, player, step.n);
    } else if (step.op === "echo") {
      const record = player.recorded;
      if (record === "Damage" && bag.foe) {
        const result = hurtEnemy(state, bag.foe, 3, player.id);
        bag.damage += result.hp;
      } else if (record === "Ward") addWardPlayer(state, player, 3);
      else if (record === "Heal") healPlayer(state, player, 3, player.id);
      else if (record === "Mark" && bag.foe) {
        bag.foe.marks.growth = Math.min(MARK_CAP, bag.foe.marks.growth + 1);
        bag.growth += 1;
      } else if (bag.foe) {
        const result = hurtEnemy(state, bag.foe, 2, player.id);
        bag.damage += result.hp;
        say(state, "fallback", "No category is recorded, so the echo deals 2.", { targetId: player.id });
      }
    } else if (step.op === "if-ward") {
      const who = step.who === "ally" ? bag.ally ?? player : player;
      runSteps(state, player, who.ward > 0 ? step.then : step.else ?? [], bag);
    } else if (step.op === "if-fate") {
      if (player.fate > 0) {
        player.fate -= 1;
        runSteps(state, player, step.then, bag);
      } else runSteps(state, player, step.else ?? [], bag);
    } else if (step.op === "exhaust") {
      /* zone change after resolution */
    }
  }
}

const SIGNATURE_NEED = 3;

function noteSignature(state: GameState, player: PlayerState): void {
  if (state.resolvingSignature || state.resolvingFusion) return;
  if (!state.adventure?.advancedMagic) return;
  if (player.signature?.used || player.signature?.ready) return;
  const signature = player.signature ?? { progress: 0, ready: false, used: false, consent: [] };
  signature.progress += 1;
  if (signature.progress >= SIGNATURE_NEED) {
    signature.ready = true;
    say(state, "signature", `${player.name}'s signature is ready.`, { targetId: player.id });
  }
  player.signature = signature;
}

function resolveSignature(state: GameState, player: PlayerState): void {
  if (!state.adventure?.advancedMagic) throw new RuleError("signature", "Signatures stay hidden until Advanced Magic is on.");
  const own = player.signature?.ready && !player.signature.used ? player : undefined;
  const caster = own ?? state.players.find((entry) => entry.signature?.ready && !entry.signature.used);
  if (!caster?.signature) throw new RuleError("signature", "No signature is ready.");
  if (!caster.signature.consent.includes(player.id)) caster.signature.consent.push(player.id);
  const needed = state.players.filter((entry) => entry.controllerId !== "open" && !entry.downed);
  const waiting = needed.filter((entry) => !caster.signature!.consent.includes(entry.id));
  if (waiting.length > 0) {
    say(state, "signature", `${player.name} agrees. ${waiting.map((entry) => entry.name).join(" and ")} still must agree.`, { targetId: caster.id });
    return;
  }
  caster.signature.used = true;
  caster.signature.ready = false;
  castSignature(state, caster);
}

function castSignature(state: GameState, player: PlayerState): void {
  if (player.essence < 1) throw new RuleError("cost", "A signature costs 1 Essence.");
  player.essence -= 1;
  state.resolvingSignature = true;
  try {
    const foe = livingEnemies(state, player.roomId)[0];
    if (player.heroId === "orin") {
      let gained = 0;
      if (foe) {
        hurtEnemy(state, foe, 4, player.id);
        const before = foe.marks.growth;
        foe.marks.growth = Math.min(MARK_CAP, before + 2);
        gained = foe.marks.growth - before;
      }
      say(state, "signature", `${player.name} blooms for 4 and applies ${gained} Growth.`, { targetId: foe?.id, amount: 4 });
    } else if (player.heroId === "rowan") {
      let moved = 0;
      if (foe) {
        for (const kind of Object.keys(foe.marks) as (keyof typeof foe.marks)[]) {
          if (kind === "resonance" || moved >= 3) continue;
          const take = Math.min(3 - moved, foe.marks[kind]);
          foe.marks[kind] -= take;
          moved += take;
        }
        foe.marks.resonance = Math.min(MARK_CAP, foe.marks.resonance + moved);
      }
      if (moved === 0 && foe) hurtEnemy(state, foe, 3, player.id);
      say(state, "signature", moved > 0 ? `${player.name} refracts ${moved} marks into Resonance.` : `${player.name} refracts and deals 3.`, { targetId: foe?.id, amount: moved || 3 });
    } else if (player.heroId === "mira") {
      const here = livingPlayers(state).filter((entry) => entry.roomId === player.roomId);
      const target = [...here].sort((a, b) => a.hp - b.hp)[0] ?? player;
      const healed = healPlayer(state, target, 5, player.id);
      addWardPlayer(state, target, 3);
      say(state, "signature", `${player.name} keeps the light. ${target.name} heals ${healed} and gains 3 Ward.`, { targetId: target.id, amount: healed });
    } else if (player.heroId === "tilly") {
      const gained = addWardPlayer(state, player, 3);
      state.harmony = Math.min(HARMONY_CAP, state.harmony + 2);
      say(state, "signature", `${player.name}'s familiar grants ${gained} Ward and 2 Harmony.`, { targetId: player.id, amount: gained });
    } else if (player.heroId === "white-prince") {
      const spent = Math.min(3, player.momentum);
      player.momentum -= spent;
      if (foe) hurtEnemy(state, foe, 3 + spent, player.id);
      say(state, "signature", `${player.name} spends ${spent} Momentum and deals ${3 + spent}.`, { targetId: foe?.id, amount: 3 + spent });
    } else if (player.heroId === "arthur") {
      const recorded = player.recorded;
      player.recorded = null;
      if (recorded === "Damage" && foe) hurtEnemy(state, foe, 4, player.id);
      else if (recorded === "Ward") addWardPlayer(state, player, 4);
      else if (recorded === "Heal") healPlayer(state, player, 4, player.id);
      else if (recorded === "Mark" && foe) foe.marks.growth = Math.min(MARK_CAP, foe.marks.growth + 3);
      else if (foe) hurtEnemy(state, foe, 3, player.id);
      say(state, "signature", recorded ? `${player.name} copies ${recorded} for 4 and clears the record.` : `${player.name} has no record, so the copy deals 3.`, { targetId: player.id });
    } else {
      player.fate = Math.min(COUNTER_CAP, player.fate + 1);
      if (foe) hurtEnemy(state, foe, 3, player.id);
      say(state, "signature", `${player.name} reads ahead, deals 3, and gains 1 Fate.`, { targetId: foe?.id, amount: 3 });
    }
  } finally {
    state.resolvingSignature = false;
  }
}

function fusionMembers(state: GameState, heroes: [string, string]): PlayerState[] | null {
  const members = heroes.map((heroId) => state.players.find((entry) => entry.heroId === heroId && entry.controllerId !== "open" && !entry.downed));
  if (members.some((entry) => !entry)) return null;
  return members as PlayerState[];
}

function fusionIsReady(state: GameState, id: string): boolean {
  if (!state.adventure?.advancedMagic) return false;
  if (state.fusionsUsed?.includes(id)) return false;
  const fusion = fusionById(id);
  if (!fusion) return false;
  const members = fusionMembers(state, fusion.heroes);
  if (!members) return false;
  return members.every((entry) => (entry.signature?.progress ?? 0) >= 1);
}

function resolveFusion(state: GameState, player: PlayerState, optionId: string): void {
  if (!state.adventure?.advancedMagic) throw new RuleError("fusion", "Fusions stay hidden until Advanced Magic is on.");
  const fusion = fusionById(optionId);
  if (!fusion || !FUSIONS.some((entry) => entry.id === optionId)) throw new RuleError("fusion", "No fusion is named that.");
  if (!fusionIsReady(state, optionId)) throw new RuleError("fusion", "That fusion is not ready.");
  const consent = state.fusionConsent ?? {};
  const agreed = consent[optionId] ?? [];
  if (!agreed.includes(player.id)) agreed.push(player.id);
  consent[optionId] = agreed;
  state.fusionConsent = consent;
  const members = fusionMembers(state, fusion.heroes);
  if (!members || !members.some((entry) => entry.id === player.id)) throw new RuleError("fusion", "Only the two heroes in this fusion can agree.");
  const waiting = members.filter((entry) => !agreed.includes(entry.id));
  if (waiting.length > 0) {
    say(state, "fusion", `${player.name} agrees to ${fusion.name}. ${waiting.map((entry) => entry.name).join(" and ")} still must agree.`, { targetId: player.id });
    return;
  }
  if (members.some((entry) => entry.essence < 1)) throw new RuleError("cost", "Each of these two heroes must pay 1 Essence.");
  state.fusionsUsed = [...(state.fusionsUsed ?? []), optionId];
  castFusion(state, player, fusion);
}

function castFusion(state: GameState, player: PlayerState, fusion: { id: string; heroes: [string, string]; name: string; text: string; damage: number; ward: number; heal: number; harmony: number; essence: number; mana: number; fading: number; growth: number }): void {
  state.resolvingFusion = true;
  try {
    const members = fusionMembers(state, fusion.heroes) ?? [];
    for (const member of members) member.essence -= 1;
    const foe = livingEnemies(state, player.roomId)[0];
    if (fusion.damage > 0 && foe) hurtEnemy(state, foe, fusion.damage, player.id);
    if (fusion.growth > 0 && foe) foe.marks.growth = Math.min(MARK_CAP, foe.marks.growth + fusion.growth);
    if (fusion.ward > 0) for (const member of members) addWardPlayer(state, member, fusion.ward);
    if (fusion.heal > 0) {
      const target = [...members].sort((a, b) => a.hp - b.hp)[0] ?? player;
      healPlayer(state, target, fusion.heal, player.id);
    }
    if (fusion.harmony > 0) state.harmony = Math.min(HARMONY_CAP, state.harmony + fusion.harmony);
    if (fusion.essence > 0) for (const member of members) gainEssence(member, fusion.essence);
    if (fusion.mana > 0) for (const member of members) member.mana = Math.min(MANA_CAP, member.mana + fusion.mana);
    if (fusion.fading < 0 && state.fading > 0) changeFading(state, fusion.fading, player.id);
    say(state, "fusion", `${fusion.name}. ${fusion.text}`, { targetId: foe?.id, amount: fusion.damage });
  } finally {
    state.resolvingFusion = false;
  }
}

function afterCard(state: GameState, player: PlayerState, bag: Bag, reaction: boolean): void {
  if (player.passiveSilenced) return;
  if (!reaction && player.heroId === "white-prince" && bag.damage > 0 && !player.passiveUsed.prince) {
    player.momentum = Math.min(COUNTER_CAP, player.momentum + 1);
    if (player.momentum === 3 && !state.fixture && player.ward === 0) {
      addWardPlayer(state, player, 1);
      say(state, "ward", "At full Momentum the White Prince gains 1 Ward.", { amount: 1, targetId: player.id });
    }
    player.passiveUsed.prince = true;
    say(state, "passive", `${player.name} gains 1 Momentum.`, { targetId: player.id, amount: 1 });
  }
  if (player.heroId === "orin" && bag.growth > 0 && !player.passiveUsed.orin) {
    player.petal = Math.min(COUNTER_CAP, player.petal + 1);
    player.passiveUsed.orin = true;
    say(state, "passive", `${player.name} gains 1 Petal.`, { targetId: player.id, amount: 1 });
  }
  if (player.heroId === "rowan" && bag.converted > 0 && !player.passiveUsed.rowan && player.mana < MANA_CAP) {
    player.mana += 1;
    player.passiveUsed.rowan = true;
    say(state, "passive", `${player.name} gains 1 Mana from Resonance.`, { targetId: player.id, amount: 1 });
  }
  if (player.heroId === "mira" && bag.wardTo && !player.passiveUsed.mira) {
    const target = playerById(state, bag.wardTo);
    if (target) healPlayer(state, target, 1, player.id);
    player.passiveUsed.mira = true;
    say(state, "passive", `${player.name} heals the warded ally for 1.`, { targetId: bag.wardTo, amount: 1 });
  }
  if (player.heroId === "orin" && bag.growth > 0) noteSignature(state, player);
  if (player.heroId === "rowan" && bag.converted > 0) {
    if (!state.fixture) {
      const guard = addWardPlayer(state, player, Math.min(2, bag.converted));
      if (guard) say(state, "ward", `Rowan shapes Resonance into ${guard} Ward.`, { targetId: player.id, amount: guard });
    }
    noteSignature(state, player);
  }
  if (player.heroId === "tilly" && bag.radiance) noteSignature(state, player);
  if (player.heroId === "tilly" && bag.radiance && !player.passiveUsed.tilly) {
    const target = bag.ally ?? player;
    const gained = addWardPlayer(state, target, 1);
    player.passiveUsed.tilly = true;
    say(state, "passive", `The familiar grants ${target.name} ${gained} Ward.`, { targetId: target.id, amount: gained });
  }
  if (!reaction && bag.categories.size > 0 && !state.pending) {
    const arthur = state.players.find((entry) => entry.heroId === "arthur" && !entry.recordUsed && !entry.passiveSilenced && !entry.downed);
    const solo = state.players.length === 1;
    if (arthur && (solo || arthur.id !== player.id)) {
      const order: Category[] = ["Damage", "Ward", "Heal", "Mark"];
      const found = order.filter((entry) => bag.categories.has(entry));
      const same = Boolean(arthur.recorded && found.length === 1 && found[0] === arthur.recorded);
      if (found.length === 0) {
        /* The card had no recordable category. */
      } else if ((!arthur.recorded && found.length === 1) || same) {
        arthur.recorded = found[0] ?? arthur.recorded;
        arthur.recordUsed = true;
        if (arthur.recorded) {
          say(state, "passive", `Arthur records ${arthur.recorded}.`, { targetId: arthur.id });
          noteSignature(state, arthur);
        }
      } else {
        const options = [
          ...(arthur.recorded ? [{ id: `keep:${arthur.recorded}`, label: `Keep ${arthur.recorded}` }] : []),
          ...found.filter((entry) => entry !== arthur.recorded).map((entry) => ({ id: `record:${entry}`, label: `Record ${entry}` })),
        ];
        state.pending = {
          kind: "option",
          prompt: `Arthur, this card was ${found.join(" and ")}. ${arthur.recorded ? `Keep ${arthur.recorded}, or record something else?` : "Which category do you record?"}`,
          seatId: arthur.id,
          options,
          context: { type: "record" },
        };
      }
    }
  }
  if ((bag.growth > 0 || bag.radiance || bag.consumed || bag.converted > 0) && !state.harmonyRuleUsed) {
    state.harmony = Math.min(HARMONY_CAP, state.harmony + 1);
    state.harmonyRuleUsed = true;
    say(state, "harmony", "The party gains 1 Harmony.", { amount: 1 });
  }
  if (bag.consumed) {
    const wreath = player.equipped.map((iid) => state.cards[iid]).find((card) => card?.defId === "ARTI-14" && !card.usedThisRound);
    if (wreath) {
      wreath.usedThisRound = true;
      const gained = addWardPlayer(state, player, 2);
      say(state, "equip", `${player.name}'s Living Wreath grants ${gained} Ward.`, { amount: gained, targetId: player.id });
    }
  }
  if (bag.damage > 0 && !reaction) {
    const grimoire = player.equipped.map((iid) => state.cards[iid]).find((card) => card?.defId === "ARTI-17" && !card.echo);
    if (grimoire) {
      grimoire.echo = true;
      say(state, "equip", "Echoing Grimoire remembers that spell.", { targetId: player.id });
    }
  }
  if (bag.consumed && bag.consumer && bag.spendPetal) {
    const orin = state.players.find((entry) => entry.heroId === "orin" && entry.petal > 0 && !entry.petalHealUsed && !entry.downed);
    if (orin) {
      orin.petal -= 1;
      orin.petalHealUsed = true;
      healPlayer(state, bag.consumer, 1, orin.id);
      say(state, "passive", `${orin.name} spends 1 Petal to heal ${bag.consumer.name} 1.`, { targetId: bag.consumer.id, amount: 1 });
    }
  }
  noteMagic(state, "play");
}

function storeLensCharge(state: GameState, player: PlayerState): void {
  for (const iid of player.equipped) {
    const item = state.cards[iid];
    if (item?.defId !== "ARTI-13") continue;
    item.charges = Math.min(3, (item.charges ?? 0) + 1);
    say(state, "equip", `Prismatic Lens stores a charge (${item.charges}).`, { amount: item.charges, targetId: player.id });
  }
}

function playCard(state: GameState, player: PlayerState, command: Extract<Command, { type: "play" }>): void {
  const inst = state.cards[command.cardIid];
  if (!inst || inst.ownerId !== player.id) throw new RuleError("card", "That card is not yours.");
  const def = CARD_BY_ID.get(inst.defId);
  if (!def || def.kind === "corruption") throw new RuleError("card", "That card cannot be played.");
  if (def.timing === "reaction") throw new RuleError("timing", "That card is a reaction.");
  const gear = def.kind === "equipment" || def.kind === "enchant";
  if (gear) {
    ready(player, state);
    const fromHand = inst.zone === "hand";
    const fromLibrary = inst.zone === "discard" && shelvesOpen(state, player);
    if (!fromHand && !fromLibrary) throw new RuleError("card", "Equip a card from your hand, or from your discard while you stand in the Library.");
  } else {
    fightReady(player, state);
    if (state.phase !== "action") throw new RuleError("phase", "Cards are played in the action phase.");
    if (inst.zone !== "hand") throw new RuleError("card", "That card is not in your hand.");
  }
  if (def.kind === "equipment") {
    const worn = equippedGear(state, player);
    if (worn.some((iid) => state.cards[iid]?.defId === def.id)) throw new RuleError("card", "You already wear that item.");
    if (worn.length >= 2) {
      if (!command.choiceId || !worn.includes(command.choiceId)) throw new RuleError("card", "Choose which equipped item to replace.");
      moveZone(state, player, command.choiceId, "discard");
    }
    pay(state, player, def);
    if (typeof def.charges === "number") inst.charges = def.charges;
    inst.usedThisRound = true;
    moveZone(state, player, inst.iid, "equipped");
    say(state, "equip", `${player.name} equips ${def.name}.`, { sourceId: def.id, targetId: player.id });
    return;
  }
  if (def.kind === "enchant") {
    const hostId = command.choiceId;
    const host = hostId ? state.cards[hostId] : undefined;
    if (!host || host.ownerId !== player.id || !["hand", "deck", "discard"].includes(host.zone) || CARD_BY_ID.get(host.defId)?.kind !== "action") throw new RuleError("target", "Choose one of your action cards to enchant.");
    const attached = Object.values(state.cards).filter((entry) => entry.ownerId === player.id && entry.zone === "attached");
    if (attached.length >= 2) throw new RuleError("cap", "You already have two enchantments.");
    if (attached.some((entry) => entry.attachedTo === host.iid)) throw new RuleError("cap", "That card already has an enchantment.");
    pay(state, player, def);
    inst.zone = "attached";
    inst.attachedTo = host.iid;
    player.hand = player.hand.filter((iid) => iid !== inst.iid);
    player.discard = player.discard.filter((iid) => iid !== inst.iid);
    say(state, "attach", `${def.name} attaches to ${CARD_BY_ID.get(host.defId)?.name ?? "a card"}.`, { sourceId: def.id });
    return;
  }
  const foe = command.enemyId ? state.enemies.find((entry) => entry.id === command.enemyId && !entry.defeated && entry.roomId === player.roomId) : livingEnemies(state, player.roomId)[0];
  if (needsEnemy(def) && !foe) throw new RuleError("target", "There is no legal enemy in the room.");
  const ally = command.allyId ? playerById(state, command.allyId) : state.players.length === 1 ? player : state.players.find((entry) => entry.id !== player.id && !entry.downed && entry.roomId === player.roomId);
  if (spellTargets(def).ally && (!ally || ally.downed || ally.roomId !== player.roomId)) throw new RuleError("target", "Choose a standing ally in this room.");
  if (def.id === "OLD-17") {
    const intentionEnemy = livingEnemies(state, player.roomId).find((entry) => entry.intention && !entry.intention.global && entry.intention.targetIds.length === 1 && entry.intention.actionId.startsWith("A"));
    if (!intentionEnemy || !ally || ally.downed || ally.roomId !== player.roomId) throw new RuleError("target", "There is no pending intention to redirect onto an ally here.");
    pay(state, player, def);
    state.pending = { kind: "consent", prompt: `${ally.name}, accept the redirected intention?`, seatIds: [ally.id], answers: {}, context: { type: "redirect", enemyId: intentionEnemy.id, allyId: ally.id, cardIid: inst.iid, refund: { ap: def.ap, mana: def.mana, essence: def.essence } } };
    return;
  }
  if (def.id === "MIR-23" && state.harmony < 1) throw new RuleError("harmony", "Shared Bell spends party Harmony.");
  pay(state, player, def);
  moveZone(state, player, inst.iid, "resolving");
  const enchant = Object.values(state.cards).find((entry) => entry.attachedTo === inst.iid && entry.zone === "attached");
  const enchantBonus = enchant ? CARD_BY_ID.get(enchant.defId)?.enchantBonus ?? 1 : 0;
  const bag: Bag = { self: player, ally, foe, foes: foe ? [foe] : [], categories: new Set(), damage: 0, growth: 0, radiance: false, consumed: false, converted: 0, skipFading: false, enchant: enchantBonus, reaction: false, spendPetal: Boolean(command.spendPetal) };
  if (def.id === "FOR-13" || def.id === "FOR-14" || def.id === "FOR-15") resolveForbidden(state, player, def, bag);
  else if (def.id === "WPR-05") {
    const gained = addWardPlayer(state, player, Math.min(COUNTER_CAP, player.momentum));
    if (gained > 0 && player.momentum > 0) noteSignature(state, player);
    say(state, "ward", `${player.name} gains ${gained} Ward from Momentum.`, { amount: gained, targetId: player.id });
  } else runSteps(state, player, def.steps, bag);
  afterCard(state, player, bag, false);
  if (!livingEnemies(state, player.roomId).length) state.harmony = 0;
  moveZone(state, player, inst.iid, def.exhaust && livingEnemies(state, player.roomId).length ? "exhausted" : "discard");
}

function resolveForbidden(state: GameState, player: PlayerState, def: CardDef, bag: Bag): void {
  const foe = bag.foe;
  if (!foe) throw new RuleError("target", "Choose an enemy.");
  const used = takeMarks(foe, "any", 1);
  if (used === 0) {
    if (def.id === "FOR-13") hurtEnemy(state, foe, 3, player.id);
    if (def.id === "FOR-14") addWardPlayer(state, player, 1);
    if (def.id === "FOR-15") hurtEnemy(state, foe, 2, player.id);
    say(state, "fallback", `${def.name} uses its no-mark fallback.`, { sourceId: def.id });
    return;
  }
  bag.consumed = true;
  bag.consumer = player;
  changeFading(state, -1, player.id);
  if (def.id === "FOR-14") drawTo(state, player, 1);
  if (def.id === "FOR-15") healPlayer(state, player, 2, player.id);
}

function beginFight(state: GameState, roomId: string): void {
  const refresh = economyProfile(state).refreshAp;
  for (const player of state.players.filter((entry) => entry.roomId === roomId && !entry.downed)) {
    player.ap = Math.max(player.ap, refresh);
    player.rescued = [];
    player.combatLocked = false;
    player.inspectUsed = false;
    player.delayUsed = false;
    player.passiveUsed = { mira: false, tilly: false, rowan: false, orin: false, prince: false, arthur: false, stranger: false };
    player.recordUsed = false;
    player.petalHealUsed = false;
    player.discardedThisRound = false;
  }
}

function spawnRoom(state: GameState, roomId: string): void {
  const room = roomOf(state, roomId);
  if (state.endless && (room.id === "floor-way" || room.id === "floor-boss")) {
    placeEndlessFoes(state, room, room.id === "floor-boss");
    return;
  }
  if (room.spawned) return;
  room.spawned = true;
  if (room.kind === "library") {
    state.libraryDiscovered = true;
    room.discovered = true;
    return;
  }
  if (room.kind !== "combat" && room.kind !== "minor" && room.kind !== "elite" && room.kind !== "final") return;
  if (room.kind === "final") {
    const boss = pushEnemy(state, state.bossId, room.id, true);
    syncBossPhase(state, boss);
    const def = BOSSES.find((entry) => entry.id === state.bossId);
    for (const supportId of def?.supportIds ?? []) {
      const support = pushEnemy(state, supportId, room.id, false);
      support.support = true;
    }
  } else if (state.tutorial && state.encountersCleared === 0 && state.enemies.length === 0) {
    pushEnemy(state, "N01", room.id, false, 8);
  } else if (hasMod(state, "boss-rush") && state.encountersCleared === 0) {
    const echo = pushEnemy(state, state.bossId, room.id, false);
    echo.name = `${echo.name} echo`;
    echo.hp = Math.max(8, Math.round(echo.hp / 2));
    echo.maxHp = echo.hp;
  } else {
    const family = room.family;
    const party = Math.max(1, state.players.length);
    const minor = room.threat === "minor";
    const elite = room.threat === "elite";
    const depth = room.position?.y ?? 0;
    const budget = Math.min(3, Math.floor(depth / 5)) + (elite ? 14 : minor ? 5 : 9) + (state.settings.difficulty - 1) * 2 + (party - 1) * (minor ? 3 : 5);
    const cap = Math.min(5, (minor ? 1 : 2) + Math.floor((party - 1) / 2) + (elite ? 1 : 0));
    let pool = ENEMIES.filter((entry) => entry.family === family);
    if (minor) {
      const small = pool.filter((entry) => entry.minor || entry.budget <= 4);
      if (small.length > 0) pool = small;
    }
    if (pool.length === 0) pool = ENEMIES.filter((entry) => entry.minor);
    let spent = 0;
    if (elite && pool[0]) {
      const leader = [...pool].sort((a, b) => b.budget - a.budget)[0]!;
      pushEnemy(state, leader.id, room.id, false);
      spent += leader.budget;
    }
    let guard = 0;
    const supportTags = new Set(["heal", "protect", "summon", "resourceDrain"]);
    while (spent < budget && livingEnemies(state, room.id).length < cap && guard < 8) {
      guard += 1;
      let affordable = pool.filter((entry) => entry.budget <= Math.max(2, budget - spent));
      if (livingEnemies(state, room.id).length >= 1 && party >= 2) {
        const support = affordable.filter((entry) => entry.personality.some((tag) => supportTags.has(tag)));
        if (support.length > 0 && livingEnemies(state, room.id).length === 1) affordable = support;
      }
      if (affordable.length === 0) break;
      const rolled = nextInt(state.rng.encounter, affordable.length);
      state.rng.encounter = rolled.state;
      const def = affordable[rolled.n]!;
      pushEnemy(state, def.id, room.id, false);
      spent += def.budget;
    }
    if (livingEnemies(state, room.id).length === 0 && pool[0]) pushEnemy(state, pool[0].id, room.id, false);
  }
  beginFight(state, room.id);
  for (const enemy of livingEnemies(state, room.id)) planEnemy(state, enemy, "ai");
  say(state, "spawn", `${room.name} reveals ${livingEnemies(state, room.id).map((entry) => entry.name).join(", ")}.`, { sourceId: room.id });
  if (room.kind === "final") {
    const boss = state.enemies.find((enemy) => enemy.boss && enemy.roomId === room.id && !enemy.defeated);
    if (boss) applyBossInfluence(state, boss);
  }
}

function refreshLocks(state: GameState): void {
  const restored = state.rooms.filter((room) => room.eligible && room.restored).length;
  if (state.libraryDiscovered && restored >= state.restoreGoal && state.encountersCleared >= (state.fightGoal ?? 1)) state.finalUnlocked = true;
  const possible = state.rooms.filter((room) => room.eligible && !room.lost && !room.restored).length;
  if (!state.finalUnlocked && restored + possible < state.restoreGoal && !state.outcome) {
    state.outcome = { kind: "defeat", reason: "The restore goal can no longer be reached." };
    state.phase = "result";
    say(state, "defeat", "Too many rooms are lost. The goal is impossible.");
  }
}

function enterRoom(state: GameState, player: PlayerState, nextId: string): void {
  if (player.roomId !== nextId) {
    if (roomOf(state, player.roomId).cleared) {
      for (const iid of [...player.exhausted]) moveZone(state, player, iid, "discard");
    }
    if (player.ward > 0) say(state, "ward", `${player.name}'s Ward fades on leaving the room.`, { targetId: player.id, amount: player.ward, sourceId: player.roomId });
    player.ward = 0;
  }
  player.roomId = nextId;
}

function exploreRefresh(state: GameState): void {
  state.phase = "action";
  for (const player of state.players) {
    player.finished = false;
    player.discardedThisRound = false;
    if (!player.downed) player.ap = economyProfile(state).refreshAp;
  }
  // Exploration restores travel AP only. Equipment and timed magic wait for combat.
  refreshLocks(state);
}

function resolveAuto(state: GameState, when: "round" | "enemy"): void {
  for (const player of state.players) {
    if (player.downed) continue;
    for (const iid of [...player.equipped]) {
      const inst = state.cards[iid];
      const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
      if (!inst || !def || def.auto !== when || inst.usedThisRound) continue;
      if (when === "enemy" && livingEnemies(state, player.roomId).length === 0) continue;
      if (typeof inst.charges === "number" && inst.charges <= 0) continue;
      inst.usedThisRound = true;
      if (typeof inst.charges === "number") inst.charges -= 1;
      const foe = livingEnemies(state, player.roomId)[0];
      runSteps(state, player, def.steps, emptyBag(player, foe));
      say(state, "equip", `${def.name} resolves.`, { sourceId: def.id, targetId: player.id });
    }
  }
}

function endAction(state: GameState): void {
  for (const player of state.players) player.finished = false;
  if (combatContinues(state)) {
    state.phase = "enemy";
    runEnemyPhase(state);
    return;
  }
  exploreRefresh(state);
}

/** Leaves a Library phase that an older save opened. Opening the shelves does not change the phase. */
function browse(state: GameState, open: boolean): void {
  if (open || state.phase !== "library") return;
  if (combatContinues(state)) {
    state.phase = "enemy";
    runEnemyPhase(state);
    return;
  }
  state.phase = "action";
}

function runEnemyPhase(state: GameState): void {
  state.phase = "enemy";
  if (!state.fixture && !state.tutorial && !state.training) {
    for (const room of state.rooms) {
      if (!livingEnemies(state, room.id).length || !livingPlayers(state, room.id).length) continue;
      const bell = finalBell(state, room);
      if (bell?.due === 1) {
        say(state, "bell", `The final bell rings for ${bell.damage} damage to each hero in the chamber. Ward can block it.`, { sourceId: bell.bossId, amount: bell.damage });
        for (const hero of livingPlayers(state, room.id)) {
          if (!livingEnemies(state, room.id).some(e => e.id === bell.bossId)) break;
          hurtPlayer(state, hero, bell.damage, bell.bossId);
          if (state.outcome) return;
        }
        if (room.cleared) continue;
      }
      room.combatRounds = (room.combatRounds ?? 0) + 1;
      const interval = state.settings.difficulty >= 4 ? 4 : 6;
      if (room.combatRounds % interval === 0) changeFading(state, 1, room.id);
      if (state.outcome) return;
    }
  }
  resolveAuto(state, "enemy");
  if (state.outcome) return;
  for (const enemy of livingEnemies(state)) {
    if (enemy.regen > 0 && !enemy.regenDelay) {
      const before = enemy.hp;
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + 2);
      enemy.regen -= 1;
      say(state, "regen", `${enemy.name} regenerates ${enemy.hp - before}.`, { targetId: enemy.id, amount: enemy.hp - before });
    }
    enemy.regenDelay = false;
  }
  state.enemyQueue = livingEnemies(state).filter((enemy) => enemy.intention && livingPlayers(state, enemy.roomId).length > 0).map((enemy) => enemy.id);
  for (const enemy of state.enemies) enemy.summonCredit = false;
  stepQueue(state);
}

function stepQueue(state: GameState): void {
  while (state.enemyQueue.length > 0 && !state.pending && !state.outcome) {
    const id = state.enemyQueue.shift()!;
    const enemy = state.enemies.find((entry) => entry.id === id);
    if (!enemy || enemy.defeated || !enemy.intention) continue;
    const damaging = ["A01", "A02", "A03", "A04", "A05", "A06", "A07", "A08", "A09", "A10", "F02"].includes(enemy.intention.actionId);
    const hasLocalVictim = enemy.intention.targetIds.some((id) => livingPlayers(state, enemy.roomId).some((player) => player.id === id));
    const reactors = hasLocalVictim ? livingPlayers(state, enemy.roomId).filter((player) => !player.reactionUsed && player.hand.some((iid) => {
      const inst = state.cards[iid];
      const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
      return Boolean(inst && inst.ownerId === player.id && inst.zone === "hand" && def?.timing === "reaction" && canPay(player, def));
    })) : [];
    if (damaging && reactors.length > 0) {
      state.enemyQueue.unshift(id);
      state.pending = { kind: "reaction", prompt: `${enemy.name} is about to act. React or pass.`, seatIds: reactors.map((entry) => entry.id), passed: [], cursor: 0, enemyId: enemy.id, actionId: enemy.intention.actionId, targetIds: enemy.intention.targetIds, copiedActionId: enemy.intention.copiedActionId };
      return;
    }
    resolveIntention(state, enemy);
  }
  if (!state.pending && !state.outcome) cleanup(state);
}

function cleanup(state: GameState): void {
  state.phase = "cleanup";
  for (const player of state.players) {
    player.finished = false;
    player.reactionUsed = false;
    player.purchases = 0;
    player.evolved = false;
    player.retiredOnce = false;
    player.gifted = false;
    if (player.silencePending) player.passiveSilenced = true;
    else if (state.enemies.some((enemy) => enemy.boss && enemy.phaseId === "low" && enemy.defId === "hollow-king" && !enemy.defeated)) player.passiveSilenced = true;
    else player.passiveSilenced = false;
    player.silencePending = false;
    if (player.taxPending) player.arcaneTax = true;
    player.taxPending = false;
  }
  state.harmonyRuleUsed = false;
  state.harmonySupportUsed = false;
  for (const card of Object.values(state.cards)) card.usedThisRound = false;
  for (const enemy of state.enemies) {
    enemy.answered = false;
    enemy.pressure = 0;
    enemy.attackers = [];
  }
  for (const room of state.rooms) {
    if (room.cleared) {
      for (const player of state.players.filter((entry) => entry.roomId === room.id)) {
        for (const iid of [...player.exhausted]) moveZone(state, player, iid, "discard");
      }
    }
  }
  if (state.outcome) return;
  if (!combatContinues(state)) {
    exploreRefresh(state);
    return;
  }
  const economy = economyProfile(state);
  const solo = state.players.length === 1 && !state.fixture && !state.training && !state.tutorial;
  state.round += 1;
  state.phase = "preparation";
  for (const player of state.players) {
    player.ap = Math.max(0, Math.min(AP_CAP, economy.refreshAp + (solo ? 1 : 0) - player.nextApPenalty));
    player.mana = Math.max(0, Math.min(MANA_CAP, player.mana + economy.manaRegen - player.nextManaPenalty));
    player.nextApPenalty = 0;
    player.nextManaPenalty = 0;
    player.inspectUsed = false;
    player.delayUsed = false;
    player.passiveUsed = { mira: false, tilly: false, rowan: false, orin: false, prince: false, arthur: false, stranger: false };
    player.recordUsed = false;
    player.petalHealUsed = false;
    player.discardedThisRound = false;
    player.combatLocked = false;
    const drawPenalty = player.nextDrawPenalty;
    player.nextDrawPenalty = 0;
    drawTo(state, player, Math.max(0, economy.drawPerRound - drawPenalty), "stop");
  }
  state.phase = "intention";
  for (const enemy of livingEnemies(state)) {
    if (!livingPlayers(state, enemy.roomId).length) continue;
    if (enemy.forecast && actionStill(enemy)) enemy.intention = enemy.forecast;
    else planEnemy(state, enemy, "ai");
    planEnemy(state, enemy, "forecast");
  }
  state.phase = "action";
  resolveAuto(state, "round");
  say(state, "round", `Round ${state.round} begins.`, { amount: state.round });
  refreshLocks(state);
}

function actionStill(enemy: EnemyState): boolean {
  return Boolean(enemy.forecast && !enemy.defeated);
}

function restorationsLeft(state: GameState): number {
  return state.rooms.filter((room) => room.eligible && !room.restored && !room.lost && room.decision !== "essence" && room.decision !== "recover" && room.decision !== "relic").length;
}

export function canForfeitRoom(state: GameState): boolean {
  const restored = state.rooms.filter((room) => room.eligible && room.restored).length;
  return restored + restorationsLeft(state) - 1 >= state.restoreGoal;
}

export function roomChoices(state: GameState, roomId: string): { id: "restore" | "essence" | "recover" | "relic"; label: string; detail: string; legal: boolean; reason?: string }[] {
  const room = state.rooms.find((entry) => entry.id === roomId);
  if (!room || room.decision !== "pending") return [];
  const blocked = !canForfeitRoom(state);
  const rich = state.settings.complexity >= 3;
  const choices: { id: "restore" | "essence" | "recover" | "relic"; label: string; detail: string; legal: boolean; reason?: string }[] = [
    { id: "restore", label: "Restore", detail: `${["sanctuary", "garden", "research"].includes(room.kind) ? room.rewardHint + " " : ""}Counts toward the final chamber (${state.rooms.filter((entry) => entry.eligible && entry.restored).length}/${state.restoreGoal}).`, legal: true },
  ];
  if (rich) {
    choices.push(
      { id: "essence", label: "Extract Essence", detail: `Gain ${EXTRACT_ESSENCE} Essence. This room can never be restored.`, legal: !blocked, reason: blocked ? "Too few rooms would remain." : undefined },
      { id: "recover", label: "Recover", detail: `Each standing hero here heals ${RECOVER_HEAL}. This room can never be restored.`, legal: !blocked, reason: blocked ? "Too few rooms would remain." : undefined },
    );
    if (room.kind === "treasury" || room.kind === "garden" || room.kind === "discovery" || room.kind === "sanctuary") {
      const sanctuaryHeal = room.kind === "sanctuary" && hasMod(state, "endless-night") ? Math.max(1, RECOVER_HEAL - 2) : RECOVER_HEAL;
      const detail = room.kind === "treasury" ? "Gain 3 Essence." : room.kind === "discovery" ? "Draw 1." : `Heal ${sanctuaryHeal} and gain 2 Ward.`;
      choices.push({ id: "relic", label: "Claim the room", detail: `${detail} This room can never be restored.`, legal: !blocked, reason: blocked ? "Too few rooms would remain." : undefined });
    }
  }
  return choices;
}

function applyRoomDecision(state: GameState, player: PlayerState, room: RoomState, optionId: string): void {
  if (optionId === "restore") {
    room.restored = true;
    room.decision = "restore";
    say(state, "restore", `${player.name} restores ${room.name}.`, { targetId: player.id, sourceId: room.id });
    revealPassage(state, room);
    if (room.kind === "sanctuary") {
      if (!hasMod(state, "endless-night")) for (const ally of livingPlayers(state, room.id)) healPlayer(state, ally, 2, room.id);
      offerBargain(state, player);
    }
    if (room.kind === "garden") for (const ally of livingPlayers(state, room.id)) {
      if (ally.mana >= MANA_CAP) continue;
      ally.mana += 1;
      say(state, "mana", `${ally.name} recovers 1 Mana among the flowers.`, { targetId: ally.id, amount: 1 });
    }
    if (room.kind === "research" && state.fading > 0) changeFading(state, -1, room.id);
    noteMagic(state, "restore");
  } else if (optionId === "essence") {
    room.lost = true;
    room.decision = "essence";
    const gained = gainEssence(player, EXTRACT_ESSENCE);
    say(state, "reward", `${player.name} extracts ${gained} Essence from ${room.name}. It will not be restored.`, { targetId: player.id, sourceId: room.id, amount: gained });
  } else if (optionId === "recover") {
    room.lost = true;
    room.decision = "recover";
    for (const ally of state.players.filter((entry) => entry.roomId === room.id && !entry.downed)) healPlayer(state, ally, RECOVER_HEAL, player.id);
    say(state, "heal", `${room.name} is spent on recovery. It will not be restored.`, { sourceId: room.id });
  } else if (optionId === "relic") {
    room.lost = true;
    room.decision = "relic";
    if (room.kind === "treasury") gainEssence(player, 3);
    else if (room.kind === "discovery") drawTo(state, player, 1, "discard");
    else {
      const sanctuaryHeal = room.kind === "sanctuary" && hasMod(state, "endless-night") ? Math.max(1, RECOVER_HEAL - 2) : RECOVER_HEAL;
      for (const ally of state.players.filter((entry) => entry.roomId === room.id && !entry.downed)) {
        healPlayer(state, ally, sanctuaryHeal, player.id);
        addWardPlayer(state, ally, 2);
      }
    }
    say(state, "reward", `${player.name} claims what ${room.name} was keeping. It will not be restored.`, { targetId: player.id, sourceId: room.id });
  } else throw new RuleError("restore", "That is not a room choice.");
  if (room.treasure && room.kind !== "elite") room.treasure.claimed = true;
  room.rewardClaimed = true;
  refreshLocks(state);
}

function decide(state: GameState, player: PlayerState, optionId: "restore" | "essence" | "recover" | "relic"): void {
  ready(player, state);
  const room = roomOf(state, player.roomId);
  if (room.decision !== "pending") throw new RuleError("restore", "This room is not waiting for a decision.");
  if (livingEnemies(state, room.id).length > 0) throw new RuleError("restore", "Enemies still hold this room.");
  if (!room.cleared || room.progress < room.progressNeed) throw new RuleError("restore", "The room's objective is unfinished.");
  const choice = roomChoices(state, room.id).find((entry) => entry.id === optionId);
  if (!choice) throw new RuleError("restore", "That choice is not available here.");
  if (!choice.legal) throw new RuleError("restore", choice.reason ?? "That choice would make the final chamber unreachable.");
  const voters = livingPlayers(state);
  if (voters.length > 1) {
    state.pending = {
      kind: "consent",
      prompt: `${player.name} wants to ${choice.label.toLowerCase()} ${room.name}. Does the party agree?`,
      seatIds: voters.map((entry) => entry.id),
      answers: {},
      context: { type: "room", roomId: room.id, optionId, actorId: player.id },
    };
    return;
  }
  applyRoomDecision(state, player, room, optionId);
}

function restore(state: GameState, player: PlayerState): void {
  decide(state, player, "restore");
}

function answer(state: GameState, player: PlayerState, optionId: string): void {
  const pending = state.pending;
  if (!pending) throw new RuleError("pending", "Nothing is waiting for an answer.");
  if (pending.kind === "reaction") throw new RuleError("pending", "Pass or play a reaction.");
  if (pending.kind === "option") {
    if (pending.seatId !== player.id) throw new RuleError("seat", "Another seat answers this.");
    if (!pending.options.some((choice) => choice.id === optionId)) throw new RuleError("choice", "Choose one of the offered answers.");
    const context = pending.context;
    state.pending = null;
    if (context.type === "bargain") {
      acceptBargain(state, player, optionId);
      return;
    }
    if (context.type === "record") {
      const arthur = state.players.find((entry) => entry.heroId === "arthur");
      const picked = optionId.startsWith("record:") ? optionId.slice(7) : optionId.startsWith("keep:") ? optionId.slice(5) : "";
      if (arthur && (picked === "Damage" || picked === "Ward" || picked === "Heal" || picked === "Mark")) {
        arthur.recorded = picked;
        arthur.recordUsed = true;
        say(state, "passive", `Arthur records ${picked}.`, { targetId: arthur.id });
        noteSignature(state, arthur);
      }
      return;
    }
    if (context.type === "pay") {
      if (optionId === "pay") {
        const total = livingPlayers(state).reduce((sum, seat) => sum + seat[context.res], 0);
        if (total < context.amount) throw new RuleError("cost", "The party cannot afford this payment. Choose Fading.");
        let left = context.amount;
        for (const seat of livingPlayers(state)) {
          const have = context.res === "essence" ? seat.essence : seat.mana;
          const spend = Math.min(have, left);
          if (context.res === "essence") seat.essence -= spend;
          else seat.mana -= spend;
          left -= spend;
        }
        if (left > 0) changeFading(state, context.fading, context.enemyId);
        else say(state, "pay", "The party pays the demand.", { amount: context.amount });
      } else changeFading(state, context.fading, context.enemyId);
    }
    stepQueue(state);
    return;
  }
  if (pending.kind === "consent") {
    if (!pending.seatIds.includes(player.id)) throw new RuleError("seat", "You are not part of this choice.");
    if (pending.answers[player.id] || !["yes", "no"].includes(optionId)) throw new RuleError("choice", "Each hero may vote yes or no once.");
    pending.answers[player.id] = optionId === "no" ? "no" : "yes";
    if (pending.seatIds.some((id) => !pending.answers[id])) return;
    const agreed = pending.seatIds.every((id) => pending.answers[id] === "yes");
    const context = pending.context;
    state.pending = null;
    if (context.type === "f2") {
      if (agreed) changeFading(state, 1, context.enemyId);
      else {
        const enemy = state.enemies.find((entry) => entry.id === context.enemyId);
        for (const seat of livingPlayers(state, enemy?.roomId)) hurtPlayerFromConsent(state, seat, 2, context.enemyId);
      }
    } else if (context.type === "room") {
      const room = state.rooms.find((entry) => entry.id === context.roomId);
      const actor = playerById(state, context.actorId);
      if (agreed && room && actor && room.decision === "pending") applyRoomDecision(state, actor, room, context.optionId);
      else say(state, "fizzle", "The party does not agree. The room is unchanged.", { sourceId: context.roomId });
    } else if (context.type === "story") {
      const actor = playerById(state, context.actorId);
      if (agreed && actor) grantStory(state, actor, context.encounterId, context.optionId, context.roomId);
      else say(state, "fizzle", "The party does not agree. The story is unchanged.", { sourceId: context.encounterId });
    } else if (context.type === "gift") {
      if (agreed) {
        changeFading(state, 1, context.enemyId);
        for (const seat of livingPlayers(state)) gainEssence(seat, 2);
      }
    } else if (context.type === "redirect") {
      const enemy = state.enemies.find((entry) => entry.id === context.enemyId);
      if (agreed && enemy?.intention) {
        enemy.intention = { ...enemy.intention, targetIds: [context.allyId] };
        say(state, "redirect", "The intention turns.", { targetId: context.allyId, sourceId: enemy.id });
      } else {
        const payer = state.cards[context.cardIid]?.ownerId;
        const who = playerById(state, payer);
        if (who) {
          who.ap = Math.min(AP_CAP, who.ap + context.refund.ap);
          who.mana = Math.min(MANA_CAP, who.mana + context.refund.mana);
          who.essence = Math.min(ESSENCE_CAP, who.essence + context.refund.essence);
        }
        say(state, "fizzle", "The ally does not accept the redirection. The cost is returned.", { targetId: context.allyId });
      }
      const inst = state.cards[context.cardIid];
      const owner = inst ? playerById(state, inst.ownerId) : undefined;
      if (inst && owner && inst.zone === "hand") moveZone(state, owner, inst.iid, "discard");
    }
    if (state.phase === "enemy") stepQueue(state);
  }
}

function hurtPlayerFromConsent(state: GameState, player: PlayerState, amount: number, sourceId: string): void {
  hurtPlayer(state, player, amount, sourceId);
}

function rememberStory(state: GameState, encounterId: string, roomId: string | null): void {
  state.storySeen = [...(state.storySeen ?? [])];
  state.storyRooms = [...(state.storyRooms ?? [])];
  if (!state.storySeen.includes(encounterId)) state.storySeen.push(encounterId);
  if (roomId && !state.storyRooms.includes(roomId)) state.storyRooms.push(roomId);
}

function grantStory(state: GameState, actor: PlayerState, encounterId: string, optionId: string, roomId: string | null): void {
  const encounter = storyEncounterById(encounterId);
  const picked = encounter ? storyChoice(encounter, optionId) : null;
  if (!encounter || !picked) throw new RuleError("story", "That story choice is not available.");
  if (storySeen(state).includes(encounter.id)) throw new RuleError("story", "That moment has already been answered.");
  const effect = picked.effect;
  if (effect.kind === "essence") {
    const gained = gainEssence(actor, effect.n);
    say(state, "reward", `${actor.name} chooses ${picked.label}. ${picked.consequence} ${actor.name} is credited ${gained} of ${effect.n} Essence. Only ${actor.name} receives it.`, { targetId: actor.id, amount: gained, sourceId: encounter.id });
  } else if (effect.kind === "heal") {
    const gained = healPlayer(state, actor, effect.n, encounter.id);
    say(state, "reward", `${actor.name} chooses ${picked.label}. ${picked.consequence} Only ${actor.name} is healed (${gained}).`, { targetId: actor.id, amount: gained, sourceId: encounter.id });
  } else if (effect.kind === "ward") {
    const gained = addWardPlayer(state, actor, effect.n);
    say(state, "reward", `${actor.name} chooses ${picked.label}. ${picked.consequence} Only ${actor.name} gains ${gained} Ward.`, { targetId: actor.id, amount: gained, sourceId: encounter.id });
  } else if (effect.kind === "draw") {
    const before = actor.hand.length;
    drawTo(state, actor, effect.n, "stop");
    const gained = actor.hand.length - before;
    say(state, "reward", `${actor.name} chooses ${picked.label}. ${picked.consequence} Only ${actor.name} draws ${gained}.`, { targetId: actor.id, amount: gained, sourceId: encounter.id });
  } else if (effect.kind === "fading") {
    changeFading(state, effect.n, actor.id);
    say(state, "reward", `${actor.name} chooses ${picked.label}. ${picked.consequence}`, { targetId: actor.id, sourceId: encounter.id, amount: effect.n });
  } else if (effect.kind === "harmony") {
    const before = state.harmony;
    state.harmony = Math.min(HARMONY_CAP, state.harmony + effect.n);
    const gained = state.harmony - before;
    say(state, "reward", `${actor.name} chooses ${picked.label}. Harmony rises by ${gained}. No Essence is credited for gathering it. Only the castle's Harmony changes.`, { targetId: actor.id, amount: gained, sourceId: encounter.id });
  } else {
    say(state, "reward", `${actor.name} chooses ${picked.label}. ${picked.consequence}`, { targetId: actor.id, sourceId: encounter.id });
  }
  rememberStory(state, encounter.id, encounter.bossGate ? null : roomId);
}

function chooseStory(state: GameState, player: PlayerState, optionId: string): void {
  ready(player, state);
  const offer = storyOffer(state, player);
  if (!offer) throw new RuleError("story", "No story is waiting in this quiet moment.");
  const picked = storyChoice(offer, optionId);
  if (!picked) throw new RuleError("story", "That is not one of this moment's choices.");
  const voters = livingPlayers(state);
  if (voters.length > 1) {
    const personal = isPersonalEffect(picked.effect) ? ` Only ${player.name} receives it.` : " It does not copy a reward across the party.";
    state.pending = {
      kind: "consent",
      prompt: `${player.name} wants to choose ${picked.label}. ${picked.consequence}${personal} Does the party agree?`,
      seatIds: voters.map((entry) => entry.id),
      answers: {},
      context: { type: "story", encounterId: offer.id, optionId, actorId: player.id, roomId: offer.bossGate ? null : player.roomId },
    };
    return;
  }
  grantStory(state, player, offer.id, optionId, offer.bossGate ? null : player.roomId);
}

function finish(state: GameState, player: PlayerState): void {
  if (state.pending) throw new RuleError("pending", "Resolve the current choice first.");
  if (state.phase !== "action" && state.phase !== "library") throw new RuleError("phase", "There is nothing to finish.");
  if (player.finished || player.downed) throw new RuleError("finished", "This hero has no turn to finish.");
  player.finished = true;
  const blocking = state.players.filter((entry) => !entry.downed && entry.cannotActUntil <= state.round && !entry.finished);
  if (blocking.length === 0) {
    if (state.phase === "library" && !combatContinues(state)) {
      exploreRefresh(state);
      return;
    }
    if (state.phase === "library") {
      state.phase = "enemy";
      runEnemyPhase(state);
    } else endAction(state);
  }
}

function dispatch(state: GameState, command: Command, seatId: string): void {
  if (!(state.paused && command.type === "pause" && !command.paused && !state.outcome)) requirePlay(state);
  const player = actorOf(state, seatId);
  if (command.type === "pause") {
    state.paused = command.paused;
    return;
  }
  if (command.type === "continue") return;
  if (command.type === "surrender") {
    state.outcome = { kind: "defeat", reason: "The party surrendered." };
    state.phase = "result";
    say(state, "defeat", `${player.name} surrenders.`);
    return;
  }
  if (command.type === "answer") return answer(state, player, command.optionId);
  if (command.type === "story") return chooseStory(state, player, command.optionId);
  if (command.type === "pass" && state.pending?.kind === "reaction") {
    const pending = state.pending;
    if (!pending.seatIds.includes(player.id)) throw new RuleError("seat", "You have no reaction window.");
    if (pending.passed.includes(player.id)) throw new RuleError("reaction", "You already passed.");
    pending.passed.push(player.id);
    if (pending.passed.length >= pending.seatIds.length) {
      state.pending = null;
      state.enemyQueue.shift();
      const enemy = state.enemies.find((entry) => entry.id === pending.enemyId);
      if (enemy) resolveIntention(state, enemy);
      stepQueue(state);
    }
    return;
  }
  if (command.type === "react" && state.pending?.kind === "reaction") {
    const inst = state.cards[command.cardIid];
    const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
    const pending = state.pending;
    if (!pending.seatIds.includes(player.id) || pending.passed.includes(player.id) || player.downed) throw new RuleError("reaction", "This character has no remaining reaction window.");
    if (!inst || !def || def.timing !== "reaction" || inst.ownerId !== player.id || inst.zone !== "hand" || !player.hand.includes(inst.iid)) throw new RuleError("card", "That reaction is not in your hand.");
    if (player.reactionUsed) throw new RuleError("reaction", "You already reacted this round.");
    const reactingEnemy = state.enemies.find((entry) => entry.id === pending.enemyId && !entry.defeated);
    const victim = pending.targetIds.map((id) => playerById(state, id)).find((target) => target && !target.downed && target.roomId === reactingEnemy?.roomId);
    if (!reactingEnemy || player.roomId !== reactingEnemy.roomId || !victim) throw new RuleError("target", "No eligible attacked character is in this room.");
    pay(state, player, def);
    player.reactionUsed = true;
    addWardPlayer(state, victim, 2);
    say(state, "reaction", `${player.name} reacts with ${def.name}, granting 2 Ward.`, { targetId: victim.id });
    moveZone(state, player, inst.iid, "discard");
    const enemyId = state.pending.enemyId;
    state.pending = null;
    state.enemyQueue.shift();
    const queued = state.enemies.find((entry) => entry.id === enemyId);
    if (queued) resolveIntention(state, queued);
    stepQueue(state);
    return;
  }
  if (command.type === "play") return playCard(state, player, command);
  if (command.type === "strike") {
    fightReady(player, state);
    const enemy = state.enemies.find((entry) => entry.id === command.enemyId && entry.roomId === player.roomId && !entry.defeated);
    if (!enemy) throw new RuleError("target", "Strike an enemy in your room.");
    if (player.ap < 1) throw new RuleError("cost", "A strike costs 1 AP.");
    player.ap -= 1;
    hurtEnemy(state, enemy, 1, player.id);
    return;
  }
  if (command.type === "defend") {
    fightReady(player, state);
    if (player.ap < 1) throw new RuleError("cost", "Defend costs 1 AP.");
    player.ap -= 1;
    const gained = addWardPlayer(state, player, 1);
    if (gained && player.heroId === "mira" && !player.passiveSilenced && !player.passiveUsed.mira) {
      healPlayer(state, player, 1, player.id);
      player.passiveUsed.mira = true;
    }
    say(state, "ward", `${player.name} defends for ${gained} Ward.`, { amount: gained, targetId: player.id });
    return;
  }
  if (command.type === "retreat") {
    fightReady(player, state);
    const room = roomOf(state, player.roomId);
    const hall = state.rooms.find(r => r.kind === "entrance");
    if (!hall || state.endless || state.tutorial || state.training || room.kind === "final" || room.retreated) {
      throw new RuleError("move", "There is no way back from this fight.");
    }
    if (state.players.some(ally => ally.id !== player.id && ally.roomId === room.id)) {
      throw new RuleError("move", "Retreat is for a lone scout. Stay with your party.");
    }
    if (player.ap < 1) throw new RuleError("cost", "Retreat requires at least 1 AP.");
    room.retreated = true;
    player.ap = 0;
    state.harmony = 0;
    enterRoom(state, player, hall.id);
    say(state, "move", `${player.name} retreats to the Grand Hall. The enemies keep their wounds.`, { targetId: player.id, sourceId: hall.id });
    changeFading(state, 2, player.id);
    return;
  }
  if (command.type === "move") {
    ready(player, state);
    if (livingEnemies(state, player.roomId).length) throw new RuleError("move", "Clear this encounter before moving.");
    const current = roomOf(state, player.roomId);
    if (!current.links.includes(command.roomId)) throw new RuleError("move", "That room is not connected.");
    const next = roomOf(state, command.roomId);
    if (next.kind === "final" && !state.finalUnlocked) throw new RuleError("move", "The final chamber is still locked.");
    if (next.kind === "final") {
      const gate = bossEncounter(state);
      if (gate && !storySeen(state).includes(gate.id)) throw new RuleError("story", `A choice waits before the final chamber: ${gate.title}. Answer it before you enter.`);
    }
    if (player.ap < 1) throw new RuleError("cost", "Moving costs 1 AP.");
    player.ap -= 1;
    enterRoom(state, player, next.id);
    next.discovered = true;
    if (next.kind === "library") state.libraryDiscovered = true;
    if (current.kind === "library") {
      player.purchases = 0;
      player.evolved = false;
      player.retiredOnce = false;
    }
    say(state, "move", `${player.name} enters ${next.name}.`, { targetId: player.id, sourceId: next.id });
    spawnRoom(state, next.id);
    if (next.retreated && !next.cleared && livingPlayers(state, next.id).length === 1) {
      for (const foe of livingEnemies(state, next.id)) {
        foe.forecast = null;
        planEnemy(state, foe, "ai");
      }
    }
    if (state.endless && (next.id === "floor-way" || next.id === "floor-boss")) {
      beginFight(state, next.id);
      for (const foe of livingEnemies(state, next.id)) if (!foe.intention?.targetIds.length) planEnemy(state, foe, "ai");
    }
    if (next.kind === "discovery" && !next.lost) offerBargain(state, player);
    noteMagic(state, "move");
    const occupied = state.players.some((entry) => state.rooms.find((room) => room.id === entry.roomId)?.kind === "library");
    if (!occupied) state.libraryVisitUsed = false;
    refreshLocks(state);
    return;
  }
  if (command.type === "restore") return restore(state, player);
  if (command.type === "progress") {
    ready(player, state);
    const room = roomOf(state, player.roomId);
    if (room.kind !== "research") throw new RuleError("objective", "This room has no research objective.");
    if (room.cleared || room.progress >= room.progressNeed) throw new RuleError("objective", "This research is already complete.");
    if (player.ap < 1) throw new RuleError("cost", "Research costs 1 AP.");
    player.ap -= 1;
    room.progress += 1;
    say(state, "objective", `${player.name} advances the research (${room.progress}/${room.progressNeed}).`, { amount: room.progress });
    if (room.progress >= room.progressNeed) {
      room.cleared = true;
      if (room.eligible && !room.decision) room.decision = "pending";
      say(state, "objective", `${room.name} can now be restored, or spent, if the party agrees.`, { sourceId: room.id });
    }
    return;
  }
  if (command.type === "rescue") {
    fightReady(player, state);
    const ally = playerById(state, command.allyId);
    if (!ally || !ally.downed || ally.roomId !== player.roomId) throw new RuleError("target", "Rescue a downed ally in your room.");
    if (player.rescued.includes(ally.id)) throw new RuleError("rescue", "That ally was already rescued this encounter.");
    if (player.ap < 2) throw new RuleError("cost", "Rescue costs 2 AP.");
    player.ap -= 2;
    ally.hp = Math.min(ally.maxHp, 2);
    ally.downed = false;
    ally.cannotActUntil = state.round + 1;
    player.rescued.push(ally.id);
    say(state, "rescue", `${player.name} restores ${ally.name} to 2 HP. They act next round.`, { targetId: ally.id });
    return;
  }
  if (command.type === "finish") return finish(state, player);
  if (command.type === "buy") return buy(state, player, command.offerId);
  if (command.type === "evolve") return evolve(state, player, command.offerId);
  if (command.type === "retire") return retire(state, player, command.cardIid);
  if (command.type === "inspect") {
    fightReady(player, state);
    if (player.heroId !== "old-stranger") throw new RuleError("passive", "Only the Old Stranger reads the forecast.");
    if (player.inspectUsed) throw new RuleError("passive", "The forecast was already read this round.");
    player.inspectUsed = true;
    player.fate = Math.min(COUNTER_CAP, player.fate + 1);
    player.forecastSeen = true;
    player.passiveUsed.stranger = true;
    say(state, "passive", `${player.name} reads the committed forecast and gains 1 Fate.`, { targetId: player.id, amount: 1 });
    noteSignature(state, player);
    return;
  }
  if (command.type === "trigger") return triggerGear(state, player, command);
  if (command.type === "unequip") return unequip(state, player, command.cardIid);
  if (command.type === "travel") return fastTravel(state, player, command.roomId);
  if (command.type === "harmony") return spendHarmony(state, player, command.amount, command.enemyId);
  if (command.type === "claim") return claimTreasure(state, player, command.optionId);
  if (command.type === "browse") return browse(state, command.open);
  if (command.type === "cleanse") {
    ready(player, state);
    if (!inLibrary(state, player)) throw new RuleError("library", "Only a hero standing in the Library can cleanse a card.");
    if (state.settings.complexity < 4) throw new RuleError("complexity", "Cleansing arrives with the Forbidden Wing.");
    const inst = state.cards[command.cardIid];
    const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
    if (!inst || !def || def.kind !== "corruption" || inst.ownerId !== player.id || !["hand", "discard"].includes(inst.zone)) throw new RuleError("card", "Choose a corruption card in your hand or discard.");
    if (player.essence < 2) throw new RuleError("cost", "Cleansing costs 2 Essence.");
    player.essence -= 2;
    player.hand = player.hand.filter((iid) => iid !== inst.iid);
    player.discard = player.discard.filter((iid) => iid !== inst.iid);
    delete state.cards[inst.iid];
    state.corruptionReserve.push(def.id);
    say(state, "cleanse", `${def.name} returns to the reserve.`, { sourceId: def.id, targetId: player.id });
    return;
  }
  if (command.type === "gift") return donateEssence(state, player, command.allyId, command.amount);
  if (command.type === "risk") {
    ready(player, state);
    const room = roomOf(state, player.roomId);
    if (room.kind !== "risk" || room.cleared) throw new RuleError("objective", "There is no risk to answer here.");
    if (command.optionId === "abandon" || command.optionId === "take") {
      if (!canForfeitRoom(state)) throw new RuleError("restore", "Too few rooms would remain to reach the final chamber.");
    }
    if (command.optionId === "abandon") {
      room.lost = true;
      room.cleared = true;
      room.decision = "essence";
      say(state, "loss", `${room.name} is lost. It can still be crossed.`, { sourceId: room.id });
      refreshLocks(state);
      return;
    }
    room.cleared = true;
    if (command.optionId === "take") {
      room.lost = true;
      room.decision = "essence";
      changeFading(state, 1, player.id);
      gainEssence(player, 2);
    } else {
      room.restored = true;
      room.decision = "restore";
      say(state, "restore", `${player.name} restores ${room.name}.`, { targetId: player.id, sourceId: room.id });
    }
    say(state, "objective", `${player.name} settles ${room.name}.`, { sourceId: room.id });
    refreshLocks(state);
    return;
  }
  if (command.type === "decide") return decide(state, player, command.optionId);
  if (command.type === "endless") return resolveEndless(state, player, command.optionId);
  if (command.type === "signature") return resolveSignature(state, player);
  if (command.type === "fusion") return resolveFusion(state, player, command.optionId);
  if (command.type === "discard") {
    ready(player, state);
    if (player.discardedThisRound) throw new RuleError("discard", "You already discarded a card this round.");
    const inst = state.cards[command.cardIid];
    if (!inst || inst.ownerId !== player.id || inst.zone !== "hand" || !player.hand.includes(inst.iid)) throw new RuleError("card", "That card is not in your hand.");
    const def = CARD_BY_ID.get(inst.defId);
    if (def?.kind === "corruption") throw new RuleError("card", "Corruption is cleansed, not discarded.");
    moveZone(state, player, inst.iid, "discard");
    player.discardedThisRound = true;
    say(state, "discard", `${player.name} discards ${def?.name ?? "a card"}. Nothing is drawn.`, { targetId: player.id, sourceId: def?.id });
    return;
  }
  if (command.type === "delay") {
    fightReady(player, state);
    if (player.heroId !== "old-stranger") throw new RuleError("passive", "Only the Old Stranger delays an intention.");
    if (player.delayUsed) throw new RuleError("passive", "An intention was already delayed this round.");
    if (player.fate < 1) throw new RuleError("cost", "Delaying an intention costs 1 Fate.");
    const enemy = state.enemies.find((entry) => entry.id === command.enemyId && entry.roomId === player.roomId && !entry.defeated && entry.intention);
    if (!enemy?.intention) throw new RuleError("target", "That enemy has no intention to delay.");
    player.fate -= 1;
    player.delayUsed = true;
    enemy.forecast = enemy.intention;
    enemy.intention = null;
    say(state, "passive", `${player.name} spends 1 Fate. ${enemy.name} waits until next round.`, { targetId: enemy.id, sourceId: player.id, amount: 1 });
    return;
  }
  throw new RuleError("command", "That command is not part of the digital rules.");
}

export function applyCommand(state: GameState, command: Command, seatId: string): ApplyResult {
  if (!command.id || command.id.length >= 80 || command.id in Object.prototype) {
    return { ok: false, state, events: [], error: "idempotency", message: "Invalid action ID." };
  }
  const body = commandHash(command);
  const hash = seatId + ":" + body;
  const prior = state.applied[command.id];
  if (prior) {
    if (prior !== hash && prior !== body) return { ok: false, state, events: [], error: "idempotency", message: "That command id was already used for a different action." };
    return { ok: true, state, events: [], replayed: true };
  }
  // The log is append-only and receipts are immutable strings. Never deep-clone
  // the entire history for each action on a long adventure.
  const next = structuredClone({ ...state, applied: {}, log: [] }) as GameState;
  next.log = state.log.slice();
  const before = next.nextEvent;
  try {
    dispatch(next, command, seatId);
    // A reflection or self-cost can drop the last active hero mid-command.
    // Nobody is left to click Finish. Respect reactions and outstanding votes.
    if (next.phase === "action" && !next.pending && !next.outcome && !next.paused && !next.endless?.pending
        && !next.players.some(p => !p.downed && !p.finished && p.cannotActUntil <= next.round)
        && next.players.some(p => !p.downed)) {
      endAction(next);
    }
    next.applied = { ...state.applied, [command.id]: hash };
    next.commandCount += 1;
    return { ok: true, state: next, events: next.log.filter((event) => event.n >= before) };
  } catch (error) {
    if (error instanceof RuleError) return { ok: false, state, events: [], error: error.code, message: error.message };
    throw error;
  }
}

export function replay(options: CreateOptions, commands: { command: Command; seatId: string }[]): { state: GameState; hash: string } {
  let state = createGame(options);
  for (const entry of commands) {
    const result = applyCommand(state, entry.command, entry.seatId);
    if (!result.ok) throw new Error(result.message ?? result.error);
    state = result.state;
  }
  return { state, hash: fingerprint(state) };
}

function triggerGear(state: GameState, player: PlayerState, command: Extract<Command, { type: "trigger" }>): void {
  const inst = state.cards[command.cardIid];
  const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
  if (!inst || !def || def.kind !== "equipment" || inst.ownerId !== player.id || !player.equipped.includes(inst.iid) || inst.zone !== "equipped" || inst.usedThisRound) {
    throw new RuleError("card", "That item cannot be triggered.");
  }
  if (def.auto || def.id === "ARTI-14") throw new RuleError("card", "That item resolves on its own.");
  const foe = state.enemies.find((entry) => entry.id === command.enemyId && entry.roomId === player.roomId && !entry.defeated) ?? livingEnemies(state, player.roomId)[0];
  if (needsEnemy(def)) fightReady(player, state);
  else ready(player, state);
  if (needsEnemy(def) && !foe) throw new RuleError("target", "Choose a legal enemy in your room.");
  if (typeof inst.charges === "number" && inst.charges <= 0) throw new RuleError("card", "That item has no charges left.");
  inst.usedThisRound = true;
  if (def.id === "ARTI-13") {
    const charges = inst.charges ?? 0;
    if (!foe || charges <= 0) throw new RuleError("card", "Prismatic Lens has no charges.");
    hurtEnemy(state, foe, 2 + charges, player.id);
    inst.charges = charges - 1;
    return;
  }
  if (def.id === "ARTI-15") {
    drawTo(state, player, 1);
    if (player.petal > 0) healPlayer(state, player, 2, player.id);
    return;
  }
  if (def.id === "ARTI-16") {
    const ally = state.players.find((entry) => entry.id !== player.id && !entry.downed && entry.roomId === player.roomId);
    if (ally && foe) {
      hurtEnemy(state, foe, 3, player.id);
      addWardPlayer(state, ally, 2);
      say(state, "equip", `Royal Standard protects ${ally.name}.`, { targetId: ally.id, sourceId: player.id });
    } else {
      addWardPlayer(state, player, 2);
    }
    return;
  }
  if (def.id === "ARTI-17") {
    if (!inst.echo || !foe) throw new RuleError("card", "Echoing Grimoire has not remembered a spell.");
    hurtEnemy(state, foe, 3, player.id);
    inst.echo = false;
    return;
  }
  if (def.id === "ARTI-18") {
    runSteps(state, player, def.steps, emptyBag(player, foe));
    moveZone(state, player, inst.iid, "discard");
    say(state, "equip", "Hourglass of Tomorrow is spent.", { sourceId: def.id, targetId: player.id });
    return;
  }
  runSteps(state, player, def.steps, emptyBag(player, foe));
  if (typeof inst.charges === "number") inst.charges -= 1;
}

function unequip(state: GameState, player: PlayerState, cardIid: string): void {
  ready(player, state);
  const inst = state.cards[cardIid];
  if (!inst || inst.ownerId !== player.id || inst.zone !== "equipped" || !player.equipped.includes(cardIid)) throw new RuleError("card", "That item is not equipped.");
  if (livingEnemies(state, player.roomId).length > 0) throw new RuleError("card", "You cannot take equipment off during an encounter.");
  moveZone(state, player, cardIid, "discard");
  say(state, "equip", `${player.name} sets ${CARD_BY_ID.get(inst.defId)?.name ?? "an item"} aside.`, { targetId: player.id, sourceId: inst.defId });
}

function fastTravel(state: GameState, player: PlayerState, roomId: string): void {
  ready(player, state);
  if (state.phase !== "action") throw new RuleError("phase", "Fast travel happens during the action phase.");
  if (livingEnemies(state, player.roomId).length > 0) throw new RuleError("move", "You cannot leave an unresolved encounter this way.");
  const dest = roomOf(state, roomId);
  const hall = dest.kind === "entrance";
  const library = dest.kind === "library" && dest.discovered && state.libraryDiscovered;
  if (!hall && !library) throw new RuleError("move", "Fast travel reaches the Grand Hall or a Library you have already found.");
  if (dest.id === player.roomId) throw new RuleError("move", "You are already there.");
  const allowance = economyProfile(state).refreshAp;
  if (player.ap < allowance) throw new RuleError("cost", `Fast travel needs your full ${allowance} AP.`);
  player.ap = 0;
  enterRoom(state, player, dest.id);
  dest.discovered = true;
  if (dest.kind === "library") state.libraryDiscovered = true;
  say(state, "move", `${player.name} travels to ${dest.name} and spends the turn.`, { targetId: player.id, sourceId: dest.id });
  spawnRoom(state, dest.id);
  refreshLocks(state);
}

function spendHarmony(state: GameState, player: PlayerState, amount: 2 | 3 | 5 | 6, enemyId?: string): void {
  fightReady(player, state);
  if (state.harmony < amount) throw new RuleError("harmony", "The party does not have that much Harmony.");
  const foe = state.enemies.find((entry) => entry.id === enemyId && entry.roomId === player.roomId && !entry.defeated) ?? livingEnemies(state, player.roomId)[0];
  if ((amount === 5 || amount === 6) && !foe) throw new RuleError("target", "That Harmony needs an enemy in the room.");
  state.harmony -= amount;
  if (amount === 2) addWardPlayer(state, player, 2);
  if (amount === 3) {
    healPlayer(state, player, 3, player.id);
    drawTo(state, player, 1);
  }
  if (amount === 5 && foe) hurtEnemy(state, foe, 5, player.id);
  if (amount === 6 && foe) {
    hurtEnemy(state, foe, 6, player.id);
    for (const ally of state.players.filter((entry) => entry.roomId === player.roomId && !entry.downed)) addWardPlayer(state, ally, 2);
  }
  say(state, "harmony", `${player.name} spends ${amount} Harmony.`, { amount, targetId: player.id });
  creditHarmonySpend(state, player, amount);
}

/** The acting hero is credited once, after the spend resolves. Party members are not copied. */
function creditHarmonySpend(state: GameState, player: PlayerState, spent: number): void {
  const offered = harmonyEssenceReward(spent);
  if (offered <= 0) return;
  const gained = gainEssence(player, offered);
  const fit = gained === offered
    ? `${player.name} is credited ${gained} Essence for spending ${spent} Harmony.`
    : `${player.name} is credited ${gained} of ${offered} Essence for spending ${spent} Harmony. ${offered - gained} does not fit.`;
  say(state, "reward", `${fit} Only ${player.name} receives it.`, { amount: gained, targetId: player.id, sourceId: player.id });
}

function donateEssence(state: GameState, player: PlayerState, allyId: string, amount?: number): void {
  ready(player, state);
  if (state.phase !== "action" && state.phase !== "library") throw new RuleError("phase", "Essence is given during your turn.");
  const ally = playerById(state, allyId);
  if (!ally || ally.id === player.id) throw new RuleError("target", "Choose another hero.");
  const requested = amount ?? 1;
  if (!Number.isInteger(requested) || requested < 1) throw new RuleError("cost", "Choose a whole amount of Essence.");
  if (requested > player.essence) throw new RuleError("cost", "You do not have that much Essence.");
  const room = ESSENCE_CAP - ally.essence;
  if (requested > room) throw new RuleError("cap", room <= 0 ? "That hero cannot hold more Essence." : `Only ${room} Essence can be given.`);
  player.essence -= requested;
  ally.essence += requested;
  say(state, "gift", `${player.name} gives ${requested} Essence to ${ally.name}.`, { targetId: ally.id, sourceId: player.id, amount: requested });
}

function claimTreasure(state: GameState, player: PlayerState, optionId: string): void {
  ready(player, state);
  const room = roomOf(state, player.roomId);
  const treasure = room.treasure;
  if (!treasure || treasure.claimed) throw new RuleError("treasure", "This room has no unclaimed treasure.");
  if (!room.cleared) throw new RuleError("treasure", "Clear the room before taking its treasure.");
  if (!treasure.offers.includes(optionId)) throw new RuleError("treasure", "That is not one of this room's treasures.");
  const def = treasureById(optionId);
  if (!def) throw new RuleError("treasure", "That treasure is not in the catalog.");
  if (room.kind !== "elite" && !state.endless) {
    if (room.restored || room.lost || !canForfeitRoom(state)) throw new RuleError("treasure", "Keep this room for restoration.");
    room.decision = "relic";
    room.lost = true;
    room.rewardClaimed = true;
    refreshLocks(state);
  }
  treasure.claimed = true;
  grantTreasureEffects(state, player, def.id);
  noteMagic(state, "claim");
  grantFoundBlessing(state, player);
}

function buy(state: GameState, player: PlayerState, offerId: string): void {
  ready(player, state);
  if (!shelvesOpen(state, player)) throw new RuleError("library", "Only a hero standing in the Library, with no enemies present, can buy.");
  if (player.purchases >= PURCHASE_CAP) throw new RuleError("purchase", "You have used both purchases.");
  const row = state.market.find((entry) => entry.offers.some((offer) => offer.id === offerId));
  const offer = row?.offers.find((entry) => entry.id === offerId);
  if (!row || !offer) throw new RuleError("offer", "That offer is gone.");
  const def = CARD_BY_ID.get(offer.defId);
  if (!def) throw new RuleError("offer", "That card is not in the catalog.");
  if (def.kind === "evolution") throw new RuleError("offer", "Evolve a card you already own.");
  if (def.owner && def.owner !== player.heroId) throw new RuleError("offer", "That card belongs to another hero.");
  if (player.essence < offer.price) throw new RuleError("cost", "You cannot afford that card.");
  player.essence -= offer.price;
  player.purchases += 1;
  const iid = makeCard(state, player.id, def.id, "discard");
  player.discard.push(iid);
  const replacement = row.stock.shift();
  row.offers = row.offers.filter((entry) => entry.id !== offer.id);
  if (replacement) row.offers.push({ id: `o${state.nextIid++}`, defId: replacement, row: row.id, price: offerPrice(state, replacement, offer.price) });
  say(state, "buy", `${player.name} buys ${def.name} for ${offer.price} Essence. It enters the discard. Nothing is drawn or equipped.`, { sourceId: def.id, targetId: player.id, amount: offer.price });
  noteMagic(state, "buy");
}

function evolve(state: GameState, player: PlayerState, offerId: string): void {
  ready(player, state);
  if (!shelvesOpen(state, player)) throw new RuleError("library", "Only a hero standing in the Library, with no enemies present, can evolve a card.");
  if (player.purchases >= PURCHASE_CAP || player.evolved) throw new RuleError("purchase", "Evolution uses a purchase, and only one evolution is allowed.");
  const row = state.market.find((entry) => entry.offers.some((offer) => offer.id === offerId));
  const offer = row?.offers.find((entry) => entry.id === offerId);
  const def = offer ? CARD_BY_ID.get(offer.defId) : undefined;
  if (!row || !offer || !def?.replaces) throw new RuleError("offer", "That is not an evolution.");
  const base = Object.values(state.cards).find((entry) => entry.ownerId === player.id && entry.defId === def.replaces && entry.zone !== "retired");
  if (!base) throw new RuleError("evolve", "You do not own the card this replaces.");
  if (player.essence < offer.price) throw new RuleError("cost", "You cannot afford that evolution.");
  player.essence -= offer.price;
  player.purchases += 1;
  player.evolved = true;
  moveZone(state, player, base.iid, "retired");
  for (const enchant of Object.values(state.cards).filter((entry) => entry.attachedTo === base.iid)) {
    enchant.attachedTo = undefined;
    enchant.zone = "discard";
    player.discard.push(enchant.iid);
  }
  const iid = makeCard(state, player.id, def.id, "discard");
  player.discard.push(iid);
  row.offers = row.offers.filter((entry) => entry.id !== offer.id);
  const replacement = row.stock.shift();
  if (replacement) row.offers.push({ id: `o${state.nextIid++}`, defId: replacement, row: row.id, price: offerPrice(state, replacement, offer.price) });
  say(state, "evolve", `${player.name} spends ${offer.price} Essence. ${def.name} replaces ${CARD_BY_ID.get(def.replaces)?.name ?? def.replaces} and enters the discard.`, { sourceId: def.id, targetId: player.id, amount: offer.price });
}

export function drawableCount(state: GameState, player: PlayerState): number {
  return [...player.hand, ...player.deck, ...player.discard].filter((iid) => {
    const def = CARD_BY_ID.get(state.cards[iid]?.defId ?? "");
    return def && def.kind !== "corruption" && def.kind !== "enchant";
  }).length;
}

function retire(state: GameState, player: PlayerState, iid: string): void {
  if (!shelvesOpen(state, player)) throw new RuleError("library", "Only a hero standing in the Library, with no enemies present, can retire a card.");
  ready(player, state);
  if (!shelvesOpen(state, player)) throw new RuleError("library", "Retire cards in the Library.");
  if (player.retiredOnce) throw new RuleError("retire", "You already retired a card this phase.");
  const inst = state.cards[iid];
  const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
  if (!inst || inst.ownerId !== player.id || !def || !["hand", "deck", "discard"].includes(inst.zone) || def.kind === "equipment" || def.kind === "corruption" || def.kind === "enchant" || Object.values(state.cards).some((card) => card.attachedTo === iid)) throw new RuleError("card", "That card cannot be retired.");
  if (drawableCount(state, player) - 1 < 8) throw new RuleError("deck", "At least 8 drawable action cards must remain.");
  moveZone(state, player, iid, "retired");
  player.retiredOnce = true;
  gainEssence(player, 1);
  say(state, "retire", `${player.name} retires ${def.name} for 1 Essence.`, { sourceId: def.id, targetId: player.id });
}

export function cardCount(): { total: number; starters: number; personal: number; evolutions: number; shared: number; corruption: number } {
  return {
    total: CARDS.length,
    starters: CARDS.filter((entry) => entry.collection === "Starter").length,
    personal: CARDS.filter((entry) => entry.collection === "Personal" && entry.kind !== "evolution").length,
    evolutions: CARDS.filter((entry) => entry.kind === "evolution").length,
    shared: CARDS.filter((entry) => ["Foundations", "Arcane Archives", "Artificer's Collection", "Forbidden Wing", "Legendary Collection"].includes(entry.collection ?? "")).length,
    corruption: CARDS.filter((entry) => entry.kind === "corruption").length,
  };
}

export function zonesOf(state: GameState): number {
  const listed = state.players.flatMap((player) => [...player.hand, ...player.deck, ...player.discard, ...player.equipped, ...player.exhausted, ...player.retired]);
  const attached = Object.values(state.cards).filter((entry) => entry.zone === "attached" || entry.zone === "resolving").map((entry) => entry.iid);
  return new Set([...listed, ...attached]).size;
}

export type { Command, CreateOptions, GameState };
