import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  loadSession: vi.fn(),
  loadStore: vi.fn(async () => ({ sessions: [], backups: [] })),
  resetDatabase: vi.fn(async () => undefined),
}));

vi.mock("@/lib/server/db", () => ({
  databaseConfigured: () => true,
  loadSession: db.loadSession,
  loadSessionByJoinCode: vi.fn(async () => null),
  loadStore: db.loadStore,
  commitSession: vi.fn(async () => "ok"),
  deleteSession: vi.fn(async () => undefined),
  commitStore: vi.fn(async () => undefined),
  resetDatabase: db.resetDatabase,
}));

import { MemoryStore } from "@/lib/server/store";

describe("shared adventure lookup", () => {
  beforeEach(() => {
    db.loadSession.mockReset();
    db.resetDatabase.mockClear();
    db.loadStore.mockClear();
  });

  it("says the castle could not be reached when the database connection fails", async () => {
    db.loadSession.mockRejectedValue(new Error("too many connections"));
    const store = new MemoryStore({ persist: false });
    await store.absorb("missing-adventure");
    const result = store.snapshot("missing-adventure", "phone");
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe("unavailable");
    expect(result.error?.message).toContain("could not be reached");
    expect(db.resetDatabase).toHaveBeenCalled();
  });

  it("says the adventure does not exist only when the database has no row", async () => {
    db.loadSession.mockResolvedValue(null);
    const store = new MemoryStore({ persist: false });
    await store.absorb("gone");
    const result = store.snapshot("gone", "phone");
    expect(result.error?.code).toBe("invalid");
    expect(result.error?.message).toContain("does not exist");
  });
});
