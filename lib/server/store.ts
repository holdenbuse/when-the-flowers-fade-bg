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
import { commitStore, databaseConfigured, loadStore } from "@/lib/server/db";
import { digest, payloadHash } from "@/lib/server/hash";
import { isRetryable } from "@/lib/server/parse-command";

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

function viewerFrom(state: SessionState, authUserId: string): Viewer | null {
  const membership = state.memberships.find((entry) => entry.authUserId === authUserId);
  if (!membership) return null;
  return { playerId: membership.playerId, role: membership.role, isHost: membership.isHost };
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
  private persistPath: string | null;
  private timer: NodeJS.Timeout | null = null;

  constructor(private options: { persist: boolean }) {
    this.persistPath = options.persist ? path.join(process.cwd(), ".data", "sessions.json") : null;
    this.tail = this.hydrate();
  }

  private async hydrate(): Promise<void> {
    this.load();
    if (!databaseConfigured()) return;
    try {
      const loaded = await loadStore();
      this.sessions = new Map(loaded.sessions);
      this.backups = new Map(loaded.backups);
    } catch {
      // The file copy stays in place when the database cannot be reached.
    }
  }

  private load(): void {
    if (!this.persistPath) return;
    try {
      const parsed = JSON.parse(readFileSync(this.persistPath, "utf8")) as {
        sessions: [string, Bucket][];
        backups: [string, Backup][];
      };
      this.sessions = new Map(parsed.sessions);
      this.backups = new Map(parsed.backups);
    } catch {
      this.sessions = new Map();
      this.backups = new Map();
    }
  }

  private save(): void {
    if (!this.persistPath) return;
    if (this.timer) return;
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
        // A read-only host keeps the table in this process. Creating a game does not depend on the file.
      }
    }, 40);
    this.remote = this.remote.then(() => this.commitRemote(), () => this.commitRemote());
  }

  private async commitRemote(): Promise<void> {
    if (!databaseConfigured()) return;
    await commitStore({
      sessions: [...this.sessions.entries()],
      backups: [...this.backups.entries()],
    });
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

  create(authUserId: string, settings: AdventureSettings, hostPlays = false): Promise<StoreResult> {
    return this.enqueue(() => {
      const recoveryCode = code(10);
      const now = new Date().toISOString();
      const playerId = hostPlays ? "p1" : null;
      const membership: Membership = {
        authUserId,
        playerId,
        role: hostPlays ? "player" : "table",
        isHost: true,
        recoveryHash: digest(recoveryCode),
        lastSeen: now,
        displayName: hostPlays ? "Host" : "Table",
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
        players: playerId ? [blankPlayer(playerId)] : [],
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
      this.save();
      return { ...this.result(this.sessions.get(state.id)!, authUserId), recoveryCode };
    });
  }

  join(authUserId: string, joinCode: string, role: "player" | "display"): Promise<StoreResult> {
    return this.enqueue(() => {
      const bucket = [...this.sessions.values()].find((entry) => entry.state.joinCode === joinCode.toUpperCase());
      if (!bucket) return { ok: false, error: { code: "invalid", message: "That game code is invalid." } };
      if (bucket.state.status === "completed" || bucket.state.status === "abandoned") {
        return { ok: false, error: { code: "expired", message: "That adventure has expired." } };
      }
      const existing = bucket.state.memberships.find((entry) => entry.authUserId === authUserId);
      if (existing) {
        existing.lastSeen = new Date().toISOString();
        this.save();
        return this.result(bucket, authUserId, { recoveryCode: null });
      }
      const now = new Date().toISOString();
      const recoveryCode = code(10);
      if (role === "display") {
        bucket.state.memberships.push({
          authUserId,
          playerId: null,
          role: "display",
          isHost: false,
          recoveryHash: digest(recoveryCode),
          lastSeen: now,
          displayName: "Shared display",
          skipUntilSeen: false,
        });
        bucket.state.revision += 1;
        this.save();
        this.emit(bucket.state.id);
        return this.result(bucket, authUserId, { recoveryCode });
      }
      if (bucket.state.status !== "lobby") {
        return { ok: false, error: { code: "expired", message: "That adventure has already started." } };
      }
      if (!bucket.state.settings || bucket.state.players.length >= bucket.state.settings.playerCount) {
        return { ok: false, error: { code: "full", message: "That adventure is full." } };
      }
      const playerId = `p${bucket.state.players.length + 1}`;
      bucket.state.players.push(blankPlayer(playerId));
      bucket.state.memberships.push({
        authUserId,
        playerId,
        role: "player",
        isHost: false,
        recoveryHash: digest(recoveryCode),
        lastSeen: now,
        displayName: `Seat ${bucket.state.players.length}`,
        skipUntilSeen: false,
      });
      bucket.state.revision += 1;
      this.save();
      this.emit(bucket.state.id);
      return this.result(bucket, authUserId, { recoveryCode });
    });
  }

  recover(authUserId: string, joinCode: string, recoveryCode: string): Promise<StoreResult> {
    return this.enqueue(() => {
      const bucket = [...this.sessions.values()].find((entry) => entry.state.joinCode === joinCode.toUpperCase());
      if (!bucket) return { ok: false, error: { code: "invalid", message: "That game code is invalid." } };
      const hash = digest(recoveryCode.trim().toUpperCase());
      const membership = bucket.state.memberships.find((entry) => entry.recoveryHash === hash);
      if (!membership) return { ok: false, error: { code: "invalid", message: "That recovery code is invalid." } };
      membership.authUserId = authUserId;
      membership.lastSeen = new Date().toISOString();
      membership.skipUntilSeen = false;
      bucket.state.revision += 1;
      this.save();
      this.emit(bucket.state.id);
      return this.result(bucket, authUserId, { recoveryCode: null });
    });
  }

  command(sessionId: string, authUserId: string, commandId: string, expectedRevision: number, command: GameCommand): Promise<StoreResult> {
    return this.enqueue(() => {
      const bucket = this.sessions.get(sessionId);
      if (!bucket) return { ok: false, error: { code: "invalid", message: "That adventure does not exist." } };
      const hash = payloadHash(command);
      const prior = bucket.commands[commandId];
      if (prior) {
        if (prior.hash !== hash) {
          const current = this.result(bucket, authUserId);
          return { ...current, ok: false, error: { code: "command_id_reused", message: "That command id was already used for a different edit." } };
        }
        return { ...this.result(bucket, authUserId), replayed: true };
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
        reduced.state.revision = bucket.state.revision + 1;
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
        this.save();
      }
      return this.result(bucket, authUserId);
    }, sessionId);
  }

  snapshot(sessionId: string, authUserId: string): StoreResult {
    const bucket = this.sessions.get(sessionId);
    if (!bucket) return { ok: false, error: { code: "invalid", message: "That adventure does not exist." } };
    if (!viewerFrom(bucket.state, authUserId)) return { ok: false, error: { code: "not_member", message: "You are not part of this adventure." } };
    return this.result(bucket, authUserId);
  }

  pulse(sessionId: string, authUserId: string): Promise<boolean> {
    return this.enqueue(() => {
      const bucket = this.sessions.get(sessionId);
      const membership = bucket?.state.memberships.find((entry) => entry.authUserId === authUserId);
      if (!membership) return false;
      membership.lastSeen = new Date().toISOString();
      membership.skipUntilSeen = false;
      this.save();
      return true;
    });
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
    return this.enqueue(() => {
      const bucket = this.sessions.get(sessionId);
      if (!bucket) return { ok: false, error: { code: "invalid", message: "That adventure does not exist." } };
      const actor = actorFrom(bucket.state, authUserId);
      if (!actor?.isHost) return { ok: false, error: { code: "not_host", message: "Only the host can delete an adventure." } };
      this.sessions.delete(sessionId);
      this.save();
      return { ok: true };
    });
  }

  backup(sessionId: string, authUserId: string): StoreResult {
    const bucket = this.sessions.get(sessionId);
    if (!bucket) return { ok: false, error: { code: "invalid", message: "That adventure does not exist." } };
    const actor = actorFrom(bucket.state, authUserId);
    if (!actor) return { ok: false, error: { code: "not_member", message: "You are not part of this adventure." } };
    if (!actor.isHost) return { ...this.result(bucket, authUserId) };
    const id = randomUUID();
    this.backups.set(id, { id, sessionId, hostAuthUserId: authUserId, state: structuredClone(bucket.state) });
    this.save();
    return { ...this.result(bucket, authUserId), backupId: id };
  }

  restore(sessionId: string, authUserId: string, backupId: string): Promise<StoreResult> {
    return this.enqueue(() => {
      const bucket = this.sessions.get(sessionId);
      const backup = this.backups.get(backupId);
      if (!bucket || !backup || backup.sessionId !== sessionId) {
        return { ok: false, error: { code: "invalid", message: "That backup is not available on the server." } };
      }
      const actor = actorFrom(bucket.state, authUserId);
      if (!actor?.isHost || backup.hostAuthUserId !== authUserId) {
        return { ok: false, error: { code: "not_host", message: "Only the host who created the backup can restore it." } };
      }
      const restored = structuredClone(backup.state);
      restored.revision = bucket.state.revision + 1;
      bucket.state = restored;
      this.save();
      return this.result(bucket, authUserId);
    }, sessionId);
  }

  readForMember(sessionId: string, authUserId: string): SessionState | null {
    const bucket = this.sessions.get(sessionId);
    if (!bucket?.state.memberships.some((entry) => entry.authUserId === authUserId)) return null;
    return bucket.state;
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
