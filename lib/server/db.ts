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
  globalDb.__wtffSql ??= postgres(url, { prepare: false, max: 1, ssl: local ? false : "require" });
  return globalDb.__wtffSql;
}

export function databaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL) && process.env.NODE_ENV !== "test";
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

export async function commitStore(data: PersistedStore): Promise<void> {
  const sql = db();
  const ids = data.sessions.map(([id]) => id);
  await sql.begin(async (tx) => {
    if (ids.length === 0) {
      await tx`delete from public.sessions`;
    } else {
      await tx`delete from public.sessions where id not in ${tx(ids)}`;
    }
    for (const [, bucket] of data.sessions) {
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
    }
    await tx`delete from public.session_backups`;
    if (data.backups.length > 0) {
      await tx`
        insert into public.session_backups ${tx(data.backups.map(([, backup]) => ({
          id: backup.id,
          session_id: backup.sessionId,
          host_auth_user_id: backup.hostAuthUserId,
          state: backup.state,
        })))}
      `;
    }
  });
}
