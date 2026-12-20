import { databaseConfigured, sqlClient } from "@/lib/server/db";
import { inGameTransaction } from "@/lib/memories/postgres";

const globalQueue = globalThis as { __flowerQueue?: Map<string, Promise<void>> };
const tails = globalQueue.__flowerQueue ??= new Map<string, Promise<void>>();

/** One writer per adventure. The database lock also covers other server instances.
 * The same transaction is used for the snapshot and any Book entries it earns. */
export async function ordered<T>(id: string, run: () => Promise<T>): Promise<T> {
  const previous = tails.get(id) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((done) => { release = done; });
  tails.set(id, current);
  await previous;
  try {
    if (!databaseConfigured()) return await run();
    const value = await sqlClient().begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
      return inGameTransaction(tx, run);
    });
    return value as T;
  } finally {
    release();
    if (tails.get(id) === current) tails.delete(id);
  }
}
