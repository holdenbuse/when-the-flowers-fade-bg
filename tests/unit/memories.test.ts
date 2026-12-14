import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { STARTING_AP, STARTING_ESSENCE, STARTING_MANA } from "@/digital/engine/economy";
import { createGame, fingerprint } from "@/digital/engine/game";
import type { EnemyState, GameState, HeroId } from "@/digital/engine/types";
import { evaluateAchievements } from "@/lib/memories/achievements";
import { collectionCategories } from "@/lib/memories/collection";
import { ACCOUNT_CURVE, MASTERY_CURVE } from "@/lib/memories/config";
import { allCosmeticDefs, cosmeticById, isEquippable, pendingArtwork } from "@/lib/memories/definitions";
import { levelFromXp, prestigeRank, roman, shownLevel, xpForNextLevel, xpToReachLevel } from "@/lib/memories/levels";
import { assignLocal, distinctPlayers, joinLobby, planStart, releaseSeat, selectCharacter, setReady, updateLobbySettings } from "@/lib/memories/lobby";
import { emptyLedger, observe } from "@/lib/memories/observe";
import { createProfile, syncRewards } from "@/lib/memories/profile";
import { MemoryRepository, commitAwards } from "@/lib/memories/repository";
import { deviceCookieOptions } from "@/lib/memories/security";
import { resetDeviceLinks } from "@/lib/memories/device-link";
import { createAnotherProfile, createDevice, issueRecovery, issueTransfer, openLobby, openSession, recoverProfile, redeemTransfer, revokeDevice, updateProfile } from "@/lib/memories/service";

const NOW = "2026-12-12T00:00:00.000Z";
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";
const D = "44444444-4444-4444-8444-444444444444";
const E = "55555555-5555-4555-8555-555555555555";
const F = "66666666-6666-4666-8666-666666666666";

const TABLE: [number, string][] = [
  [1, "130"],
  [5, "350"],
  [10, "850"],
  [25, "3850"],
  [50, "13850"],
  [75, "30100"],
  [100, "52600"],
  [200, "205100"],
  [500, "1262600"],
  [1000, "5025100"],
];

function enemy(roomId: string): EnemyState {
  return {
    id: "e1",
    defId: "thorn-knight",
    name: "Thorn Knight",
    family: "nature",
    hp: 0,
    maxHp: 12,
    ward: 0,
    roomId,
    boss: false,
    minor: false,
    marks: { growth: 0, radiance: 0, resonance: 0 },
    genericMarks: 0,
    defeated: true,
    intention: null,
    forecast: null,
    damagedBy: [],
    nextDamageBonus: 0,
    preventNext: false,
    reflection: 0,
    regen: 0,
    regenDelay: false,
    barrierRound: 0,
    summonCredit: false,
    phaseId: "a",
    phasesEntered: [],
    acted: false,
    support: false,
    answered: false,
  };
}

function adventure(heroes: { id: string; heroId: HeroId; controllerId: string }[]): GameState {
  const state = createGame({
    seed: "memories-test",
    settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
    seats: heroes.map((hero) => ({ id: hero.id, heroId: hero.heroId, controllerId: hero.controllerId })),
  });
  return state;
}

describe("account and mastery curves", () => {
  it("matches the provisional table and stays fast past level 1000", () => {
    for (const [level, xp] of TABLE) expect(xpForNextLevel(level).toString()).toBe(xp);
    const started = Date.now();
    const high = levelFromXp(xpToReachLevel(20000), ACCOUNT_CURVE);
    expect(high.level).toBe(20000);
    expect(high.into).toBe(BigInt(0));
    expect(Date.now() - started).toBeLessThan(1000);
    const piled = levelFromXp(xpForNextLevel(1) + xpForNextLevel(2) + BigInt(7));
    expect(piled.level).toBe(3);
    expect(piled.into).toBe(BigInt(7));
  });

  it("numbers prestige and never lowers a reached level", () => {
    expect(prestigeRank(1499)).toBe(0);
    expect(roman(prestigeRank(1500))).toBe("I");
    expect(roman(prestigeRank(2000))).toBe("II");
    expect(roman(prestigeRank(2500))).toBe("III");
    expect(roman(prestigeRank(3000))).toBe("IV");
    const shown = shownLevel("0", 40, ACCOUNT_CURVE);
    expect(shown.level).toBe(40);
    expect(levelFromXp(BigInt(0), MASTERY_CURVE).level).toBe(1);
  });
});

describe("profiles stay private and recoverable", () => {
  it("creates, isolates, recovers, links, and revokes without a sign-in form", async () => {
    const repo = new MemoryRepository(true);
    const first = await createDevice(repo, "device-secret-a", "Browser", NOW);
    const second = await createDevice(repo, "device-secret-b", "Other", NOW);
    expect(first.profile.displayName).toBe("Wanderer");
    expect(first.profile.accountXp).toBe("0");
    expect(first.profile.preferences.shareDisplayName).toBe(false);
    await expect(updateProfile(repo, "device-secret-b", first.profile.id, { displayName: "Taken" }, NOW)).rejects.toThrow(/not on this device/);
    const renamed = await updateProfile(repo, "device-secret-a", first.profile.id, { displayName: "Ada" }, NOW);
    expect(renamed.displayName).toBe("Ada");
    await expect(recoverProfile(repo, "device-secret-b", renamed.publicCode, "127.0.0.1", NOW)).rejects.toThrow(/not accepted/);
    const code = await issueRecovery(repo, "device-secret-a", first.profile.id, NOW);
    const recovered = await recoverProfile(repo, "device-secret-b", code, "127.0.0.1", NOW);
    expect(recovered.id).toBe(first.profile.id);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(recoverProfile(repo, "device-secret-b", "NOT-A-REAL-CODE", "10.0.0.8", `2026-12-12T00:0${attempt}:00.000Z`)).rejects.toThrow(/not accepted|paused/);
    }
    const transfer = await issueTransfer(repo, "device-secret-a", first.profile.id, NOW);
    await createDevice(repo, "fresh-device", "Phone", NOW);
    const linked = await redeemTransfer(repo, "fresh-device", transfer.code, "10.0.0.9", NOW);
    expect(linked.id).toBe(first.profile.id);
    await createDevice(repo, "another-device", "Tablet", NOW);
    await expect(redeemTransfer(repo, "another-device", transfer.code, "10.0.0.9", NOW)).rejects.toThrow(/expired or already used/);
    const expired = await issueTransfer(repo, "device-secret-a", first.profile.id, NOW);
    await createDevice(repo, "late-device", "Laptop", NOW);
    await expect(redeemTransfer(repo, "late-device", expired.code, "10.0.0.9", "2026-12-12T00:11:00.000Z")).rejects.toThrow(/expired or already used/);
    await revokeDevice(repo, "device-secret-a", first.profile.id, second.device.id, NOW);
    const opened = await openSession(repo, "device-secret-b", first.profile.id, NOW);
    expect(opened).toEqual({ revoked: true });
    const extra = await createAnotherProfile(repo, "device-secret-a", NOW);
    expect(extra.id).not.toBe(first.profile.id);
    const cookie = deviceCookieOptions("production");
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("lax");
    expect(cookie.secure).toBe(true);
  });

  it("keeps the same profile when a new process has not seen this browser", async () => {
    resetDeviceLinks();
    const token = "browser-that-survives-a-new-process";
    const first = new MemoryRepository(false);
    const created = await createDevice(first, token, "Browser", NOW);
    const second = new MemoryRepository(false);
    const opened = await openSession(second, token, null, NOW);
    expect("profile" in opened && opened.profile.id).toBe(created.profile.id);
    await revokeDevice(first, token, created.profile.id, created.device.id, NOW);
    const third = new MemoryRepository(false);
    const again = await openSession(third, token, created.profile.id, NOW);
    expect(again).toEqual({ missing: true });
  });
});

describe("awards and lobbies", () => {
  it("awards account experience once and keeps mastery per character", async () => {
    const heroes = [
      { id: "p1", heroId: "orin" as const, controllerId: A },
      { id: "p2", heroId: "mira" as const, controllerId: A },
      { id: "p3", heroId: "tilly" as const, controllerId: A },
    ];
    const before = adventure(heroes);
    const after = structuredClone(before);
    after.enemies.push(enemy(after.players[0]!.roomId));
    for (const player of after.players) player.roomId = after.players[0]!.roomId;
    const ledger = emptyLedger("session", 1, "story", NOW, heroes);
    const once = observe({ ledger, before, after, events: [], command: null, seatId: null, now: NOW });
    const encounter = once.pending.filter((award) => award.kind === "standard-encounter" || award.kind === "elite-encounter" || award.kind === "minor-encounter");
    expect(encounter).toHaveLength(1);
    expect(encounter[0]!.accountXp).not.toBe("60");
    expect(encounter[0]!.characters).toHaveLength(3);
    const again = observe({ ledger: once, before: after, after, events: [], command: null, seatId: null, now: NOW });
    expect(again.pending.filter((award) => award.id === encounter[0]!.id)).toHaveLength(1);
    const quiet = observe({ ledger: emptyLedger("quiet", 1, "story", NOW, heroes), before, after: before, events: [], command: null, seatId: null, now: NOW });
    expect(quiet.pending.every((award) => award.accountXp === "0")).toBe(true);

    const repo = new MemoryRepository(true);
    const profile = createProfile(A, "PUBLIC1", NOW);
    await repo.transaction(async (tx) => tx.saveProfile(profile));
    const award = encounter[0]!;
    await repo.transaction(async (tx) => commitAwards(tx, A, [award], NOW));
    await repo.transaction(async (tx) => commitAwards(tx, A, [award], NOW));
    const saved = await repo.transaction(async (tx) => tx.getProfile(A));
    expect(saved?.accountXp).toBe(award.accountXp);
    expect(saved?.mastery.orin.xp).toBe(award.characters.find((entry) => entry.characterId === "orin")?.xp);
    expect(saved?.mastery.mira.xp).not.toBe("0");
  });

  it("lets six people choose and keeps one person's six heroes as one player", async () => {
    const repo = new MemoryRepository(true);
    const settings = { difficulty: 1 as const, complexity: 1 as const, durationRooms: 4 as const };
    let lobby = await openLobby(repo, A, settings, 6, [], NOW);
    const ids = [A, B, C, D, E, F];
    const heroes: HeroId[] = ["orin", "rowan", "mira", "tilly", "white-prince", "arthur"];
    for (const [index, profileId] of ids.entries()) {
      if (profileId !== A) lobby = joinLobby(lobby, profileId, NOW);
      lobby = selectCharacter(lobby, profileId, heroes[index]!);
      lobby = setReady(lobby, profileId, true);
    }
    expect(distinctPlayers(lobby)).toBe(6);
    expect(() => selectCharacter(lobby, B, "orin")).toThrow(/reserved/);
    const changed = setReady(selectCharacter(releaseSeat(lobby, F, lobby.seats.find((seat) => seat.profileId === F)!.id), F, "old-stranger"), F, false);
    expect(changed.seats.find((seat) => seat.profileId === F)?.ready).toBe(false);
    expect(changed.seats.some((seat) => seat.characterId === "arthur")).toBe(false);
    expect(() => releaseSeat(lobby, A, lobby.seats.find((seat) => seat.profileId === B)!.id)).toThrow(/cannot clear/);
    const retuned = updateLobbySettings(lobby, A, { ...settings, difficulty: 2 }, 6);
    expect(retuned.seats.filter((seat) => seat.profileId && !seat.local).every((seat) => seat.ready === false)).toBe(true);
    let ready = retuned;
    for (const profileId of [B, C, D, E, F]) ready = setReady(ready, profileId, true);
    const plan = planStart(ready, A);
    expect(plan.playerCount).toBe(6);

    let solo = await openLobby(repo, A, settings, 6, ["orin"], NOW);
    for (const hero of ["rowan", "mira", "tilly", "white-prince", "arthur"] as const) solo = assignLocal(solo, A, hero);
    solo = selectCharacter(solo, A, "old-stranger");
    expect(distinctPlayers(solo)).toBe(1);
    expect(solo.seats.filter((seat) => seat.characterId).length).toBe(6);
  });
});

describe("rewards do not invent power or unfinished art", () => {
  it("blocks unfinished cosmetics and planned achievements", () => {
    const unfinished = pendingArtwork().find((entry) => entry.category === "emote");
    expect(unfinished).toBeTruthy();
    expect(isEquippable(unfinished!)).toBe(false);
    expect(isEquippable({ ...unfinished!, representation: "ready", category: "card-back" })).toBe(true);
    const card = cosmeticById("account.card-back.enchanted-garden-card-back");
    expect(card?.representation).toBe("ready");
    expect(isEquippable(card!)).toBe(true);
    const profile = createProfile(A, "PUBLIC2", NOW);
    profile.flags["brilliant-cooperation"] = true;
    profile.flags["prince-sovereign"] = true;
    evaluateAchievements(profile, NOW);
    expect(profile.achievements["brilliant-cooperation"]?.completedAt).toBeNull();
    expect(profile.achievements["prince-sovereign"]?.completedAt).toBeNull();
    profile.lifetime.victories = 1;
    evaluateAchievements(profile, NOW);
    const earned = profile.achievements["first-blossom"]?.completedAt;
    profile.lifetime.victories = 0;
    evaluateAchievements(profile, NOW);
    expect(profile.achievements["first-blossom"]?.completedAt).toBe(earned);
  });

  it("shows the named portrait once and labels each hero's Seedling rank", () => {
    const defs = allCosmeticDefs();
    expect(defs.some((entry) => entry.name === "Orin portrait")).toBe(true);
    expect(defs.some((entry) => /original portrait|original emblem/i.test(entry.name))).toBe(false);
    const seedlings = defs.filter((entry) => entry.category === "title" && entry.name.endsWith("Seedling")).map((entry) => entry.name);
    expect(seedlings).toContain("Orin Seedling");
    expect(new Set(seedlings).size).toBe(seedlings.length);
    expect(defs.filter((entry) => entry.category === "title" && entry.name === "Wanderer")).toHaveLength(1);
    expect(defs.some((entry) => entry.name === "Mythic Wanderer")).toBe(true);
    expect(defs.some((entry) => entry.name === "Lone Wanderer")).toBe(true);
    const profile = createProfile(A, "BOOK", NOW);
    expect(profile.equipped.portraitId).toBe("portrait.orin");
    expect(profile.equipped.titleId).toBe("account.title.wanderer");
    expect(profile.cosmetics["portrait.orin"]).toBeTruthy();
    expect(profile.cosmetics["character.orin.title.seedling"]).toBeTruthy();
    expect(Object.keys(profile.cosmetics).some((id) => id.includes("original-portrait"))).toBe(false);
    profile.equipped.portraitId = "character.orin.portrait.original-portrait-and-emblem";
    syncRewards(profile, NOW);
    expect(profile.equipped.portraitId).toBe("portrait.orin");
  });

  it("stores collection pictures as files that exist", () => {
    const root = fileURLToPath(new URL("../../public", import.meta.url));
    const categories = collectionCategories();
    expect(categories.length).toBeGreaterThan(0);
    for (const category of categories) {
      expect(category.entries.length).toBeGreaterThan(0);
      for (const entry of category.entries) {
        expect(entry.art, `${category.id}:${entry.id}`).toMatch(/^\/art\/.+\.(webp|svg)$/);
        if (!entry.art) throw new Error(`${category.id}:${entry.id} has no picture`);
        expect(existsSync(`${root}${entry.art}`), entry.art).toBe(true);
      }
    }
  });

  it("keeps a level 1 and a high-level start on the same combat numbers", () => {
    const engine = readFileSync(new URL("../../digital/engine/game.ts", import.meta.url), "utf8");
    expect(engine.includes("lib/memories")).toBe(false);
    const low = adventure([{ id: "p1", heroId: "orin", controllerId: A }]);
    const high = adventure([{ id: "p1", heroId: "orin", controllerId: "level-1000-player" }]);
    expect(low.players[0]!.maxHp).toBe(high.players[0]!.maxHp);
    expect(low.players[0]!.ap).toBe(high.players[0]!.ap);
    expect(low.players[0]!.ap).toBe(STARTING_AP);
    expect(low.players[0]!.mana).toBe(STARTING_MANA);
    expect(low.players[0]!.essence).toBe(STARTING_ESSENCE);
    high.players[0]!.controllerId = low.players[0]!.controllerId;
    expect(fingerprint(low)).toBe(fingerprint(high));
    const sql = readFileSync(new URL("../../supabase/migrations/0002_book_of_memories.sql", import.meta.url), "utf8");
    for (const table of ["profiles", "devices", "recovery_credentials", "transfer_codes", "awards", "adventures", "cosmetics", "discoveries", "lobbies", "assignments"]) {
      expect(sql).toContain(`memories.${table}`);
    }
    expect(sql).toContain("revoke all on all tables in schema memories from public, anon, authenticated");
  });
});
