import postgres from "postgres";
import { projectSession } from "@/lib/domain/projection";
import type { SessionState } from "@/lib/domain/types";

interface CommandRecord {
  hash: string;
  revision: number;
}

interface StoredBucket {
  state: SessionState;
  commands: Record<string, CommandRecord>;
}

interface StoredBackup {
  id: string;
  sessionId: string;
  hostAuthUserId: string;
  state: SessionState;
}

export interface PersistedStore {
  sessions: [string, StoredBucket][];
  backups: [string, StoredBackup][];
}

type Sql = ReturnType<typeof postgres>;

const globalDb = globalThis as { __wtffSql?: Sql };

function db(): Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const local = url.includes("localhost") || url.includes("127.0.0.1");
  globalDb.__wtffSql ??= postgres(url, {
    prepare: false,
    max: 1,
    idle_timeout: 8,
    max_lifetime: 60 * 2,
    connect_timeout: 5,
    ssl: local ? false : "require",
  });
  return globalDb.__wtffSql;
}

/** Drops a dead pooled connection so the next read opens a new one. */
export async function resetDatabase(): Promise<void> {
  const sql = globalDb.__wtffSql;
  globalDb.__wtffSql = undefined;
  if (sql) await sql.end({ timeout: 1 }).catch(() => undefined);
}

export function databaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL) && process.env.NODE_ENV !== "test";
}

export function sqlClient(): Sql {
  return db();
}

export async function loadStore(): Promise<PersistedStore> {
  const sql = db();
  const sessions = await sql<{ id: string; private_state: SessionState }[]>`
    select id, private_state from public.sessions
  `;
  const commands = await sql<{ session_id: string; command_id: string; payload_hash: string; revision: number }[]>`
    select session_id, command_id, payload_hash, revision from public.applied_commands
  `;
  const backups = await sql<{ id: string; session_id: string; host_auth_user_id: string; state: SessionState }[]>`
    select id, session_id, host_auth_user_id, state from public.session_backups
  `;
  const bySession = new Map<string, StoredBucket>();
  for (const row of sessions) bySession.set(row.id, { state: row.private_state, commands: {} });
  for (const row of commands) {
    const bucket = bySession.get(row.session_id);
    if (bucket) bucket.commands[row.command_id] = { hash: row.payload_hash, revision: row.revision };
  }
  return {
    sessions: [...bySession.entries()],
    backups: backups.map((row) => [row.id, { id: row.id, sessionId: row.session_id, hostAuthUserId: row.host_auth_user_id, state: row.state }]),
  };
}

async function bucketFrom(sql: Sql, state: SessionState): Promise<StoredBucket> {
  const commands = await sql<{ command_id: string; payload_hash: string; revision: number }[]>`
    select command_id, payload_hash, revision from public.applied_commands where session_id = ${state.id}
  `;
  const bucket: StoredBucket = { state, commands: {} };
  for (const row of commands) bucket.commands[row.command_id] = { hash: row.payload_hash, revision: row.revision };
  return bucket;
}

export async function loadSession(id: string): Promise<StoredBucket | null> {
  const sql = db();
  const sessions = await sql<{ private_state: SessionState }[]>`
    select private_state from public.sessions where id = ${id}
  `;
  const state = sessions[0]?.private_state;
  if (!state) return null;
  return bucketFrom(sql, state);
}

export async function loadSessionByJoinCode(joinCode: string): Promise<StoredBucket | null> {
  const sql = db();
  const sessions = await sql<{ private_state: SessionState }[]>`
    select private_state from public.sessions where join_code = ${joinCode}
  `;
  const state = sessions[0]?.private_state;
  if (!state) return null;
  return bucketFrom(sql, state);
}

/** Writes one session. A newer row already stored by another process is left alone. */
export async function commitSession(bucket: StoredBucket): Promise<"ok" | "stale"> {
  const sql = db();
  let outcome: "ok" | "stale" = "ok";
  await sql.begin(async (tx) => {
    const rows = await tx<{ revision: number }[]>`
      select revision from public.sessions where id = ${bucket.state.id} for update
    `;
    const current = rows[0]?.revision;
    if (current !== undefined && current > bucket.state.revision) {
      outcome = "stale";
      return;
    }
    const patch = {
      state: bucket.state,
      snapshot: projectSession(bucket.state),
      expectedRevision: bucket.state.revision,
    };
    await tx`select private.save_bucket(${tx.json(patch)})`;
    for (const [commandId, record] of Object.entries(bucket.commands)) {
      await tx`
        insert into public.applied_commands (session_id, command_id, payload_hash, revision)
        values (${bucket.state.id}, ${commandId}, ${record.hash}, ${record.revision})
        on conflict (session_id, command_id) do nothing
      `;
    }
  });
  return outcome;
}

export async function deleteSession(id: string): Promise<void> {
  const sql = db();
  await sql`delete from public.sessions where id = ${id}`;
}

export async function commitStore(data: PersistedStore): Promise<void> {
  for (const [, bucket] of data.sessions) await commitSession(bucket);
  if (data.backups.length === 0) return;
  const sql = db();
  await sql.begin(async (tx) => {
    await tx`
      insert into public.session_backups ${tx(data.backups.map(([, backup]) => ({
        id: backup.id,
        session_id: backup.sessionId,
        host_auth_user_id: backup.hostAuthUserId,
        state: backup.state,
      })))}
      on conflict (id) do update set
        session_id = excluded.session_id,
        host_auth_user_id = excluded.host_auth_user_id,
        state = excluded.state
    `;
  });
}
