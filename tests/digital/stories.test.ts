import { describe, expect, it } from "vitest";
import { STORY_ENCOUNTERS, STORY_ROOM_CAP, storyIdForSeed } from "@/digital/content/story-encounters";
import { MANUAL } from "@/digital/content/manual";
import { applyCommand, createGame } from "@/digital/engine/game";
import { bossEncounter, storyOffer } from "@/digital/engine/story";
import { STORIES } from "@/lib/presentation/stories";
import type { Command, CreateOptions, GameState } from "@/digital/engine/types";

const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };

function options(seed: string, heroes: CreateOptions["seats"][number]["heroId"][] = ["orin"]): CreateOptions {
  return {
    seed,
    settings,
    seats: heroes.map((heroId, index) => ({ id: `p${index + 1}`, heroId, controllerId: index === 0 ? "host" : "guest", name: heroId })),
  };
}

function play(state: GameState, command: Command, seat = "p1") {
  const result = applyCommand(state, command, seat);
  expect(result.ok, result.message).toBe(true);
  return result.state;
}

describe("story encounters", () => {
  it("keeps 75 distinct moments, 10 for each story and 25 for everyone", () => {
    expect(STORY_ENCOUNTERS).toHaveLength(75);
    expect(new Set(STORY_ENCOUNTERS.map((encounter) => encounter.id)).size).toBe(75);
    for (const story of STORIES) {
      const own = STORY_ENCOUNTERS.filter((encounter) => encounter.storyId === story.id);
      expect(own).toHaveLength(10);
      expect(own.filter((encounter) => encounter.bossGate)).toHaveLength(1);
    }
    expect(STORY_ENCOUNTERS.filter((encounter) => encounter.storyId === "universal")).toHaveLength(25);
    for (const encounter of STORY_ENCOUNTERS) {
      expect(encounter.choices.length).toBeGreaterThanOrEqual(2);
      expect(encounter.choices.length).toBeLessThanOrEqual(4);
      expect(encounter.choices.every((choice) => choice.consequence.length > 0)).toBe(true);
      expect(new Set(encounter.choices.map((choice) => choice.id)).size).toBe(encounter.choices.length);
    }
    expect(MANUAL.find((entry) => entry.id === "stories")?.text).toMatch(/final chamber/i);
  });

  it("picks the same moment from the same seed and pays the actor once", () => {
    const first = createGame(options("story-seed"));
    const second = createGame(options("story-seed"));
    expect(first.storyId).toBe(storyIdForSeed("story-seed"));
    expect(second.storyId).toBe(first.storyId);
    const room = first.rooms.find((entry) => ["library", "sanctuary", "garden", "treasury", "discovery"].includes(entry.kind) && storyOffer({ ...first, players: first.players.map((player, index) => index === 0 ? { ...player, roomId: entry.id } : player) }, { ...first.players[0]!, roomId: entry.id })?.choices.some((choice) => choice.effect.kind === "essence"))!;
    first.players[0]!.roomId = room.id;
    second.players[0]!.roomId = room.id;
    const offer = storyOffer(first, first.players[0]!);
    expect(offer?.id).toBe(storyOffer(second, second.players[0]!)?.id);
    expect(offer?.bossGate).toBe(false);
    const essence = offer!.choices.find((choice) => choice.effect.kind === "essence")!;
    const paid = essence.effect.kind === "essence" ? essence.effect.n : 0;
    const state = play(first, { id: "once", type: "story", optionId: essence.id });
    expect(state.players[0]!.essence).toBe(1 + paid);
    expect(state.storySeen).toContain(offer!.id);
    expect(state.log.some((event) => event.type === "reward" && event.text.includes(`Only ${first.players[0]!.name} receives it`))).toBe(true);
    const again = applyCommand(state, { id: "twice", type: "story", optionId: essence.id }, "p1");
    expect(again.ok).toBe(false);
    expect(again.state.players[0]!.essence).toBe(state.players[0]!.essence);
    const saved = JSON.parse(JSON.stringify(state)) as GameState;
    const retried = applyCommand(saved, { id: "once", type: "story", optionId: essence.id }, "p1");
    expect(retried.replayed).toBe(true);
    expect(retried.state.players[0]!.essence).toBe(state.players[0]!.essence);
  });

  it("does not credit Essence for gathering Harmony, and a refusal leaves the moment open", () => {
    let state = createGame(options("story-harmony", ["orin", "mira"]));
    const room = state.rooms.find((entry) => {
      state.players[0]!.roomId = entry.id;
      state.players[1]!.roomId = entry.id;
      return storyOffer(state, state.players[0]!)?.choices.some((choice) => choice.effect.kind === "harmony");
    })!;
    expect(room).toBeTruthy();
    state.players[0]!.roomId = room.id;
    state.players[1]!.roomId = room.id;
    const offer = storyOffer(state, state.players[0]!)!;
    const harmony = offer.choices.find((choice) => choice.effect.kind === "harmony")!;
    {
      const before = state.players[0]!.essence;
      const ally = state.players[1]!.essence;
      state = play(state, { id: "ask", type: "story", optionId: harmony.id });
      expect(state.pending?.kind).toBe("consent");
      expect(state.pending && state.pending.kind === "consent" ? state.pending.prompt : "").toMatch(/agree/i);
      const refused = play(state, { id: "no", type: "answer", optionId: "no" }, "p2");
      const hostNo = play(refused, { id: "no-host", type: "answer", optionId: "no" });
      expect(hostNo.storySeen ?? []).not.toContain(offer!.id);
      expect(hostNo.players[0]!.essence).toBe(before);
      expect(hostNo.harmony).toBe(0);
      state = play(hostNo, { id: "ask-2", type: "story", optionId: harmony.id });
      state = play(state, { id: "yes-guest", type: "answer", optionId: "yes" }, "p2");
      state = play(state, { id: "yes-host", type: "answer", optionId: "yes" });
      expect(state.harmony).toBe(1);
      expect(state.players[0]!.essence).toBe(before);
      expect(state.players[1]!.essence).toBe(ally);
      expect(state.log.some((event) => event.text.includes("No Essence is credited"))).toBe(true);
    }
  });

  it("refuses the final chamber until the door choice resolves, then pays only the actor", () => {
    let state = createGame(options("story-gate", ["orin", "mira"]));
    const final = state.rooms.find((room) => room.kind === "final")!;
    const neighbor = state.rooms.find((room) => room.links.includes(final.id) && room.kind !== "final")!;
    state.finalUnlocked = true;
    state.players[0]!.roomId = neighbor.id;
    state.players[0]!.ap = 3;
    for (const enemy of state.enemies) enemy.defeated = true;
    const blocked = applyCommand(state, { id: "enter", type: "move", roomId: final.id }, "p1");
    expect(blocked.ok).toBe(false);
    expect(blocked.message).toMatch(/choice waits/i);
    expect(blocked.state.players[0]!.roomId).toBe(neighbor.id);
    const gate = bossEncounter(state);
    expect(gate?.bossGate).toBe(true);
    expect(storyOffer(state, state.players[0]!)?.id).toBe(gate?.id);
    const heal = gate!.choices.find((choice) => choice.effect.kind === "heal")!;
    state.players[0]!.hp = 8;
    const before = state.players[0]!.hp;
    const ally = state.players[1]!.hp;
    state = play(state, { id: "door", type: "story", optionId: heal.id });
    state = play(state, { id: "ally-yes", type: "answer", optionId: "yes" }, "p2");
    state = play(state, { id: "host-yes", type: "answer", optionId: "yes" });
    expect(state.players[0]!.hp).toBeGreaterThan(before);
    expect(state.players[1]!.hp).toBe(ally);
    expect(state.storySeen).toContain(gate!.id);
    state = play(state, { id: "enter-2", type: "move", roomId: final.id });
    expect(state.players[0]!.roomId).toBe(final.id);
    expect(state.enemies.some((enemy) => enemy.boss)).toBe(true);
  });

  it("stops offering room moments after the cap and still offers the door", () => {
    const state = createGame(options("story-cap"));
    const garden = state.rooms.find((room) => room.kind === "garden")!;
    state.storyRooms = ["room-a", "room-b", "room-c", garden.id];
    state.players[0]!.roomId = garden.id;
    expect(state.storyRooms).toHaveLength(STORY_ROOM_CAP);
    expect(storyOffer(state, state.players[0]!)).toBeNull();
    state.finalUnlocked = true;
    expect(storyOffer(state, state.players[0]!)?.bossGate).toBe(true);
  });

  it("still offers a story when an old save has no story fields", () => {
    const state = createGame(options("story-old"));
    delete state.storyId;
    delete state.storySeen;
    delete state.storyRooms;
    const library = state.rooms.find((room) => room.kind === "library")!;
    state.players[0]!.roomId = library.id;
    const offer = storyOffer(state, state.players[0]!);
    expect(offer).toBeTruthy();
    const leave = offer!.choices.find((choice) => choice.effect.kind === "nothing")!;
    const next = play(state, { id: "old", type: "story", optionId: leave.id });
    expect(next.storySeen).toContain(offer!.id);
    expect(next.players[0]!.essence).toBe(state.players[0]!.essence);
  });
});
