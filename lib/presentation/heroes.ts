import type { HeroId } from "@/digital/engine/types";

export interface HeroIdentity {
  id: HeroId;
  name: string;
  title: string;
  epithet: string;
  /** Primary, secondary, glow. Used for sprite rims, card crests and effect tint. */
  colors: [string, string, string];
  motif: string;
  /** Plain description of what the current engine does. Not a new rule. */
  passive: { name: string; text: string };
  identity: string;
  strengths: string[];
  /** How much bookkeeping the hero asks of a player, independent of adventure complexity. */
  handling: 1 | 2 | 3;
  counters: ("petal" | "momentum" | "fate")[];
  voice: "gentle" | "precise" | "reassuring" | "playful" | "regal" | "mysterious" | "ancient";
  effect: "bloom" | "crystal" | "lantern" | "rainbow" | "radiant" | "echo" | "fate";
}

export const HEROES: Record<HeroId, HeroIdentity> = {
  orin: {
    id: "orin",
    name: "Orin",
    title: "Keeper of Living Flowers",
    epithet: "Every seed remembers the sun.",
    colors: ["#6f9a5a", "#f1ead2", "#b9e79a"],
    motif: "Green, ivory and blossoming petals",
    passive: { name: "Petalkeeper", text: "Once each round, when Orin applies Growth, Orin gains 1 Petal. A Petal can heal an ally 1 when they consume a mark." },
    identity: "Plants Growth on enemies so allies can harvest it for extra damage.",
    strengths: ["Growth marks", "Party sustain with Petals", "Sets up combos"],
    handling: 2,
    counters: ["petal"],
    voice: "gentle",
    effect: "bloom",
  },
  rowan: {
    id: "rowan",
    name: "Rowan",
    title: "Crystal-Marked Wanderer",
    epithet: "Strike the note, and the castle sings back.",
    colors: ["#2f9c8a", "#0f3b3f", "#7ff2dd"],
    motif: "Emerald crystal and resonating geometry",
    passive: { name: "Resonant Core", text: "Once each round, when Rowan converts marks into Resonance, Rowan gains 1 Mana." },
    identity: "Converts other heroes' marks into Resonance and turns it into Mana.",
    strengths: ["Mark conversion", "Mana engine", "Steady damage"],
    handling: 2,
    counters: [],
    voice: "precise",
    effect: "crystal",
  },
  mira: {
    id: "mira",
    name: "Mira",
    title: "Lantern of the Party",
    epithet: "Stay close. I have you.",
    colors: ["#a68ad6", "#efe6fb", "#d9c6ff"],
    motif: "Lavender light and gentle wards",
    passive: { name: "Gentle Lantern", text: "Once each round, when Mira grants Ward to an ally, that ally also heals 1." },
    identity: "Shields allies with Ward and keeps the party standing.",
    strengths: ["Ward for allies", "Healing", "Reactions to enemy attacks"],
    handling: 1,
    counters: [],
    voice: "reassuring",
    effect: "lantern",
  },
  tilly: {
    id: "tilly",
    name: "Tilly",
    title: "Bright Spark & Familiar",
    epithet: "Ready? Pip says we're ready!",
    colors: ["#f27fb5", "#ffd86b", "#9ee8ff"],
    motif: "Rainbow sparks and a fluffy familiar",
    passive: { name: "Pip the Familiar", text: "Once each round, when Tilly applies Radiance, her familiar grants 1 Ward to the targeted ally, or to Tilly." },
    identity: "Spreads Radiance, builds party Harmony, and her familiar guards a friend.",
    strengths: ["Radiance marks", "Harmony for the party", "Small Ward from Pip"],
    handling: 1,
    counters: [],
    voice: "playful",
    effect: "rainbow",
  },
  "white-prince": {
    id: "white-prince",
    name: "White Prince",
    title: "Pale Heir of the Castle",
    epithet: "Stand behind the crown.",
    colors: ["#f5ecd6", "#c9a35a", "#fff6cf"],
    motif: "White, gold and radiant steel",
    passive: { name: "Royal Momentum", text: "Once each round, when the White Prince deals damage with a card, he gains 1 Momentum." },
    identity: "Builds Momentum through attacks and cashes it in for Ward and finishing blows.",
    strengths: ["High damage", "Consumes Resonance", "Momentum into Ward"],
    handling: 2,
    counters: ["momentum"],
    voice: "regal",
    effect: "radiant",
  },
  arthur: {
    id: "arthur",
    name: "Arthur",
    title: "Keeper of the Hall's Memory",
    epithet: "I have seen this before. Let me show you.",
    colors: ["#b08043", "#3a2a1a", "#f2c879"],
    motif: "Ancient runes, sepia and echoes",
    passive: { name: "Recorder", text: "Once each round, Arthur records the category of an ally's card (Damage, Ward, Heal or Mark). Echo the Minute reproduces it in a small way. In solo play Arthur records his own cards." },
    identity: "Remembers what allies just did and echoes it back.",
    strengths: ["Flexible echoes", "Copies the party's plan", "Rewards teamwork"],
    handling: 3,
    counters: [],
    voice: "mysterious",
    effect: "echo",
  },
  "old-stranger": {
    id: "old-stranger",
    name: "Old Stranger",
    title: "Walker of Many Paths",
    epithet: "I have walked this hall before. Many times.",
    colors: ["#8a6bb1", "#c4a76a", "#e2c6ff"],
    motif: "Muted gold, violet and weathered starlight",
    passive: { name: "Foresight", text: "Once each round, during the action phase, the Old Stranger may read the committed enemy forecast and gain 1 Fate. Fate powers his Unwritten cards." },
    identity: "Reads what the enemies will do next and spends Fate to change the outcome.",
    strengths: ["Sees the forecast", "Fate-powered damage", "Redirects intentions"],
    handling: 3,
    counters: ["fate"],
    voice: "ancient",
    effect: "fate",
  },
};

export function heroIdentity(id: string | null | undefined): HeroIdentity | null {
  return id && id in HEROES ? HEROES[id as HeroId] : null;
}

export function spriteFor(heroId: string): string {
  return `/art/sprites/${heroId}.webp`;
}

export function portraitFor(heroId: string): string {
  return `/art/characters/${heroId}.webp`;
}
