export interface CharacterCounterDef {
  id: string;
  label: string;
  initial: number;
}

export interface CharacterDef {
  id: string;
  name: string;
  summary: string;
  counters: CharacterCounterDef[];
}

/**
 * Seven playable characters. Counter slots are storage only.
 * Innate effects stay OPEN and are never resolved by the app.
 */
export const CHARACTERS: CharacterDef[] = [
  {
    id: "orin",
    name: "Orin",
    summary: "Petals and state. The app stores the counters and does not resolve Orin's innate effects.",
    counters: [
      { id: "petals", label: "Petals", initial: 0 },
      { id: "state", label: "State", initial: 0 },
    ],
  },
  {
    id: "rowan",
    name: "Rowan",
    summary: "Crystals. The app stores the counter and does not resolve Rowan's innate effects.",
    counters: [{ id: "crystals", label: "Crystals", initial: 0 }],
  },
  {
    id: "mira",
    name: "Mira",
    summary: "Protection and healing. Keep manual notes. The app does not resolve Mira's innate effects.",
    counters: [],
  },
  {
    id: "tilly",
    name: "Tilly",
    summary: "Familiar stance. The app stores the counter and does not resolve Tilly's innate effects.",
    counters: [{ id: "familiarStance", label: "Familiar stance", initial: 0 }],
  },
  {
    id: "white-prince",
    name: "White Prince",
    summary: "Momentum. The app stores the counter and does not resolve the White Prince's innate effects.",
    counters: [{ id: "momentum", label: "Momentum", initial: 0 }],
  },
  {
    id: "old-stranger",
    name: "Old Stranger",
    summary: "Fate. The app stores the counter and does not resolve the Old Stranger's innate effects.",
    counters: [{ id: "fate", label: "Fate", initial: 0 }],
  },
  {
    id: "arthur",
    name: "Arthur",
    summary: "Memory and Echo. The app stores the counters and does not resolve Arthur's innate effects.",
    counters: [
      { id: "memory", label: "Memory", initial: 0 },
      { id: "echo", label: "Echo", initial: 0 },
    ],
  },
];

export function characterById(id: string | null | undefined): CharacterDef | null {
  if (!id) return null;
  return CHARACTERS.find((character) => character.id === id) ?? null;
}

export const FAMILY_COLORS: Record<string, string> = {
  nature: "#3f6b4e",
  crystal: "#2f6f78",
  spirit: "#7d7594",
  royal: "#7a3e46",
  fading: "#3c3550",
};
