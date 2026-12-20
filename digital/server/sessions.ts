import { ordered } from "@/digital/server/authority";
import { databaseConfigured } from "@/lib/server/db";
import { adventureSql } from "@/lib/memories/postgres";
import { randomUUID } from "node:crypto";
import { mkdirSync, renameSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { diagnoseAdventure } from "@/digital/content/adventures";
import { diagnoseEndless } from "@/digital/content/endless";
import { diagnoseChamber } from "@/digital/content/training-chamber";
import { TRAINING_SETTINGS, trainingPreset } from "@/digital/content/training";
import { applyCommand, createGame, fingerprint } from "@/digital/engine/game";
import { CATALOG_VERSION, RULES_VERSION, SCHEMA_VERSION, type Command, type CreateOptions, type DigitalSettings, type GameState, type HeroId } from "@/digital/engine/types";
import { project, type DigitalView } from "@/digital/server/view";
import { beginAssignment, beginLedger, endAssignment, noteAbandon, noteProgress } from "@/lib/memories/play";
import { isProfileId } from "@/lib/memories/observe";
import { memoriesRepository } from "@/lib/memories/runtime";
import type { SessionLedger } from "@/lib/memories/types";
import { lookFor, type SeatLook } from "@/lib/presentation/wardrobe";

const RUNTIME = join(process.cwd(), "digital", "store", "runtime");
const FALLBACK = join(tmpdir(), "wtff-digital");
const DIRS = [RUNTIME, FALLBACK];

interface Saved {
  options: CreateOptions;
  state: GameState;
  activeMs: number;
  touchedAt?: number;
  ledger?: SessionLedger;
  generation?: number;
}

interface Held {
  id: string;
  options: CreateOptions;
  state: GameState;
  activeMs: number;
  touchedAt: number;
  ledger: SessionLedger;
  generation?: number;
  looks?: Record<string, SeatLook>;
}

const bag = globalThis as unknown as { __wtffDigital?: Map<string, Held> };

function sessions(): Map<string, Held> {
  if (!bag.__wtffDigital) bag.__wtffDigital = new Map();
  return bag.__wtffDigital;
}

function touch(held: Held): void {
  const now = Date.now();
  if (held.touchedAt > 0) held.activeMs += Math.min(60000, Math.max(0, now - held.touchedAt));
  held.touchedAt = now;
}

async function refreshLooks(held: Held): Promise<void> {
  const ids = [...new Set(held.state.players.map((player) => player.controllerId).filter(isProfileId))];
  if (ids.length === 0) {
    held.looks = {};
    return;
  }
  try {
    held.looks = await memoriesRepository().transaction(async (tx) => {
      const looks: Record<string, SeatLook> = {};
      for (const id of ids) {
        const profile = await tx.getProfile(id);
        if (!profile) continue;
        for (const player of held.state.players) {
          if (player.controllerId === id) looks[player.id] = lookFor(profile, player.heroId);
        }
      }
      return looks;
    });
  } catch {
    held.looks = held.looks ?? {};
  }
}

async function viewOf(held: Held, controllerId: string): Promise<DigitalView> {
  await refreshLooks(held);
  const view = project(held.id, held.state, controllerId, held.activeMs);
  view.generation = held.generation ?? 0;
  const looks = held.looks ?? {};
  view.players = view.players.map((player) => (looks[player.id] ? { ...player, look: looks[player.id] } : player));
  return view;
}

/** A browser cookie can stand in for the profile that was seated when the adventure started. */
function actorId(held: Held, controllerId: string): string {
  return held.options.browserKeys?.[controllerId] ?? controllerId;
}

function seated(held: Held, controllerId: string): boolean {
  const actor = actorId(held, controllerId);
  return held.state.players.some((player) => player.controllerId === actor);
}

function canSee(held: Held, controllerId: string): boolean {
  return seated(held, controllerId) || held.state.players.some((player) => player.controllerId === "open");
}

function grantBrowser(held: Held, browserId: string | undefined, controllerId: string): boolean {
  if (!browserId || browserId === controllerId || controllerId === "open") return false;
  if (!held.state.players.some((player) => player.controllerId === controllerId)) return false;
  if (held.options.browserKeys?.[browserId] === controllerId) return false;
  held.options.browserKeys = { ...held.options.browserKeys, [browserId]: controllerId };
  return true;
}

function ownersOf(held: Held): string[] {
  const owners = new Set(held.state.players.map((player) => player.controllerId).filter((id) => id && id !== "open"));
  for (const [browserId, controllerId] of Object.entries(held.options.browserKeys ?? {})) {
    if (owners.has(controllerId)) owners.add(browserId);
  }
  return [...owners];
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
  const saved: Saved = { options: held.options, state: held.state, activeMs: held.activeMs, touchedAt: held.touchedAt, ledger: held.ledger, generation: held.generation ?? 0 };
  if (databaseConfigured()) {
    const sql = adventureSql();
    await sql`insert into memories.digital_adventures (id, owners, snapshot)
      values (${held.id}, ${ownersOf(held)}, ${JSON.stringify(saved)}::text::jsonb)
      on conflict (id) do update set owners = excluded.owners, snapshot = excluded.snapshot, updated_at = now()`;
    return;
  }
  for (const dir of DIRS) {
    try {
      mkdirSync(dir, { recursive: true });
      const path = join(dir, `${held.id}.json`);
      const temp = `${path}.${randomUUID()}.tmp`;
      writeFileSync(temp, JSON.stringify(saved));
      renameSync(temp, path);
      break;
    } catch {
      // A read-only disk must not erase the reply. Memory still has the adventure.
    }
  }
  try {
    const store = await remote();
    if (!store) return;
    await store.set(`game:${held.id}`, saved, { ttl: 60 * 60 * 12, name: "digital-game" });
    const owners = ownersOf(held);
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
  if (!databaseConfigured()) sessions().set(held.id, held);
  return held;
}

export async function createDigital(input: {
  controllerId: string;
  settings: DigitalSettings;
  heroes?: HeroId[];
  assigned?: { id?: string; heroId: HeroId; controllerId: string }[];
  open?: number;
  seed?: string;
  tutorial?: boolean;
  practice?: boolean;
  hostProfileId?: string;
  browserId?: string;
  /** One hero's lesson. The server picks the seed and the short castle. The client cannot supply them. */
  training?: HeroId;
  /** Configurable chamber. Diagnosed again here so a caller cannot skip the catalog checks. */
  chamber?: unknown;
  /** Custom adventure. Diagnosed again here. A validated preset may be recorded. */
  adventure?: unknown;
  /** Endless floors. Diagnosed again here. A higher finished floor is kept in the Book of Memories. */
  endless?: unknown;
}): Promise<{ id: string; view: DigitalView }> {
  if (input.endless) {
    const diagnosed = diagnoseEndless(input.endless);
    if (!diagnosed.setup) throw new Error(diagnosed.issues.map((issue) => issue.message).join(" "));
    const setup = diagnosed.setup;
    const extras = HERO_ORDER.filter((hero) => !setup.heroes.includes(hero)).slice(0, setup.open);
    const seats = [
      ...setup.heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: input.controllerId, name: HERO_NAME[heroId] })),
      ...extras.map((heroId, index) => ({ id: `p${setup.heroes.length + index + 1}`, heroId, controllerId: "open", name: HERO_NAME[heroId] })),
    ];
    const seed = setup.seed || randomUUID();
    const options: CreateOptions = {
      seed,
      settings: setup.settings,
      seats,
      endless: true,
      hostProfileId: input.hostProfileId ?? input.controllerId,
    };
    if (input.browserId && input.browserId !== input.controllerId) options.browserKeys = { [input.browserId]: input.controllerId };
    const id = randomUUID();
    const held = remember({ id, options, state: createGame(options), activeMs: 0, touchedAt: Date.now(), ledger: beginLedger(id, options) });
    if (!held) throw new Error("This engine cannot start a game on the current rules version.");
    await persist(held);
    return { id: held.id, view: await viewOf(held, input.controllerId) };
  }
  if (input.adventure) {
    const diagnosed = diagnoseAdventure(input.adventure);
    if (!diagnosed.adventure) throw new Error(diagnosed.issues.map((issue) => issue.message).join(" "));
    const adventure = diagnosed.adventure;
    const heroes = adventure.heroes;
    const extras = HERO_ORDER.filter((hero) => !heroes.includes(hero)).slice(0, adventure.open);
    const seats = [
      ...heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: input.controllerId, name: HERO_NAME[heroId] })),
      ...extras.map((heroId, index) => ({ id: `p${heroes.length + index + 1}`, heroId, controllerId: "open", name: HERO_NAME[heroId] })),
    ];
    const seed = adventure.seed || randomUUID();
    const options: CreateOptions = {
      seed,
      settings: adventure.settings,
      seats,
      adventure: { ...adventure, seed },
      hostProfileId: input.hostProfileId ?? input.controllerId,
    };
    if (input.browserId && input.browserId !== input.controllerId) options.browserKeys = { [input.browserId]: input.controllerId };
    const id = randomUUID();
    const held = remember({ id, options, state: createGame(options), activeMs: 0, touchedAt: Date.now(), ledger: beginLedger(id, options) });
    if (!held) throw new Error("This engine cannot start a game on the current rules version.");
    await persist(held);
    return { id: held.id, view: await viewOf(held, input.controllerId) };
  }
  if (input.chamber) {
    const diagnosed = diagnoseChamber(input.chamber);
    if (!diagnosed.chamber) throw new Error(diagnosed.issues.map((issue) => issue.message).join(" "));
    const chamber = diagnosed.chamber;
    const seats = chamber.heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: input.controllerId, name: HERO_NAME[heroId] }));
    const options: CreateOptions = {
      seed: `training-chamber-${chamber.presetId}`,
      settings: { ...TRAINING_SETTINGS },
      seats,
      practice: true,
      training: chamber.heroes[0],
      chamber,
      hostProfileId: input.hostProfileId ?? input.controllerId,
    };
    if (input.browserId && input.browserId !== input.controllerId) options.browserKeys = { [input.browserId]: input.controllerId };
    const id = randomUUID();
    const held = remember({ id, options, state: createGame(options), activeMs: 0, touchedAt: Date.now(), ledger: beginLedger(id, options) });
    if (!held) throw new Error("This engine cannot start a game on the current rules version.");
    await persist(held);
    return { id: held.id, view: await viewOf(held, input.controllerId) };
  }
  const preset = input.training ? trainingPreset(input.training) : undefined;
  if (input.training && !preset) throw new Error("That training lesson is not available.");
  const assigned = input.assigned ?? [];
  const requested = assigned.length ? assigned.map((seat) => seat.heroId) : input.heroes ?? [];
  if (preset && (requested.length !== 1 || requested[0] !== preset.heroId || (input.open ?? 0) > 0)) {
    throw new Error("Training is one hero, the one named by the lesson, with no open seat.");
  }
  const heroes = (assigned.length ? assigned.map((seat) => seat.heroId) : input.heroes ?? []).slice(0, 6);
  if (heroes.length < 1) throw new Error("Choose at least one hero.");
  if (new Set(heroes).size !== heroes.length) throw new Error("Each hero can be chosen once.");
  const open = assigned.length ? 0 : Math.max(0, Math.min(6 - heroes.length, input.open ?? 0));
  const taken = new Set(heroes);
  const extras = HERO_ORDER.filter((hero) => !taken.has(hero)).slice(0, open);
  const seats = assigned.length
    ? assigned.map((seat, index) => ({ id: seat.id || `p${index + 1}`, heroId: seat.heroId, controllerId: seat.controllerId, name: HERO_NAME[seat.heroId] }))
    : [
      ...heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: input.controllerId, name: HERO_NAME[heroId] })),
      ...extras.map((heroId, index) => ({ id: `p${heroes.length + index + 1}`, heroId, controllerId: "open", name: HERO_NAME[heroId] })),
    ];
  const tutorial = Boolean(input.tutorial) && !preset;
  const options: CreateOptions = {
    seed: preset?.seed ?? (tutorial ? "tutorial-lesson" : (input.seed || randomUUID())),
    settings: preset ? { ...TRAINING_SETTINGS } : tutorial ? { difficulty: 1, complexity: 1, durationRooms: 4 } : input.settings,
    seats,
    tutorial,
    practice: Boolean(input.practice) || Boolean(preset) || tutorial,
    training: preset?.heroId,
    hostProfileId: input.hostProfileId ?? input.controllerId,
  };
  if (input.browserId && input.browserId !== input.controllerId && options.seats.some((seat) => seat.controllerId === input.controllerId)) {
    options.browserKeys = { [input.browserId]: input.controllerId };
  }
  const id = randomUUID();
  const held = remember({ id, options, state: createGame(options), activeMs: 0, touchedAt: Date.now(), ledger: beginLedger(id, options) });
  if (!held) throw new Error("This engine cannot start a game on the current rules version.");
  await persist(held);
  return { id: held.id, view: await viewOf(held, input.controllerId) };
}

export async function readDigital(id: string, controllerId: string): Promise<DigitalView | null> {
  return ordered(id, async () => {
    const held = await load(id);
    if (!held || !canSee(held, controllerId)) return null;
    touch(held);
    if (held.ledger.pending.length || held.state.outcome && !held.ledger.journaled && !held.state.practice && !held.ledger.endlessRecord && !held.ledger.customRecord) {
      held.ledger = await noteProgress({ ledger: held.ledger, before: held.state, after: held.state, events: [], command: null, seatId: null });
      await persist(held);
    }
    return await viewOf(held, actorId(held, controllerId));
  });
}

/** Remembers this browser cookie as the seated player, once. */
export async function attachBrowser(id: string, presentedId: string, browserId: string): Promise<void> {
  return ordered(id, async () => {
    const held = await load(id);
    if (!held) return;
    const actor = actorId(held, presentedId);
    if (!grantBrowser(held, browserId, actor)) return;
    await persist(held);
  });
}

export async function listDigital(controllerId: string): Promise<{ id: string; round: number; phase: string }[]> {
  if (databaseConfigured()) {
    const rows = await adventureSql()<{ id: string; round: number; phase: string }[]>`
      select id, (snapshot->'state'->>'round')::int as round, snapshot->'state'->>'phase' as phase
      from memories.digital_adventures where owners @> array[${controllerId}]::text[] order by updated_at desc`;
    return [...rows];
  }
  const listed = [...sessions().values()]
    .filter((held) => seated(held, controllerId))
    .map((held) => ({ id: held.id, round: held.state.round, phase: held.state.phase }));
  try {
    const store = await remote();
    const ids = store ? ((await store.get(`owner:${controllerId}`)) as string[] | null) ?? [] : [];
    for (const id of ids) {
      if (listed.some((entry) => entry.id === id)) continue;
      const held = await load(id);
      if (held && seated(held, controllerId)) listed.push({ id, round: held.state.round, phase: held.state.phase });
    }
  } catch {
    // The in-memory list is still a complete answer on this server.
  }
  return listed;
}

export async function commandDigital(id: string, controllerId: string, command: Command, seatId: string, expected?: { generation: number; count: number }): Promise<{ ok: boolean; view: DigitalView; error?: string; message?: string; hash: string }> {
  return ordered(id, async () => {
    const held = await load(id);
    if (!held) return { ok: false, view: emptyView(id), error: "missing", message: "This digital adventure is not on this server.", hash: "" };
    const actor = actorId(held, controllerId);
    const seat = held.state.players.find((player) => player.id === seatId);
    if (!seat || seat.controllerId !== actor) {
      return { ok: false, view: await viewOf(held, actor), error: "seat", message: "That seat is not yours.", hash: fingerprint(held.state) };
    }
    const beforeHash = fingerprint(held.state);
    const before = held.state;
    if (expected && (expected.generation !== (held.generation ?? 0) ||
      (expected.count !== before.commandCount && !Object.hasOwn(before.applied, command.id)))) {
      return { ok: false, view: await viewOf(held, actor), error: "stale", message: "The party just acted. Check the updated board and choose again.", hash: beforeHash };
    }
    const result = applyCommand(held.state, command, seatId);
    if (!result.ok) {
      return { ok: false, view: await viewOf(held, actor), error: result.error, message: result.message, hash: beforeHash };
    }
    if (!result.replayed) {
      held.ledger = await noteProgress({ ledger: held.ledger, before, after: result.state, events: result.events, command, seatId });
      held.state = result.state;
    }
    touch(held);
    await persist(held);
    return { ok: true, view: await viewOf(held, actor), hash: fingerprint(held.state) };
  });
}

export async function joinDigital(id: string, controllerId: string, browserId?: string): Promise<{ ok: boolean; view: DigitalView; message?: string }> {
  return ordered(id, async () => {
    const held = await load(id);
    if (!held) return { ok: false, view: emptyView(id), message: "This digital adventure is not on this server." };
    const actor = actorId(held, controllerId);
    if (held.state.players.some((player) => player.controllerId === actor)) {
      if (grantBrowser(held, browserId, actor)) await persist(held);
      return { ok: true, view: await viewOf(held, actor) };
    }
    const open = held.state.players.find((player) => player.controllerId === "open");
    if (!open) return { ok: false, view: await viewOf(held, actor), message: "Every seat is taken." };
    open.controllerId = actor;
    held.options.seats = held.options.seats.map((seat) => seat.id === open.id ? { ...seat, controllerId: actor } : seat);
    grantBrowser(held, browserId, actor);
    if (isProfileId(actor)) beginAssignment(held.ledger, actor, open.heroId, open.id, new Date().toISOString());
    touch(held);
    await persist(held);
    return { ok: true, view: await viewOf(held, actor) };
  });
}

export async function deleteDigital(id: string, controllerId: string): Promise<boolean> {
  return ordered(id, async () => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return false;
    const held = await load(id);
    if (!held || !seated(held, controllerId)) return false;
    held.ledger = await noteAbandon(held.ledger, held.state);
    if (databaseConfigured()) {
      await adventureSql()`delete from memories.digital_adventures where id = ${id}`;
      return true;
    }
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
      const owners = ownersOf(held);
      for (const owner of owners) {
        const key = `owner:${owner}`;
        const current = ((await store.get(key)) as string[] | null) ?? [];
        await store.set(key, current.filter((entry) => entry !== id), { ttl: 60 * 60 * 12, name: "digital-owner" });
      }
    } catch {
      // Memory and disk no longer have the adventure.
    }
    return true;
  });
}

export async function resetDigital(id: string, controllerId: string): Promise<DigitalView | null> {
  return ordered(id, async () => {
    const held = await load(id);
    if (!held) return null;
    if (!seated(held, controllerId)) return null;
    held.ledger = await noteAbandon(held.ledger, held.state);
    const run = held.ledger.journaled ? held.ledger.run + 1 : held.ledger.run;
    held.generation = (held.generation ?? 0) + 1;
    held.state = createGame(held.options);
    held.ledger = beginLedger(held.id, held.options, new Date().toISOString(), run);
    held.activeMs = 0;
    held.touchedAt = Date.now();
    await persist(held);
    return await viewOf(held, actorId(held, controllerId));
  });
}

async function load(id: string): Promise<Held | null> {
  if (!/^[a-f0-9-]{36}$/i.test(id)) return null;
  if (databaseConfigured()) {
    const [row] = await adventureSql()<{ snapshot: Saved }[]>`select snapshot from memories.digital_adventures where id = ${id}`;
    if (!row) return null;
    const saved = row.snapshot;
    return remember({ ...saved, id, touchedAt: saved.touchedAt ?? Date.now(), ledger: saved.ledger ?? beginLedger(id, saved.options) });
  }
  const live = sessions().get(id);
  if (live) return supported(live.state) ? live : null;
  for (const dir of DIRS) {
    try {
      const parsed = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8")) as Saved;
      if (!parsed?.state || !parsed.options) continue;
      const held = remember({ id, options: parsed.options, generation: parsed.generation, state: parsed.state, activeMs: parsed.activeMs ?? 0, touchedAt: Date.now(), ledger: parsed.ledger ?? beginLedger(id, parsed.options) });
      if (held) return held;
    } catch {
      // This directory does not have the adventure.
    }
  }
  try {
    const store = await remote();
    const parsed = store ? ((await store.get(`game:${id}`)) as Saved | null) : null;
    if (!parsed?.state || !parsed.options) return null;
    return remember({ id, options: parsed.options, generation: parsed.generation, state: parsed.state, activeMs: parsed.activeMs ?? 0, touchedAt: Date.now(), ledger: parsed.ledger ?? beginLedger(id, parsed.options) });
  } catch {
    return null;
  }
}

function emptyView(id: string): DigitalView {
  return project(id, createGame({ seed: "empty", settings: { difficulty: 1, complexity: 1, durationRooms: 4 }, seats: [{ id: "p1", heroId: "orin", controllerId: "none" }] }), "none", 0);
}

/** Moves a seat to another profile. Earlier experience stays with the previous profile. */
export async function reassignDigital(id: string, presentedId: string, seatId: string, nextControllerId: string): Promise<{ ok: boolean; message?: string }> {
  return ordered(id, async () => {
    const held = await load(id);
    if (!held) return { ok: false, message: "This digital adventure is not on this server." };
    const seat = held.state.players.find((player) => player.id === seatId);
    if (!seat) return { ok: false, message: "That character is not in this adventure." };
    const actor = actorId(held, presentedId);
    const host = held.options.hostProfileId;
    if (actor !== seat.controllerId && actor !== host) return { ok: false, message: "You cannot move that character." };
    if (!isProfileId(nextControllerId)) return { ok: false, message: "Choose a profile that is playing." };
    const at = new Date().toISOString();
    endAssignment(held.ledger, seat.id, at);
    beginAssignment(held.ledger, nextControllerId, seat.heroId, seat.id, at);
    seat.controllerId = nextControllerId;
    held.options.seats = held.options.seats.map((entry) => entry.id === seat.id ? { ...entry, controllerId: nextControllerId } : entry);
    await persist(held);
    return { ok: true };
  });
}
