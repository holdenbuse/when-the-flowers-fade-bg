import { describe, expect, it } from "vitest";
import { forbiddenKeysIn } from "@/lib/domain/public";
import { startTable } from "@/tests/helpers";

describe("synchronization and recovery", () => {
  it("applies concurrent deltas without dropping either edit", async () => {
    const table = await startTable(1);
    const playerId = table.started.snapshot!.players[0]!.id;
    const revision = table.started.snapshot!.revision;
    const [first, second] = await Promise.all([
      table.store.command(table.sessionId, "user-1", "plus-a", revision, {
        type: "adjust_player",
        playerId,
        delta: { mode: "delta", essence: 1 },
      }),
      table.store.command(table.sessionId, "user-1", "plus-b", revision, {
        type: "adjust_player",
        playerId,
        delta: { mode: "delta", essence: 1 },
      }),
    ]);
    expect(first.ok && second.ok).toBe(true);
    const snapshot = table.store.snapshot(table.sessionId, "user-1").snapshot!;
    expect(snapshot.players[0]!.essence).toBe(4);
  });

  it("replays a command id once and rejects a conflicting payload", async () => {
    const table = await startTable(1);
    const playerId = table.started.snapshot!.players[0]!.id;
    const revision = table.started.snapshot!.revision;
    const command = { type: "adjust_player" as const, playerId, delta: { mode: "delta" as const, ward: 1 } };
    const first = await table.store.command(table.sessionId, "user-1", "same", revision, command);
    const replay = await table.store.command(table.sessionId, "user-1", "same", revision, command);
    const clash = await table.store.command(table.sessionId, "user-1", "same", first.snapshot!.revision, {
      type: "adjust_player",
      playerId,
      delta: { mode: "delta", ward: 3 },
    });
    expect(replay.replayed).toBe(true);
    expect(replay.snapshot!.players[0]!.ward).toBe(1);
    expect(clash.ok).toBe(false);
    expect(clash.error?.code).toBe("command_id_reused");
  });

  it("reveals a room once, cancels a defeated enemy's intention, and claims treasure once", async () => {
    const table = await startTable(1, { difficulty: 1, complexity: 5, durationRooms: 6 });
    const me = table.started.snapshot!.players[0]!;
    const adjacent = table.started.snapshot!.rooms.find((room) => room.adjacentIds.includes(me.roomId!) && !room.locked);
    expect(adjacent).toBeTruthy();
    const moved = await table.store.command(table.sessionId, "user-1", "move-1", table.started.snapshot!.revision, {
      type: "move",
      roomId: adjacent!.id,
      payCost: false,
    });
    expect(moved.ok).toBe(true);
    const revealed = moved.snapshot!.rooms.find((room) => room.id === adjacent!.id)!;
    expect(revealed.discovery).toBe("discovered");
    const spawned = moved.snapshot!.enemies.length;
    const again = await table.store.command(table.sessionId, "user-1", "move-2", moved.snapshot!.revision, {
      type: "move",
      roomId: me.roomId!,
      payCost: false,
    });
    const third = await table.store.command(table.sessionId, "user-1", "move-3", again.snapshot!.revision, {
      type: "move",
      roomId: adjacent!.id,
      payCost: false,
    });
    expect(third.snapshot!.enemies.length).toBe(spawned);
    await advanceTo(table, "enemy");
    const live = table.store.snapshot(table.sessionId, "user-1").snapshot!;
    const enemy = live.enemies.find((entry) => !entry.defeated);
    if (enemy) {
      const intention = live.intentions.find((entry) => entry.enemyInstanceId === enemy.id && entry.resolution === "pending");
      const defeated = await table.store.command(table.sessionId, "user-1", "defeat", live.revision, {
        type: "adjust_enemy",
        enemyId: enemy.id,
        delta: { mode: "set", hp: 0 },
      });
      expect(defeated.snapshot!.enemies.find((entry) => entry.id === enemy.id)!.defeated).toBe(true);
      if (intention) {
        expect(defeated.snapshot!.intentions.find((entry) => entry.id === intention.id)!.resolution).toBe("cancelled");
      }
    }
    const treasure = table.store.snapshot(table.sessionId, "user-1").snapshot!.rooms.map((room) => room.treasure).find((entry) => entry && !entry.claimed);
    if (treasure) {
      const claim = await table.store.command(table.sessionId, "user-1", "claim", table.store.snapshot(table.sessionId, "user-1").snapshot!.revision, {
        type: "claim_treasure",
        treasureId: treasure.id,
      });
      expect(claim.ok).toBe(true);
      const second = await table.store.command(table.sessionId, "user-1", "claim-2", claim.snapshot!.revision, {
        type: "claim_treasure",
        treasureId: treasure.id,
      });
      expect(second.ok).toBe(false);
    }
    const faded = await table.store.command(table.sessionId, "user-1", "fade", table.store.snapshot(table.sessionId, "user-1").snapshot!.revision, {
      type: "declare_defeat",
      kind: "fading",
    });
    expect(faded.ok).toBe(true);
    expect(forbiddenKeysIn(faded.snapshot)).toEqual([]);
    expect(JSON.stringify(faded.snapshot)).not.toContain("fadingValue");
  });

  it("undoes the latest resource edit and keeps a server backup private", async () => {
    const table = await startTable(1);
    const playerId = table.started.snapshot!.players[0]!.id;
    const edited = await table.store.command(table.sessionId, "user-1", "edit", table.started.snapshot!.revision, {
      type: "adjust_player",
      playerId,
      delta: { mode: "delta", essence: 2 },
    });
    const undone = await table.store.command(table.sessionId, "user-1", "undo", edited.snapshot!.revision, { type: "undo_latest" });
    expect(undone.snapshot!.players[0]!.essence).toBe(2);
    const backup = table.store.backup(table.sessionId, "user-1");
    expect(backup.backupId).toBeTruthy();
    expect(JSON.stringify(backup)).not.toContain("actionPool");
    const restored = await table.store.restore(table.sessionId, "user-1", backup.backupId!);
    expect(restored.ok).toBe(true);
    expect(forbiddenKeysIn(restored.snapshot)).toEqual([]);
  });
});

async function advanceTo(table: Awaited<ReturnType<typeof startTable>>, phase: string) {
  for (let guard = 0; guard < 8; guard += 1) {
    const snapshot = table.store.snapshot(table.sessionId, "user-1").snapshot!;
    if (snapshot.phase === phase) return;
    const result = await table.store.command(table.sessionId, "user-1", `advance-${guard}-${snapshot.revision}`, snapshot.revision, {
      type: "set_phase_ready",
      ready: true,
    });
    if (!result.ok) throw new Error(result.error?.message ?? "could not advance");
  }
  throw new Error(`did not reach ${phase}`);
}
