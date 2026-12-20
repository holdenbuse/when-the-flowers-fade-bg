import { describe, expect, it } from "vitest";
import { commandDigital, createDigital, joinDigital, readDigital, resetDigital } from "@/digital/server/sessions";
import { applyCommand, createGame } from "@/digital/engine/game";
import { HERO_ORDER } from "@/digital/content/cards";

const settings = { difficulty: 1, complexity: 1, durationRooms: 4 } as const;
const setup = { seed: "audit", settings, seats: [{ id: "p1", heroId: "orin" as const, controllerId: "a" }] };

describe("adventure authority", () => {
  it("allows resume, locks live rooms and rejects false answers", () => {
    const start = createGame(setup);
    const pause = applyCommand(start, { id: "a", type: "pause", paused: true }, "p1").state;
    expect(applyCommand(pause, { id: "b", type: "finish" }, "p1").ok).toBe(false);
    const resumed = applyCommand(pause, { id: "c", type: "pause", paused: false }, "p1");
    expect(resumed.ok).toBe(true);
    const fight = applyCommand(resumed.state, { id: "d", type: "move", roomId: "room-4" }, "p1").state;
    expect(fight.enemies.length).toBeGreaterThan(0);
    expect(applyCommand(fight, { id: "e", type: "move", roomId: "room-0" }, "p1").error).toBe("move");
    fight.pending = { kind: "option", seatId: "p1", options: [{ id: "pay", label: "Pay" }], prompt: "Pay?", context: { type: "pay", amount: 5, res: "essence", enemyId: "e1", fading: 1 } };
    for (const optionId of ["pay","other"]) {
      const result = applyCommand(fight, { id: "f", type: "answer", optionId }, "p1");
      expect(result.ok).toBe(false);
      expect(result.state.players[0]!.essence).toBe(1);
      expect(result.state.pending).toBeTruthy();
    }
  });

  it("resolves simultaneous clicks and a lost reply once, even across a reset", async () => {
    const { id } = await createDigital({ controllerId: "a", settings, heroes: ["orin"], seed: "audit" });
    const expected = { generation: 0, count: 0 };
    const move = { id: "move", type: "move", roomId: "room-4" } as const;
    const moves = await Promise.all(Array.from({ length: 18 }, () => commandDigital(id, "a", move, "p1", expected)));
    expect(moves.every((entry) => entry.ok && entry.view.commandCount === 1)).toBe(true);
    const attempts = await Promise.all(Array.from({ length: 20 }, (_, i) => commandDigital(id, "a", { id: "hit" + i, type: "defend" }, "p1", { ...expected, count: 1 })));
    expect(attempts.filter((entry) => entry.ok)).toHaveLength(1);
    expect((await readDigital(id, "a"))!.players[0]!.ward).toBe(1);
    await resetDigital(id, "a");
    expect((await commandDigital(id, "a", move, "p1", expected)).error).toBe("stale");
  });

  it("seats six controllers concurrently and binds receipts to a hero", async () => {
    const { id } = await createDigital({ controllerId: "a", settings, heroes: ["orin"], open: 5 });
    const others = await Promise.all(HERO_ORDER.slice(1, 6).map((name) => joinDigital(id, name)));
    expect(new Set(others.map((r) => r.view.you[0])).size).toBe(5);
    const move = { id: "to-library", type: "move", roomId: "room-1" } as const;
    expect((await commandDigital(id, "a", move, "p1")).ok).toBe(true);
    expect((await commandDigital(id, "rowan", move, "p2")).error).toBe("idempotency");
    const votes = await Promise.all(["a", ...HERO_ORDER.slice(1, 6)].map((name, i) =>
      commandDigital(id, name, { id: "finish" + i, type: "finish" }, "p" + (i + 1))));
    expect(votes.every((entry) => entry.ok)).toBe(true);
    expect((await readDigital(id, "a"))?.commandCount).toBe(7);
  });
});
