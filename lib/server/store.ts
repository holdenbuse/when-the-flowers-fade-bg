import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CONTENT_VERSION, GENERATOR_VERSION } from "@/content/config/defaults";
import { loadCatalogs } from "@/content/index";
import { characterById } from "@/lib/domain/characters";
import { projectSession } from "@/lib/domain/projection";
import type { AdventureSettings, DomainError, PublicSnapshot, Viewer } from "@/lib/domain/public";
import { reduce } from "@/lib/domain/reduce";
import { makeRng } from "@/lib/domain/rng";
import type { Actor, GameCommand, Membership, SessionState } from "@/lib/domain/types";
import { commitSession, databaseConfigured, deleteSession, loadSession, loadSessionByJoinCode, loadStore, resetDatabase } from "@/lib/server/db";
import { digest, payloadHash } from "@/lib/server/hash";
import { isRetryable } from "@/lib/server/parse-command";
import {
  readSharedByCode,
  readSharedSession,
  removeSharedSession,
  sharedSessionsActive,
  writeSharedSession,
  type WriteMode,
} from "@/lib/server/shared-sessions";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

interface Bucket {
  state: SessionState;
  commands: Record<string, { hash: string; revision: number }>;
}

interface Backup {
  id: string;
  sessionId: string;
  hostAuthUserId: string;
  state: SessionState;
}

export interface StoreResult {
  ok: boolean;
  error?: DomainError;
  snapshot?: PublicSnapshot;
  viewer?: Viewer;
  recoveryCode?: string | null;
  replayed?: boolean;
  backupId?: string;
}

function code(length: number): string {
  const bytes = randomBytes(length);
  let value = "";
  for (const byte of bytes) value += ALPHABET[byte % ALPHABET.length];
  return value;
}

function actorFrom(state: SessionState, authUserId: string): Actor | null {
  const membership = state.memberships.find((entry) => entry.authUserId === authUserId);
  if (!membership) return null;
  return {
    authUserId,
    playerId: membership.playerId,
    role: membership.role,
    isHost: membership.isHost,
  };
}

function seatsOf(membership: Membership): string[] {
  if (membership.seatIds?.length) return membership.seatIds;
  return membership.playerId ? [membership.playerId] : [];
}

function viewerFrom(state: SessionState, authUserId: string): Viewer | null {
  const membership = state.memberships.find((entry) => entry.authUserId === authUserId);
  if (!membership) return null;
  const seatIds = seatsOf(membership);
  return {
    playerId: membership.playerId ?? seatIds[0] ?? null,
    role: membership.role,
    isHost: membership.isHost,
    seatIds,
  };
}

function openSeat(state: SessionState): SessionState["players"][number] {
  const player = blankPlayer(`p${state.players.length + 1}`);
  if (state.status !== "lobby" && state.config) {
    const entrance = state.rooms.find((room) => room.isEntrance);
    player.hp = state.config.startingHp;
    player.maxHp = state.config.startingHp;
    player.ward = state.config.startingWard;
    player.ap = state.config.startingAp;
    player.mana = state.config.startingMana;
    player.essence = state.config.startingEssence;
    player.roomId = entrance?.id ?? null;
    player.phaseReady = state.phase !== "setup";
  }
  state.players.push(player);
  return player;
}

function blankPlayer(id: string): SessionState["players"][number] {
  return {
    id,
    characterId: null,
    ready: false,
    phaseReady: false,
    hp: 0,
    maxHp: 0,
    ward: 0,
    ap: 0,
    mana: 0,
    essence: 0,
    counters: {},
    notes: "",
    roomId: null,
    downed: false,
  };
}

export class MemoryStore {
  private sessions = new Map<string, Bucket>();
  private backups = new Map<string, Backup>();
  private tail: Promise<unknown> = Promise.resolve();
  private remote: Promise<void> = Promise.resolve();
  private listeners = new Map<string, Set<(revision: number) => void>>();
  private rates = new Map<string, { count: number; reset: number }>();
  private dirty = new Set<string>();
  private removed = new Set<string>();
  private unreachable = new Set<string>();
  private remoteAfter = new Map<string, number>();
  private persistPath: string | null;
  private timer: NodeJS.Timeout | null = null;

  constructor(private options: { persist: boolean }) {
    this.persistPath = options.persist ? path.join(process.cwd(), ".data", "sessions.json") : null;
    this.tail = this.hydrate();
  }

  private async hydrate(): Promise<void> {
    this.loadMerge();
    if (!databaseConfigured()) return;
    try {
      const loaded = await loadStore();
      this.mergeBuckets(loaded.sessions, loaded.backups);
    } catch {
      // The file copy stays in place when the database cannot be reached.
    }
  }

  private loadMerge(): void {
    if (!this.persistPath) return;
    try {
      const parsed = JSON.parse(readFileSync(this.persistPath, "utf8")) as {
        sessions: [string, Bucket][];
        backups: [string, Backup][];
      };
      this.mergeBuckets(parsed.sessions, parsed.backups);
    } catch {
      // A missing file means this process has not saved a table yet.
    }
  }

  private mergeBuckets(sessions: [string, Bucket][], backups: [string, Backup][]): void {
    for (const [id, bucket] of sessions) {
      if (this.removed.has(id)) continue;
      const current = this.sessions.get(id);
      if (!current || bucket.state.revision >= current.state.revision) this.sessions.set(id, bucket);
    }
    for (const [id, backup] of backups) {
      if (!this.backups.has(id)) this.backups.set(id, backup);
    }
  }

  private save(sessionId?: string): void {
    if (sessionId) this.dirty.add(sessionId);
    this.writeFile();
    if (!databaseConfigured()) return;
    this.remote = this.remote.then(() => this.commitRemote(), () => this.commitRemote());
  }

  /**
   * Put this adventure where every server can read it before the browser is told it exists.
   * `from` is the revision the edit started at, so an older server cannot overwrite a newer one.
   */
  private async persistShared(sessionId: string, mode: WriteMode): Promise<"ok" | "stale" | "unavailable"> {
    const bucket = this.sessions.get(sessionId);
    if (!bucket) return "ok";
    distinctLogIds(bucket.state);
    let wrote: "ok" | "stale" | "skipped" | "unavailable" = "skipped";
    try {
      wrote = await writeSharedSession(bucket, mode);
    } catch {
      return sharedSessionsActive() ? "unavailable" : "ok";
    }
    if (wrote === "stale") {
      const fresh = await readSharedSession(sessionId).catch(() => null);
      if (fresh && fresh.state.revision >= bucket.state.revision) this.sessions.set(sessionId, fresh);
      return "stale";
    }
    if (wrote === "unavailable") return "unavailable";
    this.save(sessionId);
    return "ok";
  }

  private conflict(sessionId: string, authUserId: string): StoreResult {
    const bucket = this.sessions.get(sessionId);
    return {
      ok: false,
      error: { code: "revision_conflict", message: "The table changed before this edit. Review the updated numbers and try again." },
      snapshot: bucket ? projectSession(bucket.state) : undefined,
      viewer: bucket ? viewerFrom(bucket.state, authUserId) ?? undefined : undefined,
    };
  }

  private unreachableResult(): StoreResult {
    return { ok: false, error: { code: "unavailable", message: "The castle could not be reached. This screen will try again." } };
  }

  private writeFile(): void {
    if (!this.persistPath) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      try {
        const directory = path.dirname(this.persistPath!);
        mkdirSync(directory, { recursive: true });
        writeFileSync(
          this.persistPath!,
          JSON.stringify({
            sessions: [...this.sessions.entries()],
            backups: [...this.backups.entries()],
          }),
        );
      } catch {
        // A read-only host keeps the table in this process.
      }
    }, 20);
  }

  private async commitRemote(): Promise<void> {
    if (!databaseConfigured()) return;
    const removed = [...this.removed];
    this.removed.clear();
    const ids = [...this.dirty];
    this.dirty.clear();
    for (const id of removed) {
      try {
        await deleteSession(id);
      } catch {
        this.removed.add(id);
        throw new Error("session delete failed");
      }
    }
    for (const id of ids) {
      const bucket = this.sessions.get(id);
      if (!bucket || this.removed.has(id)) continue;
      try {
        distinctLogIds(bucket.state);
        const wrote = await this.readDb(() => commitSession(bucket));
        this.unreachable.delete(id);
        this.remoteAfter.set(id, Date.now() + 20000);
        if (wrote === "stale") {
          const fresh = await this.readDb(() => loadSession(id));
          if (fresh && fresh.state.revision >= bucket.state.revision) this.sessions.set(id, fresh);
        }
      } catch {
        this.dirty.add(id);
        this.unreachable.add(id);
        throw new Error("session save failed");
      }
    }
  }

  /** A dropped database connection is not the same as a missing adventure. */
  private async readDb<T>(load: () => Promise<T>): Promise<T> {
    let last: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await load();
      } catch (error) {
        last = error;
        await resetDatabase().catch(() => undefined);
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    throw last;
  }

  private absent(sessionId: string): StoreResult {
    if (this.unreachable.has(sessionId)) {
      return { ok: false, error: { code: "unavailable", message: "The castle could not be reached. This screen will try again." } };
    }
    return { ok: false, error: { code: "invalid", message: "That adventure does not exist." } };
  }

  /** Pull one adventure from the shared database before deciding it is gone. */
  async absorb(sessionId: string): Promise<void> {
    await this.ready();
    await this.freshen(sessionId);
  }

  private async freshen(sessionId: string): Promise<Bucket | null> {
    let local = this.sessions.get(sessionId) ?? null;
    if (sharedSessionsActive()) {
      try {
        const shared = await readSharedSession(sessionId);
        this.unreachable.delete(sessionId);
        if (shared && (!local || shared.state.revision >= local.state.revision)) {
          this.sessions.set(sessionId, shared);
          local = shared;
        } else if (local && (!shared || local.state.revision > shared.state.revision)) {
          await writeSharedSession(local, { heal: true }).catch(() => undefined);
        }
      } catch {
        if (!local) this.loadMerge();
        if (!this.sessions.get(sessionId)) this.unreachable.add(sessionId);
      }
    }
    local = this.sessions.get(sessionId) ?? local;
    if (!databaseConfigured()) {
      if (local) return local;
      this.loadMerge();
      return this.sessions.get(sessionId) ?? null;
    }
    try {
      const loaded = await this.readDb(() => loadSession(sessionId));
      this.unreachable.delete(sessionId);
      if (loaded && (!local || loaded.state.revision > local.state.revision)) {
        this.sessions.set(sessionId, loaded);
        local = loaded;
        if (sharedSessionsActive()) await writeSharedSession(loaded, { heal: true }).catch(() => undefined);
      }
    } catch {
      if (!local) this.loadMerge();
      if (!this.sessions.get(sessionId)) this.unreachable.add(sessionId);
    }
    return this.sessions.get(sessionId) ?? null;
  }

  private async freshenByCode(joinCode: string): Promise<Bucket | null> {
    const code = joinCode.toUpperCase();
    let local = [...this.sessions.values()].find((entry) => entry.state.joinCode === code) ?? null;
    if (sharedSessionsActive()) {
      try {
        const shared = await readSharedByCode(code);
        if (shared && (!local || shared.state.revision >= local.state.revision)) {
          this.sessions.set(shared.state.id, shared);
          local = shared;
          this.unreachable.delete(shared.state.id);
        } else if (local && (!shared || local.state.revision > shared.state.revision)) {
          await writeSharedSession(local, { heal: true }).catch(() => undefined);
        }
        this.unreachable.delete(code);
      } catch {
        if (!local) this.unreachable.add(code);
      }
    }
    if (!databaseConfigured()) return local ?? [...this.sessions.values()].find((entry) => entry.state.joinCode === code) ?? null;
    try {
      const loaded = await this.readDb(() => loadSessionByJoinCode(code));
      if (!loaded) return local;
      this.unreachable.delete(loaded.state.id);
      const current = this.sessions.get(loaded.state.id);
      if (!current || loaded.state.revision > current.state.revision) {
        this.sessions.set(loaded.state.id, loaded);
        if (sharedSessionsActive()) await writeSharedSession(loaded, { heal: true }).catch(() => undefined);
      }
      return this.sessions.get(loaded.state.id) ?? loaded;
    } catch {
      if (!local) this.unreachable.add(code);
      return local;
    }
  }

  private enqueue<T>(task: () => T | Promise<T>, notifyId?: string): Promise<T> {
    const run = this.tail.then(task, task);
    this.tail = run.then(
      () => this.remote,
      () => this.remote,
    ).then(
      () => undefined,
      () => undefined,
    );
    return run.then(async (result) => {
      await this.remote.catch(() => undefined);
      if (notifyId) this.emit(notifyId);
      return result;
    });
  }

  ready(): Promise<void> {
    return this.tail.then(
      () => undefined,
      () => undefined,
    );
  }

  private emit(sessionId: string): void {
    const revision = this.sessions.get(sessionId)?.state.revision ?? 0;
    for (const listener of this.listeners.get(sessionId) ?? []) listener(revision);
    void publishRevision(sessionId, revision);
  }

  allow(bucket: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const current = this.rates.get(bucket);
    if (!current || current.reset < now) {
      this.rates.set(bucket, { count: 1, reset: now + windowMs });
      return true;
    }
    if (current.count >= limit) return false;
    current.count += 1;
    return true;
  }

  subscribe(sessionId: string, listener: (revision: number) => void): () => void {
    const set = this.listeners.get(sessionId) ?? new Set();
    set.add(listener);
    this.listeners.set(sessionId, set);
    return () => set.delete(listener);
  }

  private uniqueCode(): string {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const joinCode = code(6);
      const taken = [...this.sessions.values()].some((bucket) => bucket.state.joinCode === joinCode);
      if (!taken) return joinCode;
    }
    return code(8);
  }

  private result(bucket: Bucket, authUserId: string, extra: Partial<StoreResult> = {}): StoreResult {
    const viewer = viewerFrom(bucket.state, authUserId);
    if (!viewer) return { ok: false, error: { code: "not_member", message: "You are not part of this adventure." } };
    return { ok: true, snapshot: projectSession(bucket.state), viewer, ...extra };
  }

  create(authUserId: string, settings: AdventureSettings, hostPlays = false, hostCharacters = 1): Promise<StoreResult> {
    return this.enqueue(async () => {
      const recoveryCode = code(10);
      const now = new Date().toISOString();
      const count = hostPlays ? Math.min(settings.playerCount, Math.max(1, Math.floor(hostCharacters) || 1)) : 0;
      const players = Array.from({ length: count }, (_, index) => blankPlayer(`p${index + 1}`));
      const seatIds = players.map((player) => player.id);
      const membership: Membership = {
        authUserId,
        playerId: seatIds[0] ?? null,
        seatIds,
        role: count > 0 ? "player" : "table",
        isHost: true,
        recoveryHash: digest(recoveryCode),
        lastSeen: now,
        displayName: count > 0 ? "Host" : "Table",
        skipUntilSeen: false,
      };
      const state: SessionState = {
        id: randomUUID(),
        joinCode: this.uniqueCode(),
        seed: `${settings.adventureSource}:${randomUUID()}`,
        rng: makeRng(`${settings.adventureSource}:${randomUUID()}`),
        settings,
        status: "lobby",
        paused: false,
        round: 0,
        phase: "lobby",
        revision: 0,
        contentVersion: CONTENT_VERSION,
        generatorVersion: GENERATOR_VERSION,
        createdAt: now,
        config: null,
        memberships: [membership],
        players,
        rooms: [],
        edges: [],
        enemies: [],
        intentions: [],
        treasures: [],
        log: [],
        pendingRoomLoss: null,
        outcome: null,
        summonsThisRound: 0,
        damageCredits: [],
        bossId: null,
      };
      state.rng = makeRng(state.seed);
      this.sessions.set(state.id, { state, commands: {} });
      const published = await this.persistShared(state.id, { from: -1 });
      if (published !== "ok") return this.unreachableResult();
      return { ...this.result(this.sessions.get(state.id)!, authUserId), recoveryCode };
    });
  }

  join(authUserId: string, joinCode: string, role: "player" | "display"): Promise<StoreResult> {
    return this.enqueue(async () => {
      const bucket = await this.freshenByCode(joinCode);
      if (!bucket) {
        if (this.unreachable.has(joinCode.toUpperCase())) {
          return { ok: false, error: { code: "unavailable", message: "The castle could not be reached. Wait a moment and try again." } };
        }
        return { ok: false, error: { code: "invalid", message: "That game code is invalid." } };
      }
      if (bucket.state.status === "completed" || bucket.state.status === "abandoned") {
        return { ok: false, error: { code: "expired", message: "That adventure has expired." } };
      }
      const existing = bucket.state.memberships.find((entry) => entry.authUserId === authUserId);
      if (existing) {
        existing.lastSeen = new Date().toISOString();
        const published = await this.persistShared(bucket.state.id, { heal: true });
        if (published === "unavailable") return this.unreachableResult();
        if (published === "stale") return this.conflict(bucket.state.id, authUserId);
        return this.result(bucket, authUserId, { recoveryCode: null });
      }
      const now = new Date().toISOString();
      const recoveryCode = code(10);
      if (role === "display") {
        bucket.state.memberships.push({
          authUserId,
          playerId: null,
          seatIds: [],
          role: "display",
          isHost: false,
          recoveryHash: digest(recoveryCode),
          lastSeen: now,
          displayName: "Shared display",
          skipUntilSeen: false,
        });
        const base = bucket.state.revision;
        bucket.state.revision += 1;
        const published = await this.persistShared(bucket.state.id, { from: base });
        if (published === "unavailable") return this.unreachableResult();
        if (published === "stale") return this.conflict(bucket.state.id, authUserId);
        this.emit(bucket.state.id);
        return this.result(bucket, authUserId, { recoveryCode });
      }
      if (!bucket.state.settings || bucket.state.players.length >= bucket.state.settings.playerCount) {
        return { ok: false, error: { code: "full", message: "That adventure is full." } };
      }
      const player = openSeat(bucket.state);
      bucket.state.memberships.push({
        authUserId,
        playerId: player.id,
        seatIds: [player.id],
        role: "player",
        isHost: false,
        recoveryHash: digest(recoveryCode),
        lastSeen: now,
        displayName: `Seat ${bucket.state.players.length}`,
        skipUntilSeen: false,
      });
      if (bucket.state.status !== "lobby") {
        bucket.state.log.push({
          id: `log-join-${bucket.state.revision + 1}-${Math.random().toString(36).slice(2, 8)}`,
          commandId: "",
          actorAuthUserId: authUserId,
          actorName: "Player",
          summary: "A player took an open seat and starts in the Grand Hall.",
          at: now,
          revision: bucket.state.revision + 1,
          reversible: false,
        });
        if (bucket.state.log.length > 200) bucket.state.log.splice(0, bucket.state.log.length - 200);
      }
      const base = bucket.state.revision;
      bucket.state.revision += 1;
      const published = await this.persistShared(bucket.state.id, { from: base });
      if (published === "unavailable") return this.unreachableResult();
      if (published === "stale") return this.conflict(bucket.state.id, authUserId);
      this.emit(bucket.state.id);
      return this.result(bucket, authUserId, { recoveryCode });
    });
  }

  recover(authUserId: string, joinCode: string, recoveryCode: string): Promise<StoreResult> {
    return this.enqueue(async () => {
      const bucket = await this.freshenByCode(joinCode);
      if (!bucket) {
        if (this.unreachable.has(joinCode.toUpperCase())) {
          return { ok: false, error: { code: "unavailable", message: "The castle could not be reached. Wait a moment and try again." } };
        }
        return { ok: false, error: { code: "invalid", message: "That game code is invalid." } };
      }
      const hash = digest(recoveryCode.trim().toUpperCase());
      const membership = bucket.state.memberships.find((entry) => entry.recoveryHash === hash);
      if (!membership) return { ok: false, error: { code: "invalid", message: "That recovery code is invalid." } };
      membership.authUserId = authUserId;
      membership.lastSeen = new Date().toISOString();
      membership.skipUntilSeen = false;
      const base = bucket.state.revision;
      bucket.state.revision += 1;
      const published = await this.persistShared(bucket.state.id, { from: base });
      if (published === "unavailable") return this.unreachableResult();
      if (published === "stale") return this.conflict(bucket.state.id, authUserId);
      this.emit(bucket.state.id);
      return this.result(bucket, authUserId, { recoveryCode: null });
    });
  }

  command(sessionId: string, authUserId: string, commandId: string, expectedRevision: number, command: GameCommand): Promise<StoreResult> {
    return this.enqueue(async () => {
      const bucket = await this.freshen(sessionId);
      if (!bucket) return this.absent(sessionId);
      const hash = payloadHash(command);
      const prior = bucket.commands[commandId];
      if (prior) {
        if (prior.hash !== hash) {
          const current = this.result(bucket, authUserId);
          return { ...current, ok: false, error: { code: "command_id_reused", message: "That command id was already used for a different edit." } };
        }
        const published = await this.persistShared(sessionId, { heal: true });
        if (published === "unavailable") return this.unreachableResult();
        if (published === "stale") {
          const now = this.sessions.get(sessionId);
          if (now?.commands[commandId]?.hash === hash) return { ...this.result(now, authUserId), replayed: true };
          return this.conflict(sessionId, authUserId);
        }
        return { ...this.result(this.sessions.get(sessionId) ?? bucket, authUserId), replayed: true };
      }
      const actor = actorFrom(bucket.state, authUserId);
      if (!actor) return { ok: false, error: { code: "not_member", message: "You are not part of this adventure." } };
      if (bucket.state.revision !== expectedRevision && !isRetryable(command)) {
        return {
          ok: false,
          error: { code: "revision_conflict", message: "The table changed before this edit. Review the updated numbers and try again." },
          snapshot: projectSession(bucket.state),
          viewer: viewerFrom(bucket.state, authUserId) ?? undefined,
        };
      }
      const reduced = reduce(bucket.state, actor, command, loadCatalogs(bucket.state.config ?? undefined, bucket.state.bossId));
      if (!reduced.ok) {
        return {
          ok: false,
          error: reduced.error,
          snapshot: projectSession(bucket.state),
          viewer: viewerFrom(bucket.state, authUserId) ?? undefined,
        };
      }
      if (!reduced.unchanged) {
        const base = bucket.state.revision;
        reduced.state.revision = base + 1;
        for (const entry of reduced.state.log) {
          if (entry.revision < 0) {
            entry.revision = reduced.state.revision;
            entry.commandId = commandId;
          }
        }
        const membership = reduced.state.memberships.find((entry) => entry.authUserId === authUserId);
        if (membership) membership.lastSeen = new Date().toISOString();
        bucket.state = reduced.state;
        bucket.commands[commandId] = { hash, revision: reduced.state.revision };
        const published = await this.persistShared(sessionId, { from: base });
        if (published === "unavailable") return this.unreachableResult();
        if (published === "stale") return this.conflict(sessionId, authUserId);
      }
      return this.result(bucket, authUserId);
    }, sessionId);
  }

  snapshot(sessionId: string, authUserId: string): StoreResult {
    const bucket = this.sessions.get(sessionId);
    if (!bucket) return this.absent(sessionId);
    if (!viewerFrom(bucket.state, authUserId)) return { ok: false, error: { code: "not_member", message: "You are not part of this adventure." } };
    return this.result(bucket, authUserId);
  }

  pulse(sessionId: string, authUserId: string): Promise<boolean> {
    return this.enqueue(async () => {
      const bucket = await this.freshen(sessionId);
      const membership = bucket?.state.memberships.find((entry) => entry.authUserId === authUserId);
      if (!membership || !bucket) return false;
      membership.lastSeen = new Date().toISOString();
      membership.skipUntilSeen = false;
      if (Date.now() >= (this.remoteAfter.get(sessionId) ?? 0)) this.save(sessionId);
      return true;
    });
  }

  async refreshIndex(): Promise<void> {
    await this.ready();
    if (!databaseConfigured()) {
      this.loadMerge();
      return;
    }
    try {
      const loaded = await loadStore();
      this.mergeBuckets(loaded.sessions, loaded.backups);
    } catch {
      this.loadMerge();
    }
  }

  list(authUserId: string): { id: string; joinCode: string; status: string; phase: string; round: number; role: string; label: string; lastSeen: string }[] {
    return [...this.sessions.values()]
      .filter((bucket) => bucket.state.status !== "abandoned" && bucket.state.memberships.some((entry) => entry.authUserId === authUserId))
      .map((bucket) => {
        const membership = bucket.state.memberships.find((entry) => entry.authUserId === authUserId)!;
        const player = bucket.state.players.find((entry) => entry.id === membership.playerId);
        return {
          id: bucket.state.id,
          joinCode: bucket.state.joinCode,
          status: bucket.state.status,
          phase: bucket.state.phase,
          round: bucket.state.round,
          role: membership.role,
          label: characterById(player?.characterId)?.name ?? (membership.role === "display" ? "Shared display" : membership.role === "table" ? "Table" : "Open seat"),
          lastSeen: membership.lastSeen,
        };
      });
  }

  remove(sessionId: string, authUserId: string): Promise<StoreResult> {
    return this.enqueue(async () => {
      const bucket = await this.freshen(sessionId);
      if (!bucket) return this.absent(sessionId);
      const actor = actorFrom(bucket.state, authUserId);
      if (!actor?.isHost) return { ok: false, error: { code: "not_host", message: "Only the host can delete an adventure." } };
      const joinCode = bucket.state.joinCode;
      this.sessions.delete(sessionId);
      await removeSharedSession(sessionId, joinCode).catch(() => undefined);
      this.removed.add(sessionId);
      this.dirty.delete(sessionId);
      this.save();
      return { ok: true };
    });
  }

  backup(sessionId: string, authUserId: string): StoreResult {
    const bucket = this.sessions.get(sessionId);
    if (!bucket) return this.absent(sessionId);
    const actor = actorFrom(bucket.state, authUserId);
    if (!actor) return { ok: false, error: { code: "not_member", message: "You are not part of this adventure." } };
    if (!actor.isHost) return { ...this.result(bucket, authUserId) };
    const id = randomUUID();
    this.backups.set(id, { id, sessionId, hostAuthUserId: authUserId, state: structuredClone(bucket.state) });
    this.save(sessionId);
    return { ...this.result(bucket, authUserId), backupId: id };
  }

  restore(sessionId: string, authUserId: string, backupId: string): Promise<StoreResult> {
    return this.enqueue(async () => {
      const bucket = (await this.freshen(sessionId)) ?? this.sessions.get(sessionId);
      const backup = this.backups.get(backupId);
      if (!bucket || !backup || backup.sessionId !== sessionId) {
        return { ok: false, error: { code: "invalid", message: "That backup is not available on the server." } };
      }
      const actor = actorFrom(bucket.state, authUserId);
      if (!actor?.isHost || backup.hostAuthUserId !== authUserId) {
        return { ok: false, error: { code: "not_host", message: "Only the host who created the backup can restore it." } };
      }
      const restored = structuredClone(backup.state);
      const base = bucket.state.revision;
      restored.revision = base + 1;
      bucket.state = restored;
      const published = await this.persistShared(sessionId, { from: base });
      if (published === "unavailable") return this.unreachableResult();
      if (published === "stale") return this.conflict(sessionId, authUserId);
      return this.result(bucket, authUserId);
    }, sessionId);
  }

  readForMember(sessionId: string, authUserId: string): SessionState | null {
    const bucket = this.sessions.get(sessionId);
    if (!bucket?.state.memberships.some((entry) => entry.authUserId === authUserId)) return null;
    return bucket.state;
  }
}

function distinctLogIds(state: SessionState): void {
  const seen = new Set<string>();
  for (const entry of state.log) {
    if (!seen.has(entry.id)) {
      seen.add(entry.id);
      continue;
    }
    let next = `${entry.id}-x`;
    while (seen.has(next)) next = `${next}x`;
    entry.id = next;
    seen.add(next);
  }
}

async function publishRevision(sessionId: string, revision: number): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  await fetch(`${url}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages: [{ topic: `session:${sessionId}`, event: "revision", payload: { revision } }],
    }),
  }).catch(() => undefined);
}

const globalStore = globalThis as { __wtffStore?: MemoryStore };

export function getStore(): MemoryStore {
  if (!globalStore.__wtffStore) {
    globalStore.__wtffStore = new MemoryStore({ persist: process.env.NODE_ENV !== "test" });
  }
  return globalStore.__wtffStore;
}
