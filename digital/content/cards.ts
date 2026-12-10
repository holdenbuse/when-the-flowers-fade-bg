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
  const plans: Record<number, { name: string; ap: number; mana: number; text: string; steps: Step[] }> = {
    1: { name: "First Cut", ap: 1, mana: 0, text: "Deal 3 damage.", steps: [{ op: "damage", n: 3, to: "enemy" }] },
    2: { name: "Steady Mend", ap: 0, mana: 1, text: "Heal 3 and gain 1 Ward.", steps: [{ op: "heal", n: 3, to: "self" }, { op: "ward", n: 1, to: "self" }] },
    3: { name: "Quiet Mend", ap: 0, mana: 1, text: "Heal 3.", steps: [{ op: "heal", n: 3, to: "self" }] },
    4: { name: "Mark the Path", ap: 1, mana: 0, text: "Apply 1 Growth and deal 1 damage.", steps: [{ op: "mark", kind: "growth", n: 1 }, { op: "damage", n: 1, to: "enemy" }] },
    5: { name: "Second Wind", ap: 0, mana: 1, text: "Draw 1.", steps: [{ op: "draw", n: 1 }] },
    6: { name: "Brace", ap: 1, mana: 0, text: "Gain 3 Ward.", steps: [{ op: "ward", n: 3, to: "self" }] },
    7: { name: "Pierce", ap: 1, mana: 1, text: "Deal 3 damage, ignoring Ward.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }] },
    8: { name: "Closing", ap: 2, mana: 0, text: "Deal 5 damage.", steps: [{ op: "damage", n: 5, to: "enemy" }] },
  };
  const plan = plans[n]!;
  return {
    id, name: `${HERO_NAME[hero].split(" ")[0]} ${plan.name}`, owner: hero, collection: "Starter", kind: "action",
    minComplexity: 1, ap: plan.ap, mana: plan.mana, essence: 0, price: 0, timing: "action",
    opening: n <= 4, provenance: "candidate", text: plan.text, steps: plan.steps,
  };
}

function personal(hero: HeroId, n: number): CardDef {
  const id = hero === "mira" && n === 20 ? "MIR-23" : idOf(hero, n);
  const known = specified.get(id);
  if (known) return { ...known, price: known.price || 3 };
  const slot = n - 8;
  const mark = hero === "rowan" ? "resonance" : hero === "tilly" ? "radiance" : "growth";
  const bodies: { name: string; ap: number; mana: number; essence: number; price: number; text: string; steps: Step[]; exhaust?: boolean }[] = [
    { name: "Deep Cut", ap: 1, mana: 0, essence: 0, price: 2, text: "Deal 4 damage.", steps: [{ op: "damage", n: 4, to: "enemy" }] },
    { name: "Layered Mark", ap: 1, mana: 0, essence: 0, price: 2, text: `Apply 2 ${mark}.`, steps: [{ op: "mark", kind: mark, n: 2 }] },
    { name: "Harvest Cut", ap: 1, mana: 0, essence: 0, price: 3, text: `Consume up to 2 ${mark} for +2 damage each, after 1 damage.`, steps: [{ op: "damage", n: 1, to: "enemy" }, { op: "consume", kind: mark, upTo: 2, bonusDamage: 2 }] },
    { name: "Cover", ap: 1, mana: 0, essence: 0, price: 2, text: "Grant an ally 3 Ward.", steps: [{ op: "ward", n: 3, to: "ally" }] },
    { name: "Mend", ap: 0, mana: 1, essence: 0, price: 2, text: "Heal an ally 4.", steps: [{ op: "heal", n: 4, to: "ally" }] },
    { name: "Study", ap: 0, mana: 1, essence: 0, price: 3, text: "Draw 2.", steps: [{ op: "draw", n: 2 }] },
    { name: "Reserve", ap: 0, mana: 0, essence: 1, price: 3, text: "Gain 2 Essence.", steps: [{ op: "gain", res: "essence", n: 2 }] },
    { name: "Needle", ap: 1, mana: 1, essence: 0, price: 3, text: "Deal 4 damage, ignoring Ward.", steps: [{ op: "damage", n: 4, to: "enemy", pierce: true }] },
    { name: "Room Sweep", ap: 2, mana: 0, essence: 0, price: 4, text: "Deal 2 damage to every enemy in the room.", steps: [{ op: "damage", n: 2, to: "all-enemies-here" }] },
    { name: "Shift", ap: 1, mana: 0, essence: 0, price: 3, text: "Convert up to 2 Growth into Resonance.", steps: [{ op: "convert", from: "growth", to: "resonance", upTo: 2 }] },
    { name: "Spent Bloom", ap: 1, mana: 0, essence: 0, price: 3, text: "Deal 3 damage. Exhaust this until the room is cleared.", steps: [{ op: "damage", n: 3, to: "enemy" }, { op: "exhaust" }], exhaust: true },
    { name: "Signature", ap: 1, mana: 1, essence: 0, price: 4, text: "Deal 3 damage and gain 2 Ward.", steps: [{ op: "damage", n: 3, to: "enemy" }, { op: "ward", n: 2, to: "self" }] },
  ];
  const body = bodies[slot - 1]!;
  return {
    id, name: `${HERO_NAME[hero].split(" ")[0]} ${body.name}`, owner: hero, collection: "Personal", kind: "action",
    minComplexity: slot <= 4 ? 1 : slot <= 8 ? 2 : 3, ap: body.ap, mana: body.mana, essence: body.essence,
    price: body.price, timing: "action", provenance: "candidate", text: body.text, steps: body.steps, exhaust: body.exhaust,
  };
}

function evolution(hero: HeroId, n: number): CardDef {
  const base = templateStarter(hero, n);
  const id = `${HERO_PREFIX[hero]}-V0${n}`;
  const steps = base.steps.map((step) => (step.op === "damage" ? { ...step, n: step.n + 2 } : step));
  return {
    id, name: `${base.name} Evolved`, owner: hero, collection: "Personal", kind: "evolution", minComplexity: n <= 2 ? 1 : 2,
    ap: base.ap, mana: base.mana, essence: base.essence, price: 3, timing: "action", provenance: "candidate",
    replaces: base.id, text: `Replaces ${base.name}. ${base.text.replace(/Deal (\d+)/, (_, value) => `Deal ${Number(value) + 2}`)}`,
    steps: steps.length ? steps : [{ op: "damage", n: 4, to: "enemy" }],
  };
}

const SHARED_COUNTS = [
  { prefix: "FND", count: 30, collection: "Foundations" as const, complexity: 1 },
  { prefix: "ARC", count: 25, collection: "Arcane Archives" as const, complexity: 2 },
  { prefix: "ARTI", count: 25, collection: "Artificer's Collection" as const, complexity: 3 },
  { prefix: "FOR", count: 25, collection: "Forbidden Wing" as const, complexity: 4 },
  { prefix: "LEG", count: 20, collection: "Legendary Collection" as const, complexity: 5 },
];

const SHARED_NAMES = [
  "Glass Vial", "Petal Ward", "Spare Hour", "Arcane Scrap", "Sunken Locket", "Briar Needle", "Chapel Light",
  "Quiet Page", "Crown Shard", "Ash Coin", "Root Bond", "Prism Cut", "Mourning Bell", "Banner Thread",
  "Colorless Cup", "Thorn Step", "Lens", "Echo Dish", "Squire's Oath", "Empty Frame", "Heartwood", "Well Water",
  "Loft Key", "Solar Dust", "Knight's Rest", "Willow Cup", "Watcher", "Unwritten Line", "Bishop's Salt", "Canopy",
];

function shared(prefix: string, n: number, collection: CardDef["collection"], complexity: number): CardDef {
  const id = `${prefix}-${String(n).padStart(2, "0")}`;
  const known = specified.get(id);
  if (known) return known;
  const pattern = (n - 1) % 10;
  const name = `${SHARED_NAMES[(n - 1) % SHARED_NAMES.length]} ${prefix}`;
  const price = complexity + ((n % 3) === 0 ? 2 : 1);
  const common = { id, name, owner: null as HeroId | null, collection, minComplexity: complexity, price, timing: "action" as const, provenance: "candidate" as const, essence: 0 };
  if (prefix === "ARTI" && n <= 8) {
    return { ...common, kind: "equipment", ap: 1, mana: 0, text: "Equip. Once each round, deal 2 damage or gain 2 Ward.", steps: [{ op: "damage", n: 2, to: "enemy" }] };
  }
  if (prefix === "ARTI" && n <= 14) {
    return { ...common, kind: "enchant", ap: 1, mana: 0, text: "Attach to one of your action cards. It deals 1 extra damage. One enchantment per card.", steps: [{ op: "damage", n: 1, to: "enemy" }] };
  }
  if (prefix === "FOR" && n >= 16 && n <= 20) {
    return { ...common, kind: "action", ap: 0, mana: 0, essence: 0, text: "Advance Fading by 1 to gain 3 Essence.", steps: [{ op: "fading", n: 1 }, { op: "gain", res: "essence", n: 3 }] };
  }
  const patterns: { ap: number; mana: number; text: string; steps: Step[] }[] = [
    { ap: 1, mana: 0, text: `Deal ${2 + complexity} damage.`, steps: [{ op: "damage", n: 2 + complexity, to: "enemy" }] },
    { ap: 1, mana: 0, text: "Gain 2 Ward.", steps: [{ op: "ward", n: 2, to: "self" }] },
    { ap: 0, mana: 1, text: "Heal 3.", steps: [{ op: "heal", n: 3, to: "self" }] },
    { ap: 1, mana: 0, text: "Apply 1 Growth.", steps: [{ op: "mark", kind: "growth", n: 1 }] },
    { ap: 1, mana: 0, text: "Apply 1 Radiance.", steps: [{ op: "mark", kind: "radiance", n: 1 }] },
    { ap: 1, mana: 0, text: "Apply 1 Resonance.", steps: [{ op: "mark", kind: "resonance", n: 1 }] },
    { ap: 0, mana: 1, text: "Draw 1.", steps: [{ op: "draw", n: 1 }] },
    { ap: 1, mana: 0, text: "Deal 2 damage, ignoring Ward.", steps: [{ op: "damage", n: 2, to: "enemy", pierce: true }] },
    { ap: 1, mana: 1, text: "Deal 2 damage and gain 1 Ward.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "ward", n: 1, to: "self" }] },
    { ap: 2, mana: 0, text: "Deal 3 damage to every enemy in the room.", steps: [{ op: "damage", n: 3, to: "all-enemies-here" }] },
  ];
  const body = patterns[pattern]!;
  return { ...common, kind: "action", ap: body.ap, mana: body.mana, text: body.text, steps: body.steps };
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
  for (const group of SHARED_COUNTS) {
    for (let n = 1; n <= group.count; n += 1) cards.push(shared(group.prefix, n, group.collection, group.complexity));
  }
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
