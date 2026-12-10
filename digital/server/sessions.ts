import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { applyCommand, createGame, fingerprint } from "@/digital/engine/game";
import type { Command, CreateOptions, DigitalSettings, GameState, HeroId } from "@/digital/engine/types";
import { project, type DigitalView } from "@/digital/server/view";

const RUNTIME = join(process.cwd(), "digital", "store", "runtime");

interface Held {
  id: string;
  options: CreateOptions;
  state: GameState;
  activeMs: number;
  touchedAt: number;
}

const bag = globalThis as unknown as { __wtffDigital?: Map<string, Held> };

function sessions(): Map<string, Held> {
  if (!bag.__wtffDigital) bag.__wtffDigital = new Map();
  return bag.__wtffDigital;
}

function touch(held: Held): void {
  const now = Date.now();
  if (held.touchedAt > 0) held.activeMs += Math.max(0, now - held.touchedAt);
  held.touchedAt = now;
}

function viewOf(held: Held, controllerId: string): DigitalView {
  return project(held.id, held.state, controllerId, held.activeMs);
}

function persist(held: Held): void {
  mkdirSync(RUNTIME, { recursive: true });
  writeFileSync(join(RUNTIME, `${held.id}.json`), JSON.stringify({ options: held.options, state: held.state, activeMs: held.activeMs }));
}

function remember(held: Held): Held {
  sessions().set(held.id, held);
  return held;
}

export function createDigital(input: {
  controllerId: string;
  settings: DigitalSettings;
  heroes: HeroId[];
  open?: number;
  seed?: string;
  tutorial?: boolean;
  practice?: boolean;
}): { id: string; view: DigitalView } {
  const heroes = input.heroes.slice(0, 6);
  if (heroes.length < 1) throw new Error("Choose at least one hero.");
  const open = Math.max(0, Math.min(6 - heroes.length, input.open ?? 0));
  const taken = new Set(heroes);
  const extras = HERO_ORDER.filter((hero) => !taken.has(hero)).slice(0, open);
  const seats = [
    ...heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: input.controllerId, name: HERO_NAME[heroId] })),
    ...extras.map((heroId, index) => ({ id: `p${heroes.length + index + 1}`, heroId, controllerId: "open", name: HERO_NAME[heroId] })),
  ];
  const options: CreateOptions = {
    seed: input.seed || randomUUID(),
    settings: input.settings,
    seats,
    tutorial: Boolean(input.tutorial),
    practice: Boolean(input.practice),
  };
  const held = remember({ id: randomUUID(), options, state: createGame(options), activeMs: 0, touchedAt: Date.now() });
  persist(held);
  return { id: held.id, view: viewOf(held, input.controllerId) };
}

export function readDigital(id: string, controllerId: string): DigitalView | null {
  const held = load(id);
  if (!held) return null;
  if (!held.state.players.some((player) => player.controllerId === controllerId || player.controllerId === "open")) return null;
  touch(held);
  return viewOf(held, controllerId);
}

export function listDigital(controllerId: string): { id: string; round: number; phase: string }[] {
  return [...sessions().values()]
    .filter((held) => held.state.players.some((player) => player.controllerId === controllerId))
    .map((held) => ({ id: held.id, round: held.state.round, phase: held.state.phase }));
}

export function commandDigital(id: string, controllerId: string, command: Command, seatId: string): { ok: boolean; view: DigitalView; error?: string; message?: string; hash: string } {
  const held = load(id);
  if (!held) return { ok: false, view: emptyView(id), error: "missing", message: "This digital adventure is not on this server.", hash: "" };
  const seat = held.state.players.find((player) => player.id === seatId);
  if (!seat || seat.controllerId !== controllerId) {
    return { ok: false, view: viewOf(held, controllerId), error: "seat", message: "That seat is not yours.", hash: fingerprint(held.state) };
  }
  const before = fingerprint(held.state);
  const result = applyCommand(held.state, command, seatId);
  if (!result.ok) {
    return { ok: false, view: viewOf(held, controllerId), error: result.error, message: result.message, hash: before };
  }
  held.state = result.state;
  touch(held);
  persist(held);
  return { ok: true, view: viewOf(held, controllerId), hash: fingerprint(held.state) };
}

export function joinDigital(id: string, controllerId: string): { ok: boolean; view: DigitalView; message?: string } {
  const held = load(id);
  if (!held) return { ok: false, view: emptyView(id), message: "This digital adventure is not on this server." };
  if (held.state.players.some((player) => player.controllerId === controllerId)) return { ok: true, view: viewOf(held, controllerId) };
  const open = held.state.players.find((player) => player.controllerId === "open");
  if (!open) return { ok: false, view: viewOf(held, controllerId), message: "Every seat is taken." };
  open.controllerId = controllerId;
  held.options.seats = held.options.seats.map((seat) => seat.id === open.id ? { ...seat, controllerId } : seat);
  touch(held);
  persist(held);
  return { ok: true, view: viewOf(held, controllerId) };
}

export function resetDigital(id: string, controllerId: string): DigitalView | null {
  const held = load(id);
  if (!held) return null;
  if (!held.state.players.some((player) => player.controllerId === controllerId)) return null;
  held.state = createGame(held.options);
  held.activeMs = 0;
  held.touchedAt = Date.now();
  persist(held);
  return viewOf(held, controllerId);
}

function load(id: string): Held | null {
  const live = sessions().get(id);
  if (live) return live;
  try {
    const parsed = JSON.parse(readFileSync(join(RUNTIME, `${id}.json`), "utf8")) as { options: CreateOptions; state: GameState; activeMs: number };
    return remember({ id, options: parsed.options, state: parsed.state, activeMs: parsed.activeMs ?? 0, touchedAt: Date.now() });
  } catch {
    return null;
  }
}

function emptyView(id: string): DigitalView {
  return project(id, createGame({ seed: "empty", settings: { difficulty: 1, complexity: 1, durationRooms: 4 }, seats: [{ id: "p1", heroId: "orin", controllerId: "none" }] }), "none", 0);
}
