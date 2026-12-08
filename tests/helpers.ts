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
  tableUserId: string;
  created: StoreResult;
  players: { userId: string; result: StoreResult }[];
}> {
  const store = new MemoryStore({ persist: false });
  const resolved = testSettings({ ...settings, playerCount });
  const tableUserId = "table";
  const created = await store.create(tableUserId, resolved);
  const players = [];
  for (let index = 1; index <= playerCount; index += 1) {
    const userId = `user-${index}`;
    const joined = await store.join(userId, created.snapshot!.joinCode, "player");
    players.push({ userId, result: joined });
  }
  for (let index = 0; index < players.length; index += 1) {
    const seat = players[index]!;
    const claimRevision = store.snapshot(created.snapshot!.sessionId, seat.userId).snapshot!.revision;
    const claimed = await store.command(created.snapshot!.sessionId, seat.userId, `claim-${index}`, claimRevision, {
      type: "claim_character",
      characterId: CHARACTERS[index]!.id,
    });
    if (!claimed.ok) throw new Error(claimed.error?.message ?? "claim failed");
    seat.result = claimed;
    const readyRevision = store.snapshot(created.snapshot!.sessionId, seat.userId).snapshot!.revision;
    const readied = await store.command(created.snapshot!.sessionId, seat.userId, `ready-${index}`, readyRevision, {
      type: "set_ready",
      ready: true,
    });
    if (!readied.ok) throw new Error(readied.error?.message ?? "ready failed");
    seat.result = readied;
  }
  return { store, tableUserId, created, players };
}

export async function startTable(playerCount = 1, settings: Partial<AdventureSettings> = {}) {
  const seated = await seatTable(playerCount, settings);
  const sessionId = seated.created.snapshot!.sessionId;
  const hostRevision = seated.store.snapshot(sessionId, seated.tableUserId).snapshot!.revision;
  const started = await seated.store.command(sessionId, seated.tableUserId, "start", hostRevision, { type: "start_adventure" });
  if (!started.ok) throw new Error(started.error?.message ?? "start failed");
  return { ...seated, sessionId, started };
}
