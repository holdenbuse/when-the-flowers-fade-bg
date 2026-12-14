import type { GameState } from "@/digital/engine/types";
import { catalogStamp } from "@/lib/memories/collection";
import { shownLevel } from "@/lib/memories/levels";
import { ACCOUNT_CURVE, MASTERY_CURVE } from "@/lib/memories/config";
import { isProfileId, sessionKeyOf } from "@/lib/memories/observe";
import type { AdventureJournal, AdventureOutcome, ProfileRecord, SessionLedger, StoredAward } from "@/lib/memories/types";
import { HERO_IDS, PROGRESSION_VERSION } from "@/lib/memories/types";
import type { HeroId } from "@/digital/engine/types";

export function buildJournal(input: {
  profile: ProfileRecord;
  profiles: ProfileRecord[];
  ledger: SessionLedger;
  state: GameState;
  awards: StoredAward[];
  outcome: AdventureOutcome;
  now: string;
  /** Account and mastery levels from before this adventure's awards were applied. */
  prior?: { peakLevel: number; mastery: ProfileRecord["mastery"] };
}): AdventureJournal {
  const { profile, ledger, state } = input;
  const mine = ledger.assignments.filter((entry) => entry.profileId === profile.id);
  const controlled = [...new Set(mine.map((entry) => entry.characterId))].filter((id): id is HeroId => HERO_IDS.includes(id));
  const party = [...new Set(state.players.map((player) => player.heroId))];
  const players = [...new Set(ledger.assignments.map((entry) => entry.profileId))];
  const awards = input.awards.filter((award) => award.profileId === profile.id);
  const accountXp = awards.reduce((sum, award) => sum + BigInt(award.accountXp || "0"), BigInt(0));
  const mastery = new Map<string, bigint>();
  let personalDamage = 0;
  let personalHealing = 0;
  let personalPrevented = 0;
  let personalCards = 0;
  let playtimeMs = 0;
  for (const award of awards) {
    playtimeMs += award.playtimeMs ?? 0;
    for (const character of award.characters ?? []) {
      mastery.set(character.characterId, (mastery.get(character.characterId) ?? BigInt(0)) + BigInt(character.xp || "0"));
      if (!controlled.includes(character.characterId)) continue;
      personalDamage += character.damageDealt ?? 0;
      personalHealing += character.healingPerformed ?? 0;
      personalPrevented += character.damagePrevented ?? 0;
      personalCards += character.cardsPlayed ?? 0;
    }
  }
  let partyDamage = 0;
  let partyHealing = 0;
  for (const award of input.awards) {
    for (const character of award.characters ?? []) {
      partyDamage += character.damageDealt ?? 0;
      partyHealing += character.healingPerformed ?? 0;
    }
  }
  const personalSeats = new Set(mine.map((entry) => entry.seatId));
  const started = Date.parse(ledger.startedAt);
  const freshCosmetic = (id: string) => {
    const owned = profile.cosmetics[id];
    return Boolean(owned && Date.parse(owned.unlockedAt) >= started);
  };
  return {
    sessionKey: sessionKeyOf(ledger),
    sessionId: ledger.sessionId,
    run: ledger.run,
    profileId: profile.id,
    rulesetVersion: PROGRESSION_VERSION,
    catalogStamp: catalogStamp(),
    startedAt: ledger.startedAt,
    completedAt: input.now,
    outcome: input.outcome,
    settings: state.settings,
    storyId: ledger.storyId,
    controlledCharacters: controlled,
    partyCharacters: party,
    playerCount: players.length,
    characterCount: state.players.length,
    deviceCount: null,
    playtimeMs,
    roomsVisited: ledger.visitedRooms[profile.id] ?? [],
    roomsRestored: state.rooms.filter((room) => room.restored && room.eligible).length,
    eligibleRooms: state.rooms.filter((room) => room.eligible).length,
    enemiesDefeated: state.enemies.filter((enemy) => enemy.defeated && !enemy.boss).length,
    bossesDefeated: state.enemies.filter((enemy) => enemy.defeated && enemy.boss).length,
    finalBossId: state.bossId,
    finalFading: state.fading,
    acquiredAbilities: [...new Set(Object.values(state.cards).filter((card) => personalSeats.has(card.ownerId)).map((card) => card.defId))],
    personal: {
      damageDealt: personalDamage,
      healingPerformed: personalHealing,
      damagePrevented: personalPrevented,
      cardsPlayed: personalCards,
    },
    party: {
      damageDealt: partyDamage,
      healingPerformed: partyHealing,
      enemiesDefeated: state.enemies.filter((enemy) => enemy.defeated).length,
      roomsRestored: state.rooms.filter((room) => room.restored).length,
    },
    xp: awards.filter((award) => BigInt(award.accountXp) > BigInt(0) || award.characters.some((character) => BigInt(character.xp) > BigInt(0))).map((award) => ({
      id: award.id,
      kind: award.kind,
      label: award.label,
      accountXp: award.accountXp,
      mastery: award.characters.map((character) => ({ characterId: character.characterId, xp: character.xp })),
    })),
    accountXp: accountXp.toString(),
    masteryXp: [...mastery.entries()].map(([characterId, xp]) => {
      const hero = characterId as HeroId;
      const record = profile.mastery[hero];
      const earlier = input.prior?.mastery[hero];
      const before = earlier ? shownLevel(earlier.xp, earlier.peakLevel, MASTERY_CURVE).level : 1;
      const after = record ? shownLevel(record.xp, record.peakLevel, MASTERY_CURVE).level : before;
      return { characterId, xp: xp.toString(), levelBefore: before, levelAfter: after };
    }),
    levelBefore: input.prior?.peakLevel ?? shownLevel(profile.accountXp, profile.peakLevel, ACCOUNT_CURVE).level,
    levelAfter: shownLevel(profile.accountXp, profile.peakLevel, ACCOUNT_CURVE).level,
    achievements: Object.entries(profile.achievements).filter(([, state]) => state.completedAt && Date.parse(state.completedAt) >= started).map(([id]) => id),
    discoveries: Object.values(profile.discoveries).filter((entry) => Date.parse(entry.at) >= started).map((entry) => ({ category: entry.category, entryId: entry.entryId })),
    titles: Object.keys(profile.cosmetics).filter((id) => id.includes(".title.") && freshCosmetic(id)),
    badges: Object.keys(profile.cosmetics).filter((id) => id.includes(".badge.") && freshCosmetic(id)),
    cosmetics: Object.keys(profile.cosmetics).filter((id) => freshCosmetic(id)),
    participantNames: input.profiles.map((entry) => ({
      profileId: entry.id,
      displayName: entry.preferences.shareDisplayName ? entry.displayName : null,
    })),
    credited: false,
  };
}

export function journalProfiles(ledger: SessionLedger): string[] {
  return [...new Set(ledger.assignments.map((entry) => entry.profileId).filter((id) => isProfileId(id)))];
}
