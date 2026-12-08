export interface CharacterDef {
  id: string;
  name: string;
  summary: string;
}

/**
 * Seven playable characters. Every character uses the same five resources.
 * Innate effects stay on the physical character card and are never resolved here.
 * Every character is available at every adventure complexity.
 */
export const CHARACTERS: CharacterDef[] = [
  { id: "orin", name: "Orin", summary: "A keeper of living flowers. Innate abilities stay on the physical character card." },
  { id: "rowan", name: "Rowan", summary: "A crystal-marked wanderer. Innate abilities stay on the physical character card." },
  { id: "mira", name: "Mira", summary: "A guardian of the party. Innate abilities stay on the physical character card." },
  { id: "tilly", name: "Tilly", summary: "A companion with a familiar at her side. Innate abilities stay on the physical character card." },
  { id: "white-prince", name: "White Prince", summary: "A pale heir of the castle. Innate abilities stay on the physical character card." },
  { id: "old-stranger", name: "Old Stranger", summary: "A traveler who has walked this castle before. Innate abilities stay on the physical character card." },
  { id: "arthur", name: "Arthur", summary: "A knight who remembers the hall. Innate abilities stay on the physical character card." },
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
