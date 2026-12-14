import { describe, expect, it } from "vitest";
import { BLESSINGS, CURSES } from "@/digital/content/advanced-magic";
import { diagnoseAdventure } from "@/digital/content/adventures";
import { MANUAL } from "@/digital/content/manual";
import { createGame } from "@/digital/engine/game";
import { STARTING_ESSENCE } from "@/digital/engine/economy";

describe("advanced magic", () => {
  it("keeps blessings and curses out of a normal adventure and resolves one bargain when they are chosen", () => {
    expect(BLESSINGS).toHaveLength(30);
    expect(CURSES).toHaveLength(30);
    expect(new Set(BLESSINGS.map((entry) => entry.id)).size).toBe(30);
    expect(new Set(CURSES.map((entry) => entry.id)).size).toBe(30);
    expect(MANUAL.filter((entry) => entry.category === "Advanced Magic").length).toBe(89);

    const quiet = createGame({
      seed: "plain-magic",
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
    });
    expect(quiet.magicResolved).toBeUndefined();
    expect(quiet.players[0]?.ward).toBe(0);
    expect(quiet.fading).toBe(0);

    const hidden = diagnoseAdventure({
      heroes: ["orin"],
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      blessingId: "bless-02",
    });
    expect(hidden.adventure).toBeNull();
    expect(hidden.issues.map((issue) => issue.message).join(" ")).toMatch(/stay hidden until Advanced Magic/i);

    const unknown = diagnoseAdventure({
      heroes: ["orin"],
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      advancedMagic: true,
      blessingId: "nope",
    });
    expect(unknown.issues.map((issue) => issue.message).join(" ")).toMatch(/No blessing is named/i);

    const chosen = diagnoseAdventure({
      heroes: ["orin"],
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      advancedMagic: true,
      blessingId: "bless-02",
      curseId: "curse-01",
    }).adventure;
    expect(chosen?.qualifying).toBe(false);
    const state = createGame({
      seed: "magic-on",
      settings: chosen!.settings,
      seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
      adventure: chosen!,
    });
    expect(state.magicResolved).toBe(true);
    expect(state.players[0]?.ward).toBe(1);
    expect(state.players[0]?.essence).toBe(STARTING_ESSENCE + 2);
    expect(state.fading).toBe(1);
    expect(state.log.some((event) => event.text.includes("Soft Ward"))).toBe(true);
    expect(state.log.some((event) => event.text.includes("Borrowed Light") && event.text.includes("Fading rises by 1"))).toBe(true);
  });
});
