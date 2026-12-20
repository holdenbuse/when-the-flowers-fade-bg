import { expect, it } from "vitest";
import { applyCommand, createGame } from "@/digital/engine/game";
import { finalBell, hurtPlayer } from "@/digital/engine/ops";
import { runSeed } from "@/digital/sim/policy";

const options = { seed: "audit", settings: { difficulty: 2, complexity: 3, durationRooms: 4 } as const,
  seats: [{ id: "p1", heroId: "rowan" as const, controllerId: "sim" }] };

it("ends the player's phase when thorns drop the only remaining active hero", () => {
  const result = runSeed({ seed: "eco-125", economy: "A", settings: { difficulty: 2, complexity: 2, durationRooms: 6 },
    seats: (["orin","mira","rowan","tilly"] as const).map((heroId,i) => ({ id: "p" + (i+1), controllerId: "sim", heroId })) }, 900, "retain");
  expect(result.error).toBeUndefined();
  expect(result.outcome).toBeTruthy();
});

it("charges a scout for retreat and preserves the damaged enemy", () => {
  const move = { id: "enter", type: "move", roomId: "room-4" } as const;
  const s = applyCommand(createGame(options), move, "p1").state;
  const strike = applyCommand(s, { id: "hit", type: "strike", enemyId: s.enemies[0]!.id }, "p1").state;
  const back = applyCommand(strike, { id: "escape", type: "retreat" }, "p1");
  expect(back.ok).toBe(true);
  expect(back.state.players[0]).toMatchObject({ roomId: "room-0", ap: 0 });
  expect(back.state.fading).toBe(strike.fading + 2);
  const ready = applyCommand(back.state, { id: "rest", type: "finish" }, "p1").state;
  const reentry = applyCommand(ready, { ...move, id: "return" }, "p1");
  expect(reentry.ok).toBe(true);
  expect(reentry.state.enemies[0]!.hp).toBe(strike.enemies[0]!.hp);
  expect(applyCommand(reentry.state, { id: "again", type: "retreat" }, "p1").ok).toBe(false);
});

it("rewards full blocks once and leaves partial blocks without a counter", () => {
  const s = applyCommand(createGame(options), { id: "go", type: "move", roomId: "room-4" }, "p1").state;
  const p = s.players[0]!;
  const e = s.enemies[0]!;
  s.phase = "enemy";
  e.ward = 0;
  const hp = e.hp;
  p.ward = 1;
  hurtPlayer(s, p, 2, e.id);
  expect(e.hp).toBe(hp);
  p.ward = 2;
  hurtPlayer(s, p, 2, e.id);
  expect(e.hp).toBe(hp - 3);
});

it("can finish an Endless run through real commands", () => {
  const result = runSeed({ ...options, endless: true, settings: { ...options.settings, difficulty: 1 } });
  expect(result.error).toBeUndefined();
  expect(result.outcome).toBeTruthy();
});

it("announces the bell a round ahead, lets Ward answer it and stops it on the boss kill", () => {
  const s = createGame({ ...options, settings: { ...options.settings, difficulty: 4 },
    seats: [...options.seats, { id: "p2", heroId: "orin", controllerId: "sim" }],
    fixture: { enemies: [{ defId: "briar-regent", boss: true, hp: 30 }] } });
  s.fixture = false;
  const room = s.rooms[0]!;
  room.kind = "final";
  const boss = s.enemies[0]!;
  boss.ward = 0;
  boss.intention = null;
  expect(finalBell(s, room)).toMatchObject({ damage: 3, due: 2 });
  room.combatRounds = 1;
  s.players[0]!.ward = 3;
  s.players[1]!.finished = true;
  const hit = applyCommand(s, { id: "ring", type: "finish" }, "p1");
  expect(hit.ok).toBe(true);
  expect(hit.events.filter(e => e.type === "bell")).toHaveLength(1);
  expect(hit.state.players[0]!.hp).toBe(s.players[0]!.hp);
  expect(hit.state.players[1]!.hp).toBe(s.players[1]!.hp - 3);
  expect(hit.state.enemies[0]!.hp).toBe(27);
  boss.defeated = true;
  expect(finalBell(s, room)).toBeNull();
});
