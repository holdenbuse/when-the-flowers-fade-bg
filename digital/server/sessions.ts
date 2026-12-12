import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { applyCommand, createGame, fingerprint } from "@/digital/engine/game";
import { CATALOG_VERSION, RULES_VERSION, SCHEMA_VERSION, type Command, type CreateOptions, type DigitalSettings, type GameState, type HeroId } from "@/digital/engine/types";
import { project, type DigitalView } from "@/digital/server/view";

const RUNTIME = join(process.cwd(), "digital", "store", "runtime");
const FALLBACK = join(tmpdir(), "wtff-digital");
const DIRS = [RUNTIME, FALLBACK];

interface Saved {
  options: CreateOptions;
  state: GameState;
  activeMs: number;
}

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

async function remote() {
  if (process.env.VERCEL !== "1") return null;
  try {
    const { getCache } = await import("@vercel/functions");
    return getCache({ namespace: "wtff-digital" });
  } catch {
    return null;
  }
}

async function persist(held: Held): Promise<void> {
  const saved: Saved = { options: held.options, state: held.state, activeMs: held.activeMs };
  for (const dir of DIRS) {
    try {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `${held.id}.json`), JSON.stringify(saved));
      break;
    } catch {
      // A read-only disk must not erase the reply. Memory still has the adventure.
    }
  }
  try {
    const store = await remote();
    if (!store) return;
    await store.set(`game:${held.id}`, saved, { ttl: 60 * 60 * 12, name: "digital-game" });
    const owners = [...new Set(held.state.players.map((player) => player.controllerId).filter((id) => id && id !== "open"))];
    for (const owner of owners) {
      const key = `owner:${owner}`;
      const current = ((await store.get(key)) as string[] | null) ?? [];
      if (!current.includes(held.id)) await store.set(key, [...current, held.id], { ttl: 60 * 60 * 12, name: "digital-owner" });
    }
  } catch {
    // The browser still receives the adventure that is already in memory.
  }
}

function supported(state: GameState): boolean {
  return state.schemaVersion === SCHEMA_VERSION && state.rulesVersion === RULES_VERSION && state.catalogVersion === CATALOG_VERSION;
}

function remember(held: Held): Held | null {
  if (!supported(held.state)) return null;
  sessions().set(held.id, held);
  return held;
}

export async function createDigital(input: {
  controllerId: string;
  settings: DigitalSettings;
  heroes: HeroId[];
  open?: number;
  seed?: string;
  tutorial?: boolean;
  practice?: boolean;
}): Promise<{ id: string; view: DigitalView }> {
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
  if (!held) throw new Error("This engine cannot start a game on the current rules version.");
  await persist(held);
  return { id: held.id, view: viewOf(held, input.controllerId) };
}

export async function readDigital(id: string, controllerId: string): Promise<DigitalView | null> {
  const held = await load(id);
  if (!held) return null;
  if (!held.state.players.some((player) => player.controllerId === controllerId || player.controllerId === "open")) return null;
  touch(held);
  return viewOf(held, controllerId);
}

export async function listDigital(controllerId: string): Promise<{ id: string; round: number; phase: string }[]> {
  const listed = [...sessions().values()]
    .filter((held) => held.state.players.some((player) => player.controllerId === controllerId))
    .map((held) => ({ id: held.id, round: held.state.round, phase: held.state.phase }));
  try {
    const store = await remote();
    const ids = store ? ((await store.get(`owner:${controllerId}`)) as string[] | null) ?? [] : [];
    for (const id of ids) {
      if (listed.some((entry) => entry.id === id)) continue;
      const held = await load(id);
      if (held?.state.players.some((player) => player.controllerId === controllerId)) listed.push({ id, round: held.state.round, phase: held.state.phase });
    }
  } catch {
    // The in-memory list is still a complete answer on this server.
  }
  return listed;
}

export async function commandDigital(id: string, controllerId: string, command: Command, seatId: string): Promise<{ ok: boolean; view: DigitalView; error?: string; message?: string; hash: string }> {
  const held = await load(id);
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
  await persist(held);
  return { ok: true, view: viewOf(held, controllerId), hash: fingerprint(held.state) };
}

export async function joinDigital(id: string, controllerId: string): Promise<{ ok: boolean; view: DigitalView; message?: string }> {
  const held = await load(id);
  if (!held) return { ok: false, view: emptyView(id), message: "This digital adventure is not on this server." };
  if (held.state.players.some((player) => player.controllerId === controllerId)) return { ok: true, view: viewOf(held, controllerId) };
  const open = held.state.players.find((player) => player.controllerId === "open");
  if (!open) return { ok: false, view: viewOf(held, controllerId), message: "Every seat is taken." };
  open.controllerId = controllerId;
  held.options.seats = held.options.seats.map((seat) => seat.id === open.id ? { ...seat, controllerId } : seat);
  touch(held);
  await persist(held);
  return { ok: true, view: viewOf(held, controllerId) };
}

export async function deleteDigital(id: string, controllerId: string): Promise<boolean> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return false;
  const held = await load(id);
  if (!held) return false;
  if (!held.state.players.some((player) => player.controllerId === controllerId)) return false;
  sessions().delete(id);
  for (const dir of DIRS) {
    try {
      unlinkSync(join(dir, `${id}.json`));
    } catch {
      // This directory already has no copy.
    }
  }
  try {
    const store = await remote();
    if (!store) return true;
    await store.delete(`game:${id}`);
    const owners = [...new Set(held.state.players.map((player) => player.controllerId).filter((owner) => owner && owner !== "open"))];
    for (const owner of owners) {
      const key = `owner:${owner}`;
      const current = ((await store.get(key)) as string[] | null) ?? [];
      await store.set(key, current.filter((entry) => entry !== id), { ttl: 60 * 60 * 12, name: "digital-owner" });
    }
  } catch {
    // Memory and disk no longer have the adventure.
  }
  return true;
}

export async function resetDigital(id: string, controllerId: string): Promise<DigitalView | null> {
  const held = await load(id);
  if (!held) return null;
  if (!held.state.players.some((player) => player.controllerId === controllerId)) return null;
  held.state = createGame(held.options);
  held.activeMs = 0;
  held.touchedAt = Date.now();
  await persist(held);
  return viewOf(held, controllerId);
}

async function load(id: string): Promise<Held | null> {
  const live = sessions().get(id);
  if (live) return supported(live.state) ? live : null;
  for (const dir of DIRS) {
    try {
      const parsed = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Saved;
      if (!parsed?.state || !parsed.options) continue;
      const held = remember({ id, options: parsed.options, state: parsed.state, activeMs: parsed.activeMs ?? 0, touchedAt: Date.now() });
      if (held) return held;
    } catch {
      // This directory does not have the adventure.
    }
  }
  try {
    const store = await remote();
    const parsed = store ? ((await store.get(`game:${id}`)) as Saved | null) : null;
    if (!parsed?.state || !parsed.options) return null;
    return remember({ id, options: parsed.options, state: parsed.state, activeMs: parsed.activeMs ?? 0, touchedAt: Date.now() });
  } catch {
    return null;
  }
}

function emptyView(id: string): DigitalView {
  return project(id, createGame({ seed: "empty", settings: { difficulty: 1, complexity: 1, durationRooms: 4 }, seats: [{ id: "p1", heroId: "orin", controllerId: "none" }] }), "none", 0);
}
