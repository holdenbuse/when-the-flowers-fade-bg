export type MagicEffect =
  | { kind: "heal"; n: number }
  | { kind: "ward"; n: number }
  | { kind: "essence"; n: number }
  | { kind: "mana"; n: number }
  | { kind: "fading"; n: number }
  | { kind: "hp"; n: number }
  | { kind: "draw"; n: number }
  | { kind: "harmony"; n: number };

export const MAGIC_WHENS = ["heal", "ward", "kill", "restore", "buy", "fading", "round", "move", "play", "claim"] as const;
export type MagicWhen = (typeof MAGIC_WHENS)[number];

const WHEN_LINE: Record<MagicWhen, string> = {
  heal: "It resolves the next time a hero is healed.",
  ward: "It resolves the next time a hero gains Ward.",
  kill: "It resolves the next time an enemy is defeated.",
  restore: "It resolves the next time a room is restored.",
  buy: "It resolves the next time a Library card is bought.",
  fading: "It resolves the next time Fading rises.",
  round: "It resolves at the start of the next round.",
  move: "It resolves the next time a hero enters a room.",
  play: "It resolves the next time a hero plays a card.",
  claim: "It resolves the next time a treasure is claimed.",
};

export interface BlessingDef {
  id: string;
  name: string;
  text: string;
  effect: MagicEffect;
  when: MagicWhen;
}

export interface CurseDef {
  id: string;
  name: string;
  text: string;
  gain: MagicEffect;
  cost: MagicEffect;
  when: MagicWhen;
}

function blessing(id: string, name: string, text: string, effect: MagicEffect): Omit<BlessingDef, "when"> {
  return { id, name, text, effect };
}

function curse(id: string, name: string, text: string, gain: MagicEffect, cost: MagicEffect): Omit<CurseDef, "when"> {
  return { id, name, text, gain, cost };
}

/** Opt-in. A normal adventure never lists these and never applies them. */
const BLESSING_LIST: Omit<BlessingDef, "when">[] = [
  blessing("bless-01", "First Light", "Each hero heals 2 at the start.", { kind: "heal", n: 2 }),
  blessing("bless-02", "Soft Ward", "Each hero gains 1 Ward at the start.", { kind: "ward", n: 1 }),
  blessing("bless-03", "Petal Coin", "Each hero gains 1 Essence at the start.", { kind: "essence", n: 1 }),
  blessing("bless-04", "Open Hand", "Each hero draws 1 card at the start.", { kind: "draw", n: 1 }),
  blessing("bless-05", "Quiet Mana", "Each hero gains 1 Mana at the start.", { kind: "mana", n: 1 }),
  blessing("bless-06", "Shared Breath", "The party starts with 1 Harmony.", { kind: "harmony", n: 1 }),
  blessing("bless-07", "Longer Stem", "Each hero's life starts 1 higher.", { kind: "hp", n: 1 }),
  blessing("bless-08", "Unfaded Step", "Fading starts 1 lower, and not below 0.", { kind: "fading", n: -1 }),
  blessing("bless-09", "Second Cup", "Each hero heals 1 at the start.", { kind: "heal", n: 1 }),
  blessing("bless-10", "Glass Veil", "Each hero gains 2 Ward at the start.", { kind: "ward", n: 2 }),
  blessing("bless-11", "Library Dust", "Each hero gains 2 Essence at the start.", { kind: "essence", n: 2 }),
  blessing("bless-12", "Spare Page", "Each hero draws 1 card at the start.", { kind: "draw", n: 1 }),
  blessing("bless-13", "Warm Hearth", "Each hero heals 3 at the start.", { kind: "heal", n: 3 }),
  blessing("bless-14", "Twin Sparks", "Each hero gains 1 Mana at the start.", { kind: "mana", n: 1 }),
  blessing("bless-15", "Chorus Note", "The party starts with 2 Harmony.", { kind: "harmony", n: 2 }),
  blessing("bless-16", "Deep Root", "Each hero's life starts 2 higher.", { kind: "hp", n: 2 }),
  blessing("bless-17", "Clear Air", "Each hero gains 1 Ward at the start.", { kind: "ward", n: 1 }),
  blessing("bless-18", "Kind Ledger", "Each hero gains 1 Essence at the start.", { kind: "essence", n: 1 }),
  blessing("bless-19", "Open Window", "Each hero draws 1 card at the start.", { kind: "draw", n: 1 }),
  blessing("bless-20", "Morning Bell", "Each hero heals 2 at the start.", { kind: "heal", n: 2 }),
  blessing("bless-21", "Saved Seat", "Each hero gains 1 Ward at the start.", { kind: "ward", n: 1 }),
  blessing("bless-22", "Full Cup", "Each hero gains 1 Mana at the start.", { kind: "mana", n: 1 }),
  blessing("bless-23", "Garden Key", "Each hero gains 1 Essence at the start.", { kind: "essence", n: 1 }),
  blessing("bless-24", "Steady Pulse", "Each hero's life starts 1 higher.", { kind: "hp", n: 1 }),
  blessing("bless-25", "Soft Chorus", "The party starts with 1 Harmony.", { kind: "harmony", n: 1 }),
  blessing("bless-26", "Ink Reserve", "Each hero draws 1 card at the start.", { kind: "draw", n: 1 }),
  blessing("bless-27", "Lantern Hour", "Fading starts 1 lower, and not below 0.", { kind: "fading", n: -1 }),
  blessing("bless-28", "Extra Thread", "Each hero's life starts 1 higher.", { kind: "hp", n: 1 }),
  blessing("bless-29", "Quiet Store", "Each hero gains 2 Mana at the start.", { kind: "mana", n: 2 }),
  blessing("bless-30", "Last Petal", "Each hero heals 2 at the start.", { kind: "heal", n: 2 }),
];

/** A bargain: the gain resolves when the curse is accepted. The cost waits for its trigger. */
const CURSE_LIST: Omit<CurseDef, "when">[] = [
  curse("curse-01", "Borrowed Light", "Gain 2 Essence. Fading rises by 1.", { kind: "essence", n: 2 }, { kind: "fading", n: 1 }),
  curse("curse-02", "Thin Glass", "Gain 2 Ward. Each hero's life starts 2 lower.", { kind: "ward", n: 2 }, { kind: "hp", n: -2 }),
  curse("curse-03", "Spent Page", "Draw 1. Lose 1 Essence.", { kind: "draw", n: 1 }, { kind: "essence", n: -1 }),
  curse("curse-04", "Loud Bell", "Start with 2 Harmony. Fading rises by 1.", { kind: "harmony", n: 2 }, { kind: "fading", n: 1 }),
  curse("curse-05", "Cold Hearth", "Heal 4. Lose 1 Mana.", { kind: "heal", n: 4 }, { kind: "mana", n: -1 }),
  curse("curse-06", "Heavy Crown", "Life starts 2 higher. Fading rises by 1.", { kind: "hp", n: 2 }, { kind: "fading", n: 1 }),
  curse("curse-07", "Open Vein", "Gain 2 Mana. Lose 2 life.", { kind: "mana", n: 2 }, { kind: "hp", n: -2 }),
  curse("curse-08", "Wet Ink", "Draw 1. Fading rises by 1.", { kind: "draw", n: 1 }, { kind: "fading", n: 1 }),
  curse("curse-09", "Shared Debt", "Gain 2 Essence. The party loses 1 Harmony.", { kind: "essence", n: 2 }, { kind: "harmony", n: -1 }),
  curse("curse-10", "Cracked Ward", "Gain 3 Ward. Fading rises by 1.", { kind: "ward", n: 3 }, { kind: "fading", n: 1 }),
  curse("curse-11", "Short Wick", "Gain 2 Mana. Fading rises by 1.", { kind: "mana", n: 2 }, { kind: "fading", n: 1 }),
  curse("curse-12", "Bitter Tea", "Heal 3. Lose 1 Essence.", { kind: "heal", n: 3 }, { kind: "essence", n: -1 }),
  curse("curse-13", "Echo Tax", "Draw 2. Lose 1 Mana.", { kind: "draw", n: 2 }, { kind: "mana", n: -1 }),
  curse("curse-14", "Proud Stair", "Life starts 3 higher. Fading rises by 1.", { kind: "hp", n: 3 }, { kind: "fading", n: 1 }),
  curse("curse-15", "Empty Choir", "Start with 3 Harmony. Each hero loses 1 Essence.", { kind: "harmony", n: 3 }, { kind: "essence", n: -1 }),
  curse("curse-16", "Ash Coin", "Gain 3 Essence. Lose 2 life.", { kind: "essence", n: 3 }, { kind: "hp", n: -2 }),
  curse("curse-17", "Glass Promise", "Gain 2 Ward. Lose 1 Mana.", { kind: "ward", n: 2 }, { kind: "mana", n: -1 }),
  curse("curse-18", "Night Tuition", "Draw 1. Lose 2 life.", { kind: "draw", n: 1 }, { kind: "hp", n: -2 }),
  curse("curse-19", "Fever Pact", "Heal 2. Fading rises by 2.", { kind: "heal", n: 2 }, { kind: "fading", n: 2 }),
  curse("curse-20", "Bent Key", "Gain 1 Essence. Fading rises by 1.", { kind: "essence", n: 1 }, { kind: "fading", n: 1 }),
  curse("curse-21", "Pale Banner", "Gain 2 Ward. Lose 2 life.", { kind: "ward", n: 2 }, { kind: "hp", n: -2 }),
  curse("curse-22", "Torn Index", "Draw 1. Lose 1 Mana.", { kind: "draw", n: 1 }, { kind: "mana", n: -1 }),
  curse("curse-23", "Red Ledger", "Gain 2 Essence. Each hero's life starts 1 lower.", { kind: "essence", n: 2 }, { kind: "hp", n: -1 }),
  curse("curse-24", "Hollow Cup", "Gain 2 Mana. Lose 1 Essence.", { kind: "mana", n: 2 }, { kind: "essence", n: -1 }),
  curse("curse-25", "Late Spring", "Heal 2. Fading rises by 1.", { kind: "heal", n: 2 }, { kind: "fading", n: 1 }),
  curse("curse-26", "Second Shadow", "Life starts 2 higher. Lose 1 Mana.", { kind: "hp", n: 2 }, { kind: "mana", n: -1 }),
  curse("curse-27", "Unquiet Hymn", "Start with 2 Harmony. Lose 1 Ward.", { kind: "harmony", n: 2 }, { kind: "ward", n: -1 }),
  curse("curse-28", "Dry Well", "Gain 2 Essence. Fading rises by 1.", { kind: "essence", n: 2 }, { kind: "fading", n: 1 }),
  curse("curse-29", "Splintered Staff", "Gain 1 Mana. Lose 1 life.", { kind: "mana", n: 1 }, { kind: "hp", n: -1 }),
  curse("curse-30", "Final Bargain", "Draw 1. Fading rises by 1.", { kind: "draw", n: 1 }, { kind: "fading", n: 1 }),
];

function stampWhen<T extends { text: string }>(entry: T, index: number, cost: boolean): T & { when: MagicWhen } {
  const when = MAGIC_WHENS[index % MAGIC_WHENS.length] ?? "heal";
  const line = cost ? WHEN_LINE[when].replace("It resolves", "The cost resolves") : WHEN_LINE[when];
  const text = `${entry.text.replace(/ at the start/g, "")} ${line}`;
  return { ...entry, when, text };
}

export const BLESSINGS: BlessingDef[] = BLESSING_LIST.map((entry, index) => stampWhen(entry, index, false));
export const CURSES: CurseDef[] = CURSE_LIST.map((entry, index) => stampWhen(entry, index, true));

export function blessingById(id: string): BlessingDef | undefined {
  return BLESSINGS.find((entry) => entry.id === id);
}

export function curseById(id: string): CurseDef | undefined {
  return CURSES.find((entry) => entry.id === id);
}
