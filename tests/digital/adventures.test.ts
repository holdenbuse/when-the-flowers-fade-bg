import { describe, expect, it } from "vitest";
import { ADVENTURE_PRESETS, diagnoseAdventure, matchingPreset, readSharedSetup } from "@/digital/content/adventures";
import { CARD_BY_ID } from "@/digital/content/cards";
import { applyCommand, createGame, roomChoices } from "@/digital/engine/game";
import { RESTORE_GOALS } from "@/digital/engine/economy";
import { changeFading } from "@/digital/engine/ops";
import { createDigital, resetDigital } from "@/digital/server/sessions";
import { emptyLedger } from "@/lib/memories/observe";
import { noteProgress } from "@/lib/memories/play";
import type { CreateOptions } from "@/digital/engine/types";

function seat(seed: string, adventure: CreateOptions["adventure"]): CreateOptions {
  return {
    seed,
    settings: adventure?.settings ?? { difficulty: 1, complexity: 1, durationRooms: 4 },
    seats: [{ id: "p1", heroId: "orin", controllerId: "host", name: "Orin" }],
    bossId: "hollow-king",
    adventure,
  };
}

describe("custom adventures", () => {
  it("keeps five validated presets and explains a bad setup", () => {
    expect(ADVENTURE_PRESETS).toHaveLength(5);
    for (const preset of ADVENTURE_PRESETS) {
      const diagnosed = diagnoseAdventure({ presetId: preset.id, heroes: ["orin", "mira"] });
      expect(diagnosed.issues).toEqual([]);
      expect(diagnosed.adventure?.qualifying).toBe(true);
      expect(diagnosed.adventure?.settings).toEqual(preset.settings);
    }
    const changed = diagnoseAdventure({
      presetId: "quiet-garden",
      heroes: ["orin"],
      settings: { difficulty: 5, complexity: 1, durationRooms: 4 },
      modifiers: ["treasure-hunters"],
    });
    expect(changed.adventure?.qualifying).toBe(false);
    const messages = [
      diagnoseAdventure({ heroes: ["orin", "orin"], settings: { difficulty: 1, complexity: 1, durationRooms: 4 } }),
      diagnoseAdventure({ heroes: ["orin"], settings: { difficulty: 9, complexity: 1, durationRooms: 4 }, enemyScale: 4 }),
      diagnoseAdventure({ heroes: ["orin"], settings: { difficulty: 1, complexity: 1, durationRooms: 4 }, modifiers: ["unstable-magic", "nope"] }),
      diagnoseAdventure({ heroes: ["orin"], settings: { difficulty: 1, complexity: 1, durationRooms: 4 }, advancedMagic: true, modifiers: ["unstable-magic", "unstable-magic"] }),
    ].flatMap((result) => result.issues.map((issue) => issue.message)).join(" ");
    expect(messages).toMatch(/listed twice/i);
    expect(messages).toMatch(/Difficulty is 1, 2, 3, 4, or 5/i);
    expect(messages).toMatch(/Enemy scale is 1, 2, or 3/i);
    expect(messages).toMatch(/stays locked until Advanced Magic/i);
    expect(messages).toMatch(/No adventure rule is named/i);
    expect(messages).toMatch(/listed twice/i);
  });

  it("applies treasure, library, restoration, fading, boss, and scale rules", () => {
    const quiet = diagnoseAdventure({ presetId: "quiet-garden", heroes: ["orin"] }).adventure!;
    const plain = createGame(seat("quiet-a", quiet));
    expect(plain.adventure?.qualifying).toBe(true);
    expect(plain.players[0]?.hp).toBe(12);
    expect(plain.players[0]?.mana).toBe(2);
    expect(plain.fading).toBe(0);
    expect(plain.rooms.find((room) => room.kind === "treasury")?.treasure?.offers).toHaveLength(2);

    const hunters = diagnoseAdventure({ presetId: "treasure-day", heroes: ["orin"] }).adventure!;
    const rich = createGame(seat("treasure-a", hunters));
    expect(rich.rooms.find((room) => room.kind === "treasury")?.treasure?.offers).toHaveLength(3);
    expect(rich.rooms.find((room) => room.kind === "discovery")?.treasure?.offers).toHaveLength(3);

    const glass = diagnoseAdventure({ presetId: "glass-night", heroes: ["orin"] }).adventure!;
    const night = createGame(seat("glass-a", glass));
    expect(night.players[0]?.hp).toBe(8);
    expect(night.players[0]?.maxHp).toBe(8);
    expect(night.fading).toBe(2);
    expect(night.restoreGoal).toBe((RESTORE_GOALS[6] ?? 0) + 1);
    changeFading(night, 6, "test");
    expect(night.outcome?.kind).toBe("defeat");

    const harmony = diagnoseAdventure({ presetId: "harmony-table", heroes: ["orin"] }).adventure!;
    expect(createGame(seat("harmony-a", harmony)).harmony).toBe(2);

    const abundant = diagnoseAdventure({
      heroes: ["orin"],
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      modifiers: ["abundant-magic", "legendary-beginnings"],
    }).adventure!;
    const gifted = createGame(seat("gift-a", abundant));
    expect(gifted.players[0]?.mana).toBe(3);
    expect(gifted.players[0]?.essence).toBe(3);
    expect(gifted.market.find((row) => row.id === "Foundations")?.offers).toHaveLength(4);
    expect(gifted.adventure?.qualifying).toBe(false);

    const scarce = diagnoseAdventure({
      heroes: ["orin"],
      settings: { difficulty: 1, complexity: 3, durationRooms: 6 },
      modifiers: ["scarce-knowledge", "master-artificers"],
    }).adventure!;
    const library = createGame(seat("library-a", scarce));
    const foundations = library.market.find((row) => row.id === "Foundations");
    expect(foundations?.offers).toHaveLength(2);
    expect(foundations?.offers[0]?.price).toBe((CARD_BY_ID.get(foundations!.offers[0]!.defId)?.price ?? 0) + 1);
    const gear = library.market.flatMap((row) => row.offers).find((offer) => CARD_BY_ID.get(offer.defId)?.kind === "equipment");
    expect(gear).toBeTruthy();
    expect(gear?.price).toBe(Math.max(1, (CARD_BY_ID.get(gear!.defId)?.price ?? 1) + 1 - 1));

    const rush = diagnoseAdventure({
      heroes: ["orin"],
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      modifiers: ["boss-rush"],
      enemyScale: 2,
    }).adventure!;
    let rushed = createGame(seat("rush-a", rush));
    const fight = rushed.rooms.find((room) => rushed.rooms[0]?.links.includes(room.id) && (room.kind === "combat" || room.kind === "minor" || room.kind === "elite"));
    expect(fight).toBeTruthy();
    const moved = applyCommand(rushed, { id: "move-1", type: "move", roomId: fight!.id }, "p1");
    expect(moved.ok, moved.message).toBe(true);
    rushed = moved.state;
    const echo = rushed.enemies.find((enemy) => enemy.name.includes("echo"));
    expect(echo?.defId).toBe("hollow-king");
    expect(echo?.maxHp).toBeGreaterThanOrEqual(8);

    const storm = diagnoseAdventure({ presetId: "measured-storm", heroes: ["orin"] }).adventure!;
    const scaled = createGame(seat("storm-a", storm));
    const unscaled = createGame({ ...seat("storm-a", undefined), settings: storm.settings });
    const scaledFight = scaled.rooms.find((room) => room.kind === "combat" || room.kind === "minor");
    const plainFight = unscaled.rooms.find((room) => room.id === scaledFight?.id);
    const scaledMoved = applyCommand(scaled, { id: "move-s", type: "move", roomId: scaledFight!.id }, "p1");
    const plainMoved = applyCommand(unscaled, { id: "move-p", type: "move", roomId: plainFight!.id }, "p1");
    expect(scaledMoved.ok && plainMoved.ok).toBe(true);
    expect(scaledMoved.state.enemies[0]?.maxHp).toBe(Math.max(1, Math.round((plainMoved.state.enemies[0]?.maxHp ?? 1) * 1.25)));

    const shrine = diagnoseAdventure({
      heroes: ["orin"],
      settings: { difficulty: 1, complexity: 3, durationRooms: 6 },
      modifiers: ["endless-night"],
    }).adventure!;
    const castle = createGame(seat("shrine-a", shrine));
    const sanctuary = castle.rooms.find((room) => room.kind === "sanctuary")!;
    castle.players[0]!.roomId = sanctuary.id;
    castle.players[0]!.hp = 4;
    castle.restoreGoal = 1;
    const choice = roomChoices(castle, sanctuary.id).find((entry) => entry.id === "relic");
    expect(choice?.detail).toMatch(/Heal 2/);
    const claimed = applyCommand(castle, { id: "claim-1", type: "decide", optionId: "relic" }, "p1");
    expect(claimed.ok, claimed.message).toBe(true);
    expect(claimed.state.players[0]?.hp).toBe(6);
  });

  it("records a validated preset and keeps a separate note for any other setup", async () => {
    const preset = diagnoseAdventure({ presetId: "quiet-garden", heroes: ["orin"], seed: "garden-seed" }).adventure!;
    const recorded = createGame(seat("garden-seed", preset));
    recorded.outcome = { kind: "victory", reason: "The final chamber is clear." };
    const ledger = emptyLedger("adventure-book", 1, recorded.storyId ?? "story", new Date().toISOString(), recorded.players);
    const booked = await noteProgress({ ledger, before: null, after: recorded, events: [], command: null, seatId: "p1", outcome: "victory" });
    expect(booked.journaled).toBe(true);
    expect(booked.customRecord).toBeUndefined();

    const custom = diagnoseAdventure({
      heroes: ["mira"],
      settings: { difficulty: 2, complexity: 2, durationRooms: 6 },
      modifiers: ["perfect-harmony"],
      advancedMagic: true,
    }).adventure!;
    expect(custom.qualifying).toBe(false);
    const aside = createGame(seat("custom-seed", custom));
    aside.outcome = { kind: "defeat", reason: "The party fell." };
    const customLedger = emptyLedger("adventure-custom", 1, aside.storyId ?? "story", new Date().toISOString(), aside.players);
    const noted = await noteProgress({ ledger: customLedger, before: null, after: aside, events: [], command: null, seatId: "p1" });
    expect(noted.journaled).toBe(false);
    expect(noted.pending).toEqual([]);
    expect(noted.customRecord?.outcome).toBe("defeat");
    expect(noted.customRecord?.title).toBe("Custom adventure");
    expect(noted.customRecord?.modifiers).toEqual(["perfect-harmony"]);

    const created = await createDigital({
      controllerId: "host",
      settings: { difficulty: 5, complexity: 5, durationRooms: 20 },
      adventure: { presetId: "glass-night", heroes: ["orin", "rowan"], open: 1 },
    });
    expect(created.view.adventure?.qualifying).toBe(true);
    expect(created.view.adventure?.title).toBe("Glass Night");
    expect(created.view.practice).toBe(false);
    expect(created.view.players.map((player) => player.heroId)).toEqual(["orin", "rowan", "mira"]);
    expect(created.view.players[0]?.hp).toBe(8);
    const restarted = await resetDigital(created.id, "host");
    expect(restarted?.players[0]?.hp).toBe(8);
    expect(restarted?.adventure?.title).toBe("Glass Night");
    expect(restarted?.fading).toBe(2);
  });

  it("imports a shared setup and keeps each rule selectable", () => {
    const prose = `Quiet Garden\nThe Book of Memories records this preset.\n\n${JSON.stringify({ presetId: "quiet-garden", heroes: ["orin"], open: 0, seed: "shared" })}`;
    const locked = readSharedSetup(prose);
    expect(locked.message).toBeNull();
    const booked = diagnoseAdventure(locked.setup);
    expect(booked.adventure?.qualifying).toBe(true);
    expect(booked.adventure?.modifiers).toEqual([]);

    const mixed = readSharedSetup(JSON.stringify({
      presetId: "quiet-garden",
      heroes: ["orin", "rowan"],
      settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
      enemyScale: 1,
      advancedMagic: false,
      modifiers: ["treasure-hunters", "scarce-knowledge"],
    }));
    expect(mixed.message).toBeNull();
    const diagnosed = diagnoseAdventure(mixed.setup);
    expect(diagnosed.issues).toEqual([]);
    expect(diagnosed.adventure?.qualifying).toBe(false);
    expect(diagnosed.adventure?.modifiers).toEqual(["treasure-hunters", "scarce-knowledge"]);
    expect(matchingPreset({
      settings: { difficulty: 2, complexity: 2, durationRooms: 6 },
      enemyScale: 1,
      advancedMagic: false,
      modifiers: ["treasure-hunters"],
    })?.id).toBe("treasure-day");
    expect(readSharedSetup("just a sentence").message).toMatch(/no setup block/i);
    expect(readSharedSetup("before { not json } after").message).toMatch(/could not be read/i);
  });
});
