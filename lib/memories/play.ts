import { databaseConfigured } from "@/lib/server/db";
import type { Command, CreateOptions, GameEvent, GameState, HeroId } from "@/digital/engine/types";
import { buildJournal, journalProfiles } from "@/lib/memories/journal";
import { crystalArchitectFlag, emptyLedger, isProfileId, observe, sessionKeyOf } from "@/lib/memories/observe";
import { commitAwards, commitJournal } from "@/lib/memories/repository";
import { memoriesRepository } from "@/lib/memories/runtime";
import type { AdventureOutcome, ProfileRecord, SessionLedger } from "@/lib/memories/types";
import { storyIdForSeed } from "@/digital/content/story-encounters";

export function beginLedger(sessionId: string, options: CreateOptions, now = new Date().toISOString(), run = 1): SessionLedger {
  return emptyLedger(sessionId, run, storyIdForSeed(options.seed), now, options.seats.map((seat) => ({
    id: seat.id,
    heroId: seat.heroId,
    controllerId: seat.controllerId,
  })));
}

export async function noteProgress(input: {
  ledger: SessionLedger;
  before: GameState | null;
  after: GameState;
  events: GameEvent[];
  command: Command | null;
  seatId: string | null;
  outcome?: AdventureOutcome | null;
}): Promise<SessionLedger> {
  if (input.after.practice) return input.ledger;
  if (input.after.endless) return noteEndlessRecord(input);
  if (input.after.adventure && !input.after.adventure.qualifying) return noteCustomRecord(input);
  const now = new Date().toISOString();
  let ledger = observe({ ...input, now });
  ledger = crystalArchitectFlag(ledger, input.after, now);
  const outcome = input.outcome ?? (input.after.outcome?.kind ?? null);
  const shouldJournal = Boolean(outcome) && !ledger.journaled;
  if (ledger.pending.length === 0 && !shouldJournal) return ledger;
  try {
    const repo = memoriesRepository();
    await repo.transaction(async (tx) => {
      const prior = new Map<string, { peakLevel: number; mastery: ProfileRecord["mastery"] }>();
      if (shouldJournal && outcome) {
        for (const profileId of journalProfiles(ledger)) {
          const profile = await tx.getProfile(profileId);
          if (profile) prior.set(profile.id, { peakLevel: profile.peakLevel, mastery: structuredClone(profile.mastery) });
        }
      }
      const pendingProfiles = [...new Set(ledger.pending.map((award) => award.profileId))];
      for (const profileId of pendingProfiles) {
        await commitAwards(tx, profileId, ledger.pending.filter((award) => award.profileId === profileId), now);
      }
      ledger.pending = [];
      if (shouldJournal && outcome) {
        const profiles = [];
        for (const profileId of journalProfiles(ledger)) {
          const profile = await tx.getProfile(profileId);
          if (profile) profiles.push(profile);
        }
        const allAwards = [];
        for (const profile of profiles) allAwards.push(...await tx.awardsFor(profile.id, sessionKeyOf(ledger)));
        for (const profile of profiles) {
          const journal = buildJournal({ profile, profiles, ledger, state: input.after, awards: allAwards, outcome, now, prior: prior.get(profile.id) });
          await commitJournal(tx, journal, now);
        }
        ledger.journaled = true;
      }
      await tx.saveLedger(ledger);
    });
    return ledger;
  } catch (error) {
    if (databaseConfigured()) throw error;
    return input.ledger;
  }
}

async function noteEndlessRecord(input: {
  ledger: SessionLedger;
  before: GameState | null;
  after: GameState;
  events: GameEvent[];
  command: Command | null;
  seatId: string | null;
  outcome?: AdventureOutcome | null;
}): Promise<SessionLedger> {
  const endless = input.after.endless;
  const outcome = input.outcome ?? input.after.outcome?.kind ?? null;
  if (!endless || !outcome || input.ledger.endlessRecord) return input.ledger;
  const at = new Date().toISOString();
  const next: SessionLedger = {
    ...input.ledger,
    endlessRecord: {
      at,
      outcome,
      floor: endless.floor,
      seed: input.after.seed,
      settings: input.after.settings,
    },
  };
  const qualifying = outcome === "victory" || outcome === "defeat";
  try {
    const repo = memoriesRepository();
    await repo.transaction(async (tx) => {
      if (qualifying) {
        for (const profileId of journalProfiles(next)) {
          const profile = await tx.getProfile(profileId);
          if (!profile) continue;
          const best = profile.endlessBest?.floor ?? 0;
          if (endless.floor > best) {
            profile.endlessBest = { floor: endless.floor, at, outcome, seed: input.after.seed };
            await tx.saveProfile(profile);
          }
        }
      }
      await tx.saveLedger(next);
    });
    return next;
  } catch (error) {
    if (databaseConfigured()) throw error;
    return input.ledger;
  }
}

async function noteCustomRecord(input: {
  ledger: SessionLedger;
  before: GameState | null;
  after: GameState;
  events: GameEvent[];
  command: Command | null;
  seatId: string | null;
  outcome?: AdventureOutcome | null;
}): Promise<SessionLedger> {
  const adventure = input.after.adventure;
  const outcome = input.outcome ?? input.after.outcome?.kind ?? null;
  if (!adventure || adventure.qualifying || !outcome || input.ledger.customRecord) return input.ledger;
  const next: SessionLedger = {
    ...input.ledger,
    customRecord: {
      at: new Date().toISOString(),
      outcome,
      title: adventure.title,
      seed: input.after.seed,
      settings: adventure.settings,
      modifiers: [...adventure.modifiers],
      enemyScale: adventure.enemyScale,
    },
  };
  try {
    const repo = memoriesRepository();
    await repo.transaction(async (tx) => {
      await tx.saveLedger(next);
    });
    return next;
  } catch (error) {
    if (databaseConfigured()) throw error;
    return input.ledger;
  }
}

export async function noteAbandon(ledger: SessionLedger, state: GameState): Promise<SessionLedger> {
  if (ledger.journaled || state.outcome) return noteProgress({ ledger, before: state, after: state, events: [], command: null, seatId: null });
  return noteProgress({ ledger, before: state, after: state, events: [], command: null, seatId: null, outcome: "abandoned" });
}

export function endAssignment(ledger: SessionLedger, seatId: string, at: string): void {
  for (const assignment of ledger.assignments) {
    if (assignment.seatId === seatId && !assignment.endedAt) assignment.endedAt = at;
  }
}

export function beginAssignment(ledger: SessionLedger, profileId: string, characterId: HeroId, seatId: string, at: string): void {
  if (!isProfileId(profileId)) return;
  ledger.assignments.push({ profileId, characterId, seatId, startedAt: at, endedAt: null });
}
