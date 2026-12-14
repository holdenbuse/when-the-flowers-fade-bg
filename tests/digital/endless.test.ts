import { describe, expect, it } from "vitest";
import { diagnoseEndless } from "@/digital/content/endless";
import { applyCommand, createGame } from "@/digital/engine/game";
import { hurtEnemy } from "@/digital/engine/ops";
import { createDigital, resetDigital } from "@/digital/server/sessions";
import { emptyLedger } from "@/lib/memories/observe";
import { noteProgress } from "@/lib/memories/play";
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
    expect(state.rooms).toHaveLength(1);
    expect(state.enemies.some((enemy) => enemy.boss)).toBe(false);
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
    expect(agreed.state.fading).toBe(1);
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
});
