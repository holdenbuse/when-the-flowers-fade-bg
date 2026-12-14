import { HEROES } from "@/lib/presentation/heroes";
import type { HeroId } from "@/digital/engine/types";
import { HERO_IDS } from "@/lib/memories/types";
import { prestigeRank, roman } from "@/lib/memories/levels";

export type CosmeticCategory =
  | "title"
  | "badge"
  | "portrait"
  | "background"
  | "border"
  | "card-back"
  | "theme"
  | "outfit"
  | "effect"
  | "cursor"
  | "music"
  | "emote"
  | "environment"
  | "lore"
  | "motif"
  | "frame"
  | "emblem";

export interface CosmeticDef {
  id: string;
  name: string;
  category: CosmeticCategory;
  representation: "ready" | "awaiting-art";
  preview: { kind: "portrait" | "environment" | "glyph" | "css" | "text" | "image"; value: string };
  characterId?: HeroId;
  /** Shown beside placeholders so unfinished art is never presented as final. */
  note?: string;
}

const EQUIP = new Set<CosmeticCategory>(["title", "badge", "portrait", "background", "border", "card-back", "theme", "outfit", "cursor"]);

export function isEquippable(def: CosmeticDef): boolean {
  return def.representation === "ready" && EQUIP.has(def.category);
}

export interface MilestoneReward {
  level: number;
  titleId: string;
  badgeId: string;
  cosmeticId: string;
}

interface MilestoneInput {
  level: number;
  title: string;
  badge: string;
  cosmetic: string;
  category: CosmeticCategory;
  representation: "ready" | "awaiting-art";
  preview: CosmeticDef["preview"];
  note?: string;
}

const ACCOUNT_ROWS: MilestoneInput[] = [
  { level: 1, title: "Wanderer", badge: "Seed", cosmetic: "Original profile theme", category: "theme", representation: "ready", preview: { kind: "css", value: "theme-original" } },
  { level: 5, title: "Castle Guest", badge: "Castle Gate", cosmetic: "Botanical profile border", category: "border", representation: "ready", preview: { kind: "css", value: "border-botanical" } },
  { level: 10, title: "Adventurer", badge: "Compass", cosmetic: "Enchanted Garden card back", category: "card-back", representation: "ready", preview: { kind: "image", value: "/art/card-backs/enchanted-garden.webp" } },
  { level: 15, title: "Explorer", badge: "Golden Key", cosmetic: "Floating petal cursor", category: "cursor", representation: "ready", preview: { kind: "css", value: "cursor-petal" }, note: "A petal follows the pointer. It does not hide buttons." },
  { level: 20, title: "Keeper of Memories", badge: "Ancient Book", cosmetic: "Animated garden profile background", category: "background", representation: "awaiting-art", preview: { kind: "environment", value: "nature" }, note: "The garden painting is the preview. The background does not animate yet, so it cannot be equipped." },
  { level: 25, title: "Spellweaver", badge: "Magic Star", cosmetic: "Arcane card-play effect", category: "effect", representation: "awaiting-art", preview: { kind: "glyph", value: "sparkle" } },
  { level: 30, title: "Guardian of the Castle", badge: "Silver Shield", cosmetic: "Silver floral frame", category: "border", representation: "ready", preview: { kind: "css", value: "border-silver" } },
  { level: 40, title: "Dreamwalker", badge: "Crescent Moon", cosmetic: "Starlight selection effects", category: "effect", representation: "awaiting-art", preview: { kind: "glyph", value: "sparkle" } },
  { level: 50, title: "Master of Magic", badge: "Golden Flower", cosmetic: "Golden Library interface theme", category: "theme", representation: "ready", preview: { kind: "css", value: "theme-library" } },
  { level: 60, title: "Lightbringer", badge: "Rising Sun", cosmetic: "Radiant victory animation", category: "effect", representation: "awaiting-art", preview: { kind: "glyph", value: "lily" } },
  { level: 75, title: "Grandmaster", badge: "Crystal Crown", cosmetic: "Animated celestial card back", category: "card-back", representation: "ready", preview: { kind: "image", value: "/art/card-backs/celestial.webp" }, note: "The celestial back shimmers. It is a still painting with a light sweep, not a new animation file." },
  { level: 100, title: "Archmage", badge: "Celestial Eye", cosmetic: "Enchanted castle profile scene", category: "background", representation: "ready", preview: { kind: "environment", value: "grand-hall" } },
  { level: 150, title: "Ascendant", badge: "Phoenix", cosmetic: "Animated phoenix profile emblem", category: "emblem", representation: "awaiting-art", preview: { kind: "glyph", value: "sparkle" } },
  { level: 200, title: "Living Legend", badge: "Legendary Crown", cosmetic: "Legendary golden interface accents", category: "theme", representation: "ready", preview: { kind: "css", value: "theme-legend" } },
  { level: 300, title: "Mythic Wanderer", badge: "Constellation", cosmetic: "Cosmic card-back collection", category: "card-back", representation: "ready", preview: { kind: "image", value: "/art/card-backs/cosmic.webp" } },
  { level: 500, title: "Eternal Guardian", badge: "Eternal Tree", cosmetic: "Animated eternal garden background", category: "background", representation: "awaiting-art", preview: { kind: "environment", value: "nature" }, note: "The garden painting is the preview. The animated garden is not drawn yet, so it cannot be equipped." },
  { level: 750, title: "Beyond the Fading", badge: "Black-and-Gold Flower", cosmetic: "Transforming light-and-shadow theme", category: "theme", representation: "ready", preview: { kind: "css", value: "theme-fade" } },
  { level: 1000, title: "Transcendent", badge: "Celestial Castle", cosmetic: "Transcendent cosmetic ensemble", category: "outfit", representation: "awaiting-art", preview: { kind: "environment", value: "final" }, note: "The ensemble is a reward definition. Its artwork is not in the game yet." },
];

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function milestoneCosmetics(prefix: string, row: MilestoneInput, characterId?: HeroId): { rewards: MilestoneReward; defs: CosmeticDef[] } {
  const titleId = `${prefix}.title.${slug(row.title)}`;
  const badgeId = `${prefix}.badge.${slug(row.badge)}`;
  const cosmeticId = `${prefix}.${row.category}.${slug(row.cosmetic)}`;
  const defs: CosmeticDef[] = [
    { id: titleId, name: row.title, category: "title", representation: "ready", preview: { kind: "text", value: row.title }, characterId },
    { id: badgeId, name: row.badge, category: "badge", representation: "ready", preview: { kind: "glyph", value: "crown" }, characterId },
    { id: cosmeticId, name: row.cosmetic, category: row.category, representation: row.representation, preview: row.preview, characterId, note: row.note },
  ];
  return { rewards: { level: row.level, titleId, badgeId, cosmeticId }, defs };
}

export const ACCOUNT_MILESTONES: MilestoneReward[] = [];
const COSMETICS: CosmeticDef[] = [];

for (const row of ACCOUNT_ROWS) {
  const built = milestoneCosmetics("account", row);
  ACCOUNT_MILESTONES.push(built.rewards);
  COSMETICS.push(...built.defs);
}

const CHARACTER_RANKS: { level: number; rank: string; reward: string; category: CosmeticCategory; representation: "ready" | "awaiting-art"; preview: CosmeticDef["preview"]; note?: string }[] = [
  { level: 1, rank: "Seedling", reward: "Original portrait and emblem", category: "portrait", representation: "ready", preview: { kind: "portrait", value: "" } },
  { level: 5, rank: "Apprentice", reward: "Character profile icon", category: "portrait", representation: "ready", preview: { kind: "portrait", value: "" } },
  { level: 10, rank: "Initiate", reward: "Character-specific card back", category: "card-back", representation: "awaiting-art", preview: { kind: "css", value: "placeholder-card" }, note: "Card back artwork is not drawn yet." },
  { level: 15, rank: "Practitioner", reward: "Alternate portrait expression", category: "portrait", representation: "awaiting-art", preview: { kind: "portrait", value: "" }, note: "Uses the existing portrait as a preview. A new expression is not drawn yet." },
  { level: 20, rank: "Adept", reward: "Character-themed profile frame", category: "border", representation: "ready", preview: { kind: "css", value: "border-character" } },
  { level: 25, rank: "Disciple", reward: "Additional character lore", category: "lore", representation: "ready", preview: { kind: "text", value: "" }, note: "Uses the hero's existing epithet. It does not add new rules." },
  { level: 30, rank: "Specialist", reward: "Alternative ability effect", category: "effect", representation: "awaiting-art", preview: { kind: "glyph", value: "sparkle" }, note: "Visual only, when art exists. It will not change ability numbers." },
  { level: 40, rank: "Expert", reward: "Character victory pose", category: "emote", representation: "awaiting-art", preview: { kind: "portrait", value: "" }, note: "The current character sprite is the preview. A victory pose is not drawn yet." },
  { level: 50, rank: "Master", reward: "Alternate outfit and exclusive title", category: "outfit", representation: "awaiting-art", preview: { kind: "portrait", value: "" } },
  { level: 60, rank: "Virtuoso", reward: "Animated character emblem", category: "emblem", representation: "awaiting-art", preview: { kind: "glyph", value: "sparkle" } },
  { level: 75, rank: "Grandmaster", reward: "Animated character portrait", category: "portrait", representation: "awaiting-art", preview: { kind: "portrait", value: "" }, note: "The still portrait is the preview. It does not animate yet." },
  { level: 100, rank: "Archmage", reward: "Legendary outfit and exclusive title", category: "outfit", representation: "awaiting-art", preview: { kind: "portrait", value: "" } },
  { level: 150, rank: "Ascendant", reward: "Character musical motif", category: "music", representation: "awaiting-art", preview: { kind: "text", value: "Existing castle score" }, note: "No new music is added. The motif cannot be equipped yet." },
  { level: 200, rank: "Legendary", reward: "Mythical outfit and exclusive title", category: "outfit", representation: "awaiting-art", preview: { kind: "portrait", value: "" } },
  { level: 300, rank: "Mythic", reward: "Animated character environment", category: "environment", representation: "awaiting-art", preview: { kind: "environment", value: "grand-hall" } },
  { level: 500, rank: "Eternal", reward: "Eternal outfit, badge, and title", category: "outfit", representation: "awaiting-art", preview: { kind: "portrait", value: "" } },
  { level: 750, rank: "Awakened", reward: "Transforming magical effect collection", category: "effect", representation: "awaiting-art", preview: { kind: "glyph", value: "sparkle" } },
  { level: 1000, rank: "Transcendent", reward: "Ultimate character cosmetic ensemble", category: "outfit", representation: "awaiting-art", preview: { kind: "portrait", value: "" } },
];

export const EXCLUSIVE_TITLES: Record<HeroId, Record<number, string>> = {
  orin: { 50: "Keeper of Spring", 100: "Lord of the Living Garden", 200: "The Withered Blossom", 500: "Heart of the World", 1000: "The Last Flower" },
  rowan: { 50: "Crystalweaver", 100: "Architect of Resonance", 200: "The Living Prism", 500: "Sovereign of Reflections", 1000: "The Infinite Resonance" },
  mira: { 50: "Guardian of Hope", 100: "The Gentle Light", 200: "Keeper of the Eternal Dawn", 500: "Sanctuary of Souls", 1000: "The Undying Light" },
  tilly: { 50: "Friend of Wonders", 100: "The Rainbow Enchantress", 200: "Queen of Whimsy", 500: "The Color of Magic", 1000: "Infinite Imagination" },
  "white-prince": { 50: "Heir of Radiance", 100: "The Golden Sovereign", 200: "King Beyond the Castle", 500: "Emperor of the Dawn", 1000: "The Eternal Crown" },
  arthur: { 50: "Keeper of Echoes", 100: "The Living Memory", 200: "Chronicler of Eternity", 500: "The Unforgotten", 1000: "Rememberer of All Things" },
  "old-stranger": { 50: "Weaver of Fate", 100: "The Timeless One", 200: "Witness of Eternity", 500: "The One Beyond Fate", 1000: "Before Time, After Time" },
};

export const EXCLUSIVE_OUTFITS: Record<HeroId, Record<number, string>> = {
  orin: { 50: "Springweaver", 100: "Eternal Spring", 200: "Withered Blossom", 500: "Celestial Garden", 1000: "Last Flower Transformation" },
  rowan: { 50: "Emerald Crystallist", 100: "Prismatic Architect", 200: "Living Prism", 500: "Celestial Diamond", 1000: "Infinite Resonance" },
  mira: { 50: "Lavender Sanctuary", 100: "Radiant Pearl", 200: "Celestial Healer", 500: "Eternal Sanctuary", 1000: "Undying Dawn" },
  tilly: { 50: "Carnival of Colors", 100: "Prismatic Fairy", 200: "Dreamland", 500: "Rainbow Constellation", 1000: "Infinite Imagination" },
  "white-prince": { 50: "Royal Coronation", 100: "Golden Sovereign", 200: "Celestial Monarch", 500: "Solar Emperor", 1000: "Eternal Crown" },
  arthur: { 50: "Ancient Archivist", 100: "Enchanted Manuscript", 200: "Celestial Scholar", 500: "The Unforgotten", 1000: "Infinite Archive" },
  "old-stranger": { 50: "Ancient Timekeeper", 100: "Celestial Oracle", 200: "Paradox", 500: "Beyond Fate", 1000: "Eternal Time Transformation" },
};

export const CHARACTER_IDENTITIES: Record<HeroId, string> = {
  orin: "Emerald, ivory, botanical gold, wildflowers, flowering vines, seasonal gardens, fading petals.",
  rowan: "Emerald, turquoise, crystal silver, gemstones, geometric patterns, reflections, crystalline structures.",
  mira: "Lavender, pearl, rose gold, healing light, butterflies, protective halos, peaceful sanctuaries.",
  tilly: "Rainbow colors, pastel pink, sky blue, stars, playful magic, colorful familiar appearances.",
  "white-prince": "Ivory, royal gold, sapphire, crowns, heraldic patterns, ceremonial magic.",
  arthur: "Parchment, antique gold, midnight blue, illuminated manuscripts, floating pages, magical memories.",
  "old-stranger": "Muted gold, violet, obsidian, hourglasses, constellations, mysterious temporal effects.",
};

export const CHARACTER_MILESTONES: Record<HeroId, MilestoneReward[]> = {
  orin: [], rowan: [], mira: [], tilly: [], "white-prince": [], arthur: [], "old-stranger": [],
};

for (const hero of HERO_IDS) {
  for (const row of CHARACTER_RANKS) {
    const outfit = EXCLUSIVE_OUTFITS[hero][row.level];
    const title = EXCLUSIVE_TITLES[hero][row.level];
    const rewardName = outfit && row.category === "outfit" ? outfit : row.reward;
    const built = milestoneCosmetics(`character.${hero}`, {
      level: row.level,
      title: title ?? row.rank,
      badge: row.rank,
      cosmetic: rewardName,
      category: row.category,
      representation: row.representation,
      preview: { ...row.preview, value: row.preview.kind === "portrait" ? hero : row.preview.value },
      note: row.note,
    }, hero);
    const heroName = HEROES[hero].name;
    const titleDef = built.defs.find((entry) => entry.category === "title");
    if (title && titleDef) titleDef.name = title;
    else if (titleDef) {
      titleDef.name = `${heroName} ${row.rank}`;
      titleDef.preview = { kind: "text", value: titleDef.name };
    }
    const badgeDef = built.defs.find((entry) => entry.category === "badge");
    if (badgeDef && badgeDef.name === row.rank) badgeDef.name = `${heroName} ${row.rank}`;
    if (row.level === 1 && row.category === "portrait") {
      built.rewards.cosmeticId = `portrait.${hero}`;
      built.defs = built.defs.filter((entry) => !/original portrait|original emblem/i.test(entry.name));
    }
    if (outfit && row.category === "outfit") {
      const worn = built.defs.find((entry) => entry.category === "outfit");
      if (worn) {
        worn.representation = "ready";
        worn.preview = { kind: "image", value: `/art/outfits/${hero}/${slug(outfit)}.webp` };
        worn.note = "Worn in the lobby, on the map, and in combat. It does not change any number.";
      }
    }
    if (row.category === "card-back") {
      const back = built.defs.find((entry) => entry.category === "card-back");
      if (back) {
        back.representation = "ready";
        back.preview = { kind: "image", value: `/art/card-backs/${hero}.webp` };
        back.note = "This hero's card back.";
      }
    }
    CHARACTER_MILESTONES[hero].push(built.rewards);
    COSMETICS.push(...built.defs);
  }
}

function prestigeTitle(index: number): CosmeticDef {
  return {
    id: `account.title.prestige-${index}`,
    name: `Eternal Prestige ${roman(index)}`,
    category: "title",
    representation: "ready",
    preview: { kind: "text", value: `Eternal Prestige ${roman(index)}` },
    note: "Numbered prestige uses one reusable title style.",
  };
}

function prestigeBadge(index: number): CosmeticDef {
  return {
    id: `account.badge.prestige-${index}`,
    name: `Eternal Prestige ${roman(index)}`,
    category: "badge",
    representation: "ready",
    preview: { kind: "glyph", value: "crown" },
    note: "Numbered badge. No unique illustration is required.",
  };
}

function prestigeBorder(index: number): CosmeticDef {
  return {
    id: `account.border.prestige-${index}`,
    name: `Prestige border ${roman(index)}`,
    category: "border",
    representation: "ready",
    preview: { kind: "css", value: "border-prestige" },
  };
}

export function prestigeCosmeticIds(level: number): string[] {
  const rank = prestigeRank(level);
  const ids: string[] = [];
  for (let index = 1; index <= rank; index += 1) {
    ids.push(`account.title.prestige-${index}`, `account.badge.prestige-${index}`, `account.border.prestige-${index}`);
  }
  return ids;
}

export function characterPrestigeIds(hero: HeroId, level: number): string[] {
  const rank = prestigeRank(level);
  const ids: string[] = [];
  for (let index = 1; index <= rank; index += 1) {
    ids.push(`character.${hero}.title.prestige-${index}`, `character.${hero}.badge.prestige-${index}`);
  }
  return ids;
}

function ensurePrestige(level: number, hero?: HeroId): void {
  const rank = prestigeRank(Math.max(level, 100000));
  for (let index = 1; index <= Math.min(rank, 40); index += 1) {
    if (!hero) {
      COSMETICS.push(prestigeTitle(index), prestigeBadge(index), prestigeBorder(index));
    } else {
      const name = HEROES[hero].name;
      COSMETICS.push(
        { id: `character.${hero}.title.prestige-${index}`, name: `${name} Eternal ${roman(index)}`, category: "title", representation: "ready", preview: { kind: "text", value: `${name} Eternal ${roman(index)}` }, characterId: hero, note: "Numbered character prestige title." },
        { id: `character.${hero}.badge.prestige-${index}`, name: `${name} prestige ${roman(index)}`, category: "badge", representation: "ready", preview: { kind: "glyph", value: "crown" }, characterId: hero },
      );
    }
  }
}

ensurePrestige(1000);
for (const hero of HERO_IDS) ensurePrestige(1000, hero);

for (const hero of HERO_IDS) {
  COSMETICS.push({
    id: `portrait.${hero}`,
    name: `${HEROES[hero].name} portrait`,
    category: "portrait",
    representation: "ready",
    preview: { kind: "portrait", value: hero },
    characterId: hero,
    note: "Existing character portrait.",
  });
}

export interface AchievementDef {
  id: string;
  name: string;
  category: "general" | HeroId;
  requirement: string;
  rewardId: string;
  status: "live" | "planned";
  goal: number;
}

function rewardCosmetic(id: string, name: string, category: CosmeticCategory, representation: "ready" | "awaiting-art", preview: CosmeticDef["preview"], note?: string, characterId?: HeroId): string {
  COSMETICS.push({ id, name, category, representation, preview, note, characterId });
  return id;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-blossom", name: "The First Blossom", category: "general", requirement: "Win your first adventure.", rewardId: rewardCosmetic("achievement.badge.flower", "Flower", "badge", "ready", { kind: "glyph", value: "lily" }), status: "live", goal: 1 },
  { id: "against-all-odds", name: "Against All Odds", category: "general", requirement: "Win on Fade difficulty.", rewardId: rewardCosmetic("achievement.badge.obsidian-crown", "Obsidian Crown", "badge", "ready", { kind: "glyph", value: "crown" }), status: "live", goal: 1 },
  { id: "seven-paths", name: "Seven Paths", category: "general", requirement: "Win with all seven characters.", rewardId: rewardCosmetic("achievement.background.seven-heroes", "Seven Heroes", "background", "ready", { kind: "image", value: "/art/scenes/heroes.webp" }, "Uses the existing heroes painting."), status: "live", goal: 7 },
  { id: "alone-in-the-castle", name: "Alone in the Castle", category: "general", requirement: "Win an adventure with one character.", rewardId: rewardCosmetic("achievement.title.lone-wanderer", "Lone Wanderer", "title", "ready", { kind: "text", value: "Lone Wanderer" }), status: "live", goal: 1 },
  { id: "stronger-together", name: "Stronger Together", category: "general", requirement: "Win with six distinct participating players.", rewardId: rewardCosmetic("achievement.badge.fellowship", "Fellowship", "badge", "ready", { kind: "glyph", value: "users" }), status: "live", goal: 1 },
  { id: "no-one-left-behind", name: "No One Left Behind", category: "general", requirement: "Win with everyone standing after a rescue brought someone back.", rewardId: rewardCosmetic("achievement.badge.guardian-angel", "Guardian Angel", "badge", "ready", { kind: "glyph", value: "heal" }), status: "live", goal: 1 },
  { id: "perfect-garden", name: "A Perfect Garden", category: "general", requirement: "Restore every eligible room and win.", rewardId: rewardCosmetic("achievement.card-back.golden-garden", "Golden Garden card back", "card-back", "ready", { kind: "image", value: "/art/card-backs/golden-garden.webp" }), status: "live", goal: 1 },
  { id: "keeper-of-knowledge", name: "Keeper of Knowledge", category: "general", requirement: "Discover every Foundations card through play.", rewardId: rewardCosmetic("achievement.badge.illuminated-book", "Illuminated Book", "badge", "ready", { kind: "glyph", value: "book" }), status: "live", goal: 1 },
  { id: "forbidden-knowledge", name: "Forbidden Knowledge", category: "general", requirement: "Discover every Forbidden Wing card through play.", rewardId: rewardCosmetic("achievement.card-back.dark-grimoire", "Dark Grimoire card back", "card-back", "ready", { kind: "image", value: "/art/card-backs/dark-grimoire.webp" }), status: "live", goal: 1 },
  { id: "legendary-collector", name: "Legendary Collector", category: "general", requirement: "Discover every Legendary card through play.", rewardId: rewardCosmetic("achievement.card-back.legendary", "Legendary card back", "card-back", "ready", { kind: "image", value: "/art/card-backs/legendary.webp" }), status: "live", goal: 1 },
  { id: "first-discovery", name: "First Discovery", category: "general", requirement: "Claim your first treasure.", rewardId: rewardCosmetic("achievement.badge.first-discovery", "First Discovery", "badge", "ready", { kind: "glyph", value: "sparkle" }), status: "live", goal: 1 },
  { id: "relic-hunter", name: "Relic Hunter", category: "general", requirement: "Claim ten distinct treasures.", rewardId: rewardCosmetic("achievement.badge.relic-hunter", "Relic Hunter", "badge", "ready", { kind: "glyph", value: "crown" }), status: "live", goal: 10 },
  { id: "beyond-the-map", name: "Beyond the Map", category: "general", requirement: "Enter a discovery chamber.", rewardId: rewardCosmetic("achievement.badge.beyond-the-map", "Beyond the Map", "badge", "ready", { kind: "glyph", value: "map" }), status: "live", goal: 1 },
  { id: "master-artificer", name: "Master Artificer", category: "general", requirement: "Discover every equipment card through play.", rewardId: rewardCosmetic("achievement.badge.master-artificer", "Master Artificer", "badge", "ready", { kind: "glyph", value: "gear" }), status: "live", goal: 1 },
  { id: "fortune-of-the-castle", name: "Fortune of the Castle", category: "general", requirement: "Claim every legendary treasure.", rewardId: rewardCosmetic("achievement.title.fortune", "Fortune of the Castle", "title", "ready", { kind: "text", value: "Fortune of the Castle" }), status: "live", goal: 5 },
  { id: "monster-scholar", name: "Monster Scholar", category: "general", requirement: "Discover every regular enemy by encountering them.", rewardId: rewardCosmetic("achievement.theme.bestiary", "Bestiary profile theme", "theme", "ready", { kind: "css", value: "theme-bestiary" }), status: "live", goal: 1 },
  { id: "conqueror", name: "Conqueror of the Castle", category: "general", requirement: "Defeat every boss at least once.", rewardId: rewardCosmetic("achievement.title.boss-slayer", "Boss Slayer", "title", "ready", { kind: "text", value: "Boss Slayer" }), status: "live", goal: 1 },
  { id: "longest-night", name: "The Longest Night", category: "general", requirement: "Win an Epic adventure on Fade.", rewardId: rewardCosmetic("achievement.background.celestial-night", "Celestial Night", "background", "ready", { kind: "image", value: "/art/scenes/castle-night.svg" }, "Uses the existing night scene."), status: "live", goal: 1 },
  { id: "single-petal", name: "A Single Petal", category: "general", requirement: "Clear an encounter while the only standing hero has 1 HP.", rewardId: rewardCosmetic("achievement.badge.last-hope", "Last Hope", "badge", "ready", { kind: "glyph", value: "hp" }), status: "live", goal: 1 },
  { id: "brilliant-cooperation", name: "Brilliant Cooperation", category: "general", requirement: "Complete the validated multi-character cooperation challenge.", rewardId: rewardCosmetic("achievement.effect.harmony", "Harmony effect", "effect", "awaiting-art", { kind: "glyph", value: "harmony" }), status: "planned", goal: 1 },
  { id: "new-beginning", name: "A New Beginning", category: "general", requirement: "Win an adventure after a previous defeat.", rewardId: rewardCosmetic("achievement.badge.phoenix", "Phoenix", "badge", "ready", { kind: "glyph", value: "sparkle" }), status: "live", goal: 1 },
  { id: "storyteller", name: "Storyteller", category: "general", requirement: "Win an adventure in every randomized story.", rewardId: rewardCosmetic("achievement.background.storybook", "Storybook", "background", "ready", { kind: "environment", value: "library" }), status: "live", goal: 1 },
  { id: "complete-archive", name: "The Complete Archive", category: "general", requirement: "Complete every required discovery collection.", rewardId: rewardCosmetic("achievement.title.living-archive", "Living Archive", "title", "ready", { kind: "text", value: "Living Archive" }), status: "live", goal: 1 },
  { id: "orin-overgrown", name: "Overgrown", category: "orin", requirement: "Consume at least 2 Growth with one of Orin's actions.", rewardId: rewardCosmetic("achievement.effect.flowering-vine", "Flowering vine effect", "effect", "awaiting-art", { kind: "glyph", value: "growth" }, undefined, "orin"), status: "live", goal: 1 },
  { id: "orin-eternal-spring", name: "Eternal Spring", category: "orin", requirement: "Restore 3 rooms in one adventure as Orin.", rewardId: rewardCosmetic("achievement.badge.spring-blossom", "Spring blossom", "badge", "ready", { kind: "glyph", value: "lily" }, undefined, "orin"), status: "live", goal: 3 },
  { id: "rowan-perfect-resonance", name: "Perfect Resonance", category: "rowan", requirement: "Convert at least 2 marks into Resonance with one action.", rewardId: rewardCosmetic("achievement.effect.prismatic", "Prismatic effect", "effect", "awaiting-art", { kind: "glyph", value: "resonance" }, undefined, "rowan"), status: "live", goal: 1 },
  { id: "rowan-crystal-architect", name: "Crystal Architect", category: "rowan", requirement: "Win an adventure in which Rowan converted at least 8 marks.", rewardId: rewardCosmetic("achievement.badge.crystal-crown", "Crystal crown", "badge", "ready", { kind: "glyph", value: "crown" }, undefined, "rowan"), status: "live", goal: 8 },
  { id: "mira-sanctuary", name: "Unbreakable Sanctuary", category: "mira", requirement: "Grant at least 6 Ward in one round as Mira.", rewardId: rewardCosmetic("achievement.effect.celestial-ward", "Celestial Ward effect", "effect", "awaiting-art", { kind: "glyph", value: "ward" }, undefined, "mira"), status: "live", goal: 6 },
  { id: "mira-beacon", name: "Beacon of Hope", category: "mira", requirement: "Rescue a companion as Mira and win with that companion standing.", rewardId: rewardCosmetic("achievement.badge.golden-halo", "Golden halo", "badge", "ready", { kind: "glyph", value: "heal" }, undefined, "mira"), status: "live", goal: 1 },
  { id: "tilly-chaos", name: "Beautiful Chaos", category: "tilly", requirement: "Apply Radiance and generate Harmony with the same action.", rewardId: rewardCosmetic("achievement.effect.rainbow-burst", "Rainbow burst effect", "effect", "awaiting-art", { kind: "glyph", value: "radiance" }, undefined, "tilly"), status: "live", goal: 1 },
  { id: "tilly-friends", name: "Best Friends Forever", category: "tilly", requirement: "Let Tilly's familiar grant Ward to another hero.", rewardId: rewardCosmetic("achievement.emblem.starlight-familiar", "Starlight familiar", "emblem", "ready", { kind: "image", value: "/art/familiars/starlight.webp" }, "Opens Tilly's familiar wardrobe: butterfly, cloud, starlight sprite, flower fairy, and miniature dragon.", "tilly"), status: "live", goal: 1 },
  { id: "prince-momentum", name: "Royal Momentum", category: "white-prince", requirement: "Deal damage and gain Momentum with the same action.", rewardId: rewardCosmetic("achievement.effect.golden-crown", "Golden crown effect", "effect", "awaiting-art", { kind: "glyph", value: "momentum" }, undefined, "white-prince"), status: "live", goal: 1 },
  { id: "prince-sovereign", name: "A True Sovereign", category: "white-prince", requirement: "Cooperative protection challenge.", rewardId: rewardCosmetic("achievement.emblem.royal-banner", "Royal banner", "emblem", "awaiting-art", { kind: "glyph", value: "flag" }, "The engine has no separate White Prince protection challenge.", "white-prince"), status: "planned", goal: 1 },
  { id: "arthur-remember", name: "I Remember Everything", category: "arthur", requirement: "Record an action and reproduce it with Echo the Minute.", rewardId: rewardCosmetic("achievement.effect.floating-manuscript", "Floating manuscript effect", "effect", "awaiting-art", { kind: "glyph", value: "echo" }, undefined, "arthur"), status: "live", goal: 1 },
  { id: "arthur-echoes", name: "Echoes of Eternity", category: "arthur", requirement: "Reproduce 3 recorded effects in one adventure.", rewardId: rewardCosmetic("achievement.badge.spectral-book", "Spectral book", "badge", "ready", { kind: "glyph", value: "book" }, undefined, "arthur"), status: "live", goal: 3 },
  { id: "stranger-foresight", name: "I Saw This Coming", category: "old-stranger", requirement: "Read the forecast, then spend Fate successfully before the round ends.", rewardId: rewardCosmetic("achievement.effect.hourglass", "Hourglass effect", "effect", "awaiting-art", { kind: "glyph", value: "hourglass" }, undefined, "old-stranger"), status: "live", goal: 1 },
  { id: "stranger-checkmate", name: "Checkmate Against Fate", category: "old-stranger", requirement: "Spend Fate in 3 different rounds of one adventure.", rewardId: rewardCosmetic("achievement.badge.constellation", "Distorted constellation", "badge", "ready", { kind: "glyph", value: "fate" }, undefined, "old-stranger"), status: "live", goal: 3 },
];

const BY_ID = new Map<string, CosmeticDef>();
for (const def of COSMETICS) {
  if (!BY_ID.has(def.id)) BY_ID.set(def.id, def);
}

export function cosmeticById(id: string): CosmeticDef | null {
  if (BY_ID.has(id)) return BY_ID.get(id)!;
  const prestige = /^account\.(title|badge|border)\.prestige-(\d+)$/.exec(id);
  if (prestige) {
    const index = Number(prestige[2]);
    const def = prestige[1] === "title" ? prestigeTitle(index) : prestige[1] === "badge" ? prestigeBadge(index) : prestigeBorder(index);
    BY_ID.set(def.id, def);
    return def;
  }
  const character = /^character\.([a-z-]+)\.(title|badge)\.prestige-(\d+)$/.exec(id);
  if (character && HERO_IDS.includes(character[1] as HeroId)) {
    const hero = character[1] as HeroId;
    const index = Number(character[3]);
    const def: CosmeticDef = character[2] === "title"
      ? { id, name: `${HEROES[hero].name} Eternal ${roman(index)}`, category: "title", representation: "ready", preview: { kind: "text", value: roman(index) }, characterId: hero }
      : { id, name: `${HEROES[hero].name} prestige ${roman(index)}`, category: "badge", representation: "ready", preview: { kind: "glyph", value: "crown" }, characterId: hero };
    BY_ID.set(def.id, def);
    return def;
  }
  return null;
}

export function allCosmeticDefs(): CosmeticDef[] {
  return [...BY_ID.values()];
}

export function pendingArtwork(): CosmeticDef[] {
  return allCosmeticDefs().filter((entry) => entry.representation === "awaiting-art");
}

export const CHARACTER_STAT_FIELDS: Record<HeroId, { key: string; label: string }[]> = {
  orin: [
    { key: "growthApplied", label: "Growth applied" },
    { key: "growthConsumed", label: "Growth consumed" },
    { key: "petalsGenerated", label: "Petals generated" },
    { key: "petalsSpent", label: "Petals spent" },
    { key: "botanicalCombinations", label: "Botanical combinations" },
  ],
  rowan: [
    { key: "marksConverted", label: "Marks converted" },
    { key: "resonanceInteractions", label: "Resonance interactions" },
    { key: "manaFromMechanics", label: "Mana from character mechanics" },
    { key: "crystalCombinations", label: "Crystal combinations" },
  ],
  mira: [
    { key: "hpRestored", label: "HP restored" },
    { key: "wardGranted", label: "Ward granted" },
    { key: "damagePrevented", label: "Damage prevented" },
    { key: "companionsRevived", label: "Companions revived" },
  ],
  tilly: [
    { key: "familiarActivations", label: "Familiar activations" },
    { key: "radianceApplied", label: "Radiance applied" },
    { key: "radianceConsumed", label: "Radiance consumed" },
    { key: "harmonyGenerated", label: "Harmony generated" },
    { key: "tillyCombinations", label: "Radiance and Harmony combinations" },
  ],
  "white-prince": [
    { key: "momentumGenerated", label: "Momentum generated" },
    { key: "momentumSpent", label: "Momentum spent" },
    { key: "offensiveSequences", label: "Offensive sequences" },
    { key: "finishers", label: "Finishers" },
  ],
  arthur: [
    { key: "memoriesRecorded", label: "Memories recorded" },
    { key: "effectsReproduced", label: "Effects reproduced" },
    { key: "echoInteractions", label: "Echo interactions" },
    { key: "advancedSequences", label: "Advanced sequences" },
  ],
  "old-stranger": [
    { key: "intentionsInspected", label: "Intentions inspected" },
    { key: "fateGenerated", label: "Fate generated" },
    { key: "fateSpent", label: "Fate spent" },
    { key: "intentionsManipulated", label: "Intentions manipulated" },
    { key: "successfulPredictions", label: "Successful predictions" },
  ],
};

export function accountRewardIds(level: number): string[] {
  const ids = ACCOUNT_MILESTONES.filter((entry) => entry.level <= level).flatMap((entry) => [entry.titleId, entry.badgeId, entry.cosmeticId]);
  return [...ids, ...prestigeCosmeticIds(level)];
}

export function masteryRewardIds(hero: HeroId, level: number): string[] {
  const ids = CHARACTER_MILESTONES[hero].filter((entry) => entry.level <= level).flatMap((entry) => [entry.titleId, entry.badgeId, entry.cosmeticId]);
  return [...ids, ...characterPrestigeIds(hero, level)];
}

export function nextAccountMilestone(level: number): MilestoneReward | null {
  return ACCOUNT_MILESTONES.find((entry) => entry.level > level) ?? null;
}

export function nextMasteryMilestone(hero: HeroId, level: number): MilestoneReward | null {
  return CHARACTER_MILESTONES[hero].find((entry) => entry.level > level) ?? null;
}
