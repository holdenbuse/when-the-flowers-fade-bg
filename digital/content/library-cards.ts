import type { CardDef } from "@/digital/engine/types";

function act(entry: Omit<CardDef, "owner" | "kind" | "timing" | "provenance" | "essence"> & { essence?: number; kind?: CardDef["kind"]; enchantBonus?: number }): CardDef {
  return {
    owner: null,
    kind: entry.kind ?? "action",
    timing: "action",
    provenance: "candidate",
    essence: entry.essence ?? 0,
    ...entry,
  };
}

/** Each entry is a distinct effect. Counts are short of the 180 target on purpose: identical patterns were removed instead of copied. */
export const LIBRARY_CARDS: CardDef[] = [
  act({ id: "FND-01", name: "Glass Vial", collection: "Foundations", minComplexity: 1, ap: 0, mana: 1, price: 2, text: "Heal an ally 3 and gain 1 Ward. In solo play, you qualify as the ally.", steps: [{ op: "heal", n: 3, to: "ally" }, { op: "ward", n: 1, to: "self" }] }),
  act({ id: "FND-02", name: "Petal Ward", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 2, text: "Gain 2 Ward and apply 1 Growth.", steps: [{ op: "ward", n: 2, to: "self" }, { op: "mark", kind: "growth", n: 1 }] }),
  act({ id: "FND-03", name: "Spare Hour", collection: "Foundations", minComplexity: 1, ap: 0, mana: 1, price: 2, text: "Draw 1 and gain 1 Essence. A draw past the hand limit goes to the discard.", steps: [{ op: "draw", n: 1 }, { op: "gain", res: "essence", n: 1 }] }),
  act({ id: "FND-04", name: "Briar Needle", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 2, text: "Deal 1 damage, apply 1 Radiance, and gain 1 Ward.", steps: [{ op: "damage", n: 1, to: "enemy" }, { op: "mark", kind: "radiance", n: 1 }, { op: "ward", n: 1, to: "self" }] }),
  act({ id: "FND-05", name: "Chapel Light", collection: "Foundations", minComplexity: 1, ap: 0, mana: 1, price: 2, text: "Heal an ally 2. In solo play, you qualify.", steps: [{ op: "heal", n: 2, to: "ally" }] }),
  act({ id: "FND-06", name: "Quiet Page", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 2, text: "Apply 1 Growth.", steps: [{ op: "mark", kind: "growth", n: 1 }] }),
  act({ id: "FND-07", name: "Crown Shard", collection: "Foundations", minComplexity: 1, ap: 1, mana: 1, price: 3, text: "Deal 2 damage, ignoring Ward, and gain 1 Ward.", steps: [{ op: "damage", n: 2, to: "enemy", pierce: true }, { op: "ward", n: 1, to: "self" }] }),
  act({ id: "FND-08", name: "Ash Coin", collection: "Foundations", minComplexity: 1, ap: 0, mana: 1, price: 3, text: "Gain 1 Essence.", steps: [{ op: "gain", res: "essence", n: 1 }] }),
  act({ id: "FND-09", name: "Root Bond", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 2, text: "Grant an ally 1 Ward and apply 1 Radiance.", steps: [{ op: "ward", n: 1, to: "ally" }, { op: "mark", kind: "radiance", n: 1 }] }),
  act({ id: "FND-10", name: "Thorn Step", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 3, text: "Deal 1 damage to every enemy in the room.", steps: [{ op: "damage", n: 1, to: "all-enemies-here" }] }),
  act({ id: "FND-11", name: "Well Water", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 2, text: "Heal 2 and gain 1 Ward.", steps: [{ op: "heal", n: 2, to: "self" }, { op: "ward", n: 1, to: "self" }] }),
  act({ id: "FND-12", name: "Squire's Oath", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 2, text: "Apply 1 Radiance.", steps: [{ op: "mark", kind: "radiance", n: 1 }] }),
  act({ id: "FND-13", name: "Lens", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 2, text: "Apply 1 Resonance.", steps: [{ op: "mark", kind: "resonance", n: 1 }] }),
  act({ id: "FND-14", name: "Heartwood", collection: "Foundations", minComplexity: 1, ap: 1, mana: 1, price: 3, text: "Deal 2 damage and gain 1 Ward.", steps: [{ op: "damage", n: 2, to: "enemy" }, { op: "ward", n: 1, to: "self" }] }),
  act({ id: "FND-15", name: "Banner Thread", collection: "Foundations", minComplexity: 1, ap: 2, mana: 0, price: 3, text: "Deal 4 damage.", steps: [{ op: "damage", n: 4, to: "enemy" }] }),
  act({ id: "FND-16", name: "Willow Cup", collection: "Foundations", minComplexity: 1, ap: 1, mana: 0, price: 3, text: "Heal an ally 2 and grant them 1 Ward.", steps: [{ op: "heal", n: 2, to: "ally" }, { op: "ward", n: 1, to: "ally" }] }),

  act({ id: "ARC-01", name: "Measured Ray", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 0, price: 3, text: "If you already have Ward, deal 4 damage. Otherwise deal 2.", steps: [{ op: "if-ward", who: "self", then: [{ op: "damage", n: 4, to: "enemy" }], else: [{ op: "damage", n: 2, to: "enemy" }] }] }),
  act({ id: "ARC-02", name: "Key Change", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 0, price: 3, text: "Convert up to 2 Growth into Resonance.", steps: [{ op: "convert", from: "growth", to: "resonance", upTo: 2 }] }),
  act({ id: "ARC-03", name: "Harvest Note", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 0, price: 3, text: "Deal 1 damage. Consume up to 2 Growth for +2 damage each.", steps: [{ op: "damage", n: 1, to: "enemy" }, { op: "consume", kind: "growth", upTo: 2, bonusDamage: 2 }] }),
  act({ id: "ARC-04", name: "Second Shelf", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 1, price: 4, text: "Draw 2.", steps: [{ op: "draw", n: 2 }] }),
  act({ id: "ARC-05", name: "Shared Chord", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 0, price: 3, text: "Gain 1 party Harmony and 1 Ward.", steps: [{ op: "harmony", n: 1 }, { op: "ward", n: 1, to: "self" }] }),
  act({ id: "ARC-06", name: "Double Gleam", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 1, price: 4, text: "Deal 1 damage. Consume up to 2 Radiance for +2 damage each.", steps: [{ op: "damage", n: 1, to: "enemy" }, { op: "consume", kind: "radiance", upTo: 2, bonusDamage: 2 }] }),
  act({ id: "ARC-07", name: "Tuning Fork", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 0, price: 3, text: "Heal 2 and apply 1 Resonance.", steps: [{ op: "heal", n: 2, to: "self" }, { op: "mark", kind: "resonance", n: 1 }] }),
  act({ id: "ARC-08", name: "Trade the Hour", collection: "Arcane Archives", minComplexity: 2, ap: 0, mana: 0, essence: 1, price: 3, text: "Spend 1 Essence to gain 2 Mana.", steps: [{ op: "gain", res: "mana", n: 2 }] }),
  act({ id: "ARC-09", name: "Two Lanterns", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 0, price: 3, text: "Grant an ally 2 Ward, gain 1 Ward, and apply 1 Radiance.", steps: [{ op: "ward", n: 2, to: "ally" }, { op: "ward", n: 1, to: "self" }, { op: "mark", kind: "radiance", n: 1 }] }),
  act({ id: "ARC-10", name: "Piercing Verse", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 0, price: 3, text: "Deal 2 damage, ignoring Ward, and apply 1 Growth.", steps: [{ op: "damage", n: 2, to: "enemy", pierce: true }, { op: "mark", kind: "growth", n: 1 }] }),
  act({ id: "ARC-11", name: "Soft Refrain", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 1, price: 4, text: "Heal an ally 3 and apply 1 Radiance.", steps: [{ op: "heal", n: 3, to: "ally" }, { op: "mark", kind: "radiance", n: 1 }] }),
  act({ id: "ARC-12", name: "Color Shift", collection: "Arcane Archives", minComplexity: 2, ap: 1, mana: 0, price: 3, text: "Convert up to 2 Radiance into Growth.", steps: [{ op: "convert", from: "radiance", to: "growth", upTo: 2 }] }),

  act({ id: "ARTI-01", name: "Lantern Nail", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, kind: "equipment", text: "Equip. Once each round, deal 2 damage.", steps: [{ op: "damage", n: 2, to: "enemy" }] }),
  act({ id: "ARTI-02", name: "Bulwark Plate", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, kind: "equipment", text: "Equip. Once each round, gain 3 Ward.", steps: [{ op: "ward", n: 3, to: "self" }] }),
  act({ id: "ARTI-03", name: "Siphon Coil", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, kind: "equipment", text: "Equip. Once each round, draw 1.", steps: [{ op: "draw", n: 1 }] }),
  act({ id: "ARTI-04", name: "Mark Brand", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, kind: "equipment", text: "Equip. Once each round, deal 1 damage and apply 1 Growth.", steps: [{ op: "damage", n: 1, to: "enemy" }, { op: "mark", kind: "growth", n: 1 }] }),
  act({ id: "ARTI-05", name: "Salve Kit", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, kind: "equipment", text: "Equip. Once each round, heal 3.", steps: [{ op: "heal", n: 3, to: "self" }] }),
  act({ id: "ARTI-06", name: "Essence Battery", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 5, kind: "equipment", text: "Equip. Once each round, gain 1 Essence.", steps: [{ op: "gain", res: "essence", n: 1 }] }),
  act({ id: "ARTI-07", name: "Pierce Drill", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 1, price: 5, kind: "equipment", text: "Equip. Once each round, deal 3 damage, ignoring Ward.", steps: [{ op: "damage", n: 3, to: "enemy", pierce: true }] }),
  act({ id: "ARTI-08", name: "Room Bell", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, kind: "equipment", text: "Equip. Once each round, deal 1 damage to every enemy in the room.", steps: [{ op: "damage", n: 1, to: "all-enemies-here" }] }),
  act({ id: "ARTI-09", name: "Keen Edge", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, kind: "enchant", enchantBonus: 1, text: "Attach to one of your action cards. That card deals 1 extra damage the next time it is played. One enchantment per card, and only two enchantments in total.", steps: [] }),
  act({ id: "ARTI-10", name: "Loaded Spring", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, exhaust: true, text: "Deal 3 damage. Exhaust this until the room is cleared.", steps: [{ op: "damage", n: 3, to: "enemy" }, { op: "exhaust" }] }),
  act({ id: "ARTI-11", name: "Charge Well", collection: "Artificer's Collection", minComplexity: 3, ap: 0, mana: 1, price: 4, exhaust: true, text: "Gain 1 Mana and draw 1. Exhaust this until the room is cleared.", steps: [{ op: "gain", res: "mana", n: 1 }, { op: "draw", n: 1 }, { op: "exhaust" }] }),
  act({ id: "ARTI-12", name: "Guard Lattice", collection: "Artificer's Collection", minComplexity: 3, ap: 1, mana: 0, price: 4, exhaust: true, text: "Gain 2 Ward and apply 1 Resonance. Exhaust this until the room is cleared.", steps: [{ op: "ward", n: 2, to: "self" }, { op: "mark", kind: "resonance", n: 1 }, { op: "exhaust" }] }),

  act({ id: "FOR-16", name: "Ash Bargain Fuel", collection: "Forbidden Wing", minComplexity: 4, ap: 0, mana: 0, price: 4, text: "Advance Fading by 1 to gain 3 Essence.", steps: [{ op: "fading", n: 1 }, { op: "gain", res: "essence", n: 3 }] }),
  act({ id: "FOR-17", name: "Scorched Cut", collection: "Forbidden Wing", minComplexity: 4, ap: 1, mana: 0, price: 4, text: "Deal 4 damage. Advance Fading by 1.", steps: [{ op: "damage", n: 4, to: "enemy" }, { op: "fading", n: 1 }] }),
  act({ id: "FOR-18", name: "Borrowed Pulse", collection: "Forbidden Wing", minComplexity: 4, ap: 0, mana: 1, price: 4, text: "Heal 5. Advance Fading by 1.", steps: [{ op: "heal", n: 5, to: "self" }, { op: "fading", n: 1 }] }),
  act({ id: "FOR-19", name: "Pale Shield", collection: "Forbidden Wing", minComplexity: 4, ap: 1, mana: 0, price: 4, text: "Gain 4 Ward. Advance Fading by 1.", steps: [{ op: "ward", n: 4, to: "self" }, { op: "fading", n: 1 }] }),
  act({ id: "FOR-20", name: "Two from the Dark", collection: "Forbidden Wing", minComplexity: 4, ap: 0, mana: 1, price: 5, text: "Draw 2. Advance Fading by 1.", steps: [{ op: "draw", n: 2 }, { op: "fading", n: 1 }] }),
  act({ id: "FOR-21", name: "Mana Debt", collection: "Forbidden Wing", minComplexity: 4, ap: 0, mana: 0, price: 4, text: "Gain 2 Mana. Advance Fading by 1.", steps: [{ op: "gain", res: "mana", n: 2 }, { op: "fading", n: 1 }] }),
  act({ id: "FOR-22", name: "Last Light", collection: "Forbidden Wing", minComplexity: 4, ap: 1, mana: 1, price: 5, text: "Reduce Fading by 1, gain 1 Essence, and heal 2.", steps: [{ op: "fading", n: -1 }, { op: "gain", res: "essence", n: 1 }, { op: "heal", n: 2, to: "self" }] }),

  act({ id: "LEG-01", name: "Guarded Harvest", collection: "Legendary Collection", minComplexity: 5, ap: 1, mana: 1, price: 6, text: "If you have Ward, consume up to 2 Growth for +2 damage each. Otherwise apply 2 Growth.", steps: [{ op: "if-ward", who: "self", then: [{ op: "consume", kind: "growth", upTo: 2, bonusDamage: 2, fallbackDamage: 1 }], else: [{ op: "mark", kind: "growth", n: 2 }] }] }),
  act({ id: "LEG-02", name: "Written Edge", collection: "Legendary Collection", minComplexity: 5, ap: 1, mana: 0, price: 6, text: "Spend 1 Fate to deal 6 damage. If you have no Fate, gain 1 Fate instead.", steps: [{ op: "if-fate", then: [{ op: "damage", n: 6, to: "enemy" }], else: [{ op: "gain", res: "fate", n: 1 }] }] }),
  act({ id: "LEG-03", name: "Chorus Strike", collection: "Legendary Collection", minComplexity: 5, ap: 1, mana: 0, price: 6, text: "Spend 1 party Harmony to deal 5 damage and gain 2 Ward.", steps: [{ op: "spend-harmony", n: 1, then: [{ op: "damage", n: 5, to: "enemy" }, { op: "ward", n: 2, to: "self" }] }] }),
  act({ id: "LEG-04", name: "Small Echo", collection: "Legendary Collection", minComplexity: 5, ap: 1, mana: 0, price: 6, text: "Reproduce the recorded category: 3 damage, 3 Ward, 3 healing, or 1 Growth. With nothing recorded, deal 2. Then gain 2 Ward.", steps: [{ op: "echo" }, { op: "ward", n: 2, to: "self" }] }),
  act({ id: "LEG-05", name: "Full Transpose", collection: "Legendary Collection", minComplexity: 5, ap: 1, mana: 1, price: 6, text: "Convert up to 3 Growth into Resonance, then deal 3 damage.", steps: [{ op: "convert", from: "growth", to: "resonance", upTo: 3 }, { op: "damage", n: 3, to: "enemy" }] }),
  act({ id: "LEG-06", name: "Prepared Dawn", collection: "Legendary Collection", minComplexity: 5, ap: 1, mana: 1, price: 6, text: "Draw 1, gain 2 Ward, and apply 1 Radiance.", steps: [{ op: "draw", n: 1 }, { op: "ward", n: 2, to: "self" }, { op: "mark", kind: "radiance", n: 1 }] }),
  act({ id: "LEG-07", name: "Open the Hall", collection: "Legendary Collection", minComplexity: 5, ap: 2, mana: 1, price: 7, text: "Deal 2 damage, ignoring Ward, to every enemy in the room.", steps: [{ op: "damage", n: 2, to: "all-enemies-here", pierce: true }] }),
  act({ id: "LEG-08", name: "Keep Them Standing", collection: "Legendary Collection", minComplexity: 5, ap: 1, mana: 1, price: 6, text: "Heal an ally 4 and grant them 2 Ward.", steps: [{ op: "heal", n: 4, to: "ally" }, { op: "ward", n: 2, to: "ally" }] }),
  act({ id: "LEG-09", name: "Crowned Tempo", collection: "Legendary Collection", minComplexity: 5, ap: 1, mana: 0, price: 6, text: "Gain 2 Momentum and deal 2 damage.", steps: [{ op: "gain", res: "momentum", n: 2 }, { op: "damage", n: 2, to: "enemy" }] }),
  act({ id: "LEG-10", name: "Held Breath", collection: "Legendary Collection", minComplexity: 5, ap: 0, mana: 1, price: 6, text: "Gain 1 Petal, heal 2, and draw 1.", steps: [{ op: "gain", res: "petal", n: 1 }, { op: "heal", n: 2, to: "self" }, { op: "draw", n: 1 }] }),
];

export function librarySignature(card: CardDef): string {
  return JSON.stringify({ ap: card.ap, mana: card.mana, essence: card.essence, kind: card.kind, timing: card.timing, steps: card.steps, bonus: card.enchantBonus ?? 0 });
}
