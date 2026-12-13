import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";
import { CARD_BY_ID, CARDS, HERO_NAME } from "@/digital/content/cards";
import { TREASURES } from "@/digital/content/treasures";
import type { HeroId } from "@/digital/engine/types";
import { artFor, artSrc } from "@/lib/presentation/cards";
import { enemyIllustration } from "@/lib/presentation/enemies";
import { STORIES } from "@/lib/presentation/stories";
import { environmentSrc } from "@/lib/presentation/world";
import { HERO_IDS } from "@/lib/memories/types";

export interface CollectionEntry {
  category: string;
  id: string;
  name: string;
  art: string | null;
  detail: string;
}

export interface CollectionCategory {
  id: string;
  label: string;
  rule: string;
  entries: CollectionEntry[];
}

const ROOM_KINDS = [
  { id: "entrance", name: "Entrance", art: "grand-hall" },
  { id: "library", name: "Library", art: "library" },
  { id: "combat", name: "Combat", art: "nature" },
  { id: "research", name: "Research", art: "observatory" },
  { id: "risk", name: "Risk", art: "fading" },
  { id: "final", name: "Final chamber", art: "final" },
  { id: "minor", name: "Minor encounter", art: "nature" },
  { id: "elite", name: "Elite encounter", art: "crystal" },
  { id: "sanctuary", name: "Sanctuary", art: "spirit" },
  { id: "garden", name: "Garden", art: "nature" },
  { id: "treasury", name: "Treasury", art: "royal" },
  { id: "discovery", name: "Discovery", art: "observatory" },
];

let cached: CollectionCategory[] | null = null;

export function collectionCategories(): CollectionCategory[] {
  if (cached) return cached;
  const cards = (category: string, label: string, rule: string, match: (card: (typeof CARDS)[number]) => boolean): CollectionCategory => ({
    id: category,
    label,
    rule,
    entries: CARDS.filter(match).map((card) => ({
      category,
      id: card.id,
      name: card.name,
      art: artSrc(artFor(card)),
      detail: card.text,
    })),
  });
  cached = [
    {
      id: "characters",
      label: "Characters",
      rule: "A character is discovered when you control them in an adventure.",
      entries: HERO_IDS.map((id) => ({ category: "characters", id, name: HERO_NAME[id], art: `/art/characters/${id}.webp`, detail: "" })),
    },
    cards("foundations", "Foundations", "A card is discovered when you acquire it or draw it during an adventure. Opening the Codex does not count.", (card) => card.collection === "Foundations"),
    cards("arcane", "Arcane Archives", "Discovered when the card enters your deck, hand, or discard through play.", (card) => card.collection === "Arcane Archives"),
    cards("artificer", "Artificer's Collection", "Discovered when the card is acquired through play.", (card) => card.collection === "Artificer's Collection"),
    cards("forbidden", "Forbidden Wing", "Discovered when the card is acquired through play.", (card) => card.collection === "Forbidden Wing"),
    cards("legendary", "Legendary Collection", "Discovered when the card is acquired through play.", (card) => card.collection === "Legendary Collection"),
    cards("abilities", "Character abilities", "Discovered when that ability is in your deck or you play it.", (card) => Boolean(card.owner) && (card.collection === "Starter" || card.collection === "Personal") && card.kind !== "evolution"),
    cards("equipment", "Equipment", "Discovered when you acquire the equipment.", (card) => card.kind === "equipment"),
    cards("evolutions", "Evolutions", "Discovered when you evolve a card into it.", (card) => card.kind === "evolution"),
    cards("corruption", "Corruption", "Discovered when a corruption card is drawn into an adventure.", (card) => card.kind === "corruption"),
    {
      id: "enemies",
      label: "Enemies",
      rule: "An enemy is discovered when your party encounters that enemy.",
      entries: ENEMIES.map((enemy) => ({ category: "enemies", id: enemy.id, name: enemy.name, art: enemyIllustration({ artKey: enemy.artKey, defId: enemy.id, boss: false }), detail: enemy.specialty })),
    },
    {
      id: "bosses",
      label: "Bosses",
      rule: "A boss is discovered when your party faces that boss.",
      entries: BOSSES.map((boss) => ({ category: "bosses", id: boss.id, name: boss.name, art: enemyIllustration({ artKey: boss.id, defId: boss.id, boss: true }), detail: boss.publicBlurb })),
    },
    {
      id: "rooms",
      label: "Room types",
      rule: "A room type is discovered when one of your characters enters it.",
      entries: ROOM_KINDS.map((room) => ({ category: "rooms", id: room.id, name: room.name, art: environmentSrc(room.art), detail: "" })),
    },
    {
      id: "treasures",
      label: "Treasures",
      rule: "A treasure is discovered when a hero claims it. The record is permanent. The effect lasts for that adventure only.",
      entries: TREASURES.map((treasure) => ({
        category: "treasures",
        id: treasure.id,
        name: treasure.name,
        art: environmentSrc(treasure.rarity === "legendary" ? "final" : treasure.rarity === "epic" ? "crystal" : treasure.rarity === "rare" ? "observatory" : treasure.rarity === "uncommon" ? "library" : "grand-hall"),
        detail: `${treasure.rarity}. ${treasure.text}`,
      })),
    },
    {
      id: "stories",
      label: "Stories",
      rule: "A story is discovered by playing an adventure that tells it. Winning it is a separate accomplishment.",
      entries: STORIES.map((story) => ({ category: "stories", id: story.id, name: story.title, art: environmentSrc(story.art), detail: story.motivation })),
    },
  ];
  return cached;
}

export function catalogStamp(): string {
  return collectionCategories().map((category) => `${category.id}:${category.entries.length}`).join("|");
}

export function entryById(category: string, id: string): CollectionEntry | null {
  return collectionCategories().find((entry) => entry.id === category)?.entries.find((entry) => entry.id === id) ?? null;
}

export function cardCategory(defId: string): string | null {
  const card = CARD_BY_ID.get(defId);
  if (!card) return null;
  if (card.kind === "corruption") return "corruption";
  if (card.kind === "evolution") return "evolutions";
  if (card.kind === "equipment") return "equipment";
  if (card.collection === "Foundations") return "foundations";
  if (card.collection === "Arcane Archives") return "arcane";
  if (card.collection === "Artificer's Collection") return "artificer";
  if (card.collection === "Forbidden Wing") return "forbidden";
  if (card.collection === "Legendary Collection") return "legendary";
  if (card.owner && (card.collection === "Starter" || card.collection === "Personal")) return "abilities";
  return null;
}

export function categoriesForCard(defId: string): string[] {
  const card = CARD_BY_ID.get(defId);
  if (!card) return [];
  const categories: string[] = [];
  const primary = cardCategory(defId);
  if (primary) categories.push(primary);
  if (card.owner && card.kind !== "evolution" && card.kind !== "corruption" && primary !== "abilities") categories.push("abilities");
  if (card.kind === "equipment" && primary !== "equipment") categories.push("equipment");
  return [...new Set(categories)];
}

export const REQUIRED_COLLECTIONS = ["characters", "foundations", "arcane", "artificer", "forbidden", "legendary", "abilities", "equipment", "evolutions", "corruption", "enemies", "bosses", "rooms", "treasures", "stories"];

export function storyCount(): number {
  return STORIES.length;
}

export function isHero(id: string): id is HeroId {
  return HERO_IDS.includes(id as HeroId);
}
