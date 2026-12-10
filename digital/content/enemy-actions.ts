import type { EnemyActionDef, Step } from "@/digital/engine/types";

const fizzle = "The action fizzles. No effect is applied.";
const fadingFizzle = "The Fading instruction does not happen.";

function action(
  id: string,
  name: string,
  gate: 1 | 2 | 3 | 4 | 5,
  text: string,
  tags: string[],
  needsAlly: boolean,
  dealsDamage: boolean,
  steps: Step[],
  basic = false,
): EnemyActionDef {
  return {
    id,
    name,
    gate,
    text,
    tags,
    needsAlly,
    dealsDamage,
    basic,
    steps,
    fallback: tags.includes("fading") ? fadingFizzle : fizzle,
  };
}

/** Executable forms of the 46 instruction actions. Numbers match the companion catalog text. */
export const ENEMY_ACTIONS: EnemyActionDef[] = [
  action("A01", "Strike", 1, "Deal 3 damage to one character.", ["damage"], false, true, [{ op: "damage", n: 3, to: "enemy" }], true),
  action("A02", "Pulse", 1, "Deal 2 damage to every standing character.", ["damage"], false, true, [{ op: "damage", n: 2, to: "all-standing", global: true }], true),
  action("A03", "Double Strike", 2, "Deal 2 damage to two distinct characters, or fewer if necessary.", ["damage"], false, true, [{ op: "damage", n: 2, to: "enemy" }]),
  action("A04", "Seeking Strike", 2, "Deal 4 damage to lowest-HP character.", ["damage"], false, true, [{ op: "damage", n: 4, to: "lowest-here" }]),
  action("A05", "Retaliation", 2, "Deal 3 damage to a character who damaged this enemy.", ["damage"], false, true, [{ op: "damage", n: 3, to: "enemy" }]),
  action("A06", "Wardbreaker", 3, "Remove up to 3 Ward, then deal 2 damage.", ["damage"], false, true, [{ op: "lose", res: "ward", n: 3, to: "enemy" }, { op: "damage", n: 2, to: "enemy" }]),
  action("A07", "Piercing Magic", 3, "Deal 2 damage ignoring Ward.", ["damage"], false, true, [{ op: "damage", n: 2, to: "enemy", pierce: true }]),
  action("A08", "Overwhelming Force", 3, "Deal 6 damage to one character.", ["damage"], false, true, [{ op: "damage", n: 6, to: "enemy" }]),
  action("A09", "Arcane Barrage", 4, "Deal 2 damage to up to three distinct characters.", ["damage"], false, true, [{ op: "damage", n: 2, to: "enemy" }]),
  action("A10", "Final Judgment", 5, "Deal 5 damage to all standing characters.", ["damage"], false, true, [{ op: "damage", n: 5, to: "all-standing", global: true }]),
  action("D01", "Fortify", 1, "Gain 3 Ward.", ["protect"], false, false, [{ op: "ward", n: 3, to: "self" }], true),
  action("D02", "Recover", 1, "Restore 3 HP to self.", ["heal"], false, false, [{ op: "heal", n: 3, to: "self" }], true),
  action("D03", "Shelter", 2, "Give another enemy 4 Ward.", ["protect"], true, false, [{ op: "ward", n: 4, to: "ally" }]),
  action("D04", "Cleanse", 2, "Remove up to 2 marks from self.", ["cleanse"], false, false, [{ op: "cleanse", upTo: 2, to: "self-enemy" }]),
  action("D05", "Regeneration", 3, "Restore 2 HP at end of next two enemy phases.", ["heal"], false, false, [{ op: "status", id: "regen", n: 2, to: "self" }]),
  action("D06", "Reactive Barrier", 3, "Gain 2 Ward after first damage next round.", ["protect"], false, false, [{ op: "status", id: "barrier", n: 2, to: "self" }]),
  action("D07", "Shared Protection", 4, "Give all active enemies 2 Ward.", ["protect"], true, false, [{ op: "ward", n: 2, to: "all-enemies-here" }]),
  action("D08", "Sanctuary", 4, "Prevent next instance of damage to self.", ["protect"], false, false, [{ op: "status", id: "prevent", to: "self" }]),
  action("D09", "Reconstitution", 5, "Restore 25% maximum HP, rounded down, at least 1 if wounded.", ["heal"], false, false, [{ op: "heal", n: -25, to: "self" }]),
  action("D10", "Arcane Reflection", 5, "Next character to damage self receives 2 damage.", ["damage"], false, false, [{ op: "status", id: "reflect", n: 2, to: "self" }]),
  action("S01", "Mending Light", 1, "Restore 3 HP to another enemy.", ["heal"], true, false, [{ op: "heal", n: 3, to: "ally" }], true),
  action("S02", "Empower", 2, "Ally's next damaging action gains 2 damage.", ["buff"], true, false, [{ op: "status", id: "barrier", n: 0, to: "ally" }]),
  action("S03", "Rally", 2, "Give up to two allies 2 Ward each.", ["protect"], true, false, [{ op: "ward", n: 2, to: "all-enemies-here" }]),
  action("S04", "Summon", 2, "A minor enemy arrives next round.", ["summon"], false, false, [{ op: "summon" }]),
  action("S05", "Purification", 3, "Remove marks from one allied enemy.", ["cleanse"], true, false, [{ op: "cleanse", upTo: 3, to: "enemy" }]),
  action("S06", "Imitation", 3, "Repeat an eligible basic action. Copies do not copy.", ["copy"], false, false, [{ op: "copy-basic" }]),
  action("S07", "Overcharge", 4, "Ally's next damaging action gains 3 damage.", ["buff"], true, false, [{ op: "status", id: "barrier", n: -3, to: "ally" }]),
  action("S08", "Mass Restoration", 4, "Restore 3 HP to all active enemies in the room.", ["heal"], true, false, [{ op: "heal", n: 3, to: "all-enemies-here" }]),
  action("S09", "Resonant Command", 5, "Another enemy performs one eligible extra basic action.", ["copy"], true, false, [{ op: "extra-basic" }]),
  action("S10", "Grand Awakening", 5, "Other enemies gain 3 Ward and +1 next damaging action.", ["buff", "protect"], true, false, [{ op: "ward", n: 3, to: "other-enemies" }]),
  action("X01", "Mana Drain", 1, "One character loses up to 2 Mana.", ["drain"], false, false, [{ op: "lose", res: "mana", n: 2, to: "enemy" }], true),
  action("X02", "Exhaust", 2, "One character starts next round with 1 fewer AP.", ["drain"], false, false, [{ op: "status", id: "silence", n: 1, to: "enemy" }]),
  action("X03", "Disarm", 2, "One character discards one random card if possible.", ["drain"], false, false, [{ op: "discard", n: 1 }]),
  action("X04", "Silence", 3, "One character cannot use their innate ability next action phase.", ["drain"], false, false, [{ op: "status", id: "silence", n: 2, to: "enemy" }]),
  action("X05", "Essence Theft", 3, "One character loses up to 2 Essence.", ["drain"], false, false, [{ op: "lose", res: "essence", n: 2, to: "enemy" }]),
  action("X06", "Arcane Tax", 3, "Each character's first ability next round costs +1 Mana.", ["drain"], false, false, [{ op: "status", id: "tax", to: "all-standing" }]),
  action("X07", "Severance", 4, "Remove all Ward from one character.", ["drain"], false, false, [{ op: "lose", res: "ward", n: 99, to: "enemy" }]),
  action("X08", "Memory Loss", 4, "One character draws 2 fewer cards next round.", ["drain"], false, false, [{ op: "status", id: "silence", n: 3, to: "enemy" }]),
  action("X09", "Diminishing Light", 4, "All characters start next round with 1 fewer Mana.", ["drain"], false, false, [{ op: "status", id: "tax", n: 2, to: "all-standing" }]),
  action("X10", "Collapse", 5, "All lose up to 1 Essence and start next round with 1 fewer AP.", ["drain"], false, false, [{ op: "lose", res: "essence", n: 1, to: "all-standing" }, { op: "status", id: "silence", n: 1, to: "all-standing" }]),
  action("F01", "Decay", 1, "Advance Fading by 1.", ["fading"], false, false, [{ op: "fading", n: 1 }], true),
  action("F02", "Cruel Choice", 2, "Choose +1 Fading or 2 damage to each character in the room.", ["fading", "damage"], false, true, [{ op: "choice", options: [{ id: "fading", label: "Advance Fading by 1", steps: [{ op: "fading", n: 1 }] }, { id: "damage", label: "Deal 2 damage to each character here", steps: [{ op: "damage", n: 2, to: "all-standing-here" }] }] }]),
  action("F03", "Withering Demand", 3, "Collectively spend 5 Essence or advance Fading by 1.", ["fading", "drain"], false, false, [{ op: "choice", options: [{ id: "pay", label: "Spend 5 Essence", steps: [] }, { id: "fading", label: "Advance Fading by 1", steps: [{ op: "fading", n: 1 }] }] }]),
  action("F04", "Corrupted Gift", 3, "Each standing character may gain 2 Essence if the party agrees to +1 Fading.", ["fading"], false, false, [{ op: "choice", options: [{ id: "agree", label: "Gain 2 Essence and advance Fading by 1", steps: [{ op: "fading", n: 1 }, { op: "gain", res: "essence", n: 2, to: "self" }] }, { id: "refuse", label: "Refuse", steps: [] }] }]),
  action("F05", "Dying Light", 4, "Collectively spend 6 Mana or advance Fading by 1.", ["fading", "drain"], false, false, [{ op: "choice", options: [{ id: "pay", label: "Spend 6 Mana", steps: [] }, { id: "fading", label: "Advance Fading by 1", steps: [{ op: "fading", n: 1 }] }] }]),
  action("F06", "Approaching End", 5, "Advance Fading by 2.", ["fading"], false, false, [{ op: "fading", n: 2 }]),
];

export const ENEMY_ACTION_BY_ID = Object.fromEntries(ENEMY_ACTIONS.map((entry) => [entry.id, entry]));

if (ENEMY_ACTIONS.length !== 46) {
  throw new Error(`Expected 46 enemy actions, found ${ENEMY_ACTIONS.length}`);
}
