import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";

export const ENDLESS_RULE = "Your deck, equipment, and resources carry from floor to floor. Each floor starts at a safe checkpoint, then branches through a fight and a Library, treasury, or sanctuary before the floor's boss. Clearing that boss opens the checkpoint again. Recovery costs 2 Essence, heals 4, and lowers Fading by 1, once on that floor. Study costs 2 Essence and adds one Library card to your discard, once on that floor. Fading still ends a run when it reaches the floor's ceiling, and that ceiling rises as you climb, so a long run is not stopped at the short-castle number. Continue climbs. Every seated hero must agree. Finish, or a defeat, keeps a higher floor in the Book of Memories. A saved game can be continued from this browser.";

export interface EndlessIssue {
  field: string;
  message: string;
}

export interface EndlessSetup {
  heroes: HeroId[];
  open: number;
  settings: DigitalSettings;
  seed: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function diagnoseEndless(input: unknown): { issues: EndlessIssue[]; setup: EndlessSetup | null } {
  if (!isRecord(input)) {
    return { issues: [{ field: "endless", message: "The endless setup was empty. Choose the party and the difficulty." }], setup: null };
  }
  const issues: EndlessIssue[] = [];
  const heroes: HeroId[] = [];
  if (!Array.isArray(input.heroes) || input.heroes.length === 0) issues.push({ field: "heroes", message: "Choose at least one hero." });
  else {
    for (const hero of input.heroes) {
      if (typeof hero !== "string" || !HERO_ORDER.includes(hero as HeroId)) {
        issues.push({ field: "heroes", message: "One of those names is not a hero in this castle." });
        continue;
      }
      if (heroes.includes(hero as HeroId)) {
        issues.push({ field: "heroes", message: `${HERO_NAME[hero as HeroId]} is listed twice. Each hero can be chosen once.` });
        continue;
      }
      heroes.push(hero as HeroId);
    }
    if (heroes.length > 6) issues.push({ field: "heroes", message: "A party can have at most six heroes." });
  }
  let open = 0;
  if (input.open !== undefined) {
    if (typeof input.open !== "number" || !Number.isInteger(input.open) || input.open < 0 || input.open > 5) issues.push({ field: "open", message: "Open seats are a whole number from 0 to 5." });
    else open = input.open;
  }
  if (heroes.length + open > 6) issues.push({ field: "open", message: "Heroes and open seats together can be at most six." });
  const settingsRaw = isRecord(input.settings) ? input.settings : null;
  const difficulty = settingsRaw?.difficulty;
  const complexity = settingsRaw?.complexity;
  if (!settingsRaw || (difficulty !== 1 && difficulty !== 2 && difficulty !== 3 && difficulty !== 4 && difficulty !== 5)) {
    issues.push({ field: "difficulty", message: "Difficulty is 1, 2, 3, 4, or 5." });
  }
  if (!settingsRaw || (complexity !== 1 && complexity !== 2 && complexity !== 3 && complexity !== 4 && complexity !== 5)) {
    issues.push({ field: "complexity", message: "Library complexity is 1, 2, 3, 4, or 5. It decides which card Study can add." });
  }
  let seed = "";
  if (input.seed !== undefined && input.seed !== "") {
    if (typeof input.seed !== "string") issues.push({ field: "seed", message: "The seed should be a short line of text, or left blank." });
    else seed = input.seed.trim().slice(0, 80);
  }
  if (issues.length > 0 || (difficulty !== 1 && difficulty !== 2 && difficulty !== 3 && difficulty !== 4 && difficulty !== 5) || (complexity !== 1 && complexity !== 2 && complexity !== 3 && complexity !== 4 && complexity !== 5)) {
    return { issues, setup: null };
  }
  return {
    issues: [],
    setup: {
      heroes,
      open,
      settings: { difficulty, complexity, durationRooms: 4 },
      seed,
    },
  };
}
