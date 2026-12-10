import { afterEach, describe, expect, it } from "vitest";
import { MemoryStore } from "@/lib/server/store";
import { MemoryShared, useSharedSessions } from "@/lib/server/shared-sessions";
import { testSettings } from "@/tests/helpers";

describe("an adventure stored for every server", () => {
  afterEach(() => {
    useSharedSessions(null);
  });

  it("lets a second server join and read the adventure the first server created", async () => {
    const shared = new MemoryShared();
    useSharedSessions(shared);
    const host = new MemoryStore({ persist: false });
    const phone = new MemoryStore({ persist: false });
    const created = await host.create("host", testSettings({ playerCount: 2 }), true);
    expect(created.ok).toBe(true);
    const sessionId = created.snapshot!.sessionId;
    await phone.absorb(sessionId);
    const seen = phone.snapshot(sessionId, "host");
    expect(seen.ok).toBe(true);
    expect(seen.snapshot?.joinCode).toBe(created.snapshot!.joinCode);
    const joined = await phone.join("friend", created.snapshot!.joinCode, "player");
    expect(joined.ok).toBe(true);
    const claimed = await phone.command(sessionId, "friend", "claim", joined.snapshot!.revision, {
      type: "claim_character",
      characterId: "orin",
    });
    expect(claimed.ok).toBe(true);
    await host.absorb(sessionId);
    expect(host.snapshot(sessionId, "host").snapshot?.players.some((player) => player.characterId === "orin")).toBe(true);
    const stale = await host.command(sessionId, "host", "stale", 0, { type: "claim_character", characterId: "rowan" });
    expect(stale.ok).toBe(false);
    expect(stale.error?.code).toBe("revision_conflict");
    expect(host.snapshot(sessionId, "host").snapshot?.players.some((player) => player.characterId === "orin")).toBe(true);
  });

  it("does not let an older copy replace the adventure", async () => {
    const shared = new MemoryShared();
    useSharedSessions(shared);
    const host = new MemoryStore({ persist: false });
    const created = await host.create("host", testSettings({ playerCount: 1 }), true);
    const sessionId = created.snapshot!.sessionId;
    const current = await shared.read(sessionId);
    expect(current).not.toBeNull();
    const older = structuredClone(current!);
    older.state.revision = 0;
    older.state.round = 99;
    const wrote = await shared.write(older, { from: -1 });
    expect(wrote).toBe("stale");
    expect((await shared.read(sessionId))!.state.round).toBe(0);
    expect((await shared.read(sessionId))!.state.revision).toBe(current!.state.revision);
  });
});
