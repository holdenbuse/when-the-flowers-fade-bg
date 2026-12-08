import type { ActionDef, ActionTag, TargetKind } from "@/lib/domain/types";

const FIZZLE = "The action fizzles. No effect is applied.";
const FADING_FIZZLE = "The physical Fading instruction does not happen. Do not move the tracker.";

function action(
  id: string,
  name: string,
  gate: ActionDef["gate"],
  instruction: string,
  tags: ActionTag[],
  target: TargetKind,
  needsAlly = false,
  durationText: string | null = null,
): ActionDef {
  return {
    id,
    name,
    gate,
    instruction,
    tags,
    target,
    fallback: tags.includes("fadingInstruction") ? FADING_FIZZLE : FIZZLE,
    baseUtility: 5,
    cooldown: 0,
    durationText,
    needsAlly,
  };
}

/** Instruction text matches the manual. Utility, cooldown, and target selectors are proposed. */
export const ACTIONS: ActionDef[] = [
  action("A01", "Strike", 1, "Deal 3 damage to one character.", ["damage"], "one-player"),
  action("A02", "Pulse", 1, "Deal 2 damage to every standing character.", ["damage"], "all-players"),
  action("A03", "Double Strike", 2, "Deal 2 damage to two distinct characters, or fewer if necessary.", ["damage"], "two-players"),
  action("A04", "Seeking Strike", 2, "Deal 4 damage to lowest-HP character.", ["damage"], "lowest-player"),
  action("A05", "Retaliation", 2, "Deal 3 damage to a character who damaged this enemy; requires attributed edit.", ["damage"], "retaliator"),
  action("A06", "Wardbreaker", 3, "Remove up to 3 Ward, then deal 2 damage.", ["damage"], "one-player"),
  action("A07", "Piercing Magic", 3, "Deal 2 damage ignoring Ward.", ["damage"], "one-player"),
  action("A08", "Overwhelming Force", 3, "Deal 6 damage to one character.", ["damage"], "one-player"),
  action("A09", "Arcane Barrage", 4, "Deal 2 damage to up to three distinct characters.", ["damage"], "three-players"),
  action("A10", "Final Judgment", 5, "Deal 5 damage to all standing characters.", ["damage"], "all-players"),
  action("D01", "Fortify", 1, "Gain 3 Ward.", ["protect"], "self"),
  action("D02", "Recover", 1, "Restore 3 HP to self.", ["heal"], "self"),
  action("D03", "Shelter", 2, "Give another enemy 4 Ward.", ["protect"], "one-enemy", true),
  action("D04", "Cleanse", 2, "Remove up to 2 marks from self.", ["cleanse"], "self"),
  action("D05", "Regeneration", 3, "Restore 2 HP at end of next two enemy phases.", ["heal"], "self", false, "End of the next two enemy phases"),
  action("D06", "Reactive Barrier", 3, "Gain 2 Ward after first damage next round.", ["protect"], "self", false, "Next round"),
  action("D07", "Shared Protection", 4, "Give all active enemies 2 Ward.", ["protect"], "all-enemies", true),
  action("D08", "Sanctuary", 4, "Prevent next instance of damage to self.", ["protect"], "self", false, "Next instance of damage"),
  action("D09", "Reconstitution", 5, "Restore 25% maximum HP (rounding unresolved).", ["heal"], "self"),
  action("D10", "Arcane Reflection", 5, "Next character to damage self receives 2 damage.", ["damage"], "self", false, "Next character who damages this enemy"),
  action("S01", "Mending Light", 1, "Restore 3 HP to another enemy.", ["heal"], "one-enemy", true),
  action("S02", "Empower", 2, "Ally's next damaging action gains 2 damage.", ["buffDamage"], "one-enemy", true),
  action("S03", "Rally", 2, "Give up to two allies 2 Ward each.", ["protect"], "two-enemies", true),
  action("S04", "Summon", 2, "Generate a minor enemy after manual confirmation.", ["summon"], "summon"),
  action("S05", "Purification", 3, "Remove marks from one allied enemy.", ["cleanse"], "one-enemy", true),
  action("S06", "Imitation", 3, "Repeat an eligible basic action; no recursive copies.", ["copy"], "none"),
  action("S07", "Overcharge", 4, "Ally's next damaging action gains 3 damage.", ["buffDamage"], "one-enemy", true),
  action("S08", "Mass Restoration", 4, "Restore 3 HP to all active enemies.", ["heal"], "all-enemies", true),
  action("S09", "Resonant Command", 5, "Another enemy performs one eligible extra basic action.", ["copy"], "one-enemy", true),
  action("S10", "Grand Awakening", 5, "Other enemies gain 3 Ward and +1 next damaging action.", ["buffDamage", "protect"], "all-enemies", true),
  action("X01", "Mana Drain", 1, "One character loses up to 2 Mana.", ["resourceDrain"], "one-player"),
  action("X02", "Exhaust", 2, "One character starts next round with 1 fewer AP.", ["resourceDrain"], "one-player", false, "Next round"),
  action("X03", "Disarm", 2, "One character randomly discards one physical card if possible.", ["resourceDrain"], "one-player"),
  action("X04", "Silence", 3, "One character cannot use innate ability next action phase.", ["resourceDrain"], "one-player", false, "Next action phase"),
  action("X05", "Essence Theft", 3, "One character loses up to 2 Essence.", ["resourceDrain"], "one-player"),
  action("X06", "Arcane Tax", 3, "Each character's first ability next round costs +1 Mana.", ["resourceDrain"], "all-players", false, "Next round"),
  action("X07", "Severance", 4, "Remove all Ward from one character.", ["resourceDrain"], "one-player"),
  action("X08", "Memory Loss", 4, "One character draws 2 fewer cards next round.", ["resourceDrain"], "one-player", false, "Next round"),
  action("X09", "Diminishing Light", 4, "All characters start next round with 1 fewer Mana.", ["resourceDrain"], "all-players", false, "Next round"),
  action("X10", "Collapse", 5, "All lose up to 1 Essence and start next round with 1 fewer AP.", ["resourceDrain"], "all-players", false, "Next round"),
  action("F01", "Decay", 1, "Advance physical Fading by 1.", ["fadingInstruction"], "none"),
  action("F02", "Cruel Choice", 2, "Choose +1 physical Fading or 2 damage to each character.", ["fadingInstruction", "damage"], "all-players"),
  action("F03", "Withering Demand", 3, "Collectively spend 5 Essence or advance Fading by 1.", ["fadingInstruction", "resourceDrain"], "all-players"),
  action("F04", "Corrupted Gift", 3, "Each may gain 2 Essence if party agrees to +1 Fading.", ["fadingInstruction"], "all-players"),
  action("F05", "Dying Light", 4, "Collectively spend 6 Mana or advance Fading by 1.", ["fadingInstruction", "resourceDrain"], "all-players"),
  action("F06", "Approaching End", 5, "Advance physical Fading by 2.", ["fadingInstruction"], "none"),
];

export function actionById(id: string): ActionDef | undefined {
  return ACTIONS.find((entry) => entry.id === id);
}
