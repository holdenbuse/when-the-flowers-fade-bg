import { describe, expect, it } from "vitest";
import { HERO_NAME } from "@/digital/content/cards";
import { commandDigital, createDigital, readDigital } from "@/digital/server/sessions";
import { runSeed } from "@/digital/sim/policy";
import { createProfile } from "@/lib/memories/profile";
import { memoriesRepository, memoriesStatus } from "@/lib/memories/runtime";
import { toBook } from "@/lib/memories/view";
import type { HeroId } from "@/digital/engine/types";

const PROFILE = "11111111-1111-4111-8111-111111111111";
const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };

function victorious(hero: HeroId) {
  for (let n = 0; n < 24; n += 1) {
    const seed = `book-${hero}-${n}`;
    const seats = [{ id: "p1", heroId: hero, controllerId: PROFILE, name: HERO_NAME[hero] }];
    const sim = runSeed({ seed, settings, seats }, 1500);
    if (sim.outcome?.kind === "victory") return { seed, seats, sim };
  }
  throw new Error(`No real ${hero} victory turned up in the seed search.`);
}

async function replay(hero: HeroId, seed: string, script: { command: { id: string; type: string }; seatId: string }[], practice = false) {
  const created = await createDigital({ controllerId: PROFILE, settings, heroes: [hero], seed, practice });
  for (const step of script) {
    const result = await commandDigital(created.id, PROFILE, step.command as never, step.seatId);
    expect(result.ok, result.message).toBe(true);
  }
  const view = await readDigital(created.id, PROFILE);
  expect(view?.outcome?.kind).toBe("victory");
  return created.id;
}

async function saved() {
  return memoriesRepository().transaction(async (tx) => tx.getProfile(PROFILE));
}

describe("sequential victories on one profile", () => {
  it("keeps Orin's mastery when Tilly wins, counts Tilly once, and leaves Practice unwritten", async () => {
    const repo = memoriesRepository();
    await repo.transaction(async (tx) => {
      await tx.saveProfile(createProfile(PROFILE, "SEQTEST", "2026-12-14T00:00:00.000Z"));
    });

    const orin = victorious("orin");
    await replay("orin", orin.seed, orin.sim.script);
    const afterOrin = await saved();
    expect(afterOrin).toBeTruthy();
    const orinXp = afterOrin!.mastery.orin.xp;
    const orinLevel = afterOrin!.mastery.orin.peakLevel;
    const orinVictories = afterOrin!.mastery.orin.victories;
    const accountXp = afterOrin!.accountXp;
    expect(orinVictories).toBe(1);
    expect(BigInt(orinXp)).toBeGreaterThan(BigInt(0));
    expect(afterOrin!.mastery.tilly.victories).toBe(0);
    expect(afterOrin!.mastery.tilly.xp).toBe("0");

    const tilly = victorious("tilly");
    const tillyId = await replay("tilly", tilly.seed, tilly.sim.script);
    const afterTilly = await saved();
    expect(afterTilly!.mastery.orin.xp).toBe(orinXp);
    expect(afterTilly!.mastery.orin.peakLevel).toBe(orinLevel);
    expect(afterTilly!.mastery.orin.victories).toBe(orinVictories);
    expect(afterTilly!.mastery.tilly.victories).toBe(1);
    expect(BigInt(afterTilly!.mastery.tilly.xp)).toBeGreaterThan(BigInt(0));
    expect(BigInt(afterTilly!.accountXp)).toBeGreaterThan(BigInt(accountXp));
    expect(afterTilly!.equipped.portraitId).toBe("portrait.orin");

    const again = await readDigital(tillyId, PROFILE);
    expect(again?.outcome?.kind).toBe("victory");
    const reloaded = await saved();
    expect(reloaded!.mastery.orin.xp).toBe(orinXp);
    expect(reloaded!.mastery.orin.victories).toBe(1);
    expect(reloaded!.mastery.tilly.xp).toBe(afterTilly!.mastery.tilly.xp);
    expect(reloaded!.mastery.tilly.victories).toBe(1);
    expect(reloaded!.accountXp).toBe(afterTilly!.accountXp);

    const adventures = await repo.transaction(async (tx) => tx.listAdventures(PROFILE));
    expect(adventures).toHaveLength(2);
    const tillyJournal = adventures.find((entry) => entry.controlledCharacters.includes("tilly"));
    expect(tillyJournal?.outcome).toBe("victory");
    expect(tillyJournal?.levelBefore).toBe(afterOrin!.peakLevel);
    const tillyMastery = tillyJournal?.masteryXp.find((entry) => entry.characterId === "tilly");
    expect(tillyMastery?.levelBefore).toBe(1);

    const book = toBook(reloaded!, adventures, [], "device", memoriesStatus());
    const shownOrin = book.mastery.find((entry) => entry.id === "orin")!;
    const shownTilly = book.mastery.find((entry) => entry.id === "tilly")!;
    expect(shownOrin.victories).toBe(1);
    expect(shownOrin.lifetimeXp).not.toBe("0");
    expect(shownTilly.victories).toBe(1);
    expect(book.profile.level).toBeGreaterThanOrEqual(shownOrin.level);
    expect(book.profile.portraitId).toBe("portrait.orin");

    await replay("orin", orin.seed, orin.sim.script, true);
    const afterPractice = await saved();
    expect(afterPractice!.mastery.orin.xp).toBe(orinXp);
    expect(afterPractice!.mastery.orin.victories).toBe(1);
    expect(afterPractice!.mastery.tilly.xp).toBe(afterTilly!.mastery.tilly.xp);
    expect(afterPractice!.mastery.tilly.victories).toBe(1);
    expect(afterPractice!.accountXp).toBe(afterTilly!.accountXp);
    const still = await repo.transaction(async (tx) => tx.listAdventures(PROFILE));
    expect(still).toHaveLength(2);
  }, 180000);
});
