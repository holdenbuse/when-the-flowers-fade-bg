import { randomUUID } from "node:crypto";
import { ACCOUNT_CURVE, MASTERY_CURVE } from "@/lib/memories/config";
import { catalogStamp } from "@/lib/memories/collection";
import { accountRewardIds, cosmeticById, masteryRewardIds } from "@/lib/memories/definitions";
import { shownLevel } from "@/lib/memories/levels";
import type { HeroId } from "@/digital/engine/types";
import type { AdventureJournal, LifetimeStats, MasteryRecord, ProfileRecord } from "@/lib/memories/types";
import { HERO_IDS, PROGRESSION_VERSION } from "@/lib/memories/types";
export function emptyLifetime(): LifetimeStats {
  return {
    adventures: 0,
    victories: 0,
    defeats: 0,
    abandoned: 0,
    playtimeMs: 0,
    enemiesDefeated: 0,
    bossesDefeated: 0,
    roomsRestored: 0,
    highestCompletedDifficulty: 0,
    fadeVictories: 0,
    epicFadeVictories: 0,
    soloVictories: 0,
    sixPlayerVictories: 0,
    charactersWon: [],
    storiesWon: [],
    perfectGardens: 0,
    revivalsAllStanding: 0,
    lastHopeEncounters: 0,
  };
}

export function emptyMastery(): MasteryRecord {
  return {
    xp: "0",
    peakLevel: 1,
    adventures: 0,
    victories: 0,
    defeats: 0,
    abandoned: 0,
    playtimeMs: 0,
    highestCompletedDifficulty: 0,
    cardsPlayed: 0,
    damageDealt: 0,
    healingPerformed: 0,
    damagePrevented: 0,
    passiveActivations: 0,
    specific: {},
  };
}

export function grant(profile: ProfileRecord, cosmeticId: string, source: string, now: string): boolean {
  if (!cosmeticById(cosmeticId) || profile.cosmetics[cosmeticId]) return false;
  profile.cosmetics[cosmeticId] = { unlockedAt: now, source };
  return true;
}

export function syncRewards(profile: ProfileRecord, now: string): string[] {
  const unlocked: string[] = [];
  const account = shownLevel(profile.accountXp, profile.peakLevel, ACCOUNT_CURVE);
  if (account.level > profile.peakLevel) profile.peakLevel = account.level;
  const accountLevel = Math.max(account.level, profile.peakLevel);
  const worn = profile.equipped.portraitId ?? "";
  const legacyPortrait = worn.match(/^character\.([a-z-]+)\.portrait\.original-portrait/);
  if (legacyPortrait?.[1] && cosmeticById(`portrait.${legacyPortrait[1]}`)) profile.equipped.portraitId = `portrait.${legacyPortrait[1]}`;
  for (const id of accountRewardIds(accountLevel)) {
    if (grant(profile, id, `account-level:${accountLevel}`, now)) unlocked.push(id);
  }
  for (const hero of HERO_IDS) {
    const mastery = profile.mastery[hero];
    const progress = shownLevel(mastery.xp, mastery.peakLevel, MASTERY_CURVE);
    if (progress.level > mastery.peakLevel) mastery.peakLevel = progress.level;
    const level = Math.max(progress.level, mastery.peakLevel);
    for (const id of masteryRewardIds(hero, level)) {
      if (grant(profile, id, `mastery:${hero}:${level}`, now)) unlocked.push(id);
    }
  }
  return unlocked;
}

export function createProfile(id: string, publicCode: string, now: string): ProfileRecord {
  const mastery = {} as ProfileRecord["mastery"];
  for (const hero of HERO_IDS) mastery[hero] = emptyMastery();
  const profile: ProfileRecord = {
    id,
    publicCode,
    displayName: "Wanderer",
    createdAt: now,
    deletedAt: null,
    accountXp: "0",
    peakLevel: 1,
    preferences: { shareDisplayName: false, sharePortrait: false, shareAccountLevel: false },
    equipped: {
      titleId: "account.title.wanderer",
      badgeIds: ["account.badge.seed"],
      portraitId: "portrait.orin",
      backgroundId: null,
      borderId: null,
      cardBackId: null,
      themeId: "account.theme.original-profile-theme",
      outfits: {},
      cursorId: null,
      familiarId: null,
    },
    lifetime: emptyLifetime(),
    mastery,
    achievements: {},
    cosmetics: {},
    discoveries: {},
    flags: {},
  };
  for (const hero of HERO_IDS) grant(profile, `portrait.${hero}`, "starting-portrait", now);
  syncRewards(profile, now);
  return profile;
}

export function newProfile(now: string, publicCode: string): ProfileRecord {
  return createProfile(randomUUID(), publicCode, now);
}

function addNumber(target: Record<string, number>, key: string, amount: number): void {
  if (!amount) return;
  target[key] = (target[key] ?? 0) + amount;
}

export function applyAwardNumbers(profile: ProfileRecord, award: {
  accountXp: string;
  characters: { characterId: HeroId; xp: string; specific?: Record<string, number>; cardsPlayed?: number; damageDealt?: number; healingPerformed?: number; damagePrevented?: number; passiveActivations?: number; playtimeMs?: number }[];
  enemiesDefeated?: number;
  bossesDefeated?: number;
  roomsRestored?: number;
  playtimeMs?: number;
  discoveries?: { category: string; entryId: string }[];
  flags?: string[];
}, now: string): void {
  profile.accountXp = (BigInt(profile.accountXp) + BigInt(award.accountXp || "0")).toString();
  profile.lifetime.enemiesDefeated += award.enemiesDefeated ?? 0;
  profile.lifetime.bossesDefeated += award.bossesDefeated ?? 0;
  profile.lifetime.roomsRestored += award.roomsRestored ?? 0;
  profile.lifetime.playtimeMs += award.playtimeMs ?? 0;
  for (const flag of award.flags ?? []) profile.flags[flag] = true;
  for (const discovery of award.discoveries ?? []) {
    const key = `${discovery.category}:${discovery.entryId}`;
    if (!profile.discoveries[key]) {
      profile.discoveries[key] = { ...discovery, at: now, rulesetVersion: PROGRESSION_VERSION };
    }
  }
  for (const character of award.characters) {
    const mastery = profile.mastery[character.characterId];
    if (!mastery) continue;
    mastery.xp = (BigInt(mastery.xp) + BigInt(character.xp || "0")).toString();
    mastery.cardsPlayed += character.cardsPlayed ?? 0;
    mastery.damageDealt += character.damageDealt ?? 0;
    mastery.healingPerformed += character.healingPerformed ?? 0;
    mastery.damagePrevented += character.damagePrevented ?? 0;
    mastery.passiveActivations += character.passiveActivations ?? 0;
    mastery.playtimeMs += character.playtimeMs ?? 0;
    for (const [key, amount] of Object.entries(character.specific ?? {})) addNumber(mastery.specific, key, amount);
  }
}

export function creditJournal(profile: ProfileRecord, journal: AdventureJournal): void {
  if (journal.credited) return;
  journal.credited = true;
  const life = profile.lifetime;
  life.adventures += 1;
  life.playtimeMs += 0;
  if (journal.outcome === "victory") {
    life.victories += 1;
    if (journal.settings.difficulty > life.highestCompletedDifficulty) life.highestCompletedDifficulty = journal.settings.difficulty;
    if (journal.settings.difficulty === 5) life.fadeVictories += 1;
    if (journal.settings.difficulty === 5 && journal.settings.durationRooms === 20) life.epicFadeVictories += 1;
    if (journal.characterCount === 1) life.soloVictories += 1;
    if (journal.playerCount >= 6) life.sixPlayerVictories += 1;
    for (const hero of journal.controlledCharacters) {
      if (!life.charactersWon.includes(hero)) life.charactersWon.push(hero);
    }
    if (journal.storyId && !life.storiesWon.includes(journal.storyId)) life.storiesWon.push(journal.storyId);
    if (journal.eligibleRooms > 0 && journal.roomsRestored >= journal.eligibleRooms) life.perfectGardens += 1;
  } else if (journal.outcome === "defeat") life.defeats += 1;
  else life.abandoned += 1;
  if (journal.outcome === "victory" && life.defeats > 0) {
    /* wins after a defeat are derived as victories once defeats exist; the achievement reads both. */
  }
  for (const hero of journal.controlledCharacters) {
    const mastery = profile.mastery[hero];
    mastery.adventures += 1;
    if (journal.outcome === "victory") {
      mastery.victories += 1;
      if (journal.settings.difficulty > mastery.highestCompletedDifficulty) mastery.highestCompletedDifficulty = journal.settings.difficulty;
    } else if (journal.outcome === "defeat") mastery.defeats += 1;
    else mastery.abandoned += 1;
  }
}

export function stampCatalog(): string {
  return catalogStamp();
}
