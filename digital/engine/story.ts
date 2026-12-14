import { isPersonalEffect, STORY_ENCOUNTERS, STORY_ROOM_CAP, storyEncounterById, storyIdForSeed, type StoryEncounter } from "@/digital/content/story-encounters";

export { storyIdForSeed };
import { hashString } from "@/lib/presentation/stories";
import { livingEnemies } from "@/digital/engine/ops";
import type { GameState, PlayerState } from "@/digital/engine/types";

const STORY_ROOMS = new Set(["library", "sanctuary", "garden", "treasury", "discovery"]);

export function storySeen(state: GameState): string[] {
  return state.storySeen ?? [];
}

export function storyRooms(state: GameState): string[] {
  return state.storyRooms ?? [];
}

export function activeStoryId(state: GameState): string {
  return state.storyId || storyIdForSeed(state.seed);
}

export function bossEncounter(state: GameState): StoryEncounter | null {
  const storyId = activeStoryId(state);
  return STORY_ENCOUNTERS.find((encounter) => encounter.bossGate && encounter.storyId === storyId) ?? null;
}

/** The moment available to this hero right now. The boss choice wins, and it is required before the final chamber. */
export function storyOffer(state: GameState, player: PlayerState): StoryEncounter | null {
  if (state.outcome || state.pending) return null;
  if (livingEnemies(state, player.roomId).some((enemy) => enemy.hp > 0)) return null;
  const seen = new Set(storySeen(state));
  const gate = bossEncounter(state);
  if (state.finalUnlocked && gate && !seen.has(gate.id)) return gate;
  const room = state.rooms.find((entry) => entry.id === player.roomId);
  if (!room || !STORY_ROOMS.has(room.kind) || room.lost) return null;
  if (storyRooms(state).includes(room.id) || storyRooms(state).length >= STORY_ROOM_CAP) return null;
  const pool = STORY_ENCOUNTERS.filter((encounter) => !encounter.bossGate && !seen.has(encounter.id) && (encounter.storyId === activeStoryId(state) || encounter.storyId === "universal"));
  if (pool.length === 0) return null;
  return pool[hashString(`${state.seed}:${room.id}:story`) % pool.length] ?? null;
}

export function storyChoice(encounter: StoryEncounter, optionId: string) {
  return encounter.choices.find((choice) => choice.id === optionId) ?? null;
}

export { isPersonalEffect, storyEncounterById };
