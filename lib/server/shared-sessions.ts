import { randomUUID } from "node:crypto";
import type { RuntimeCache } from "@vercel/functions";
import type { SessionState } from "@/lib/domain/types";

/** The copy every server can read. One function's memory is not enough on Vercel. */
export interface SharedBucket {
  state: SessionState;
  commands: Record<string, { hash: string; revision: number }>;
}

export type SharedWrite = "ok" | "stale" | "skipped" | "unavailable";

/** `from` is the revision this edit started at. `heal` fills a gap without rewinding a newer copy. */
export type WriteMode = { from: number } | { heal: true };

const TTL_SECONDS = 60 * 60 * 12;
const MAX_BYTES = 1_500_000;

interface Stored {
  nonce: string;
  bucket: SharedBucket;
}

function sessionKey(id: string): string {
  return `session:${id}`;
}

function codeKey(code: string): string {
  return `code:${code.toUpperCase()}`;
}

/** Drop old undo history so a long adventure still fits in the shared copy. */
export function slimBucket(bucket: SharedBucket): SharedBucket {
  const copy = structuredClone(bucket);
  let keptUndo = false;
  for (let index = copy.state.log.length - 1; index >= 0; index -= 1) {
    const entry = copy.state.log[index];
    if (!entry?.undo) continue;
    if (!keptUndo) {
      keptUndo = true;
      continue;
    }
    delete entry.undo;
  }
  if (JSON.stringify(copy).length <= MAX_BYTES) return copy;
  for (const entry of copy.state.log) delete entry.undo;
  if (copy.state.log.length > 40) copy.state.log.splice(0, copy.state.log.length - 40);
  return copy;
}

function canReplace(current: SharedBucket | null, next: SharedBucket, mode: WriteMode): "write" | "ok" | "stale" {
  if (!current) return "write";
  if ("heal" in mode) {
    if (current.state.revision > next.state.revision) return "stale";
    if (current.state.revision === next.state.revision) return "ok";
    return "write";
  }
  if (current.state.revision !== mode.from) return "stale";
  return "write";
}

/**
 * In-process stand-in for the Vercel cache. Tests use one of these for two stores.
 * A write is kept only when this store is still the revision the edit started from.
 */
export class MemoryShared {
  private sessions = new Map<string, Stored>();
  private codes = new Map<string, string>();

  async read(id: string): Promise<SharedBucket | null> {
    const stored = this.sessions.get(id);
    return stored ? structuredClone(stored.bucket) : null;
  }

  async readByCode(code: string): Promise<SharedBucket | null> {
    const id = this.codes.get(code.toUpperCase());
    if (!id) return null;
    return this.read(id);
  }

  async write(bucket: SharedBucket, mode: WriteMode): Promise<SharedWrite> {
    const slimmed = slimBucket(bucket);
    const decision = canReplace(this.sessions.get(slimmed.state.id)?.bucket ?? null, slimmed, mode);
    if (decision !== "write") return decision;
    const nonce = randomUUID();
    this.sessions.set(slimmed.state.id, { nonce, bucket: slimmed });
    this.codes.set(slimmed.state.joinCode.toUpperCase(), slimmed.state.id);
    const seen = this.sessions.get(slimmed.state.id);
    if (!seen || seen.nonce !== nonce) return "stale";
    return "ok";
  }

  async remove(id: string, joinCode: string): Promise<void> {
    this.sessions.delete(id);
    this.codes.delete(joinCode.toUpperCase());
  }
}

class VercelShared {
  private cachePromise: Promise<RuntimeCache> | null = null;

  private cache(): Promise<RuntimeCache> {
    this.cachePromise ??= import("@vercel/functions").then(({ getCache }) => getCache({ namespace: "wtff-adventure" }));
    return this.cachePromise;
  }

  async read(id: string): Promise<SharedBucket | null> {
    const cache = await this.cache();
    const stored = (await cache.get(sessionKey(id))) as Stored | null;
    return stored?.bucket ? structuredClone(stored.bucket) : null;
  }

  async readByCode(code: string): Promise<SharedBucket | null> {
    const cache = await this.cache();
    const id = (await cache.get(codeKey(code))) as string | null;
    if (!id) return null;
    return this.read(id);
  }

  async write(bucket: SharedBucket, mode: WriteMode): Promise<SharedWrite> {
    const cache = await this.cache();
    const slimmed = slimBucket(bucket);
    if (JSON.stringify(slimmed).length > MAX_BYTES) return "unavailable";
    const current = (await cache.get(sessionKey(slimmed.state.id))) as Stored | null;
    const decision = canReplace(current?.bucket ?? null, slimmed, mode);
    if (decision !== "write") return decision;
    const nonce = randomUUID();
    const stored: Stored = { nonce, bucket: slimmed };
    await cache.set(sessionKey(slimmed.state.id), stored, { ttl: TTL_SECONDS, name: "adventure" });
    await cache.set(codeKey(slimmed.state.joinCode), slimmed.state.id, { ttl: TTL_SECONDS, name: "adventure-code" });
    const seen = (await cache.get(sessionKey(slimmed.state.id))) as Stored | null;
    if (!seen) return "unavailable";
    if (seen.nonce !== nonce) return "stale";
    return "ok";
  }

  async remove(id: string, joinCode: string): Promise<void> {
    const cache = await this.cache();
    await cache.delete(sessionKey(id));
    await cache.delete(codeKey(joinCode));
  }
}

let installed: MemoryShared | null = null;
const vercelShared = new VercelShared();

export function useSharedSessions(shared: MemoryShared | null): void {
  installed = shared;
}

export function sharedSessionsActive(): boolean {
  return installed !== null || process.env.VERCEL === "1";
}

function backend(): MemoryShared | VercelShared | null {
  if (installed) return installed;
  if (process.env.VERCEL === "1") return vercelShared;
  return null;
}

export async function readSharedSession(id: string): Promise<SharedBucket | null> {
  const shared = backend();
  if (!shared) return null;
  return shared.read(id);
}

export async function readSharedByCode(code: string): Promise<SharedBucket | null> {
  const shared = backend();
  if (!shared) return null;
  return shared.readByCode(code);
}

export async function writeSharedSession(bucket: SharedBucket, mode: WriteMode): Promise<SharedWrite> {
  const shared = backend();
  if (!shared) return "skipped";
  return shared.write(bucket, mode);
}

export async function removeSharedSession(id: string, joinCode: string): Promise<void> {
  const shared = backend();
  if (!shared) return;
  await shared.remove(id, joinCode);
}
