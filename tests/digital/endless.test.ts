import { describe, expect, it } from "vitest";
import { diagnoseEndless } from "@/digital/content/endless";
import { applyCommand, createGame } from "@/digital/engine/game";
import { changeFading, hurtEnemy } from "@/digital/engine/ops";
import { createDigital, resetDigital } from "@/digital/server/sessions";
import { emptyLedger } from "@/lib/memories/observe";
import { noteProgress } from "@/lib/memories/play";
import { createProfile } from "@/lib/memories/profile";
import { memoriesRepository } from "@/lib/memories/runtime";
import type { GameState } from "@/digital/engine/types";

function clearFloor(state: GameState): GameState {
  const next = state;
  for (const enemy of [...next.enemies]) {
    if (!enemy.defeated) hurtEnemy(next, enemy, enemy.hp + 5, "p1");
  }
  return next;
}

describe("endless", () => {
  it("explains a bad party and climbs with the same build", () => {
    const bad = diagnoseEndless({ heroes: ["orin", "orin"], settings: { difficulty: 9, complexity: 1 } });
    const messages = bad.issues.map((issue) => issue.message).join(" ");
    expect(messages).toMatch(/listed twice/i);
    expect(messages).toMatch(/Difficulty is 1, 2, 3, 4, or 5/i);
    expect(bad.setup).toBeNull();

    let state = createGame({
      seed: "climb",
      settings: { difficulty: 1, complexity: 2, durationRooms: 4 },
      seats: [
        { id: "p1", heroId: "orin", controllerId: "host", name: "Orin" },
        { id: "p2", heroId: "mira", controllerId: "guest", name: "Mira" },
      ],
      endless: true,
    });
    expect(state.endless?.floor).toBe(1);
    expect(state.rooms).toHaveLength(4);
    expect(state.players[0]?.roomId).toBe("floor-gate");
    expect(state.rooms.find((room) => room.id === "floor-quiet")?.kind).toBe("library");
    expect(state.enemies.some((enemy) => enemy.boss && enemy.roomId === "floor-boss")).toBe(true);
    expect(state.enemies.some((enemy) => !enemy.boss && enemy.roomId === "floor-way")).toBe(true);
    expect(state.practice).toBe(false);
    const carried = state.players[0]!.deck.length + state.players[0]!.hand.length + state.players[0]!.discard.length;
    state = clearFloor(state);
    expect(state.endless?.pending).toBe(true);
    state.players[0]!.essence = 0;
    state.players[0]!.hp = 8;
    const broke = applyCommand(state, { id: "recover-0", type: "endless", optionId: "recover" }, "p1");
    expect(broke.ok).toBe(false);
    expect(broke.message).toMatch(/2 Essence/i);
    state.players[0]!.essence = 2;
    const recovered = applyCommand(state, { id: "recover-1", type: "endless", optionId: "recover" }, "p1");
    expect(recovered.ok, recovered.message).toBe(true);
    state = recovered.state;
    expect(state.players[0]?.hp).toBe(12);
    expect(state.players[0]?.essence).toBe(0);
    expect(state.endless?.recovered).toBe(true);
    const waiting = applyCommand(state, { id: "go-1", type: "endless", optionId: "continue" }, "p1");
    expect(waiting.ok, waiting.message).toBe(true);
    expect(waiting.state.endless?.floor).toBe(1);
    const climbed = applyCommand(waiting.state, { id: "go-2", type: "endless", optionId: "continue" }, "p2");
    expect(climbed.ok, climbed.message).toBe(true);
    state = climbed.state;
    expect(state.endless?.floor).toBe(2);
    expect(state.endless?.pending).toBe(false);
    expect(state.enemies.length).toBeGreaterThan(0);
    expect(state.players[0]!.deck.length + state.players[0]!.hand.length + state.players[0]!.discard.length).toBe(carried);

    state.endless!.floor = 4;
    state.endless!.pending = true;
    state.endless!.ready = [];
    const boss = applyCommand(state, { id: "go-5", type: "endless", optionId: "continue" }, "p1");
    expect(boss.ok, boss.message).toBe(true);
    const agreed = applyCommand(boss.state, { id: "go-6", type: "endless", optionId: "continue" }, "p2");
    expect(agreed.ok, agreed.message).toBe(true);
    expect(agreed.state.endless?.floor).toBe(5);
    expect(agreed.state.fading).toBe(0);
    expect(agreed.state.rooms.find((room) => room.id === "floor-quiet")?.kind).toBe("treasury");
    expect(agreed.state.rooms.find((room) => room.id === "floor-quiet")?.treasure?.offers.length).toBeGreaterThan(0);
    expect(agreed.state.enemies.some((enemy) => enemy.boss)).toBe(true);

    const student = createGame({
      seed: "study",
      settings: { difficulty: 1, complexity: 3, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
      endless: true,
    });
    const studied = clearFloor(student);
    studied.players[0]!.essence = 2;
    const beforeDiscard = studied.players[0]!.discard.length;
    const learned = applyCommand(studied, { id: "study-1", type: "endless", optionId: "study" }, "p1");
    expect(learned.ok, learned.message).toBe(true);
    expect(learned.state.players[0]?.discard.length).toBe(beforeDiscard + 1);
    const finished = applyCommand(learned.state, { id: "done-1", type: "endless", optionId: "finish" }, "p1");
    expect(finished.ok, finished.message).toBe(true);
    expect(finished.state.outcome?.reason).toMatch(/floor 1/i);
    const ledger = emptyLedger("endless-1", 1, finished.state.storyId ?? "story", new Date().toISOString(), finished.state.players);
    return noteProgress({ ledger, before: null, after: finished.state, events: [], command: null, seatId: "p1" }).then((noted) => {
      expect(noted.journaled).toBe(false);
      expect(noted.endlessRecord?.floor).toBe(1);
      expect(noted.endlessRecord?.outcome).toBe("victory");
      expect(noted.pending).toEqual([]);
    });
  });

  it("lets one seated hero climb past an open seat and rebuilds the first floor", async () => {
    const created = await createDigital({
      controllerId: "host",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      endless: { heroes: ["orin"], open: 1, settings: { difficulty: 2, complexity: 2 }, seed: "again" },
    });
    expect(created.view.endless?.floor).toBe(1);
    expect(created.view.practice).toBe(false);
    expect(created.view.openSeats).toHaveLength(1);
    const restarted = await resetDigital(created.id, "host");
    expect(restarted?.endless?.floor).toBe(1);
    expect(restarted?.rooms[0]?.name).toBe("Floor 1");
    expect(restarted?.players[0]?.hp).toBe(12);
  });

  it("lets the party restore the library before the floor boss", () => {
    const state = createGame({
      seed: "branch",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
      endless: true,
    });
    const moved = applyCommand(state, { id: "to-library", type: "move", roomId: "floor-quiet" }, "p1");
    expect(moved.ok, moved.message).toBe(true);
    expect(moved.state.endless?.pending).toBe(false);
    expect(moved.state.enemies.some((enemy) => enemy.boss && !enemy.defeated)).toBe(true);
    const restored = applyCommand(moved.state, { id: "restore-library", type: "decide", optionId: "restore" }, "p1");
    expect(restored.ok, restored.message).toBe(true);
    expect(restored.state.rooms.find((room) => room.id === "floor-quiet")?.restored).toBe(true);
    expect(restored.state.endless?.pending).toBe(false);
    expect(restored.state.outcome).toBeNull();
  });

  it("raises the fading ceiling with the floor", () => {
    const state = createGame({
      seed: "ceiling",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "mira", controllerId: "host", name: "Mira" }],
      endless: true,
    });
    state.fading = 9;
    changeFading(state, 1, "test");
    expect(state.outcome?.kind).toBe("defeat");

    const high = createGame({
      seed: "ceiling-high",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "mira", controllerId: "host", name: "Mira" }],
      endless: true,
    });
    high.endless!.floor = 20;
    high.fading = 15;
    changeFading(high, 1, "test");
    expect(high.outcome).toBeNull();
    expect(high.fading).toBe(16);
  });

  it("keeps a higher endless floor in the Book and ignores a lower one", async () => {
    const profileId = "22222222-2222-4222-8222-222222222222";
    await memoriesRepository().transaction(async (tx) => {
      await tx.saveProfile(createProfile(profileId, "ENDLESS", "2026-12-14T00:00:00.000Z"));
    });
    const finished = createGame({
      seed: "best",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "orin", controllerId: profileId, name: "Orin" }],
      endless: true,
    });
    finished.outcome = { kind: "victory", reason: "finished" };
    finished.phase = "result";
    const firstLedger = emptyLedger("endless-best", 1, finished.storyId ?? "story", "2026-12-14T00:00:00.000Z", finished.players);
    const first = await noteProgress({ ledger: firstLedger, before: null, after: finished, events: [], command: null, seatId: "p1" });
    expect(first.journaled).toBe(false);
    expect(first.pending).toEqual([]);
    const saved = await memoriesRepository().transaction(async (tx) => tx.getProfile(profileId));
    expect(saved?.endlessBest?.floor).toBe(1);
    expect(saved?.accountXp).toBe("0");

    const fallen = createGame({
      seed: "best-3",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "orin", controllerId: profileId, name: "Orin" }],
      endless: true,
    });
    fallen.endless!.floor = 3;
    fallen.outcome = { kind: "defeat", reason: "fell" };
    const secondLedger = emptyLedger("endless-best-3", 1, fallen.storyId ?? "story", "2026-12-14T00:00:00.000Z", fallen.players);
    await noteProgress({ ledger: secondLedger, before: null, after: fallen, events: [], command: null, seatId: "p1" });
    const raised = await memoriesRepository().transaction(async (tx) => tx.getProfile(profileId));
    expect(raised?.endlessBest?.floor).toBe(3);
    expect(raised?.endlessBest?.outcome).toBe("defeat");
    expect(raised?.accountXp).toBe("0");

    const lower = createGame({
      seed: "best-low",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "orin", controllerId: profileId, name: "Orin" }],
      endless: true,
    });
    lower.outcome = { kind: "victory", reason: "finished" };
    const thirdLedger = emptyLedger("endless-best-low", 1, lower.storyId ?? "story", "2026-12-14T00:00:00.000Z", lower.players);
    await noteProgress({ ledger: thirdLedger, before: null, after: lower, events: [], command: null, seatId: "p1" });
    const kept = await memoriesRepository().transaction(async (tx) => tx.getProfile(profileId));
    expect(kept?.endlessBest?.floor).toBe(3);
    expect(kept?.accountXp).toBe("0");

    const otherId = "33333333-3333-4333-8333-333333333333";
    await memoriesRepository().transaction(async (tx) => {
      await tx.saveProfile(createProfile(otherId, "OTHER", "2026-12-14T00:00:00.000Z"));
    });
    const other = await memoriesRepository().transaction(async (tx) => tx.getProfile(otherId));
    expect(other?.endlessBest).toBeUndefined();
    expect(other?.accountXp).toBe("0");

    const practice = createGame({
      seed: "practice-best",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "orin", controllerId: profileId, name: "Orin" }],
      practice: true,
      endless: true,
    });
    practice.endless!.floor = 9;
    practice.outcome = { kind: "victory", reason: "practice" };
    const practiceLedger = emptyLedger("practice-best", 1, practice.storyId ?? "story", "2026-12-14T00:00:00.000Z", practice.players);
    const ignored = await noteProgress({ ledger: practiceLedger, before: null, after: practice, events: [], command: null, seatId: "p1" });
    expect(ignored.journaled).toBe(false);
    expect(ignored.endlessRecord).toBeUndefined();
    const still = await memoriesRepository().transaction(async (tx) => tx.getProfile(profileId));
    expect(still?.endlessBest?.floor).toBe(3);
  });
});
