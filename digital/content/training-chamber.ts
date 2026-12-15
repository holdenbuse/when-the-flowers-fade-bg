import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";
import { CARD_BY_ID, CARDS, HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { TREASURES, treasureById } from "@/digital/content/treasures";
import { HAND_LIMIT, STARTING_AP, STARTING_ESSENCE, STARTING_HAND, STARTING_MANA } from "@/digital/engine/economy";
import { AP_CAP, COUNTER_CAP, ESSENCE_CAP, FADING_LIMIT, HARMONY_CAP, MANA_CAP, PLAYER_WARD_CAP } from "@/digital/engine/ops";
import type { HeroId, TrainingChamber, TrainingResources } from "@/digital/engine/types";

export interface TrainingIssue {
  field: string;
  message: string;
}

export const CHAMBER_RESOURCE_BASE: TrainingResources = {
  hp: 12,
  ward: 0,
  ap: STARTING_AP,
  mana: STARTING_MANA,
  essence: STARTING_ESSENCE,
  harmony: 0,
  fading: 0,
  petal: 0,
  momentum: 0,
  fate: 0,
};

const RESOURCE_CAPS: { key: keyof TrainingResources; label: string; max: number; shared?: boolean }[] = [
  { key: "hp", label: "HP", max: 12 },
  { key: "ward", label: "Ward", max: PLAYER_WARD_CAP },
  { key: "ap", label: "AP", max: AP_CAP },
  { key: "mana", label: "Mana", max: MANA_CAP },
  { key: "essence", label: "Essence", max: ESSENCE_CAP },
  { key: "harmony", label: "Harmony", max: HARMONY_CAP, shared: true },
  { key: "fading", label: "Fading", max: FADING_LIMIT, shared: true },
  { key: "petal", label: "Petal", max: COUNTER_CAP },
  { key: "momentum", label: "Momentum", max: COUNTER_CAP },
  { key: "fate", label: "Fate", max: COUNTER_CAP },
];

function lessonFor(title: string, detail: string): string {
  return `${title}. ${detail} Practice is not written into the Book of Memories. Restart rebuilds this same chamber.`;
}

function resources(partial: Partial<TrainingResources> = {}): TrainingResources {
  return { ...CHAMBER_RESOURCE_BASE, ...partial };
}

/** Fixed chambers. Custom setups use presetId "custom" after they pass diagnoseChamber. */
export const CHAMBER_PRESETS: TrainingChamber[] = [
  {
    presetId: "orin",
    title: "Orin's chamber",
    lesson: lessonFor("Orin plants Growth against a Withered Bloom at 8 HP", "Mark Brand starts worn, Petal Cache is claimed after the starting Essence, and Petal starts at 1."),
    heroes: ["orin"],
    enemies: [{ defId: "N01", boss: false, hp: 8 }],
    cards: [],
    equipment: [{ heroId: "orin", defId: "ARTI-04" }],
    treasures: [{ heroId: "orin", defId: "TRS-C01" }],
    resources: resources({ petal: 1 }),
  },
  {
    presetId: "rowan",
    title: "Rowan's chamber",
    lesson: lessonFor("Rowan converts marks against a Prism Weaver at 10 HP", "Mana starts at 3 so a conversion has something to spend."),
    heroes: ["rowan"],
    enemies: [{ defId: "C05", boss: false, hp: 10 }],
    cards: [],
    equipment: [],
    treasures: [],
    resources: resources({ mana: 3 }),
  },
  {
    presetId: "mira",
    title: "Mira's chamber",
    lesson: lessonFor("Mira wards a Thornling at 6 HP", "Door Wreath is claimed after the starting Ward."),
    heroes: ["mira"],
    enemies: [{ defId: "N02", boss: false, hp: 6 }],
    cards: [],
    equipment: [],
    treasures: [{ heroId: "mira", defId: "TRS-C03" }],
    resources: resources(),
  },
  {
    presetId: "tilly",
    title: "Tilly's chamber",
    lesson: lessonFor("Tilly spreads Radiance against a Thornling at 6 HP", "Harmony starts at 1. Gathering more still credits no Essence by itself."),
    heroes: ["tilly"],
    enemies: [{ defId: "N02", boss: false, hp: 6 }],
    cards: [],
    equipment: [],
    treasures: [],
    resources: resources({ harmony: 1 }),
  },
  {
    presetId: "white-prince",
    title: "White Prince's chamber",
    lesson: lessonFor("The White Prince spends Momentum against a Fallen Squire at 8 HP", "Momentum starts at 2."),
    heroes: ["white-prince"],
    enemies: [{ defId: "R01", boss: false, hp: 8 }],
    cards: [],
    equipment: [],
    treasures: [],
    resources: resources({ momentum: 2 }),
  },
  {
    presetId: "arthur",
    title: "Arthur's chamber",
    lesson: lessonFor("Arthur records a blow against an Echo of Yesterday at 8 HP", "The opening deck is his own."),
    heroes: ["arthur"],
    enemies: [{ defId: "S04", boss: false, hp: 8 }],
    cards: [],
    equipment: [],
    treasures: [],
    resources: resources(),
  },
  {
    presetId: "old-stranger",
    title: "Old Stranger's chamber",
    lesson: lessonFor("The Old Stranger reads a Forgotten Spirit at 8 HP", "Fate starts at 1, which is enough to delay one intention."),
    heroes: ["old-stranger"],
    enemies: [{ defId: "S01", boss: false, hp: 8 }],
    cards: [],
    equipment: [],
    treasures: [],
    resources: resources({ fate: 1 }),
  },
];

export function chamberPreset(id: string | undefined): TrainingChamber | undefined {
  return CHAMBER_PRESETS.find((preset) => preset.presetId === id);
}

export const CHAMBER_FOES = [
  ...ENEMIES.map((enemy) => ({ id: enemy.id, name: enemy.name, boss: false })),
  ...BOSSES.map((boss) => ({ id: boss.id, name: boss.name, boss: true })),
];

export const CHAMBER_EQUIPMENT = CARDS.filter((card) => card.kind === "equipment").map((card) => ({ id: card.id, name: card.name }));
export const CHAMBER_TREASURES = TREASURES.map((treasure) => ({ id: treasure.id, name: treasure.name }));
export const CHAMBER_CARDS = CARDS.filter((card) => card.kind === "action").map((card) => ({ id: card.id, name: card.name, owner: card.owner }));

const HAND_ROOM = HAND_LIMIT - STARTING_HAND;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function heroName(id: string): string {
  return HERO_ORDER.includes(id as HeroId) ? HERO_NAME[id as HeroId] : id;
}

function sameList<T>(left: T[], right: T[]): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function matchesPreset(chamber: TrainingChamber, preset: TrainingChamber): boolean {
  return chamber.presetId === preset.presetId
    && sameList(chamber.heroes, preset.heroes)
    && sameList(chamber.enemies, preset.enemies)
    && sameList(chamber.cards, preset.cards)
    && sameList(chamber.equipment, preset.equipment)
    && sameList(chamber.treasures, preset.treasures)
    && JSON.stringify(chamber.resources) === JSON.stringify(preset.resources);
}

function readResources(raw: unknown, issues: TrainingIssue[]): TrainingResources | null {
  const source = raw === undefined ? {} : raw;
  if (!isRecord(source)) {
    issues.push({ field: "resources", message: "Starting resources must be a set of whole numbers. Harmony and Fading are shared. The other numbers apply to every hero." });
    return null;
  }
  const next = { ...CHAMBER_RESOURCE_BASE };
  let ok = true;
  for (const spec of RESOURCE_CAPS) {
    if (source[spec.key] === undefined) continue;
    const value = source[spec.key];
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > spec.max) {
      ok = false;
      const scope = spec.shared ? " It is shared by the party." : " It applies to every hero.";
      issues.push({ field: `resources.${spec.key}`, message: `${spec.label} must be a whole number from 0 to ${spec.max}.${scope}` });
      continue;
    }
    next[spec.key] = value;
  }
  return ok ? next : null;
}

/**
 * Explains every problem in plain language. A fixed lesson ignores a body that matches it,
 * and refuses a body that tries to change it. Custom chambers are checked against the live catalogs.
 */
export function diagnoseChamber(input: unknown): { issues: TrainingIssue[]; chamber: TrainingChamber | null } {
  if (!isRecord(input)) {
    return { issues: [{ field: "chamber", message: "The chamber setup was empty. Choose a lesson or describe a custom chamber." }], chamber: null };
  }
  const presetId = typeof input.presetId === "string" ? input.presetId : undefined;
  const preset = presetId && presetId !== "custom" ? chamberPreset(presetId) : undefined;
  if (presetId && presetId !== "custom" && !preset) {
    return { issues: [{ field: "presetId", message: `No lesson is named "${presetId}". Choose one of the seven heroes, or Custom.` }], chamber: null };
  }
  const issues: TrainingIssue[] = [];
  const heroes = readHeroes(input.heroes, issues);
  const enemies = readFoes(input.enemies, issues);
  const cards = readCards(input.cards, heroes ?? [], issues);
  const equipment = readGear(input.equipment, heroes ?? [], "equipment", issues);
  const treasures = readGear(input.treasures, heroes ?? [], "treasure", issues);
  const resourceSet = readResources(input.resources, issues);
  if (preset) {
    const draft: TrainingChamber | null = heroes && enemies && cards && equipment && treasures && resourceSet ? {
      presetId: preset.presetId,
      title: preset.title,
      lesson: preset.lesson,
      heroes,
      enemies,
      cards,
      equipment,
      treasures,
      resources: resourceSet,
    } : null;
    const untouched = input.heroes === undefined && input.enemies === undefined && input.cards === undefined && input.equipment === undefined && input.treasures === undefined && input.resources === undefined;
    if (untouched) return { issues: [], chamber: preset };
    if (draft && matchesPreset(draft, preset)) return { issues: [], chamber: preset };
    return {
      issues: [{ field: "presetId", message: `${preset.title} is a fixed lesson. Choose Custom to change heroes, foes, cards, equipment, treasure, or starting resources.` }],
      chamber: null,
    };
  }
  if (issues.length > 0 || !heroes || !enemies || !cards || !equipment || !treasures || !resourceSet) {
    return { issues, chamber: null };
  }
  const names = heroes.map((id) => HERO_NAME[id]).join(", ");
  const foes = enemies.map((enemy) => {
    const known = CHAMBER_FOES.find((foe) => foe.id === enemy.defId);
    return `${known?.name ?? enemy.defId} at ${enemy.hp} HP`;
  }).join(", ");
  return {
    issues: [],
    chamber: {
      presetId: "custom",
      title: "Custom chamber",
      lesson: lessonFor(`${names} train against ${foes}`, "Cards, equipment, and treasure listed here are added after each hero's opening deck. Restart rebuilds this setup."),
      heroes,
      enemies,
      cards,
      equipment,
      treasures,
      resources: resourceSet,
    },
  };
}

function readHeroes(raw: unknown, issues: TrainingIssue[]): HeroId[] | null {
  if (!Array.isArray(raw) || raw.length === 0) {
    issues.push({ field: "heroes", message: "Choose at least one of the seven heroes." });
    return null;
  }
  if (raw.length > 6) {
    issues.push({ field: "heroes", message: "A chamber seats at most 6 heroes." });
    return null;
  }
  const heroes: HeroId[] = [];
  let ok = true;
  for (const entry of raw) {
    if (typeof entry !== "string" || !HERO_ORDER.includes(entry as HeroId)) {
      ok = false;
      issues.push({ field: "heroes", message: `"${String(entry)}" is not one of the seven heroes.` });
      continue;
    }
    if (heroes.includes(entry as HeroId)) {
      ok = false;
      issues.push({ field: "heroes", message: `${heroName(entry)} is listed twice. Each hero can be chosen once.` });
      continue;
    }
    heroes.push(entry as HeroId);
  }
  return ok ? heroes : null;
}

function readFoes(raw: unknown, issues: TrainingIssue[]): TrainingChamber["enemies"] | null {
  if (!Array.isArray(raw) || raw.length === 0) {
    issues.push({ field: "enemies", message: "Add at least one enemy or boss. Foe ids look like N01 or hollow-king." });
    return null;
  }
  if (raw.length > 4) {
    issues.push({ field: "enemies", message: "The chamber holds at most 4 foes." });
    return null;
  }
  const foes: TrainingChamber["enemies"] = [];
  let ok = true;
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry.defId !== "string") {
      ok = false;
      issues.push({ field: "enemies", message: "Each foe needs a catalog id." });
      continue;
    }
    const bossDef = BOSSES.find((boss) => boss.id === entry.defId);
    const enemyDef = ENEMIES.find((enemy) => enemy.id === entry.defId);
    if (!bossDef && !enemyDef) {
      ok = false;
      issues.push({ field: "enemies", message: `No enemy or boss is named "${entry.defId}". Use a catalog id such as N01 or hollow-king.` });
      continue;
    }
    const boss = Boolean(bossDef);
    if (entry.boss === true && !boss) {
      ok = false;
      issues.push({ field: "enemies", message: `${enemyDef?.name ?? entry.defId} is an enemy, not a boss. Leave the boss mark off, or pick a boss.` });
      continue;
    }
    if (entry.boss === false && boss) {
      ok = false;
      issues.push({ field: "enemies", message: `${bossDef?.name ?? entry.defId} is a boss. Mark it as a boss, or pick an enemy.` });
      continue;
    }
    const hp = entry.hp === undefined ? (bossDef?.baseHp ?? enemyDef?.baseHp ?? 6) : entry.hp;
    if (typeof hp !== "number" || !Number.isInteger(hp) || hp < 1 || hp > 80) {
      ok = false;
      issues.push({ field: "enemies", message: `Hit points for ${bossDef?.name ?? enemyDef?.name ?? entry.defId} must be a whole number from 1 to 80.` });
      continue;
    }
    foes.push({ defId: entry.defId, boss, hp });
  }
  return ok ? foes : null;
}

function readCards(raw: unknown, heroes: HeroId[], issues: TrainingIssue[]): TrainingChamber["cards"] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    issues.push({ field: "cards", message: "Extra cards must be a list. Each one names a hero, a card id such as ORI-01, and hand or deck." });
    return null;
  }
  const cards: TrainingChamber["cards"] = [];
  const handCount = new Map<HeroId, number>();
  let ok = true;
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry.heroId !== "string" || typeof entry.defId !== "string") {
      ok = false;
      issues.push({ field: "cards", message: "Each extra card needs a hero and a card id." });
      continue;
    }
    if (!heroes.includes(entry.heroId as HeroId)) {
      ok = false;
      issues.push({ field: "cards", message: `${heroName(entry.heroId)} is not in this chamber, so a card cannot be given to them.` });
      continue;
    }
    const def = CARD_BY_ID.get(entry.defId);
    if (!def) {
      ok = false;
      issues.push({ field: "cards", message: `No card is named "${entry.defId}". Card ids look like ORI-01 or ARTI-02.` });
      continue;
    }
    if (def.kind === "equipment") {
      ok = false;
      issues.push({ field: "cards", message: `${def.name} is equipment. Add it under equipment so it starts worn.` });
      continue;
    }
    if (def.kind === "enchant") {
      ok = false;
      issues.push({ field: "cards", message: `${def.name} is an enchantment. It attaches to another card, so it cannot start loose in the chamber.` });
      continue;
    }
    if (def.kind === "corruption") {
      ok = false;
      issues.push({ field: "cards", message: `${def.name} is corruption. It is not a training card.` });
      continue;
    }
    if (def.kind === "evolution") {
      ok = false;
      issues.push({ field: "cards", message: `${def.name} replaces another card. It cannot start in the chamber.` });
      continue;
    }
    if (def.owner && def.owner !== entry.heroId) {
      ok = false;
      issues.push({ field: "cards", message: `${def.name} belongs to ${heroName(def.owner)}. ${heroName(entry.heroId)} cannot start with it.` });
      continue;
    }
    const zone = entry.zone === undefined ? "hand" : entry.zone;
    if (zone !== "hand" && zone !== "deck") {
      ok = false;
      issues.push({ field: "cards", message: `${def.name} can start in hand or in the deck.` });
      continue;
    }
    if (zone === "hand") {
      const used = (handCount.get(entry.heroId as HeroId) ?? 0) + 1;
      handCount.set(entry.heroId as HeroId, used);
      if (used > HAND_ROOM) {
        ok = false;
        issues.push({ field: "cards", message: `${heroName(entry.heroId)} can take ${HAND_ROOM} extra cards in hand. The opening hand is ${STARTING_HAND} and the hand limit is ${HAND_LIMIT}. Put the rest in the deck.` });
        continue;
      }
    }
    cards.push({ heroId: entry.heroId as HeroId, defId: entry.defId, zone });
  }
  return ok ? cards : null;
}

function readGear(raw: unknown, heroes: HeroId[], kind: "equipment" | "treasure", issues: TrainingIssue[]): TrainingChamber["equipment"] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    issues.push({ field: kind, message: kind === "equipment" ? "Equipment must be a list of worn items." : "Treasure must be a list of catalog rewards." });
    return null;
  }
  const grants: TrainingChamber["equipment"] = [];
  const counts = new Map<HeroId, number>();
  let ok = true;
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry.heroId !== "string" || typeof entry.defId !== "string") {
      ok = false;
      issues.push({ field: kind, message: kind === "equipment" ? "Each worn item needs a hero and an equipment id such as ARTI-04." : "Each treasure needs a hero and a treasure id such as TRS-C01." });
      continue;
    }
    if (!heroes.includes(entry.heroId as HeroId)) {
      ok = false;
      issues.push({ field: kind, message: `${heroName(entry.heroId)} is not in this chamber.` });
      continue;
    }
    if (kind === "equipment") {
      const def = CARD_BY_ID.get(entry.defId);
      if (!def || def.kind !== "equipment") {
        ok = false;
        issues.push({ field: kind, message: `"${entry.defId}" is not a wearable item. Equipment ids look like ARTI-04.` });
        continue;
      }
      if (def.owner && def.owner !== entry.heroId) {
        ok = false;
        issues.push({ field: kind, message: `${def.name} belongs to ${heroName(def.owner)}. ${heroName(entry.heroId)} cannot wear it.` });
        continue;
      }
      if (grants.some((grant) => grant.heroId === entry.heroId && grant.defId === entry.defId)) {
        ok = false;
        issues.push({ field: kind, message: `${heroName(entry.heroId)} cannot wear two ${def.name}.` });
        continue;
      }
    } else {
      const def = treasureById(entry.defId);
      if (!def) {
        ok = false;
        issues.push({ field: kind, message: `No treasure is named "${entry.defId}". Treasure ids look like TRS-C01.` });
        continue;
      }
    }
    const used = (counts.get(entry.heroId as HeroId) ?? 0) + 1;
    counts.set(entry.heroId as HeroId, used);
    if (used > 2) {
      ok = false;
      issues.push({ field: kind, message: kind === "equipment" ? `${heroName(entry.heroId)} wears at most two items.` : `${heroName(entry.heroId)} can claim at most two treasures in the chamber.` });
      continue;
    }
    grants.push({ heroId: entry.heroId as HeroId, defId: entry.defId });
  }
  return ok ? grants : null;
}
