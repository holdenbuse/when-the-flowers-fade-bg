import { ACHIEVEMENTS, allCosmeticDefs, CHARACTER_IDENTITIES, CHARACTER_STAT_FIELDS, cosmeticById, isEquippable, nextAccountMilestone, nextMasteryMilestone } from "@/lib/memories/definitions";
import { collectionCategories } from "@/lib/memories/collection";
import { ACCOUNT_CURVE, MASTERY_CURVE } from "@/lib/memories/config";
import { formatXp, shownLevel } from "@/lib/memories/levels";
import type { AdventureJournal, DeviceRecord, ProfileRecord } from "@/lib/memories/types";
import { HERO_IDS } from "@/lib/memories/types";
import { HEROES } from "@/lib/presentation/heroes";
import { outfitPortraits } from "@/lib/presentation/wardrobe";
import { memoriesStatus } from "@/lib/memories/runtime";

type MemoryStatus = ReturnType<typeof memoriesStatus>;

export function winRate(victories: number, defeats: number): number | null {
  const finished = victories + defeats;
  if (finished === 0) return null;
  return victories / finished;
}

function mostPlayed(profile: ProfileRecord): string | null {
  const ranked = HERO_IDS.map((id) => ({ id, adventures: profile.mastery[id].adventures, playtimeMs: profile.mastery[id].playtimeMs }))
    .sort((a, b) => b.adventures - a.adventures || b.playtimeMs - a.playtimeMs);
  return ranked[0] && ranked[0].adventures > 0 ? HEROES[ranked[0].id].name : null;
}

export function toBook(profile: ProfileRecord, adventures: AdventureJournal[], devices: DeviceRecord[], currentDeviceId: string, status: MemoryStatus) {
  const account = shownLevel(profile.accountXp, profile.peakLevel, ACCOUNT_CURVE);
  const title = profile.equipped.titleId ? cosmeticById(profile.equipped.titleId) : null;
  const upcoming = nextAccountMilestone(account.level);
  return {
    status,
    profile: {
      id: profile.id,
      publicCode: profile.publicCode,
      displayName: profile.displayName,
      createdAt: profile.createdAt,
      portraitId: profile.equipped.portraitId,
      title: title?.name ?? null,
      badges: profile.equipped.badgeIds.map((id) => cosmeticById(id)?.name ?? id),
      level: account.level,
      xp: formatXp(account.into),
      xpRaw: account.into.toString(),
      need: formatXp(account.need),
      needRaw: account.need.toString(),
      lifetimeXp: formatXp(profile.accountXp),
      lifetime: profile.lifetime,
      winRate: winRate(profile.lifetime.victories, profile.lifetime.defeats),
      mostPlayed: mostPlayed(profile),
      upcoming: upcoming ? { level: upcoming.level, titleId: upcoming.titleId } : null,
      endlessBest: profile.endlessBest?.floor ?? null,
    },
    preferences: profile.preferences,
    equipped: profile.equipped,
    mastery: HERO_IDS.map((id) => {
      const record = profile.mastery[id];
      const progress = shownLevel(record.xp, record.peakLevel, MASTERY_CURVE);
      const next = nextMasteryMilestone(id, progress.level);
      return {
        id,
        name: HEROES[id].name,
        title: HEROES[id].title,
        identity: HEROES[id].identity,
        colors: HEROES[id].colors,
        level: progress.level,
        xp: formatXp(progress.into),
        need: formatXp(progress.need),
        xpRaw: progress.into.toString(),
        needRaw: progress.need.toString(),
        lifetimeXp: formatXp(record.xp),
        adventures: record.adventures,
        victories: record.victories,
        defeats: record.defeats,
        abandoned: record.abandoned,
        winRate: winRate(record.victories, record.defeats),
        playtimeMs: record.playtimeMs,
        highestCompletedDifficulty: record.highestCompletedDifficulty,
        cardsPlayed: record.cardsPlayed,
        damageDealt: record.damageDealt,
        healingPerformed: record.healingPerformed,
        damagePrevented: record.damagePrevented,
        passiveActivations: record.passiveActivations,
        specific: CHARACTER_STAT_FIELDS[id].map((field) => ({ label: field.label, value: record.specific[field.key] ?? 0 })),
        palette: CHARACTER_IDENTITIES[id],
        upcoming: next ? cosmeticById(next.titleId)?.name ?? null : null,
      };
    }),
    achievements: ACHIEVEMENTS.map((def) => {
      const state = profile.achievements[def.id];
      return {
        id: def.id,
        name: def.name,
        category: def.category,
        requirement: def.requirement,
        status: def.status,
        progress: state?.progress ?? 0,
        goal: state?.goal ?? def.goal,
        completedAt: state?.completedAt ?? null,
        reward: cosmeticById(def.rewardId)?.name ?? def.rewardId,
        rewardReady: cosmeticById(def.rewardId) ? isEquippable(cosmeticById(def.rewardId)!) || cosmeticById(def.rewardId)!.category === "title" : false,
      };
    }),
    collection: collectionCategories().map((category) => {
      const entries = category.entries.map((entry) => {
        const record = profile.discoveries[`${category.id}:${entry.id}`];
        const found = Boolean(record);
        return { id: entry.id, name: found ? entry.name : "Unknown", detail: found ? entry.detail : "", art: found ? entry.art : null, discovered: found, discoveredAt: record?.at ?? null };
      });
      return { id: category.id, label: category.label, rule: category.rule, total: entries.length, discovered: entries.filter((entry) => entry.discovered).length, entries };
    }),
    cosmetics: allCosmeticDefs().map((def) => {
      const owned = Boolean(profile.cosmetics[def.id]);
      const equipped = profile.equipped.titleId === def.id || profile.equipped.badgeIds.includes(def.id) || profile.equipped.portraitId === def.id || profile.equipped.backgroundId === def.id || profile.equipped.borderId === def.id || profile.equipped.cardBackId === def.id || profile.equipped.themeId === def.id || profile.equipped.cursorId === def.id || Object.values(profile.equipped.outfits ?? {}).includes(def.id);
      const state = !owned ? "locked" : def.representation !== "ready" ? "awaiting-art" : equipped ? "equipped" : isEquippable(def) ? "available" : "unlocked";
      return { id: def.id, name: def.name, category: def.category, state, note: def.note ?? null, preview: def.preview, characterId: def.characterId ?? null };
    }),
    adventures: adventures.slice(0, 40).map((journal) => ({
      sessionKey: journal.sessionKey,
      sessionId: journal.sessionId,
      outcome: journal.outcome,
      startedAt: journal.startedAt,
      completedAt: journal.completedAt,
      difficulty: journal.settings.difficulty,
      complexity: journal.settings.complexity,
      durationRooms: journal.settings.durationRooms,
      characters: journal.controlledCharacters,
      party: journal.partyCharacters,
      playerCount: journal.playerCount,
      characterCount: journal.characterCount,
      playtimeMs: journal.playtimeMs,
      accountXp: journal.accountXp,
      levelBefore: journal.levelBefore,
      levelAfter: journal.levelAfter,
      roomsRestored: journal.roomsRestored,
      enemiesDefeated: journal.enemiesDefeated,
      bossesDefeated: journal.bossesDefeated,
      finalFading: journal.finalFading,
      achievements: journal.achievements,
      xp: journal.xp,
      masteryXp: journal.masteryXp,
      names: journal.participantNames,
    })),
    devices: devices.map((device) => ({
      id: device.id,
      label: device.label,
      createdAt: device.createdAt,
      lastSeenAt: device.lastSeenAt,
      revokedAt: device.revokedAt,
      current: device.id === currentDeviceId,
    })),
  };
}

export type Book = ReturnType<typeof toBook>;

export function publicLobbyMember(profile: ProfileRecord, level: number) {
  const share = profile.preferences.shareAccountLevel;
  return {
    profileId: profile.id,
    displayName: profile.preferences.shareDisplayName ? profile.displayName : "A wanderer",
    portraitId: profile.preferences.sharePortrait ? profile.equipped.portraitId : null,
    level: share ? level : null,
    title: share && profile.equipped.titleId ? cosmeticById(profile.equipped.titleId)?.name ?? null : null,
    badges: share ? profile.equipped.badgeIds.flatMap((id) => { const name = cosmeticById(id)?.name; return name ? [name] : []; }) : [],
    outfits: outfitPortraits(profile),
  };
}
