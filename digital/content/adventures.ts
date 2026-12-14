import { blessingById, curseById } from "@/digital/content/advanced-magic";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { castleRooms } from "@/digital/engine/economy";
import type { AdventureModifierId, AdventureSetup, DigitalSettings, HeroId } from "@/digital/engine/types";

export interface AdventureIssue {
  field: string;
  message: string;
}

export interface AdventureModifier {
  id: AdventureModifierId;
  name: string;
  text: string;
  /** Shown only while Advanced Magic is on. */
  gated?: boolean;
}

export const ADVENTURE_MODIFIERS: AdventureModifier[] = [
  { id: "abundant-magic", name: "Abundant Magic", text: "Each hero starts with 1 extra Mana, up to the cap. Each Library row offers 1 extra card." },
  { id: "scarce-knowledge", name: "Scarce Knowledge", text: "Each Library row offers 1 fewer card, and never zero. Every offer costs 1 more Essence." },
  { id: "treasure-hunters", name: "Treasure Hunters", text: "A treasury offers 3 treasures instead of 2. A discovery offers 3 as well." },
  { id: "glass-castle", name: "Glass Castle", text: "Each hero's life starts at 8. The restore goal is 1 higher. The Fading ends the adventure 2 sooner, and never below 6." },
  { id: "master-artificers", name: "Master Artificers", text: "Equipment in the Library costs 1 less Essence, and never below 1." },
  { id: "boss-rush", name: "Boss Rush", text: "The first fight is an echo of this adventure's boss, at half of that boss's scaled life." },
  { id: "endless-night", name: "Endless Night", text: "The Fading starts at 2. Claiming a sanctuary heals 2 less, and never below 1." },
  { id: "legendary-beginnings", name: "Legendary Beginnings", text: "Each hero starts with 2 extra Essence." },
  { id: "perfect-harmony", name: "Perfect Harmony", text: "The party starts with 2 Harmony." },
  { id: "unstable-magic", name: "Unstable Magic", text: "Each hero starts with 2 extra Mana and 1 less life. The Fading starts 1 higher. This rule needs Advanced Magic.", gated: true },
];

interface AdventurePreset {
  id: string;
  title: string;
  summary: string;
  settings: DigitalSettings;
  enemyScale: 1 | 2 | 3;
  advancedMagic: boolean;
  modifiers: AdventureModifierId[];
}

export const ADVENTURE_PRESETS: AdventurePreset[] = [
  {
    id: "quiet-garden",
    title: "Quiet Garden",
    summary: "Difficulty 1, Foundations, 8 rooms, normal enemy scale, and no extra rules.",
    settings: { difficulty: 1, complexity: 1, durationRooms: 4 },
    enemyScale: 1,
    advancedMagic: false,
    modifiers: [],
  },
  {
    id: "treasure-day",
    title: "Treasure Day",
    summary: "Difficulty 2, two collections, 12 rooms, and Treasure Hunters.",
    settings: { difficulty: 2, complexity: 2, durationRooms: 6 },
    enemyScale: 1,
    advancedMagic: false,
    modifiers: ["treasure-hunters"],
  },
  {
    id: "glass-night",
    title: "Glass Night",
    summary: "Difficulty 3, two collections, 12 rooms, Glass Castle and Endless Night.",
    settings: { difficulty: 3, complexity: 2, durationRooms: 6 },
    enemyScale: 1,
    advancedMagic: false,
    modifiers: ["glass-castle", "endless-night"],
  },
  {
    id: "harmony-table",
    title: "Harmony Table",
    summary: "Difficulty 2, three collections, 20 rooms, and Perfect Harmony.",
    settings: { difficulty: 2, complexity: 3, durationRooms: 10 },
    enemyScale: 1,
    advancedMagic: false,
    modifiers: ["perfect-harmony"],
  },
  {
    id: "measured-storm",
    title: "Measured Storm",
    summary: "Difficulty 4, three collections, 20 rooms, and enemy scale 2.",
    settings: { difficulty: 4, complexity: 3, durationRooms: 10 },
    enemyScale: 2,
    advancedMagic: false,
    modifiers: [],
  },
];

const MODIFIER_IDS = new Set(ADVENTURE_MODIFIERS.map((entry) => entry.id));

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function sameModifiers(left: AdventureModifierId[], right: AdventureModifierId[]): boolean {
  const a = [...left].sort();
  const b = [...right].sort();
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

function matchesPreset(preset: AdventurePreset, settings: DigitalSettings, enemyScale: 1 | 2 | 3, advancedMagic: boolean, modifiers: AdventureModifierId[]): boolean {
  return preset.settings.difficulty === settings.difficulty
    && preset.settings.complexity === settings.complexity
    && preset.settings.durationRooms === settings.durationRooms
    && preset.enemyScale === enemyScale
    && preset.advancedMagic === advancedMagic
    && sameModifiers(preset.modifiers, modifiers);
}

function readLevel(value: unknown, label: string, allowed: number[]): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || !allowed.includes(value)) return null;
  return value;
}

/** The preset this setup still matches. A blessing, a curse, or any changed rule returns null. */
export function matchingPreset(input: { settings: DigitalSettings; enemyScale: 1 | 2 | 3; advancedMagic: boolean; modifiers: AdventureModifierId[]; blessingId?: string | null; curseId?: string | null }): AdventurePreset | undefined {
  if (input.blessingId || input.curseId) return undefined;
  return ADVENTURE_PRESETS.find((entry) => matchesPreset(entry, input.settings, input.enemyScale, input.advancedMagic, input.modifiers));
}

/** Pulls the setup object out of a shared block. The readable paragraph may sit above the braces. */
export function readSharedSetup(text: string): { setup: Record<string, unknown> | null; message: string | null } {
  const raw = text.trim();
  if (!raw) return { setup: null, message: "Paste a shared setup first." };
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < start) return { setup: null, message: "That shared setup has no setup block. Paste the whole share, including the part in braces." };
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1)) as unknown;
    if (!isRecord(parsed)) return { setup: null, message: "That shared setup is not a castle setup." };
    return { setup: parsed, message: null };
  } catch {
    return { setup: null, message: "That shared setup could not be read. Paste the whole share, including the part in braces." };
  }
}

export function adventureShare(adventure: AdventureSetup): string {
  const names = adventure.modifiers.map((id) => ADVENTURE_MODIFIERS.find((entry) => entry.id === id)?.name ?? id);
  return [
    adventure.title,
    adventure.summary,
    `Difficulty ${adventure.settings.difficulty}, Library complexity ${adventure.settings.complexity}, length tier ${adventure.settings.durationRooms} (${castleRooms(adventure.settings.durationRooms)} rooms).`,
    `Enemy scale ${adventure.enemyScale}. Advanced Magic ${adventure.advancedMagic ? "on" : "off"}.`,
    names.length ? `Rules: ${names.join(", ")}.` : "No extra rules.",
    `Heroes: ${adventure.heroes.map((hero) => HERO_NAME[hero]).join(", ")}. Open seats: ${adventure.open}.`,
    adventure.seed ? `Seed: ${adventure.seed}.` : "Seed: chosen when the adventure starts.",
    adventure.qualifying
      ? "The Book of Memories records this setup."
      : "The Book of Memories does not record this setup. A finished run keeps a separate note.",
  ].join("\n");
}

function partyIssues(input: Record<string, unknown>, issues: AdventureIssue[]): { heroes: HeroId[]; open: number } {
  const heroes: HeroId[] = [];
  if (!Array.isArray(input.heroes) || input.heroes.length === 0) {
    issues.push({ field: "heroes", message: "Choose at least one hero." });
  } else {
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
    if (typeof input.open !== "number" || !Number.isInteger(input.open) || input.open < 0 || input.open > 5) {
      issues.push({ field: "open", message: "Open seats are a whole number from 0 to 5." });
    } else open = input.open;
  }
  if (heroes.length + open > 6) issues.push({ field: "open", message: "Heroes and open seats together can be at most six." });
  return { heroes, open };
}

function seedOf(input: Record<string, unknown>, issues: AdventureIssue[]): string {
  if (input.seed === undefined || input.seed === "") return "";
  if (typeof input.seed !== "string") {
    issues.push({ field: "seed", message: "The seed should be a short line of text, or left blank." });
    return "";
  }
  const seed = input.seed.trim();
  if (seed.length > 80) issues.push({ field: "seed", message: "The seed can be at most 80 characters." });
  return seed.slice(0, 80);
}

function readMagicPick(value: unknown, kind: "blessing" | "curse", advanced: boolean, issues: AdventureIssue[]): string | null {
  if (value === undefined || value === null || value === "") return null;
  const label = kind === "blessing" ? "Blessings" : "Curses";
  if (typeof value !== "string") {
    issues.push({ field: kind, message: `${label} are chosen from the list, or left blank.` });
    return null;
  }
  if (!advanced) {
    issues.push({ field: kind, message: `${label} stay hidden until Advanced Magic is on.` });
    return null;
  }
  const known = kind === "blessing" ? blessingById(value) : curseById(value);
  if (!known) {
    issues.push({ field: kind, message: kind === "blessing" ? `No blessing is named "${value}".` : `No curse is named "${value}".` });
    return null;
  }
  return value;
}

export function diagnoseAdventure(input: unknown): { issues: AdventureIssue[]; adventure: AdventureSetup | null } {
  if (!isRecord(input)) {
    return { issues: [{ field: "adventure", message: "The adventure setup was empty. Choose a preset, or build a custom one." }], adventure: null };
  }
  const issues: AdventureIssue[] = [];
  const { heroes, open } = partyIssues(input, issues);
  const seed = seedOf(input, issues);
  const preset = ADVENTURE_PRESETS.find((entry) => entry.id === input.presetId);
  const locked = Boolean(preset) && input.settings === undefined && input.modifiers === undefined && input.enemyScale === undefined && input.advancedMagic === undefined;
  if (typeof input.presetId === "string" && input.presetId !== "custom" && !preset && input.settings === undefined) {
    issues.push({ field: "presetId", message: `No adventure is named "${input.presetId}". Choose a listed preset, or Custom.` });
  }
  if (locked && preset) {
    if (issues.length > 0) return { issues, adventure: null };
    const adventure: AdventureSetup = {
      presetId: preset.id,
      title: preset.title,
      summary: preset.summary,
      settings: { ...preset.settings },
      seed,
      enemyScale: preset.enemyScale,
      advancedMagic: preset.advancedMagic,
      modifiers: [...preset.modifiers],
      heroes,
      open,
      qualifying: true,
      blessingId: null,
      curseId: null,
    };
    if (typeof input.blessingId === "string" && input.blessingId || typeof input.curseId === "string" && input.curseId) {
      return { issues: [...issues, { field: "advancedMagic", message: "A validated preset cannot take a blessing or a curse. Choose Custom and turn Advanced Magic on." }], adventure: null };
    }
    return { issues: [], adventure };
  }

  const settingsRaw = isRecord(input.settings) ? input.settings : null;
  if (!settingsRaw) {
    issues.push({ field: "settings", message: "Choose a difficulty, a Library complexity, and a length." });
  }
  const difficulty = settingsRaw ? readLevel(settingsRaw.difficulty, "Difficulty", [1, 2, 3, 4, 5]) : null;
  const complexity = settingsRaw ? readLevel(settingsRaw.complexity, "Library", [1, 2, 3, 4, 5]) : null;
  const durationRooms = settingsRaw ? readLevel(settingsRaw.durationRooms, "Length", [4, 6, 10, 15, 20]) : null;
  if (settingsRaw && difficulty === null) issues.push({ field: "difficulty", message: "Difficulty is 1, 2, 3, 4, or 5." });
  if (settingsRaw && complexity === null) issues.push({ field: "complexity", message: "Library complexity is 1, 2, 3, 4, or 5." });
  if (settingsRaw && durationRooms === null) issues.push({ field: "durationRooms", message: "Length is 4, 6, 10, 15, or 20. The castle builds twice that many rooms." });

  let enemyScale: 1 | 2 | 3 = 1;
  if (input.enemyScale !== undefined) {
    if (input.enemyScale !== 1 && input.enemyScale !== 2 && input.enemyScale !== 3) {
      issues.push({ field: "enemyScale", message: "Enemy scale is 1, 2, or 3. 1 is the normal castle." });
    } else enemyScale = input.enemyScale;
  }

  let advancedMagic = false;
  if (input.advancedMagic !== undefined) {
    if (typeof input.advancedMagic !== "boolean") issues.push({ field: "advancedMagic", message: "Advanced Magic is on or off." });
    else advancedMagic = input.advancedMagic;
  }

  const modifiers: AdventureModifierId[] = [];
  if (input.modifiers !== undefined && !Array.isArray(input.modifiers)) {
    issues.push({ field: "modifiers", message: "The extra rules should be a list of their names." });
  } else if (Array.isArray(input.modifiers)) {
    for (const id of input.modifiers) {
      if (typeof id !== "string" || !MODIFIER_IDS.has(id as AdventureModifierId)) {
        issues.push({ field: "modifiers", message: `No adventure rule is named "${String(id)}".` });
        continue;
      }
      const known = id as AdventureModifierId;
      if (modifiers.includes(known)) {
        const name = ADVENTURE_MODIFIERS.find((entry) => entry.id === known)?.name ?? known;
        issues.push({ field: "modifiers", message: `${name} is listed twice.` });
        continue;
      }
      if (known === "unstable-magic" && !advancedMagic) {
        issues.push({ field: "unstable-magic", message: "Unstable Magic stays locked until Advanced Magic is on. Turn Advanced Magic on, or leave Unstable Magic off." });
        continue;
      }
      modifiers.push(known);
    }
  }

  const blessingId = readMagicPick(input.blessingId, "blessing", advancedMagic, issues);
  const curseId = readMagicPick(input.curseId, "curse", advancedMagic, issues);
  if (issues.length > 0 || difficulty === null || complexity === null || durationRooms === null) return { issues, adventure: null };
  const settings: DigitalSettings = { difficulty: difficulty as DigitalSettings["difficulty"], complexity: complexity as DigitalSettings["complexity"], durationRooms: durationRooms as DigitalSettings["durationRooms"] };
  const picked = Boolean(blessingId || curseId);
  const matched = picked ? undefined : ADVENTURE_PRESETS.find((entry) => matchesPreset(entry, settings, enemyScale, advancedMagic, modifiers));
  const adventure: AdventureSetup = matched
    ? {
      presetId: matched.id,
      title: matched.title,
      summary: matched.summary,
      settings,
      seed,
      enemyScale,
      advancedMagic,
      modifiers,
      heroes,
      open,
      qualifying: true,
      blessingId: null,
      curseId: null,
    }
    : {
      presetId: "custom",
      title: "Custom adventure",
      summary: picked ? "Advanced Magic is on, so this setup is not written into the Book of Memories." : "This setup is not one of the validated presets.",
      settings,
      seed,
      enemyScale,
      advancedMagic,
      modifiers,
      heroes,
      open,
      qualifying: false,
      blessingId,
      curseId,
    };
  return { issues: [], adventure };
}
