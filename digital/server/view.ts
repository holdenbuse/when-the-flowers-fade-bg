import { fadingLimit, finalBell } from "@/digital/engine/ops";
import { bossPreview } from "@/digital/content/boss-tactics";
import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";
import { CARD_BY_ID } from "@/digital/content/cards";
import { PASSIVES } from "@/digital/content/passives";
import { forecastQueuedBonus, presentIntention } from "@/digital/engine/enemy";
import { PURCHASE_CAP } from "@/digital/engine/economy";
import { drawableCount, fingerprint, roomChoices } from "@/digital/engine/game";
import { activeStoryId, isPersonalEffect, storyOffer } from "@/digital/engine/story";
import { blessingById, curseById } from "@/digital/content/advanced-magic";
import { ADVENTURE_MODIFIERS } from "@/digital/content/adventures";
import { ENDLESS_RULE } from "@/digital/content/endless";
import { FUSIONS } from "@/digital/content/fusions";
import { trainingPreset } from "@/digital/content/training";
import { storyById } from "@/lib/presentation/stories";
import { ESSENCE_CAP, HARMONY_CAP } from "@/digital/engine/ops";
import { ECONOMIES, EXTRACT_ESSENCE, RECOVER_HEAL } from "@/digital/engine/economy";
import { treasureById } from "@/digital/content/treasures";
import type { CardDef, DigitalSettings, EnemyState, GameEvent, GameState, HeroId, MarkKind, PlayerState } from "@/digital/engine/types";

export interface CardFace {
  iid: string;
  defId: string;
  name: string;
  text: string;
  ap: number;
  mana: number;
  essence: number;
  timing: string;
  kind: string;
  needsEnemy: boolean;
}

export interface DigitalView {
  id: string;
  you: string[];
  catalogVersion: string;
  rulesVersion: string;
  round: number;
  phase: string;
  fading: number;
  harmony: number;
  harmonyMax: number;
  essenceCap: number;
  /** AP a full turn refreshes. Fast travel spends all of it. */
  actionAp: number;
  restoreGoal: number;
  fightGoal: number;
  fadingLimit: number;
  restored: number;
  finalUnlocked: boolean;
  libraryDiscovered: boolean;
  encountersCleared: number;
  outcome: { kind: string; reason: string } | null;
  paused: boolean;
  activeMs: number;
  commandCount: number;
  generation: number;
  hash: string;
  tutorial: boolean;
  practice: boolean;
  /** Set only for a training lesson or chamber. Public adventures leave this null. */
  training: { heroId: HeroId; title: string; lesson: string; chamber?: boolean } | null;
  /** Set only for a custom adventure. A normal castle leaves this null. */
  adventure: { title: string; summary: string; qualifying: boolean; modifiers: string[]; enemyScale: number; advancedMagic: boolean; blessing: string | null; curse: string | null } | null;
  /** Set only for an endless run. A normal castle leaves this null. */
  endless: { floor: number; pending: boolean; recovered: boolean; studied: boolean; readyIds: string[]; rule: string } | null;
  /** Null unless Advanced Magic is on. An empty list means no pair is seated. */
  fusions: { id: string; name: string; ready: boolean; used: boolean; consent: string[] }[] | null;
  settings: DigitalSettings;
  storyId: string;
  storyTitle: string;
  /** Recent engine events for presentation. Private draws carry no card id for other seats. */
  events: PresentedEvent[];
  rooms: {
    id: string;
    name: string;
    kind: string;
    links: string[];
    discovered: boolean;
    restored: boolean;
    lost: boolean;
    cleared: boolean;
    progress: number;
    progressNeed: number;
    family: string;
    x: number;
    y: number;
    threat: string;
    rewardHint: string;
    retreated: boolean;
    roundsLeft: number | null;
    bell: { damage: number; due: number } | null;
    decision: string | null;
    preview: boolean;
    choices: { id: string; label: string; detail: string; legal: boolean; reason?: string }[];
    treasures: { id: string; name: string; text: string; rarity: string }[];
  }[];
  enemies: {
    id: string;
    defId: string;
    name: string;
    roomId: string;
    family: string;
    artKey: string;
    blurb: string;
    hp: number;
    maxHp: number;
    ward: number;
    marks: number;
    markKinds: Record<MarkKind, number>;
    defeated: boolean;
    boss: boolean;
    intention: string | null;
    intentionTargets: string[];
    intentionGlobal: boolean;
    phaseLabel: string | null;
    passiveText: string | null;
    forecast?: string;
  }[];
  players: {
    id: string;
    name: string;
    heroId: string;
    roomId: string;
    hp: number;
    maxHp: number;
    ward: number;
    ap: number;
    mana: number;
    essence: number;
    petal: number;
    momentum: number;
    fate: number;
    downed: boolean;
    finished: boolean;
    yours: boolean;
    handCount: number;
    deckCount: number;
    discardCount: number;
    recorded: string | null;
    signature: { progress: number; ready: boolean; used: boolean; consent: string[] } | null;
    purchases: number;
    purchaseCap: number;
    evolved: boolean;
    retiredOnce: boolean;
    drawable: number;
    /** Card definitions this seat still owns. Present for the viewer's own seats. */
    collectionIds?: string[];
    passive: { name: string; text: string; state: string; detail: string };
    hand?: CardFace[];
    equipped: { iid: string; name: string; text: string; used: boolean; charges: number | null; auto: boolean }[];
    reserve?: { iid: string; defId: string; name: string; text: string; kind: string }[];
    storyOffer?: { id: string; title: string; prompt: string; bossGate: boolean; choices: { id: string; label: string; consequence: string; personal: boolean }[] } | null;
    /** Equipped cosmetics for this seat. Filled by the session, never by the rules. */
    look?: { sprite: string | null; portrait: string | null; familiar: string | null; cardBack: string | null; title: string | null; cursor: string | null };
  }[];
  market: { id: string; title: string; offers: { id: string; defId: string; name: string; price: number; text: string; kind: string; owner: string | null; replacesId?: string; replacesName?: string }[] }[];
  pending: { kind: string; prompt: string; yours: boolean; seatIds: string[]; options: { id: string; label: string }[] } | null;
  log: { n: number; text: string }[];
  openSeats: { id: string; name: string; heroId: string }[];
}

export interface PresentedEvent {
  n: number;
  type: string;
  text: string;
  amount?: number;
  absorbed?: number;
  sourceId?: string;
  targetId?: string;
}

function privateDraw(state: GameState, event: GameEvent, yours: string[]): boolean {
  return event.type === "draw" && !yours.includes(event.targetId ?? "");
}

function eventText(state: GameState, event: GameEvent, yours: string[]): string {
  return privateDraw(state, event, yours) ? `${state.players.find((player) => player.id === event.targetId)?.name ?? "A character"} draws a card.` : event.text;
}

function presentEvent(state: GameState, event: GameEvent, yours: string[]): PresentedEvent {
  const hidden = privateDraw(state, event, yours);
  return {
    n: event.n,
    type: event.type,
    text: eventText(state, event, yours),
    ...(event.amount !== undefined ? { amount: event.amount } : {}),
    ...(event.absorbed !== undefined ? { absorbed: event.absorbed } : {}),
    ...(event.sourceId !== undefined && !hidden ? { sourceId: event.sourceId } : {}),
    ...(event.targetId !== undefined ? { targetId: event.targetId } : {}),
  };
}

function pendingView(state: GameState, yours: string[]): DigitalView["pending"] {
  const pending = state.pending;
  if (!pending) return null;
  if (pending.kind === "option") {
    return { kind: pending.kind, prompt: pending.prompt, yours: yours.includes(pending.seatId), seatIds: yours.filter((id) => id === pending.seatId), options: pending.options };
  }
  if (pending.kind === "consent") {
    return {
      kind: pending.kind,
      prompt: pending.prompt,
      yours: pending.seatIds.some((id) => yours.includes(id) && !pending.answers[id]),
      seatIds: pending.seatIds.filter((id) => yours.includes(id) && !pending.answers[id]),
      options: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }],
    };
  }
  return {
    kind: pending.kind,
    prompt: pending.prompt,
    yours: pending.seatIds.some((id) => yours.includes(id) && !pending.passed.includes(id)),
    seatIds: pending.seatIds.filter((id) => yours.includes(id) && !pending.passed.includes(id)),
    options: [{ id: "pass", label: "Pass" }],
  };
}

function roomPoint(index: number): { x: number; y: number } {
  const cols = 4;
  const row = Math.floor(index / cols);
  const col = index % cols;
  return { x: row % 2 === 0 ? col : cols - 1 - col, y: row };
}

function enemyFace(enemy: EnemyState): Pick<DigitalView["enemies"][number], "artKey" | "blurb" | "phaseLabel" | "passiveText" | "marks"> {
  const marks = enemy.genericMarks + Object.values(enemy.marks).reduce((sum, value) => sum + value, 0);
  if (enemy.boss) {
    const boss = BOSSES.find((entry) => entry.id === enemy.defId);
    const phase = boss?.phases.find((entry) => entry.id === enemy.phaseId);
    return { artKey: enemy.defId, blurb: boss?.publicBlurb ?? enemy.name, phaseLabel: phase?.label ?? null, passiveText: bossPreview(enemy.defId, enemy.phaseId) || phase?.passive || null, marks };
  }
  const def = ENEMIES.find((entry) => entry.id === enemy.defId);
  return { artKey: def?.artKey ?? `enemy-${enemy.defId.toLowerCase()}`, blurb: def?.publicBlurb ?? enemy.name, phaseLabel: null, passiveText: null, marks };
}

function passiveState(state: GameState, player: PlayerState): { name: string; text: string; state: string; detail: string } {
  const def = PASSIVES[player.heroId as HeroId];
  const fighting = state.enemies.some((enemy) => !enemy.defeated && enemy.hp > 0 && enemy.roomId === player.roomId);
  let mode = "waiting";
  let detail = def.conditions;
  if (player.passiveSilenced) {
    mode = "silenced";
    detail = "The innate ability is silenced.";
  } else if (player.combatLocked) {
    mode = "waiting";
    detail = "Revived. Fighting waits until the next action phase. Movement is allowed.";
  } else if (player.heroId === "old-stranger") {
    if (!fighting) {
      mode = "waiting";
      detail = "Foresight is read during a fight.";
    } else if (!player.inspectUsed) mode = "available";
    else if (!player.delayUsed && player.fate > 0) {
      mode = "available";
      detail = "The forecast is already read. 1 Fate can delay an intention.";
    } else if (!player.delayUsed && player.fate < 1) {
      mode = "insufficient";
      detail = "Delay costs 1 Fate.";
    } else mode = "used";
  } else if (player.heroId === "arthur") {
    mode = player.recordUsed ? "used" : fighting ? "available" : "waiting";
    detail = player.recorded ? `Recorded: ${player.recorded}. ${def.conditions}` : def.conditions;
  } else {
    const used = player.passiveUsed[player.heroId === "white-prince" ? "prince" : player.heroId];
    mode = used ? "used" : fighting ? "available" : "waiting";
  }
  return { name: def.name, text: def.text, state: mode, detail };
}

function face(def: CardDef, iid: string): CardFace {
  const needsEnemy = def.steps.some((step) => step.op === "damage" || step.op === "mark" || step.op === "consume" || step.op === "convert" || step.op === "echo");
  return { iid, defId: def.id, name: def.name, text: def.text, ap: def.ap, mana: def.mana, essence: def.essence, timing: def.timing, kind: def.kind, needsEnemy };
}

function handOf(state: GameState, player: PlayerState): CardFace[] {
  return player.hand.flatMap((iid) => {
    const inst = state.cards[iid];
    const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
    return def ? [face(def, iid)] : [];
  });
}

function lockedChoice(id: "restore" | "essence" | "recover", label: string, detail: string, reason: string) {
  return { id, label, detail, legal: false, reason };
}

/** Legal choices come from the rules. Locked ones stay visible so a hero can see why Restore, Recover, or Extract is missing. */
function presentedRoomChoices(state: GameState, room: GameState["rooms"][number]) {
  if (!room.discovered || room.kind === "entrance" || room.kind === "final" || room.kind === "risk" || !room.eligible) return [];
  if (room.decision && room.decision !== "pending") return [];
  if (room.decision === "pending") {
    const choices = roomChoices(state, room.id);
    const ids = new Set(choices.map((choice) => choice.id));
    const extra = [];
    if (!ids.has("essence")) extra.push(lockedChoice("essence", "Extract Essence", `Gain ${EXTRACT_ESSENCE} Essence. This room can never be restored.`, "Extract Essence arrives with the Artificer's Collection."));
    if (!ids.has("recover")) extra.push(lockedChoice("recover", "Recover", `Each standing hero here heals ${RECOVER_HEAL}. This room can never be restored.`, "Recover arrives with the Artificer's Collection."));
    return [...choices, ...extra];
  }
  const fighting = state.enemies.some((enemy) => !enemy.defeated && enemy.hp > 0 && enemy.roomId === room.id);
  const reason = room.kind === "research" && room.progress < room.progressNeed ? "Finish the research first." : fighting || !room.cleared ? "Clear this room first." : null;
  if (!reason) return [];
  const rich = state.settings.complexity >= 3;
  return [
    lockedChoice("restore", "Restore", "Counts toward the final chamber.", reason),
    lockedChoice("essence", "Extract Essence", `Gain ${EXTRACT_ESSENCE} Essence. This room can never be restored.`, rich ? reason : "Extract Essence arrives with the Artificer's Collection."),
    lockedChoice("recover", "Recover", `Each standing hero here heals ${RECOVER_HEAL}. This room can never be restored.`, rich ? reason : "Recover arrives with the Artificer's Collection."),
  ];
}

export function project(sessionId: string, state: GameState, controllerId: string, activeMs: number): DigitalView {
  const yours = state.players.filter((player) => player.controllerId === controllerId).map((player) => player.id);
  const inspected = state.players.some((player) => yours.includes(player.id) && player.heroId === "old-stranger" && player.forecastSeen);
  return {
    id: sessionId,
    you: yours,
    catalogVersion: state.catalogVersion,
    rulesVersion: state.rulesVersion,
    round: state.round,
    phase: state.phase,
    fading: state.fading,
    harmony: state.harmony,
    harmonyMax: HARMONY_CAP,
    essenceCap: ESSENCE_CAP,
    actionAp: ECONOMIES[state.economy].refreshAp,
    restoreGoal: state.restoreGoal,
    fightGoal: state.fightGoal ?? 1,
    fadingLimit: fadingLimit(state),
    restored: state.rooms.filter((room) => room.eligible && room.restored).length,
    finalUnlocked: state.finalUnlocked,
    libraryDiscovered: state.libraryDiscovered,
    encountersCleared: state.encountersCleared,
    outcome: state.outcome,
    paused: state.paused,
    activeMs,
    commandCount: state.commandCount,
    generation: 0,
    hash: fingerprint(state),
    tutorial: state.tutorial,
    storyId: activeStoryId(state),
    storyTitle: storyById(activeStoryId(state))?.title ?? "The castle",
    practice: state.practice,
    training: (() => {
      if (!state.training) return null;
      const preset = trainingPreset(state.training);
      return {
        heroId: state.training,
        title: state.trainingTitle ?? preset?.title ?? "Training",
        lesson: state.trainingLesson ?? preset?.lesson ?? "",
        ...(state.chamber ? { chamber: true } : {}),
      };
    })(),
    adventure: state.adventure ? {
      title: state.adventure.title,
      summary: state.adventure.summary,
      qualifying: state.adventure.qualifying,
      modifiers: state.adventure.modifiers.map((id) => ADVENTURE_MODIFIERS.find((entry) => entry.id === id)?.name ?? id),
      enemyScale: state.adventure.enemyScale,
      advancedMagic: state.adventure.advancedMagic,
      blessing: state.adventure.advancedMagic && state.adventure.blessingId ? blessingById(state.adventure.blessingId)?.name ?? null : null,
      curse: state.adventure.advancedMagic && state.adventure.curseId ? curseById(state.adventure.curseId)?.name ?? null : null,
    } : null,
    endless: state.endless ? {
      floor: state.endless.floor,
      pending: state.endless.pending,
      recovered: state.endless.recovered,
      studied: state.endless.studied,
      readyIds: state.endless.ready,
      rule: ENDLESS_RULE,
    } : null,
    fusions: state.adventure?.advancedMagic ? FUSIONS.flatMap((fusion) => {
      const members = fusion.heroes.map((heroId) => state.players.find((entry) => entry.heroId === heroId && entry.controllerId !== "open"));
      if (members.some((entry) => !entry)) return [];
      const used = state.fusionsUsed?.includes(fusion.id) ?? false;
      const ready = !used && members.every((entry) => (entry?.signature?.progress ?? 0) >= 1 && !entry?.downed);
      return [{ id: fusion.id, name: fusion.name, ready, used, consent: [...(state.fusionConsent?.[fusion.id] ?? [])] }];
    }) : null,
    settings: state.settings,
    events: state.log.slice(-40).map((event) => presentEvent(state, event, yours)),
    rooms: state.rooms.map((room, index) => {
      const adjacent = state.rooms.some((other) => other.discovered && other.links.includes(room.id));
      const visible = room.discovered || adjacent;
      return {
        id: room.id,
        name: room.discovered ? room.name : "Unexplored",
        kind: visible ? room.kind : "unknown",
        links: room.links,
        discovered: room.discovered,
        restored: room.restored,
        lost: room.lost,
        cleared: room.cleared,
        progress: room.discovered ? room.progress : 0,
        progressNeed: room.discovered ? room.progressNeed : 0,
        family: visible ? room.family : "unknown",
        threat: visible ? room.threat : "unknown",
        rewardHint: visible ? room.rewardHint : "",
        retreated: Boolean(room.retreated),
        bell: room.discovered ? finalBell(state, room) : null,
        roundsLeft: !room.discovered || room.cleared || state.fixture || state.tutorial || state.training ? null :
          (state.settings.difficulty >= 4 ? 4 : 6) - (room.combatRounds ?? 0) % (state.settings.difficulty >= 4 ? 4 : 6),
        decision: room.discovered ? room.decision : null,
        preview: !room.discovered && adjacent,
        choices: presentedRoomChoices(state, room),
        treasures: room.discovered && room.treasure && !room.treasure.claimed
          ? room.treasure.offers.flatMap((id) => {
            const treasure = treasureById(id);
            return treasure ? [{ id: treasure.id, name: treasure.name, text: treasure.text, rarity: treasure.rarity }] : [];
          })
          : [],
        ...(room.position ?? roomPoint(index)),
      };
    }),
    enemies: state.enemies.map((enemy) => ({
      id: enemy.id, defId: enemy.defId, name: enemy.name, roomId: enemy.roomId, family: enemy.family,
      hp: enemy.hp, maxHp: enemy.maxHp, ward: enemy.ward, defeated: enemy.defeated, boss: enemy.boss,
      intention: presentIntention(state, enemy.intention, enemy.nextDamageBonus), intentionTargets: enemy.intention?.targetIds ?? [], intentionGlobal: enemy.intention?.global ?? false,
      markKinds: { ...enemy.marks }, ...enemyFace(enemy),
      ...(inspected && enemy.forecast ? { forecast: presentIntention(state, enemy.forecast, forecastQueuedBonus(enemy)) ?? undefined } : {}),
    })),
    players: state.players.map((player) => {
      const owned = player.controllerId === controllerId;
      return {
        id: player.id, name: player.name, heroId: player.heroId, roomId: player.roomId, hp: player.hp, maxHp: player.maxHp,
        ward: player.ward, ap: player.ap, mana: player.mana, essence: player.essence, petal: player.petal, momentum: player.momentum,
        fate: player.fate, downed: player.downed, finished: player.finished, yours: owned, handCount: player.hand.length,
        signature: state.adventure?.advancedMagic && player.signature
          ? { progress: player.signature.progress, ready: player.signature.ready, used: player.signature.used, consent: [...player.signature.consent] }
          : null,
        deckCount: player.deck.length, discardCount: player.discard.length, recorded: player.recorded,
        purchases: player.purchases, purchaseCap: PURCHASE_CAP, evolved: player.evolved, retiredOnce: player.retiredOnce, drawable: drawableCount(state, player),
        ...(owned ? { collectionIds: [...new Set([...player.hand, ...player.deck, ...player.discard, ...player.equipped].flatMap((iid) => {
          const id = state.cards[iid]?.defId;
          return id ? [id] : [];
        }))] } : {}),
        passive: passiveState(state, player),
        ...(owned ? { hand: handOf(state, player) } : {}),
        ...(owned ? { reserve: player.discard.flatMap((iid) => {
          const inst = state.cards[iid];
          const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
          if (!inst || !def || (def.kind !== "equipment" && def.kind !== "enchant")) return [];
          return [{ iid, defId: def.id, name: def.name, text: def.text, kind: def.kind }];
        }) } : {}),
        ...(owned ? { storyOffer: (() => {
          const offer = storyOffer(state, player);
          if (!offer) return null;
          return {
            id: offer.id,
            title: offer.title,
            prompt: offer.prompt,
            bossGate: offer.bossGate,
            choices: offer.choices.map((choice) => ({ id: choice.id, label: choice.label, consequence: choice.consequence, personal: isPersonalEffect(choice.effect) })),
          };
        })() } : {}),
        equipped: player.equipped.flatMap((iid) => {
          const inst = state.cards[iid];
          const def = inst ? CARD_BY_ID.get(inst.defId) : undefined;
          if (!inst || !def || def.kind !== "equipment") return [];
          return [{ iid, name: def.name, text: def.text, used: Boolean(inst.usedThisRound), charges: inst.charges ?? null, auto: Boolean(def.auto) }];
        }),
      };
    }),
    market: state.market.map((row) => ({
      id: row.id,
      title: row.title,
      offers: row.offers.flatMap((offer) => {
        const def = CARD_BY_ID.get(offer.defId);
        return def ? [{ id: offer.id, defId: def.id, name: def.name, price: offer.price, text: def.text, kind: def.kind, owner: def.owner, ...(def.replaces ? { replacesId: def.replaces, replacesName: CARD_BY_ID.get(def.replaces)?.name } : {}) }] : [];
      }),
    })),
    pending: pendingView(state, yours),
    log: state.log.slice(-12).map((event) => ({ n: event.n, text: eventText(state, event, yours) })),
    openSeats: state.players.filter((player) => player.controllerId === "open").map((player) => ({ id: player.id, name: player.name, heroId: player.heroId })),
  };
}
