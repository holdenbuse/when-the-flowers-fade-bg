import { personalFill, starterFill } from "@/digital/content/hero-decks";
import { LIBRARY_CARDS } from "@/digital/content/library-cards";
import type { CardDef, HeroId, Step } from "@/digital/engine/types";

export const HERO_ORDER: HeroId[] = ["orin", "rowan", "mira", "tilly", "white-prince", "arthur", "old-stranger"];

export const HERO_PREFIX: Record<HeroId, string> = {
  orin: "ORI",
  rowan: "ROW",
  mira: "MIR",
  tilly: "TIL",
  "white-prince": "WPR",
  arthur: "ART",
  "old-stranger": "OLD",
};

export const HERO_NAME: Record<HeroId, string> = {
  orin: "Orin",
  rowan: "Rowan",
  mira: "Mira",
  tilly: "Tilly",
  "white-prince": "White Prince",
  arthur: "Arthur",
  "old-stranger": "Old Stranger",
};

function card(entry: CardDef): CardDef {
  return entry;
}

function idOf(hero: HeroId, n: number): string {
  return `${HERO_PREFIX[hero]}-${String(n).padStart(2, "0")}`;
}

const specified = new Map<string, CardDef>();

function specify(entry: CardDef): void {
  specified.set(entry.id, { ...entry, provenance: "specified" });
}

specify(card({
  id: "ORI-01", name: "Wild Growth", owner: "orin", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Deal 2 damage. Apply 2 Growth.",
  steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "mark", kind: "growth", n: 2 }],
}));
specify(card({
  id: "ORI-03", name: "Petalcraft", owner: "orin", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Deal 2 damage. You may consume up to 2 Growth, including zero, for +2 damage each.",
  steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "consume", kind: "growth", upTo: 2, bonusDamage: 2 }],
}));
specify(card({
  id: "ROW-02", name: "Crystal Resonance", owner: "rowan", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Convert up to 2 Growth into Resonance, removing only the units that convert. Deal 3 damage.",
  steps: [{ op: "convert", from: "growth", to: "resonance", upTo: 2 }, { op: "damage", n: 3, to: "enemy" }],
}));
specify(card({
  id: "MIR-01", name: "Lantern Ray", owner: "mira", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Grant an ally 2 Ward. In solo play, you qualify.",
  steps: [{ op: "ward", n: 2, to: "ally" }],
}));
specify(card({
  id: "MIR-02", name: "Aegis Thread", owner: "mira", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Grant an ally 3 Ward. In solo play, you qualify.",
  steps: [{ op: "ward", n: 3, to: "ally" }],
}));
specify(card({
  id: "MIR-05", name: "Ward Lantern", owner: "mira", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", provenance: "specified",
  text: "If the ally already has Ward, heal 2. Then grant 2 Ward. The Ward check happens before the grant.",
  steps: [{ op: "if-ward", who: "ally", then: [{ op: "heal", n: 2, to: "ally" }] }, { op: "ward", n: 2, to: "ally" }],
}));
specify(card({
  id: "TIL-01", name: "Radiant Harmony", owner: "tilly", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Apply 1 Radiance. Gain 1 Harmony from the card.",
  steps: [{ op: "mark", kind: "radiance", n: 1 }, { op: "harmony", n: 1 }],
}));
specify(card({
  id: "TIL-03", name: "Bright Fallback", owner: "tilly", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Consume 1 Radiance to deal 4 damage. If the enemy has no Radiance, deal 2 instead.",
  steps: [{ op: "consume", kind: "radiance", upTo: 1, bonusDamage: 4, fallbackDamage: 2 }],
}));
specify(card({
  id: "WPR-01", name: "Crowned Strike", owner: "white-prince", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Deal 3 damage. You may consume up to 2 Resonance for +2 damage each.",
  steps: [{ op: "damage", n: 3, to: "enemy" }, { op: "consume", kind: "resonance", upTo: 2, bonusDamage: 2 }],
}));
specify(card({
  id: "WPR-02", name: "Opening Feint", owner: "white-prince", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Deal 2 damage. Gain 1 Momentum.",
  steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "gain", res: "momentum", n: 1 }],
}));
specify(card({
  id: "WPR-03", name: "Riven Guard", owner: "white-prince", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "If you have Ward before this resolves, deal 5 damage. Otherwise deal 2.",
  steps: [{ op: "if-ward", who: "self", then: [{ op: "damage", n: 5, to: "enemy" }], else: [{ op: "damage", n: 2, to: "enemy" }] }],
}));
specify(card({
  id: "WPR-04", name: "White Cut", owner: "white-prince", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", provenance: "specified",
  text: "Deal 4 damage.",
  steps: [{ op: "damage", n: 4, to: "enemy" }],
}));
specify(card({
  id: "WPR-05", name: "Royal Advance", owner: "white-prince", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 0, mana: 1, essence: 0, price: 0, timing: "action", provenance: "specified",
  text: "Gain 1 Ward for each Momentum you have, up to 3. Momentum is not spent.",
  steps: [{ op: "ward", n: 0, to: "self" }],
}));
specify(card({
  id: "ART-02", name: "Echo the Minute", owner: "arthur", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Reproduce the recorded category in a small way: 3 damage, 3 Ward, 3 healing, or 1 Growth. If nothing is recorded, deal 2. This does not copy a whole card.",
  steps: [{ op: "echo" }],
}));
specify(card({
  id: "OLD-04", name: "Unwritten Mercy", owner: "old-stranger", collection: "Starter", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 0, timing: "action", opening: true, provenance: "specified",
  text: "Spend 1 Fate to deal 4 damage. If you have no Fate, gain 1 Mana instead.",
  steps: [{ op: "if-fate", then: [{ op: "damage", n: 4, to: "enemy" }], else: [{ op: "gain", res: "mana", n: 1 }] }],
}));
specify(card({
  id: "OLD-17", name: "Turn Aside", owner: "old-stranger", collection: "Personal", kind: "action", minComplexity: 1,
  ap: 1, mana: 0, essence: 0, price: 3, timing: "action", provenance: "specified",
  text: "Redirect one pending enemy intention onto a consenting ally in the room. It does nothing else.",
  steps: [{ op: "inspect" }],
}));
specify(card({
  id: "MIR-23", name: "Shared Bell", owner: "mira", collection: "Personal", kind: "action", minComplexity: 2,
  ap: 1, mana: 0, essence: 0, price: 3, timing: "action", provenance: "specified",
  text: "Spend 1 party Harmony, not a personal counter, to heal an ally 3.",
  steps: [{ op: "spend-harmony", n: 1, then: [{ op: "heal", n: 3, to: "ally" }] }],
}));
specify(card({
  id: "FOR-13", name: "Ash Bargain", owner: null, collection: "Forbidden Wing", kind: "action", minComplexity: 4,
  ap: 1, mana: 0, essence: 0, price: 4, timing: "action", provenance: "specified",
  text: "Consume 1 mark to reduce Fading by 1. If the enemy has no mark, deal 3 damage and Fading does not change.",
  steps: [{ op: "consume", kind: "growth", upTo: 1, fallbackDamage: 3 }, { op: "fading", n: -1 }],
}));
specify(card({
  id: "FOR-14", name: "Pale Tithe", owner: null, collection: "Forbidden Wing", kind: "action", minComplexity: 4,
  ap: 0, mana: 1, essence: 0, price: 4, timing: "action", provenance: "specified",
  text: "Consume 1 mark to reduce Fading by 1 and draw 1. If the enemy has no mark, gain 1 Ward instead.",
  steps: [{ op: "consume", kind: "growth", upTo: 1, fallbackDamage: 0 }, { op: "fading", n: -1 }, { op: "draw", n: 1 }],
}));
specify(card({
  id: "FOR-15", name: "Last Petal", owner: null, collection: "Forbidden Wing", kind: "action", minComplexity: 4,
  ap: 1, mana: 0, essence: 0, price: 5, timing: "action", provenance: "specified",
  text: "Consume 1 mark to reduce Fading by 1 and heal 2. If the enemy has no mark, deal 2 damage instead.",
  steps: [{ op: "consume", kind: "growth", upTo: 1, fallbackDamage: 2 }, { op: "fading", n: -1 }, { op: "heal", n: 2, to: "self" }],
}));

function templateStarter(hero: HeroId, n: number): CardDef {
  const id = idOf(hero, n);
  const known = specified.get(id);
  if (known) return known;
  return starterFill(hero, n, id);
}

function personal(hero: HeroId, n: number): CardDef {
  const id = hero === "mira" && n === 20 ? "MIR-23" : idOf(hero, n);
  const known = specified.get(id);
  if (known) return { ...known, price: known.price || 3 };
  return personalFill(hero, n, id);
}

function evolution(hero: HeroId, n: number): CardDef {
  const base = templateStarter(hero, n);
  const id = `${HERO_PREFIX[hero]}-V0${n}`;
  const evolved = evolveSteps(base.steps);
  return {
    id, name: `${base.name} Evolved`, owner: hero, collection: "Personal", kind: "evolution", minComplexity: n <= 2 ? 1 : 2,
    ap: base.ap, mana: base.mana, essence: base.essence, price: 3, timing: "action", provenance: "candidate",
    replaces: base.id, text: `Replaces ${base.name}. ${base.text} ${evolved.note}`,
    steps: evolved.steps,
  };
}

function evolveSteps(steps: Step[]): { steps: Step[]; note: string } {
  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index]!;
    if (step.op === "damage") {
      const copy = steps.slice();
      copy[index] = { ...step, n: step.n + 2 };
      return { steps: copy, note: `Its damage is ${step.n + 2} instead of ${step.n}.` };
    }
    if ((step.op === "ward" || step.op === "heal" || step.op === "mark" || step.op === "draw") && step.n > 0) {
      const copy = steps.slice();
      copy[index] = { ...step, n: step.n + 1 };
      const label = step.op === "ward" ? "Ward" : step.op === "heal" ? "healing" : step.op === "mark" ? step.kind : "draw";
      return { steps: copy, note: `Its ${label} is ${step.n + 1} instead of ${step.n}.` };
    }
  }
  return { steps: [...steps, { op: "ward", n: 1, to: "self" }], note: "It also grants 1 Ward." };
}

function sharedCards(): CardDef[] {
  const cards = LIBRARY_CARDS.map((entry) => specified.get(entry.id) ?? entry);
  for (const entry of specified.values()) {
    if (entry.owner) continue;
    if (entry.kind === "corruption") continue;
    if (!cards.some((card) => card.id === entry.id)) cards.push(entry);
  }
  return cards;
}

function corruption(n: number): CardDef {
  const pains: { name: string; text: string; steps: Step[] }[] = [
    { name: "Wilting", text: "On draw, lose 1 HP.", steps: [{ op: "damage", n: 1, to: "self" }] },
    { name: "Numb", text: "On draw, start next round with 1 fewer Mana.", steps: [{ op: "status", id: "tax", n: 2, to: "self" }] },
    { name: "Snag", text: "On draw, discard another card if you have one.", steps: [{ op: "discard", n: 1 }] },
    { name: "Weight", text: "On draw, lose 1 AP this round.", steps: [{ op: "lose", res: "ap", n: 1, to: "self" }] },
    { name: "Blur", text: "On draw, draw 1 fewer card next round.", steps: [{ op: "status", id: "silence", n: 3, to: "self" }] },
    { name: "Thirst", text: "On draw, lose up to 1 Essence.", steps: [{ op: "lose", res: "essence", n: 1, to: "self" }] },
    { name: "Crack", text: "On draw, lose up to 2 Ward.", steps: [{ op: "lose", res: "ward", n: 2, to: "self" }] },
    { name: "Hush", text: "On draw, your innate ability is silenced next action phase.", steps: [{ op: "status", id: "silence", n: 2, to: "self" }] },
    { name: "Tangle", text: "On draw, lose 1 HP and 1 Ward if you have them.", steps: [{ op: "damage", n: 1, to: "self" }, { op: "lose", res: "ward", n: 1, to: "self" }] },
    { name: "Debt", text: "On draw, your next card costs 1 extra Mana.", steps: [{ op: "status", id: "tax", to: "self" }] },
    { name: "Fade", text: "On draw, advance Fading by 1.", steps: [{ op: "fading", n: 1 }] },
    { name: "Hollow", text: "On draw, heal nothing and lose 2 HP.", steps: [{ op: "damage", n: 2, to: "self" }] },
  ];
  const pain = pains[n - 1]!;
  return {
    id: `COR-${String(n).padStart(2, "0")}`, name: pain.name, owner: null, collection: "Corruption", kind: "corruption",
    minComplexity: 4, ap: 0, mana: 0, essence: 0, price: 0, timing: "action", provenance: "candidate",
    text: `${pain.text} This is not an ability. It clogs a draw, then waits in the discard. It cannot be retired. Cleansing returns it to the reserve.`,
    steps: pain.steps,
  };
}

function reaction(): CardDef {
  return {
    id: "MIR-09", name: "Catch the Blow", owner: "mira", collection: "Personal", kind: "action", minComplexity: 2,
    ap: 0, mana: 1, essence: 0, price: 3, timing: "reaction", provenance: "specified",
    text: "Reaction. Before damage, grant the attacked character 2 Ward.",
    steps: [{ op: "ward", n: 2, to: "ally" }],
  };
}

export function buildCatalog(): CardDef[] {
  const cards: CardDef[] = [];
  for (const hero of HERO_ORDER) {
    for (let n = 1; n <= 8; n += 1) cards.push(templateStarter(hero, n));
    for (let n = 9; n <= 20; n += 1) {
      if (hero === "mira" && n === 9) cards.push(reaction());
      else cards.push(personal(hero, n));
    }
    for (let n = 1; n <= 4; n += 1) cards.push(evolution(hero, n));
  }
  cards.push(...sharedCards());
  for (let n = 1; n <= 12; n += 1) cards.push(corruption(n));
  return cards;
}

export const CARDS = buildCatalog();
export const CARD_BY_ID = new Map(CARDS.map((entry) => [entry.id, entry]));

export function cardsForHero(hero: HeroId): CardDef[] {
  return CARDS.filter((entry) => entry.owner === hero);
}

export function openingIds(hero: HeroId): string[] {
  const prefix = HERO_PREFIX[hero];
  return [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${prefix}-${String(n).padStart(2, "0")}`);
}
