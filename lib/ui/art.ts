import { characterById } from "@/lib/domain/characters";

/** WebP paths are the files a person can replace. SVG paths are the built-in fallback. */
export function artworkSources(artKey: string | null | undefined, boss = false): string[] {
  if (!artKey) return [];
  if (boss || artKey.startsWith("boss-")) {
    const id = artKey.replace(/^boss-/, "");
    return [`/art/bosses/${id}.webp`, `/art/bosses/${id}.svg`, `/art/enemies/boss-${id}.svg`, `/art/enemies/${artKey}.svg`];
  }
  if (characterById(artKey)) return [`/art/characters/${artKey}.webp`, `/art/characters/${artKey}.svg`];
  const id = artKey.startsWith("enemy-") ? artKey.slice("enemy-".length).toUpperCase() : artKey;
  return [`/art/enemies/${id}.webp`, `/art/enemies/enemy-${id.toLowerCase()}.svg`];
}
