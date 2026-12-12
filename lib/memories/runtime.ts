import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { PostgresRepository } from "@/lib/memories/postgres";
import { emptyData, MemoryRepository, type MemoriesData, type MemoriesRepository } from "@/lib/memories/repository";

let singleton: MemoriesRepository | undefined;

function readFile(path: string): MemoriesData {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as MemoriesData;
  } catch {
    return emptyData();
  }
}

export function fileRepository(path: string): MemoryRepository {
  const repo = new MemoryRepository(true, readFile(path), async (data) => {
    mkdirSync(dirname(path), { recursive: true });
    const temp = `${path}.tmp`;
    writeFileSync(temp, JSON.stringify(data));
    renameSync(temp, path);
  });
  return repo;
}

export function memoriesRepository(): MemoriesRepository {
  if (singleton) return singleton;
  if (process.env.NODE_ENV === "test" || process.env.MEMORIES_STORE === "memory") {
    singleton = new MemoryRepository(false);
    return singleton;
  }
  if (process.env.DATABASE_URL) {
    singleton = new PostgresRepository();
    return singleton;
  }
  if (process.env.VERCEL === "1") {
    singleton = new MemoryRepository(false);
    return singleton;
  }
  singleton = fileRepository(`${process.cwd()}/.data/memories.json`);
  return singleton;
}

export function memoriesStatus(): { kind: MemoriesRepository["kind"]; durable: boolean; databaseConfigured: boolean; authSecretConfigured: boolean; warnings: string[] } {
  const repo = memoriesRepository();
  const authSecretConfigured = Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim().length >= 16);
  const databaseConfigured = Boolean(process.env.DATABASE_URL);
  const warnings: string[] = [];
  if (!databaseConfigured) warnings.push("DATABASE_URL is not set. Apply supabase/migrations/0002_book_of_memories.sql and set DATABASE_URL before treating profiles as durable in production.");
  if (repo.kind === "memory") warnings.push("Profiles are in process memory on this server. They will not survive a restart or another instance.");
  if (repo.kind === "file") warnings.push("Profiles are stored in a local file for this development server. Production must use Postgres.");
  if (!authSecretConfigured) warnings.push("AUTH_SECRET is missing. Recovery hashes use a development pepper and must not be used in production.");
  return { kind: repo.kind, durable: repo.durable, databaseConfigured, authSecretConfigured, warnings };
}
