/** Presentation lookups for enemies. Stats and behavior always come from the engine view. */

export function enemyCode(artKey: string): string {
  return artKey.replace(/^enemy-/, "").toUpperCase();
}

const available = new Set((process.env.NEXT_PUBLIC_CASTLE_SPRITES ?? "").split(","));

/** Cut-out figure for the side-view stage. */
export function enemySprite(enemy: { artKey: string; defId: string; boss: boolean }): string | null {
  const path = enemy.boss ? `/art/boss-sprites/${enemy.defId}.webp` : `/art/enemy-sprites/${enemyCode(enemy.artKey)}.webp`;
  return available.has(path) ? path : null;
}

/** Full illustration with its own background, used for intros and the codex. */
export function enemyIllustration(enemy: { artKey: string; defId: string; boss: boolean }): string {
  if (enemy.boss) return `/art/bosses/${enemy.defId}.webp`;
  return `/art/enemies/${enemyCode(enemy.artKey)}.webp`;
}

export type IntentKind = "attack" | "area" | "guard" | "heal" | "summon" | "drain" | "fading" | "buff" | "copy" | "mystery";

/** Reads an intention's public text to choose an icon. The text itself is always shown. */
export function intentKind(text: string | null, global: boolean): IntentKind {
  if (!text) return "mystery";
  const t = text.toLowerCase();
  if (/fading/.test(t)) return "fading";
  if (/summon|calls|spawn/.test(t)) return "summon";
  if (/heal|mend|restore/.test(t)) return "heal";
  if (/ward|shield|protect|guard|barrier/.test(t) && !/damage/.test(t)) return "guard";
  if (/mana|essence|discard|draw|ap\b|lose/.test(t) && !/damage/.test(t)) return "drain";
  if (/copy|repeat/.test(t)) return "copy";
  if (/next|stronger|\+\d+ damage|empower|sharpen/.test(t) && !/deal/.test(t)) return "buff";
  if (global || /each|every|all/.test(t)) return "area";
  if (/damage|strike|deal/.test(t)) return "attack";
  return "mystery";
}

export const INTENT_GLYPH: Record<IntentKind, string> = {
  attack: "sword",
  area: "sweep",
  guard: "ward",
  heal: "heal",
  summon: "summon",
  drain: "mana",
  fading: "fading",
  buff: "momentum",
  copy: "echo",
  mystery: "eye",
};

/** The first number in an intention's text, shown on the badge. Purely a display of written text. */
export function intentNumber(text: string | null): string | null {
  const match = text?.match(/(\d+)\s*damage/i) ?? text?.match(/(\d+)/);
  return match ? match[1]! : null;
}
