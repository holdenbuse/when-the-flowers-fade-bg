import type { HeroId } from "@/digital/engine/types";
import { cosmeticById } from "@/lib/memories/definitions";
import type { ProfileRecord } from "@/lib/memories/types";

/** Tilly's familiar wardrobe. It opens when Best Friends Forever is earned. */
export const FAMILIARS = [
  { id: "butterfly", name: "Butterfly", src: "/art/familiars/butterfly.webp" },
  { id: "cloud", name: "Cloud", src: "/art/familiars/cloud.webp" },
  { id: "starlight", name: "Starlight sprite", src: "/art/familiars/starlight.webp" },
  { id: "fairy", name: "Flower fairy", src: "/art/familiars/fairy.webp" },
  { id: "dragon", name: "Miniature dragon", src: "/art/familiars/dragon.webp" },
] as const;

export type FamiliarId = (typeof FAMILIARS)[number]["id"];

export const FAMILIAR_UNLOCK = "achievement.emblem.starlight-familiar";

export function familiarById(id: string | null | undefined): (typeof FAMILIARS)[number] | null {
  return FAMILIARS.find((entry) => entry.id === id) ?? null;
}

export function cosmeticImage(id: string | null | undefined, category: string): string | null {
  if (!id) return null;
  const def = cosmeticById(id);
  if (!def || def.category !== category || def.representation !== "ready" || def.preview.kind !== "image") return null;
  return def.preview.value;
}

export interface SeatLook {
  sprite: string | null;
  portrait: string | null;
  familiar: string | null;
  cardBack: string | null;
  title: string | null;
  cursor: string | null;
}

/** Appearance for one hero controlled by a profile. Paths come from owned, equipped cosmetics. */
export function lookFor(profile: ProfileRecord, heroId: HeroId): SeatLook {
  const portrait = cosmeticImage(profile.equipped.outfits?.[heroId], "outfit");
  const familiar = heroId === "tilly" && profile.cosmetics[FAMILIAR_UNLOCK] ? familiarById(profile.equipped.familiarId)?.src ?? null : null;
  const share = profile.preferences.shareAccountLevel;
  const title = share && profile.equipped.titleId ? cosmeticById(profile.equipped.titleId)?.name ?? null : null;
  const cursor = profile.equipped.cursorId && cosmeticById(profile.equipped.cursorId)?.preview.value === "cursor-petal" ? "cursor-petal" : null;
  return {
    sprite: portrait ? portrait.replace("/art/outfits/", "/art/outfit-sprites/") : null,
    portrait,
    familiar,
    cardBack: cosmeticImage(profile.equipped.cardBackId, "card-back"),
    title,
    cursor,
  };
}

/** Outfit portraits a lobby may show. The character's clothes are not the private profile portrait. */
export function outfitPortraits(profile: ProfileRecord): Partial<Record<HeroId, string>> {
  const worn: Partial<Record<HeroId, string>> = {};
  for (const [hero, id] of Object.entries(profile.equipped.outfits ?? {})) {
    const src = cosmeticImage(id, "outfit");
    if (src) worn[hero as HeroId] = src;
  }
  return worn;
}
