import { CARD_BY_ID } from "@/digital/content/cards";
import type { CardDef, Step } from "@/digital/engine/types";

export type CollectionKey = "foundations" | "arcane" | "artificer" | "forbidden" | "legendary" | "personal" | "starter" | "corruption";

export interface CollectionIdentity {
  key: CollectionKey;
  name: string;
  theme: string;
  /** Emblem name drawn by `CollectionEmblem`. Never the only cue: the name is always printed too. */
  emblem: "seed" | "star-book" | "gear" | "fractured-seal" | "crown" | "hero" | "sprout" | "crack";
  border: "simple" | "illuminated" | "riveted" | "thorned" | "radiant" | "crest" | "plain" | "broken";
  colors: { frame: string; edge: string; ink: string; glow: string; plate: string };
  background: string;
  banner: string | null;
}

export const COLLECTIONS: Record<CollectionKey, CollectionIdentity> = {
  foundations: {
    key: "foundations", name: "Foundations", theme: "Natural, accessible, fundamental magic", emblem: "seed", border: "simple",
    colors: { frame: "#efe3c0", edge: "#7d9a5a", ink: "#2d3a20", glow: "#b9e79a", plate: "#f8f0da" },
    background: "/art/environments/nature.webp", banner: "/art/collections/foundations.webp",
  },
  arcane: {
    key: "arcane", name: "Arcane Archives", theme: "Knowledge, advanced spellcraft and discovery", emblem: "star-book", border: "illuminated",
    colors: { frame: "#2c2a63", edge: "#b8b6e8", ink: "#eef0ff", glow: "#a9a5ff", plate: "#3b3880" },
    background: "/art/environments/observatory.webp", banner: "/art/collections/arcane.webp",
  },
  artificer: {
    key: "artificer", name: "Artificer's Collection", theme: "Enchanted craftsmanship, equipment and inventions", emblem: "gear", border: "riveted",
    colors: { frame: "#7b4a2a", edge: "#d9a066", ink: "#fff1e0", glow: "#5fd6c8", plate: "#2f5b5a" },
    background: "/art/environments/crystal.webp", banner: "/art/collections/artificer.webp",
  },
  forbidden: {
    key: "forbidden", name: "Forbidden Wing", theme: "Dangerous knowledge and tempting forbidden magic", emblem: "fractured-seal", border: "thorned",
    colors: { frame: "#241a2c", edge: "#b58aa0", ink: "#f0dce6", glow: "#c070ff", plate: "#3d2440" },
    background: "/art/environments/fading.webp", banner: "/art/collections/forbidden.webp",
  },
  legendary: {
    key: "legendary", name: "Legendary Collection", theme: "Extraordinary, ancient and prestigious magic", emblem: "crown", border: "radiant",
    colors: { frame: "#fbf3dc", edge: "#d8aa3e", ink: "#3a2a0a", glow: "#ffe48a", plate: "#fff9ea" },
    background: "/art/environments/royal.webp", banner: "/art/collections/legendary.webp",
  },
  personal: {
    key: "personal", name: "Personal", theme: "A hero's own technique", emblem: "hero", border: "crest",
    colors: { frame: "#3b1942", edge: "#e0bd74", ink: "#fbf4e2", glow: "#efd593", plate: "#512355" },
    background: "/art/environments/grand-hall.webp", banner: null,
  },
  starter: {
    key: "starter", name: "Starter", theme: "A hero's opening technique", emblem: "sprout", border: "plain",
    colors: { frame: "#203527", edge: "#c9a35a", ink: "#fbf4e2", glow: "#efd593", plate: "#2b4633" },
    background: "/art/environments/grand-hall.webp", banner: null,
  },
  corruption: {
    key: "corruption", name: "Corruption", theme: "Not an ability. It clogs a draw.", emblem: "crack", border: "broken",
    colors: { frame: "#141016", edge: "#6d6470", ink: "#d9d0dc", glow: "#7a3a8a", plate: "#221a25" },
    background: "/art/environments/fading.webp", banner: null,
  },
};

export function bannerFor(name: string): string | null {
  return Object.values(COLLECTIONS).find((entry) => entry.name === name)?.banner ?? null;
}

export function collectionOf(def: Pick<CardDef, "collection" | "kind"> | undefined | null): CollectionIdentity {
  if (!def) return COLLECTIONS.starter;
  if (def.kind === "corruption" || def.collection === "Corruption") return COLLECTIONS.corruption;
  switch (def.collection) {
    case "Foundations": return COLLECTIONS.foundations;
    case "Arcane Archives": return COLLECTIONS.arcane;
    case "Artificer's Collection": return COLLECTIONS.artificer;
    case "Forbidden Wing": return COLLECTIONS.forbidden;
    case "Legendary Collection": return COLLECTIONS.legendary;
    case "Personal": return COLLECTIONS.personal;
    default: return COLLECTIONS.starter;
  }
}

export const LIBRARY_COLLECTIONS: CollectionKey[] = ["foundations", "arcane", "artificer", "forbidden", "legendary"];

export type ArtKey = "strike" | "ward" | "heal" | "growth" | "radiance" | "resonance" | "knowledge" | "echo" | "fate" | "forbidden" | "relic" | "sweep" | "royal" | "corruption" | "harmony" | "conversion" | "enchant" | "reaction" | "legendary" | "hero-orin" | "hero-rowan" | "hero-mira" | "hero-tilly" | "hero-prince" | "hero-arthur" | "hero-stranger";

const HERO_ART: Record<string, ArtKey> = {
  orin: "hero-orin",
  rowan: "hero-rowan",
  mira: "hero-mira",
  tilly: "hero-tilly",
  "white-prince": "hero-prince",
  arthur: "hero-arthur",
  "old-stranger": "hero-stranger",
};

function flatten(steps: Step[]): Step[] {
  return steps.flatMap((step) => {
    if (step.op === "if-ward" || step.op === "if-fate") return [step, ...flatten(step.then), ...flatten(step.else ?? [])];
    if (step.op === "spend-harmony") return [step, ...flatten(step.then)];
    if (step.op === "choice") return [step, ...step.options.flatMap((option) => flatten(option.steps))];
    return [step];
  });
}

/** Picks an illustration from what the card's steps actually do. */
export function artFor(def: CardDef | undefined | null): ArtKey {
  if (!def) return "strike";
  if (def.kind === "corruption") return "corruption";
  if (def.kind === "equipment") return "relic";
  if (def.kind === "enchant") return "enchant";
  if (def.collection === "Legendary Collection") return "legendary";
  if (def.collection === "Forbidden Wing") return "forbidden";
  if (def.timing === "reaction") return "reaction";
  const steps = flatten(def.steps);
  if (steps.some((step) => step.op === "convert")) return "conversion";
  if (steps.some((step) => step.op === "spend-harmony" || (step.op === "gain" && step.res === "harmony"))) return "harmony";
  if (def.owner && (def.collection === "Personal" || def.collection === "Starter") && HERO_ART[def.owner]) return HERO_ART[def.owner]!;
  const ops = new Set(steps.map((step) => step.op));
  if (ops.has("echo")) return "echo";
  if (ops.has("if-fate") || steps.some((step) => step.op === "gain" && step.res === "fate")) return "fate";
  if (steps.some((step) => step.op === "damage" && (step.to === "all-enemies-here" || step.to === "all-enemies"))) return "sweep";
  const mark = steps.find((step) => step.op === "mark" || step.op === "convert" || step.op === "consume");
  if (mark) {
    const kind = mark.op === "mark" ? mark.kind : mark.op === "convert" ? mark.to : mark.kind;
    if (kind === "resonance" && def.owner !== "white-prince") return "resonance";
    if (kind === "radiance") return "radiance";
    if (kind === "growth" && !ops.has("damage")) return "growth";
    if (kind === "growth" && mark.op === "mark") return "growth";
  }
  if (def.owner === "white-prince" && (ops.has("damage") || steps.some((step) => step.op === "gain" && step.res === "momentum"))) return "royal";
  if (ops.has("draw") || ops.has("inspect")) return "knowledge";
  if (ops.has("heal") || ops.has("spend-harmony")) return "heal";
  if (ops.has("ward")) return "ward";
  if (steps.some((step) => step.op === "gain" && (step.res === "mana" || step.res === "essence"))) return "knowledge";
  return "strike";
}

export function artSrc(key: ArtKey): string {
  return `/art/cards/${key}.webp`;
}

export interface Targeting {
  enemy: boolean;
  ally: boolean;
  host: boolean;
  consumes: boolean;
}

/** Mirrors the engine's own `needsEnemy` test, so the UI asks for the same target the engine will check. */
export function targetingFor(def: CardDef | undefined | null): Targeting {
  if (!def) return { enemy: false, ally: false, host: false, consumes: false };
  const enemy = def.kind !== "enchant" && def.kind !== "equipment" && def.steps.some((step) => step.op === "damage" || step.op === "mark" || step.op === "consume" || step.op === "convert" || step.op === "echo" || (step.op === "if-ward" && step.then.some((entry) => entry.op === "damage")));
  const steps = flatten(def.steps);
  const ally = def.kind === "action" && steps.some((step) => "to" in step && step.to === "ally");
  return { enemy, ally, host: def.kind === "enchant", consumes: steps.some((step) => step.op === "consume") };
}

export function defOf(defId: string | undefined | null): CardDef | undefined {
  return defId ? CARD_BY_ID.get(defId) : undefined;
}

const KEYWORDS: { word: RegExp; key: string; label: string }[] = [
  { word: /\bGrowth\b/i, key: "growth", label: "Growth" },
  { word: /\bRadiance\b/i, key: "radiance", label: "Radiance" },
  { word: /\bResonance\b/i, key: "resonance", label: "Resonance" },
  { word: /\bWard\b/i, key: "ward", label: "Ward" },
  { word: /\bheal/i, key: "heal", label: "Heal" },
  { word: /\bMomentum\b/i, key: "momentum", label: "Momentum" },
  { word: /\bPetal\b/i, key: "petal", label: "Petal" },
  { word: /\bFate\b/i, key: "fate", label: "Fate" },
  { word: /\b(Echo|recorded)\b/i, key: "echo", label: "Echo" },
  { word: /\bHarmony\b/i, key: "harmony", label: "Harmony" },
  { word: /\bFading\b/i, key: "fading", label: "Fading" },
  { word: /\bExhaust/i, key: "exhaust", label: "Exhaust" },
  { word: /\bReaction\b/i, key: "reaction", label: "Reaction" },
  { word: /\bignoring Ward\b/i, key: "pierce", label: "Pierce" },
];

export function keywordsOf(text: string): { key: string; label: string }[] {
  return KEYWORDS.filter((entry) => entry.word.test(text)).map(({ key, label }) => ({ key, label })).slice(0, 4);
}

export const KEYWORD_HELP: Record<string, string> = {
  growth: "A botanical mark on an enemy. Some cards consume it for extra effect.",
  radiance: "A bright mark on an enemy. Tilly's familiar answers it.",
  resonance: "A crystal mark on an enemy. Rowan converts marks into it.",
  ward: "Absorbs damage before HP is lost.",
  heal: "Restores HP, up to the maximum.",
  momentum: "The White Prince's counter, built by attacking.",
  petal: "Orin's counter. A Petal can heal an ally who consumes a mark.",
  fate: "The Old Stranger's counter, gained by reading the forecast.",
  echo: "Arthur reproduces a recorded category.",
  harmony: "A shared party counter, earned when marks are used together.",
  fading: "The castle's decline. At 10 the adventure is lost.",
  exhaust: "Set aside until the room is cleared.",
  reaction: "Played when an enemy is about to act, not during your turn.",
  pierce: "This damage ignores Ward.",
};

const COLLECTION_SUFFIX = / (FND|ARC|ARTI|FOR|LEG)$/;

/** Shared catalog names carry a collection code; the card frame already shows the collection. */
export function cardName(name: string): string {
  return name.replace(COLLECTION_SUFFIX, "");
}
