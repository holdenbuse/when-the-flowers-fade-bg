import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";
import { CARD_BY_ID } from "@/digital/content/cards";
import { fingerprint } from "@/digital/engine/game";
import type { CardDef, DigitalSettings, EnemyState, GameEvent, GameState, MarkKind, PlayerState } from "@/digital/engine/types";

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
  restoreGoal: number;
  restored: number;
  finalUnlocked: boolean;
  libraryDiscovered: boolean;
  encountersCleared: number;
  outcome: { kind: string; reason: string } | null;
  paused: boolean;
  activeMs: number;
  commandCount: number;
  hash: string;
  tutorial: boolean;
  practice: boolean;
  settings: DigitalSettings;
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
    hand?: CardFace[];
  }[];
  market: { id: string; title: string; offers: { id: string; defId: string; name: string; price: number; text: string; kind: string }[] }[];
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
    return { artKey: enemy.defId, blurb: boss?.publicBlurb ?? enemy.name, phaseLabel: phase?.label ?? null, passiveText: phase?.passive ?? null, marks };
  }
  const def = ENEMIES.find((entry) => entry.id === enemy.defId);
  return { artKey: def?.artKey ?? `enemy-${enemy.defId.toLowerCase()}`, blurb: def?.publicBlurb ?? enemy.name, phaseLabel: null, passiveText: null, marks };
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
    restoreGoal: state.restoreGoal,
    restored: state.rooms.filter((room) => room.eligible && room.restored).length,
    finalUnlocked: state.finalUnlocked,
    libraryDiscovered: state.libraryDiscovered,
    encountersCleared: state.encountersCleared,
    outcome: state.outcome,
    paused: state.paused,
    activeMs,
    commandCount: state.commandCount,
    hash: fingerprint(state),
    tutorial: state.tutorial,
    practice: state.practice,
    settings: state.settings,
    events: state.log.slice(-40).map((event) => presentEvent(state, event, yours)),
    rooms: state.rooms.map((room, index) => ({
      id: room.id, name: room.name, kind: room.kind, links: room.links, discovered: room.discovered,
      restored: room.restored, lost: room.lost, cleared: room.cleared, progress: room.progress, progressNeed: room.progressNeed,
      family: room.family, ...roomPoint(index),
    })),
    enemies: state.enemies.map((enemy) => ({
      id: enemy.id, defId: enemy.defId, name: enemy.name, roomId: enemy.roomId, family: enemy.family,
      hp: enemy.hp, maxHp: enemy.maxHp, ward: enemy.ward, defeated: enemy.defeated, boss: enemy.boss,
      intention: enemy.intention?.text ?? null, intentionTargets: enemy.intention?.targetIds ?? [], intentionGlobal: enemy.intention?.global ?? false,
      markKinds: { ...enemy.marks }, ...enemyFace(enemy),
      ...(inspected && enemy.forecast ? { forecast: enemy.forecast.text } : {}),
    })),
    players: state.players.map((player) => {
      const owned = player.controllerId === controllerId;
      return {
        id: player.id, name: player.name, heroId: player.heroId, roomId: player.roomId, hp: player.hp, maxHp: player.maxHp,
        ward: player.ward, ap: player.ap, mana: player.mana, essence: player.essence, petal: player.petal, momentum: player.momentum,
        fate: player.fate, downed: player.downed, finished: player.finished, yours: owned, handCount: player.hand.length,
        deckCount: player.deck.length, ...(owned ? { hand: handOf(state, player) } : {}),
      };
    }),
    market: state.market.map((row) => ({
      id: row.id,
      title: row.title,
      offers: row.offers.flatMap((offer) => {
        const def = CARD_BY_ID.get(offer.defId);
        return def ? [{ id: offer.id, defId: def.id, name: def.name, price: offer.price, text: def.text, kind: def.kind }] : [];
      }),
    })),
    pending: pendingView(state, yours),
    log: state.log.slice(-12).map((event) => ({ n: event.n, text: eventText(state, event, yours) })),
    openSeats: state.players.filter((player) => player.controllerId === "open").map((player) => ({ id: player.id, name: player.name, heroId: player.heroId })),
  };
}
