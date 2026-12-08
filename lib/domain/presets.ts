import type { AdventureSettings, ComplexityLevel, DifficultyLevel, DurationRooms } from "@/lib/domain/public";

export const DIFFICULTIES: { level: DifficultyLevel; name: string; behavior: string }[] = [
  { level: 1, name: "Blossom", behavior: "Valid independent actions" },
  { level: 2, name: "Bloom", behavior: "Basic support synergy" },
  { level: 3, name: "Thorn", behavior: "Conditional actions and memory" },
  { level: 4, name: "Wither", behavior: "Coordinated chains and charge plans" },
  { level: 5, name: "Fade", behavior: "Rare advanced plans" },
];

export const COMPLEXITIES: { level: ComplexityLevel; name: string }[] = [
  { level: 1, name: "Foundations" },
  { level: 2, name: "Arcane Archives" },
  { level: 3, name: "Artificer's Collection" },
  { level: 4, name: "Forbidden Wing" },
  { level: 5, name: "Legendary Collection" },
];

export const DURATIONS: { rooms: DurationRooms; name: string; label: string }[] = [
  { rooms: 4, name: "Skirmish", label: "15–30 min / 4 rooms" },
  { rooms: 6, name: "Expedition", label: "30–60 min / 6 rooms" },
  { rooms: 10, name: "Adventure", label: "60–90 min / 10 rooms" },
  { rooms: 15, name: "Grand", label: "90–150 min / 15 rooms" },
  { rooms: 20, name: "Epic", label: "150–240 min / 20 rooms" },
];

export const COLLECTIONS = [
  "Foundations",
  "Arcane Archives",
  "Artificer's Collection",
  "Forbidden Wing",
  "Legendary Collection",
] as const;

/** Proposed restore counts. They exclude the final chamber. Entrance and Library eligibility is OPEN. */
export const PROPOSED_RESTORE_GOALS: Record<DifficultyLevel, Record<DurationRooms, number>> = {
  1: { 4: 1, 6: 2, 10: 4, 15: 6, 20: 8 },
  2: { 4: 2, 6: 3, 10: 5, 15: 8, 20: 10 },
  3: { 4: 2, 6: 4, 10: 6, 15: 10, 20: 13 },
  4: { 4: 3, 6: 4, 10: 8, 15: 12, 20: 16 },
  5: { 4: 3, 6: 5, 10: 9, 15: 14, 20: 19 },
};

export function collectionsFor(complexity: number): string[] {
  return COLLECTIONS.slice(0, complexity);
}

export function difficultyName(level: number): string {
  return DIFFICULTIES.find((entry) => entry.level === level)?.name ?? `Level ${level}`;
}

export function complexityName(level: number): string {
  return COMPLEXITIES.find((entry) => entry.level === level)?.name ?? `Complexity ${level}`;
}

export function durationMeta(rooms: number): { name: string; label: string } {
  return DURATIONS.find((entry) => entry.rooms === rooms) ?? { name: `${rooms} rooms`, label: `${rooms} rooms` };
}

export function proposedRestoreGoal(settings: Pick<AdventureSettings, "difficulty" | "durationRooms">): number {
  return PROPOSED_RESTORE_GOALS[settings.difficulty][settings.durationRooms];
}

export const FADING_INSTRUCTION =
  "Place the physical Fading tracker on the table. This website never asks for or stores its value. When an intention tells you to advance it, move the physical token.";

export function validateSettings(input: unknown): AdventureSettings | null {
  if (!input || typeof input !== "object") return null;
  const value = input as Partial<AdventureSettings>;
  const difficulty = value.difficulty;
  const complexity = value.complexity;
  const durationRooms = value.durationRooms;
  const playerCount = value.playerCount;
  const adventureSource = value.adventureSource;
  if (difficulty !== 1 && difficulty !== 2 && difficulty !== 3 && difficulty !== 4 && difficulty !== 5) return null;
  if (complexity !== 1 && complexity !== 2 && complexity !== 3 && complexity !== 4 && complexity !== 5) return null;
  if (durationRooms !== 4 && durationRooms !== 6 && durationRooms !== 10 && durationRooms !== 15 && durationRooms !== 20) {
    return null;
  }
  if (typeof playerCount !== "number" || !Number.isInteger(playerCount) || playerCount < 1 || playerCount > 6) return null;
  if (adventureSource !== "volume-1" && adventureSource !== "random") return null;
  return { adventureSource, difficulty, complexity, durationRooms, playerCount };
}
