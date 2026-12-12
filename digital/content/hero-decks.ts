import type { CardDef, HeroId, Step } from "@/digital/engine/types";

const SHORT: Record<HeroId, string> = {
  orin: "Orin",
  rowan: "Rowan",
  mira: "Mira",
  tilly: "Tilly",
  "white-prince": "White",
  arthur: "Arthur",
  "old-stranger": "Old",
};

type Body = { name: string; ap: number; mana: number; essence?: number; text: string; steps: Step[]; exhaust?: boolean; minComplexity?: number; price?: number };

const STARTERS: Record<HeroId, Partial<Record<number, Body>>> = {
  orin: {
    2: { name: "Seed the Wound", ap: 1, mana: 0, text: "Deal 1 damage and apply 1 Growth.", steps: [{ op: "damage", n: 1, to: "enemy" }, { op: "mark", kind: "growth", n: 1 }] },
    4: { name: "Garden Wall", ap: 1, mana: 0, text: "Gain 2 Ward.", steps: [{ op: "ward", n: 2, to: "self" }] },
    5: { name: "Fresh Cutting", ap: 0, mana: 1, text: "Draw 1.", steps: [{ op: "draw", n: 1 }] },
    6: { name: "Living Balm", ap: 0, mana: 1, text: "Heal 3.", steps: [{ op: "heal", n: 3, to: "self" }] },
    7: { name: "Thorn Lance", ap: 1, mana: 1, text: "Deal 3 damage, ignoring Ward.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }] },
    8: { name: "Blooming Finish", ap: 2, mana: 0, text: "Deal 3 damage and apply 1 Growth.", steps: [{ op: "damage", n: 3, to: "enemy" }, { op: "mark", kind: "growth", n: 1 }] },
  },
  rowan: {
    1: { name: "First Note", ap: 1, mana: 0, text: "Deal 2 damage and apply 1 Resonance.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "mark", kind: "resonance", n: 1 }] },
    3: { name: "Quiet Interval", ap: 0, mana: 1, text: "Heal 2 and gain 1 Mana.", steps: [{ op: "heal", n: 2, to: "self" }, { op: "gain", res: "mana", n: 1 }] },
    4: { name: "Mark the Chord", ap: 1, mana: 0, text: "Apply 1 Growth and 1 Resonance.", steps: [{ op: "mark", kind: "growth", n: 1 }, { op: "mark", kind: "resonance", n: 1 }] },
    5: { name: "Page Turn", ap: 0, mana: 1, text: "Draw 1.", steps: [{ op: "draw", n: 1 }] },
    6: { name: "Crystal Brace", ap: 1, mana: 0, text: "Gain 3 Ward.", steps: [{ op: "ward", n: 3, to: "self" }] },
    7: { name: "Clear Tone", ap: 1, mana: 1, text: "Deal 3 damage, ignoring Ward.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }] },
    8: { name: "Closing Chord", ap: 2, mana: 0, text: "Convert up to 1 Growth into Resonance, then deal 3 damage.", steps: [{ op: "convert", from: "growth", to: "resonance", upTo: 1 }, { op: "damage", n: 3, to: "enemy" }] },
  },
  mira: {
    3: { name: "Soft Glow", ap: 0, mana: 1, text: "Heal 3.", steps: [{ op: "heal", n: 3, to: "self" }] },
    4: { name: "Lantern Jab", ap: 1, mana: 0, text: "Deal 2 damage.", steps: [{ op: "damage", n: 2, to: "enemy" }] },
    6: { name: "Held Light", ap: 1, mana: 0, text: "Gain 2 Ward.", steps: [{ op: "ward", n: 2, to: "self" }] },
    7: { name: "Needle of Light", ap: 1, mana: 1, text: "Deal 2 damage, ignoring Ward.", steps: [{ op: "damage", n: 2, to: "enemy", pierce: true }] },
    8: { name: "Gather Close", ap: 1, mana: 1, text: "Heal an ally 2 and grant them 2 Ward.", steps: [{ op: "heal", n: 2, to: "ally" }, { op: "ward", n: 2, to: "ally" }] },
  },
  tilly: {
    2: { name: "Pip's Nudge", ap: 1, mana: 0, text: "Deal 2 damage and gain 1 Ward.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "ward", n: 1, to: "self" }] },
    4: { name: "Spark Mark", ap: 1, mana: 0, text: "Apply 1 Radiance and deal 1 damage.", steps: [{ op: "mark", kind: "radiance", n: 1 }, { op: "damage", n: 1, to: "enemy" }] },
    5: { name: "Giggle Draw", ap: 0, mana: 1, text: "Draw 1.", steps: [{ op: "draw", n: 1 }] },
    6: { name: "Familiar Hug", ap: 0, mana: 1, text: "Heal 2 and gain 1 Ward.", steps: [{ op: "heal", n: 2, to: "self" }, { op: "ward", n: 1, to: "self" }] },
    7: { name: "Bright Pin", ap: 1, mana: 1, text: "Deal 3 damage, ignoring Ward.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }] },
    8: { name: "Party Trick", ap: 1, mana: 0, text: "Gain 1 party Harmony and deal 2 damage.", steps: [{ op: "harmony", n: 1 }, { op: "damage", n: 2, to: "enemy" }] },
  },
  "white-prince": {
    6: { name: "Royal Brace", ap: 1, mana: 0, text: "Gain 3 Ward.", steps: [{ op: "ward", n: 3, to: "self" }] },
    7: { name: "Crown Pierce", ap: 1, mana: 1, text: "Deal 3 damage, ignoring Ward.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }] },
    8: { name: "Measured Finish", ap: 2, mana: 0, text: "Deal 4 damage and gain 1 Momentum.", steps: [{ op: "damage", n: 4, to: "enemy" }, { op: "gain", res: "momentum", n: 1 }] },
  },
  arthur: {
    1: { name: "Noted Blow", ap: 1, mana: 0, text: "Deal 3 damage.", steps: [{ op: "damage", n: 3, to: "enemy" }] },
    3: { name: "Kept Warmth", ap: 0, mana: 1, text: "Heal 3.", steps: [{ op: "heal", n: 3, to: "self" }] },
    4: { name: "Margin Mark", ap: 1, mana: 0, text: "Apply 1 Growth and deal 1 damage.", steps: [{ op: "mark", kind: "growth", n: 1 }, { op: "damage", n: 1, to: "enemy" }] },
    5: { name: "Recall a Page", ap: 0, mana: 1, text: "Draw 1.", steps: [{ op: "draw", n: 1 }] },
    6: { name: "Shield the Line", ap: 1, mana: 0, text: "Gain 3 Ward.", steps: [{ op: "ward", n: 3, to: "self" }] },
    7: { name: "Remembered Pierce", ap: 1, mana: 1, text: "Deal 3 damage, ignoring Ward.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }] },
    8: { name: "Second Memory", ap: 1, mana: 1, text: "Reproduce the recorded category. With nothing recorded, deal 2.", steps: [{ op: "echo" }] },
  },
  "old-stranger": {
    1: { name: "Long Sight", ap: 1, mana: 0, text: "Deal 2 damage. Gain 1 Fate if you have none.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "if-fate", then: [{ op: "damage", n: 1, to: "enemy" }], else: [{ op: "gain", res: "fate", n: 1 }] }] },
    2: { name: "Steady Road", ap: 0, mana: 1, text: "Heal 3 and gain 1 Ward.", steps: [{ op: "heal", n: 3, to: "self" }, { op: "ward", n: 1, to: "self" }] },
    3: { name: "Quiet Mercy", ap: 0, mana: 1, text: "Heal 2.", steps: [{ op: "heal", n: 2, to: "self" }] },
    5: { name: "Unwritten Page", ap: 0, mana: 1, text: "Draw 1.", steps: [{ op: "draw", n: 1 }] },
    6: { name: "Old Coat", ap: 1, mana: 0, text: "Gain 3 Ward.", steps: [{ op: "ward", n: 3, to: "self" }] },
    7: { name: "Part the Veil", ap: 1, mana: 1, text: "Deal 3 damage, ignoring Ward.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }] },
    8: { name: "Deferred End", ap: 1, mana: 0, text: "Spend 1 Fate to deal 5 damage. If you have no Fate, gain 1 Mana.", steps: [{ op: "if-fate", then: [{ op: "damage", n: 5, to: "enemy" }], else: [{ op: "gain", res: "mana", n: 1 }] }] },
  },
};

function starterCard(hero: HeroId, n: number, id: string, body: Body): CardDef {
  return {
    id, name: `${SHORT[hero]} ${body.name}`, owner: hero, collection: "Starter", kind: "action",
    minComplexity: 1, ap: body.ap, mana: body.mana, essence: body.essence ?? 0, price: 0, timing: "action",
    opening: n <= 4, provenance: "candidate", text: body.text, steps: body.steps, exhaust: body.exhaust,
  };
}

export function starterFill(hero: HeroId, n: number, id: string): CardDef {
  const body = STARTERS[hero][n];
  if (!body) throw new Error(`Missing starter ${id}`);
  return starterCard(hero, n, id, body);
}

const PERSONAL: Record<HeroId, Body[]> = {
  orin: [
    { name: "Deep Root", ap: 1, mana: 0, price: 2, text: "Deal 2 damage, apply 2 Growth, and gain 1 Petal.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "mark", kind: "growth", n: 2 }, { op: "gain", res: "petal", n: 1 }] },
    { name: "Petal Store", ap: 0, mana: 1, price: 3, text: "Gain 1 Petal and heal 2.", steps: [{ op: "gain", res: "petal", n: 1 }, { op: "heal", n: 2, to: "self" }] },
    { name: "Harvest", ap: 1, mana: 0, price: 3, text: "Consume up to 3 Growth for +2 damage each.", steps: [{ op: "consume", kind: "growth", upTo: 3, bonusDamage: 2, fallbackDamage: 1 }] },
    { name: "Briar Cover", ap: 1, mana: 0, price: 2, text: "Grant an ally 2 Ward and apply 1 Growth.", steps: [{ op: "ward", n: 2, to: "ally" }, { op: "mark", kind: "growth", n: 1 }] },
    { name: "Sap", ap: 0, mana: 1, price: 2, text: "Heal an ally 3.", steps: [{ op: "heal", n: 3, to: "ally" }] },
    { name: "Greenhouse", ap: 0, mana: 1, price: 3, text: "Draw 1 and gain 1 Petal.", steps: [{ op: "draw", n: 1 }, { op: "gain", res: "petal", n: 1 }] },
    { name: "Pressed Bloom", ap: 0, mana: 0, essence: 1, price: 3, text: "Spend 1 Essence to apply 2 Growth.", steps: [{ op: "mark", kind: "growth", n: 2 }] },
    { name: "Thorn Drill", ap: 1, mana: 1, price: 3, text: "Deal 3 damage, ignoring Ward, and apply 1 Growth.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }, { op: "mark", kind: "growth", n: 1 }] },
    { name: "Pollen Cloud", ap: 2, mana: 0, price: 4, text: "Deal 1 damage to every enemy in the room and apply 1 Growth to the chosen enemy.", steps: [{ op: "damage", n: 1, to: "all-enemies-here" }, { op: "mark", kind: "growth", n: 1 }] },
    { name: "Compost", ap: 1, mana: 0, price: 3, text: "Convert up to 2 Radiance into Growth and gain 1 Petal.", steps: [{ op: "convert", from: "radiance", to: "growth", upTo: 2 }, { op: "gain", res: "petal", n: 1 }] },
    { name: "Spent Garden", ap: 1, mana: 0, price: 3, exhaust: true, text: "Deal 4 damage. Exhaust this until the room is cleared.", steps: [{ op: "damage", n: 4, to: "enemy" }, { op: "exhaust" }] },
    { name: "Keeper's Sign", ap: 1, mana: 1, price: 4, text: "Deal 2 damage, gain 1 Petal, and gain 1 Ward.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "gain", res: "petal", n: 1 }, { op: "ward", n: 1, to: "self" }] },
  ],
  rowan: [
    { name: "Deep Cut", ap: 1, mana: 0, price: 2, text: "Deal 3 damage and apply 1 Resonance.", steps: [{ op: "damage", n: 3, to: "enemy" }, { op: "mark", kind: "resonance", n: 1 }] },
    { name: "Layered Note", ap: 1, mana: 0, price: 2, text: "Apply 2 Resonance.", steps: [{ op: "mark", kind: "resonance", n: 2 }] },
    { name: "Harvest Tone", ap: 1, mana: 0, price: 3, text: "Consume up to 2 Resonance for +2 damage each, after 1 damage.", steps: [{ op: "damage", n: 1, to: "enemy" }, { op: "consume", kind: "resonance", upTo: 2, bonusDamage: 2 }] },
    { name: "Cover Tone", ap: 1, mana: 0, price: 2, text: "Gain 2 Ward and convert up to 1 Growth into Resonance.", steps: [{ op: "ward", n: 2, to: "self" }, { op: "convert", from: "growth", to: "resonance", upTo: 1 }] },
    { name: "Mend the Glass", ap: 0, mana: 1, price: 2, text: "Heal 4.", steps: [{ op: "heal", n: 4, to: "self" }] },
    { name: "Study the Facet", ap: 1, mana: 1, price: 3, text: "Draw 1 and gain 1 Mana.", steps: [{ op: "draw", n: 1 }, { op: "gain", res: "mana", n: 1 }] },
    { name: "Reserve Crystal", ap: 0, mana: 1, price: 3, text: "Gain 1 Essence and 1 Resonance on the enemy.", steps: [{ op: "gain", res: "essence", n: 1 }, { op: "mark", kind: "resonance", n: 1 }] },
    { name: "Needle Tone", ap: 1, mana: 1, price: 3, text: "Deal 4 damage, ignoring Ward.", steps: [{ op: "damage", n: 4, to: "enemy", pierce: true }] },
    { name: "Room Hum", ap: 2, mana: 0, price: 4, text: "Deal 2 damage to every enemy in the room and apply 1 Resonance to the chosen enemy.", steps: [{ op: "damage", n: 2, to: "all-enemies-here" }, { op: "mark", kind: "resonance", n: 1 }] },
    { name: "Shift Down", ap: 1, mana: 0, price: 3, text: "Convert up to 2 Resonance into Growth.", steps: [{ op: "convert", from: "resonance", to: "growth", upTo: 2 }] },
    { name: "Spent Chime", ap: 1, mana: 1, price: 3, exhaust: true, text: "Convert up to 2 Growth into Resonance. Exhaust this until the room is cleared.", steps: [{ op: "convert", from: "growth", to: "resonance", upTo: 2 }, { op: "exhaust" }] },
    { name: "Signature Tone", ap: 1, mana: 1, price: 4, text: "Deal 2 damage and gain 2 Mana.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "gain", res: "mana", n: 2 }] },
  ],
  mira: [
    { name: "Deep Lantern", ap: 1, mana: 0, price: 2, text: "Grant an ally 4 Ward.", steps: [{ op: "ward", n: 4, to: "ally" }] },
    { name: "Layered Light", ap: 1, mana: 0, price: 2, text: "Gain 2 Ward and heal 1.", steps: [{ op: "ward", n: 2, to: "self" }, { op: "heal", n: 1, to: "self" }] },
    { name: "Harvest Glow", ap: 1, mana: 0, price: 3, text: "If the ally has Ward, heal them 3. Then grant 1 Ward.", steps: [{ op: "if-ward", who: "ally", then: [{ op: "heal", n: 3, to: "ally" }] }, { op: "ward", n: 1, to: "ally" }] },
    { name: "Cover the Line", ap: 1, mana: 0, price: 2, text: "Grant an ally 2 Ward and gain 1 Ward.", steps: [{ op: "ward", n: 2, to: "ally" }, { op: "ward", n: 1, to: "self" }] },
    { name: "Mend the Ring", ap: 0, mana: 1, price: 2, text: "Heal an ally 4.", steps: [{ op: "heal", n: 4, to: "ally" }] },
    { name: "Study the Flame", ap: 0, mana: 1, price: 3, text: "Draw 1 and gain 1 Ward.", steps: [{ op: "draw", n: 1 }, { op: "ward", n: 1, to: "self" }] },
    { name: "Reserve Oil", ap: 0, mana: 0, essence: 1, price: 3, text: "Spend 1 Essence to heal 4.", steps: [{ op: "heal", n: 4, to: "self" }] },
    { name: "Needle Light", ap: 1, mana: 1, price: 3, text: "Deal 2 damage, ignoring Ward, and grant an ally 1 Ward.", steps: [{ op: "damage", n: 2, to: "enemy", pierce: true }, { op: "ward", n: 1, to: "ally" }] },
    { name: "Room Glow", ap: 2, mana: 0, price: 4, text: "Deal 1 damage to every enemy in the room and gain 2 Ward.", steps: [{ op: "damage", n: 1, to: "all-enemies-here" }, { op: "ward", n: 2, to: "self" }] },
    { name: "Shift the Lamp", ap: 1, mana: 0, price: 3, text: "Heal 2 and apply 1 Radiance.", steps: [{ op: "heal", n: 2, to: "self" }, { op: "mark", kind: "radiance", n: 1 }] },
    { name: "Spent Lantern", ap: 1, mana: 0, price: 3, exhaust: true, text: "Grant an ally 3 Ward. Exhaust this until the room is cleared.", steps: [{ op: "ward", n: 3, to: "ally" }, { op: "exhaust" }] },
    { name: "Signature Bell", ap: 1, mana: 1, price: 4, text: "Heal an ally 2 and grant them 3 Ward.", steps: [{ op: "heal", n: 2, to: "ally" }, { op: "ward", n: 3, to: "ally" }] },
  ],
  tilly: [
    { name: "Deep Spark", ap: 1, mana: 0, price: 2, text: "Deal 2 damage and apply 1 Radiance.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "mark", kind: "radiance", n: 1 }] },
    { name: "Layered Color", ap: 1, mana: 0, price: 2, text: "Apply 2 Radiance.", steps: [{ op: "mark", kind: "radiance", n: 2 }] },
    { name: "Harvest Gleam", ap: 1, mana: 0, price: 3, text: "Consume up to 2 Radiance for +2 damage each.", steps: [{ op: "consume", kind: "radiance", upTo: 2, bonusDamage: 2, fallbackDamage: 2 }] },
    { name: "Cover Pip", ap: 1, mana: 0, price: 2, text: "Gain 3 Ward and 1 party Harmony.", steps: [{ op: "ward", n: 3, to: "self" }, { op: "harmony", n: 1 }] },
    { name: "Mend the Joke", ap: 0, mana: 1, price: 2, text: "Heal an ally 3 and apply 1 Radiance.", steps: [{ op: "heal", n: 3, to: "ally" }, { op: "mark", kind: "radiance", n: 1 }] },
    { name: "Study the Trick", ap: 0, mana: 1, price: 3, text: "Draw 2.", steps: [{ op: "draw", n: 2 }] },
    { name: "Reserve Confetti", ap: 1, mana: 0, price: 3, text: "Gain 1 Harmony and 1 Ward for an ally.", steps: [{ op: "harmony", n: 1 }, { op: "ward", n: 1, to: "ally" }] },
    { name: "Needle Spark", ap: 1, mana: 1, price: 3, text: "Deal 3 damage, ignoring Ward, and apply 1 Radiance.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }, { op: "mark", kind: "radiance", n: 1 }] },
    { name: "Room Giggle", ap: 2, mana: 0, price: 4, text: "Deal 1 damage to every enemy in the room and gain 1 Harmony.", steps: [{ op: "damage", n: 1, to: "all-enemies-here" }, { op: "harmony", n: 1 }] },
    { name: "Shift the Color", ap: 1, mana: 0, price: 3, text: "Convert up to 2 Growth into Radiance.", steps: [{ op: "convert", from: "growth", to: "radiance", upTo: 2 }] },
    { name: "Spent Spark", ap: 1, mana: 0, price: 3, exhaust: true, text: "Apply 1 Radiance and deal 3 damage. Exhaust this until the room is cleared.", steps: [{ op: "mark", kind: "radiance", n: 1 }, { op: "damage", n: 3, to: "enemy" }, { op: "exhaust" }] },
    { name: "Signature Trick", ap: 1, mana: 1, price: 4, text: "Consume 1 Radiance to heal 3 and gain 2 Ward. If there is no Radiance, gain 1 Ward.", steps: [{ op: "consume", kind: "radiance", upTo: 1, fallbackDamage: 0 }, { op: "heal", n: 3, to: "self" }, { op: "ward", n: 2, to: "self" }] },
  ],
  "white-prince": [
    { name: "Deep Cut", ap: 1, mana: 0, price: 2, text: "Deal 4 damage and gain 1 Momentum.", steps: [{ op: "damage", n: 4, to: "enemy" }, { op: "gain", res: "momentum", n: 1 }] },
    { name: "Layered Guard", ap: 1, mana: 0, price: 2, text: "Gain 1 Momentum and 2 Ward.", steps: [{ op: "gain", res: "momentum", n: 1 }, { op: "ward", n: 2, to: "self" }] },
    { name: "Harvest Crown", ap: 1, mana: 0, price: 3, text: "Consume up to 2 Resonance for +3 damage each.", steps: [{ op: "consume", kind: "resonance", upTo: 2, bonusDamage: 3, fallbackDamage: 2 }] },
    { name: "Cover the Heir", ap: 1, mana: 0, price: 2, text: "If you have Ward, deal 4 damage. Otherwise gain 2 Ward.", steps: [{ op: "if-ward", who: "self", then: [{ op: "damage", n: 4, to: "enemy" }], else: [{ op: "ward", n: 2, to: "self" }] }] },
    { name: "Mend the Cape", ap: 0, mana: 1, price: 2, text: "Heal 3 and gain 1 Momentum.", steps: [{ op: "heal", n: 3, to: "self" }, { op: "gain", res: "momentum", n: 1 }] },
    { name: "Study the Duel", ap: 0, mana: 1, price: 3, text: "Draw 1 and gain 1 Momentum.", steps: [{ op: "draw", n: 1 }, { op: "gain", res: "momentum", n: 1 }] },
    { name: "Reserve Standard", ap: 1, mana: 0, price: 3, text: "Gain 2 Momentum.", steps: [{ op: "gain", res: "momentum", n: 2 }] },
    { name: "Needle Crown", ap: 1, mana: 1, price: 3, text: "Deal 4 damage, ignoring Ward.", steps: [{ op: "damage", n: 4, to: "enemy", pierce: true }] },
    { name: "Room Advance", ap: 2, mana: 0, price: 4, text: "Deal 2 damage to every enemy in the room and gain 1 Momentum.", steps: [{ op: "damage", n: 2, to: "all-enemies-here" }, { op: "gain", res: "momentum", n: 1 }] },
    { name: "Shift the Banner", ap: 1, mana: 0, price: 3, text: "Apply 1 Resonance and deal 2 damage.", steps: [{ op: "mark", kind: "resonance", n: 1 }, { op: "damage", n: 2, to: "enemy" }] },
    { name: "Spent Charge", ap: 1, mana: 0, price: 3, exhaust: true, text: "Deal 5 damage. Exhaust this until the room is cleared.", steps: [{ op: "damage", n: 5, to: "enemy" }, { op: "exhaust" }] },
    { name: "Signature Advance", ap: 0, mana: 1, price: 4, text: "Gain 1 Ward for each Momentum, up to 3, and deal 2 damage.", steps: [{ op: "ward", n: 0, to: "self" }, { op: "damage", n: 2, to: "enemy" }] },
  ],
  arthur: [
    { name: "Deep Record", ap: 1, mana: 0, price: 2, text: "Deal 2 damage and apply 1 Growth. Arthur can record either category.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "mark", kind: "growth", n: 1 }] },
    { name: "Layered Memory", ap: 1, mana: 0, price: 2, text: "Apply 1 Growth and gain 2 Ward.", steps: [{ op: "mark", kind: "growth", n: 1 }, { op: "ward", n: 2, to: "self" }] },
    { name: "Played Back", ap: 1, mana: 0, price: 3, text: "Reproduce the recorded category, then draw 1.", steps: [{ op: "echo" }, { op: "draw", n: 1 }] },
    { name: "Cover the Page", ap: 1, mana: 0, price: 2, text: "Gain 4 Ward.", steps: [{ op: "ward", n: 4, to: "self" }] },
    { name: "Mend the Margin", ap: 0, mana: 1, price: 2, text: "Heal an ally 3.", steps: [{ op: "heal", n: 3, to: "ally" }] },
    { name: "Study the Past", ap: 0, mana: 1, price: 3, text: "Draw 1 and heal 1.", steps: [{ op: "draw", n: 1 }, { op: "heal", n: 1, to: "self" }] },
    { name: "Reserve Ink", ap: 1, mana: 0, price: 3, text: "Gain 1 Essence and 1 Ward.", steps: [{ op: "gain", res: "essence", n: 1 }, { op: "ward", n: 1, to: "self" }] },
    { name: "Needle Memory", ap: 1, mana: 1, price: 3, text: "Deal 3 damage, ignoring Ward, and draw 1.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }, { op: "draw", n: 1 }] },
    { name: "Room Recollection", ap: 2, mana: 0, price: 4, text: "Deal 2 damage to every enemy in the room and gain 2 Ward.", steps: [{ op: "damage", n: 2, to: "all-enemies-here" }, { op: "ward", n: 2, to: "self" }] },
    { name: "Shift the Story", ap: 1, mana: 0, price: 3, text: "Convert up to 1 Growth into Resonance and heal 2.", steps: [{ op: "convert", from: "growth", to: "resonance", upTo: 1 }, { op: "heal", n: 2, to: "self" }] },
    { name: "Spent Page", ap: 1, mana: 1, price: 4, exhaust: true, text: "Reproduce the recorded category, then exhaust this until the room is cleared.", steps: [{ op: "echo" }, { op: "exhaust" }] },
    { name: "Signature Line", ap: 1, mana: 1, price: 4, text: "Deal 2 damage and grant an ally 2 Ward.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "ward", n: 2, to: "ally" }] },
  ],
  "old-stranger": [
    { name: "Deep Path", ap: 1, mana: 0, price: 2, text: "Spend 1 Fate to deal 5 damage. If you have no Fate, deal 2.", steps: [{ op: "if-fate", then: [{ op: "damage", n: 5, to: "enemy" }], else: [{ op: "damage", n: 2, to: "enemy" }] }] },
    { name: "Layered Omen", ap: 1, mana: 0, price: 2, text: "Gain 1 Fate and 1 Ward.", steps: [{ op: "gain", res: "fate", n: 1 }, { op: "ward", n: 1, to: "self" }] },
    { name: "Harvest the Future", ap: 1, mana: 1, price: 4, text: "Spend 1 Fate to deal 4 damage and draw 1. If you have no Fate, draw 1.", steps: [{ op: "if-fate", then: [{ op: "damage", n: 4, to: "enemy" }, { op: "draw", n: 1 }], else: [{ op: "draw", n: 1 }] }] },
    { name: "Cover the Road", ap: 1, mana: 0, price: 2, text: "Gain 2 Ward and 1 Fate.", steps: [{ op: "ward", n: 2, to: "self" }, { op: "gain", res: "fate", n: 1 }] },
    { name: "Mend the Miles", ap: 0, mana: 1, price: 2, text: "Heal 4.", steps: [{ op: "heal", n: 4, to: "self" }] },
    { name: "Study the Fork", ap: 0, mana: 1, price: 3, text: "Draw 1 and gain 1 Fate.", steps: [{ op: "draw", n: 1 }, { op: "gain", res: "fate", n: 1 }] },
    { name: "Reserve Hour", ap: 0, mana: 0, essence: 1, price: 3, text: "Spend 1 Essence to gain 1 Fate and 1 Mana.", steps: [{ op: "gain", res: "fate", n: 1 }, { op: "gain", res: "mana", n: 1 }] },
    { name: "Needle Fate", ap: 1, mana: 1, price: 3, text: "Deal 3 damage, ignoring Ward, and gain 1 Fate.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }, { op: "gain", res: "fate", n: 1 }] },
    { name: "Room Warning", ap: 2, mana: 0, price: 4, text: "Deal 2 damage to every enemy in the room and gain 1 Fate.", steps: [{ op: "damage", n: 2, to: "all-enemies-here" }, { op: "gain", res: "fate", n: 1 }] },
    { name: "Shift the Hour", ap: 1, mana: 0, price: 3, text: "Gain 1 Fate and apply 1 Growth.", steps: [{ op: "gain", res: "fate", n: 1 }, { op: "mark", kind: "growth", n: 1 }] },
    { name: "Spent Prophecy", ap: 1, mana: 0, price: 4, exhaust: true, text: "Spend 1 Fate to deal 6 damage. If you have no Fate, gain 1 Fate. Exhaust this until the room is cleared.", steps: [{ op: "if-fate", then: [{ op: "damage", n: 6, to: "enemy" }], else: [{ op: "gain", res: "fate", n: 1 }] }, { op: "exhaust" }] },
    { name: "Signature Mercy", ap: 1, mana: 1, price: 4, text: "Spend 1 Fate to heal 4 and gain 2 Ward. If you have no Fate, heal 2.", steps: [{ op: "if-fate", then: [{ op: "heal", n: 4, to: "self" }, { op: "ward", n: 2, to: "self" }], else: [{ op: "heal", n: 2, to: "self" }] }] },
  ],
};

export function personalFill(hero: HeroId, n: number, id: string): CardDef {
  const body = PERSONAL[hero][n - 9];
  if (!body) throw new Error(`Missing personal ${id}`);
  const slot = n - 8;
  return {
    id,
    name: `${SHORT[hero]} ${body.name}`,
    owner: hero,
    collection: "Personal",
    kind: "action",
    minComplexity: body.minComplexity ?? (slot <= 4 ? 1 : slot <= 8 ? 2 : 3),
    ap: body.ap,
    mana: body.mana,
    essence: body.essence ?? 0,
    price: body.price ?? 3,
    timing: "action",
    provenance: "candidate",
    text: body.text,
    steps: body.steps,
    exhaust: body.exhaust,
  };
}
