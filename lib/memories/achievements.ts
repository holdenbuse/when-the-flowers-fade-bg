import { catalogStamp, collectionCategories, REQUIRED_COLLECTIONS, storyCount } from "@/lib/memories/collection";
import { ACHIEVEMENTS } from "@/lib/memories/definitions";
import { grant } from "@/lib/memories/profile";
import type { ProfileRecord } from "@/lib/memories/types";
import { PROGRESSION_VERSION } from "@/lib/memories/types";

function discovered(profile: ProfileRecord, category: string): number {
  return Object.values(profile.discoveries).filter((entry) => entry.category === category).length;
}

function categorySize(category: string): number {
  return collectionCategories().find((entry) => entry.id === category)?.entries.length ?? 0;
}

function ratio(profile: ProfileRecord, category: string): { progress: number; goal: number; done: boolean } {
  const goal = categorySize(category);
  const progress = Math.min(discovered(profile, category), goal);
  return { progress, goal: Math.max(goal, 1), done: goal > 0 && progress >= goal };
}

export interface AchievementSnapshot {
  progress: number;
  goal: number;
  done: boolean;
}

export function achievementSnapshot(profile: ProfileRecord, id: string): AchievementSnapshot {
  const def = ACHIEVEMENTS.find((entry) => entry.id === id);
  if (!def || def.status === "planned") return { progress: 0, goal: def?.goal ?? 1, done: false };
  switch (id) {
    case "first-blossom":
      return { progress: Math.min(profile.lifetime.victories, 1), goal: 1, done: profile.lifetime.victories >= 1 };
    case "against-all-odds":
      return { progress: Math.min(profile.lifetime.fadeVictories, 1), goal: 1, done: profile.lifetime.fadeVictories >= 1 };
    case "seven-paths":
      return { progress: profile.lifetime.charactersWon.length, goal: 7, done: profile.lifetime.charactersWon.length >= 7 };
    case "alone-in-the-castle":
      return { progress: Math.min(profile.lifetime.soloVictories, 1), goal: 1, done: profile.lifetime.soloVictories >= 1 };
    case "stronger-together":
      return { progress: Math.min(profile.lifetime.sixPlayerVictories, 1), goal: 1, done: profile.lifetime.sixPlayerVictories >= 1 };
    case "no-one-left-behind":
      return { progress: profile.flags["revivals-all-standing"] ? 1 : 0, goal: 1, done: Boolean(profile.flags["revivals-all-standing"]) };
    case "perfect-garden":
      return { progress: Math.min(profile.lifetime.perfectGardens, 1), goal: 1, done: profile.lifetime.perfectGardens >= 1 };
    case "keeper-of-knowledge":
      return ratio(profile, "foundations");
    case "forbidden-knowledge":
      return ratio(profile, "forbidden");
    case "legendary-collector":
      return ratio(profile, "legendary");
    case "first-discovery": {
      const found = discovered(profile, "treasures");
      return { progress: Math.min(found, 1), goal: 1, done: found >= 1 };
    }
    case "relic-hunter": {
      const found = discovered(profile, "treasures");
      return { progress: Math.min(found, 10), goal: 10, done: found >= 10 };
    }
    case "beyond-the-map":
      return { progress: profile.discoveries["rooms:discovery"] ? 1 : 0, goal: 1, done: Boolean(profile.discoveries["rooms:discovery"]) };
    case "master-artificer":
      return ratio(profile, "equipment");
    case "fortune-of-the-castle": {
      const found = Object.values(profile.discoveries).filter((entry) => entry.category === "treasures" && entry.entryId.startsWith("TRS-L")).length;
      return { progress: Math.min(found, 5), goal: 5, done: found >= 5 };
    }
    case "monster-scholar":
      return ratio(profile, "enemies");
    case "conqueror":
      return ratio(profile, "bosses");
    case "longest-night":
      return { progress: Math.min(profile.lifetime.epicFadeVictories, 1), goal: 1, done: profile.lifetime.epicFadeVictories >= 1 };
    case "single-petal":
      return { progress: profile.flags["last-hope"] ? 1 : 0, goal: 1, done: Boolean(profile.flags["last-hope"]) };
    case "new-beginning":
      return { progress: profile.lifetime.victories > 0 && profile.lifetime.defeats > 0 ? 1 : 0, goal: 1, done: profile.lifetime.victories > 0 && profile.lifetime.defeats > 0 };
    case "storyteller":
      return { progress: profile.lifetime.storiesWon.length, goal: storyCount(), done: profile.lifetime.storiesWon.length >= storyCount() };
    case "complete-archive": {
      const done = REQUIRED_COLLECTIONS.every((category) => ratio(profile, category).done);
      const progress = REQUIRED_COLLECTIONS.filter((category) => ratio(profile, category).done).length;
      return { progress, goal: REQUIRED_COLLECTIONS.length, done };
    }
    default:
      if (def.goal > 1 && !profile.flags[id]) {
        return { progress: 0, goal: def.goal, done: false };
      }
      return { progress: profile.flags[id] ? def.goal : 0, goal: def.goal, done: Boolean(profile.flags[id]) };
  }
}

export function evaluateAchievements(profile: ProfileRecord, now: string): string[] {
  const completed: string[] = [];
  const stamp = catalogStamp();
  for (const def of ACHIEVEMENTS) {
    const current = profile.achievements[def.id];
    if (current?.completedAt) continue;
    const snap = achievementSnapshot(profile, def.id);
    profile.achievements[def.id] = {
      progress: snap.progress,
      goal: snap.goal,
      completedAt: snap.done ? now : null,
      rulesetVersion: PROGRESSION_VERSION,
      catalogStamp: stamp,
    };
    if (snap.done) {
      grant(profile, def.rewardId, `achievement:${def.id}`, now);
      completed.push(def.id);
    }
  }
  return completed;
}
