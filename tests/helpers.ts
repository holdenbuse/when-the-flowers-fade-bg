import { CHARACTERS } from "@/lib/domain/characters";
import type { AdventureSettings } from "@/lib/domain/public";
import { MemoryStore, type StoreResult } from "@/lib/server/store";

export function testSettings(overrides: Partial<AdventureSettings> = {}): AdventureSettings {
  return {
    adventureSource: "volume-1",
    difficulty: 1,
    complexity: 1,
    durationRooms: 4,
    playerCount: 1,
    ...overrides,
  };
}

export async function seatTable(playerCount = 1, settings: Partial<AdventureSettings> = {}): Promise<{
  store: MemoryStore;
  hosts: { userId: string; result: StoreResult }[];
}> {
  const store = new MemoryStore({ persist: false });
  const resolved = testSettings({ ...settings, playerCount });
  const hosts = [];
  const first = await store.create("user-1", resolved);
  hosts.push({ userId: "user-1", result: first });
  for (let index = 2; index <= playerCount; index += 1) {
    const joined = await store.join(`user-${index}`, first.snapshot!.joinCode, "player");
    hosts.push({ userId: `user-${index}`, result: joined });
  }
  for (let index = 0; index < hosts.length; index += 1) {
    const seat = hosts[index]!;
    const claimRevision = store.snapshot(first.snapshot!.sessionId, seat.userId).snapshot!.revision;
    const claimed = await store.command(first.snapshot!.sessionId, seat.userId, `claim-${index}`, claimRevision, {
      type: "claim_character",
      characterId: CHARACTERS[index]!.id,
    });
    if (!claimed.ok) throw new Error(claimed.error?.message ?? "claim failed");
    seat.result = claimed;
    const readyRevision = store.snapshot(first.snapshot!.sessionId, seat.userId).snapshot!.revision;
    const readied = await store.command(first.snapshot!.sessionId, seat.userId, `ready-${index}`, readyRevision, {
      type: "set_ready",
      ready: true,
    });
    if (!readied.ok) throw new Error(readied.error?.message ?? "ready failed");
    seat.result = readied;
  }
  return { store, hosts };
}

export async function startTable(playerCount = 1, settings: Partial<AdventureSettings> = {}) {
  const seated = await seatTable(playerCount, settings);
  const sessionId = seated.hosts[0]!.result.snapshot!.sessionId;
  const hostRevision = seated.store.snapshot(sessionId, "user-1").snapshot!.revision;
  const started = await seated.store.command(sessionId, "user-1", "start", hostRevision, { type: "start_adventure" });
  if (!started.ok) throw new Error(started.error?.message ?? "start failed");
  return { ...seated, sessionId, started };
}
