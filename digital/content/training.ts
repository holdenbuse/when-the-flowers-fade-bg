import type { DigitalSettings, HeroId } from "@/digital/engine/types";
import { HEROES } from "@/lib/presentation/heroes";

/** Every lesson uses the same short castle. The hero, the seed, and the lesson text are what change. */
export const TRAINING_SETTINGS: DigitalSettings = { difficulty: 1, complexity: 1, durationRooms: 4 };

export interface TrainingPreset {
  heroId: HeroId;
  seed: string;
  title: string;
  lesson: string;
}

const LESSON: Record<HeroId, string> = {
  orin: "Orin plants Growth. This short castle lets you try that mark. It is not written into the Book of Memories.",
  rowan: "Rowan turns marks into Resonance and Mana. This short castle lets you try that conversion. It is not written into the Book of Memories.",
  mira: "Mira wards and heals. This short castle lets you try keeping someone standing. It is not written into the Book of Memories.",
  tilly: "Tilly spreads Radiance and Harmony, and Pip can guard a friend. This short castle lets you try that. It is not written into the Book of Memories.",
  "white-prince": "The White Prince spends Momentum. This short castle lets you try building it and cashing it in. It is not written into the Book of Memories.",
  arthur: "Arthur records a category and can echo it. This short castle lets you try that memory. It is not written into the Book of Memories.",
  "old-stranger": "The Old Stranger reads an intention and spends Fate. This short castle lets you try that forecast. It is not written into the Book of Memories.",
};

export const TRAINING_PRESETS: TrainingPreset[] = (Object.keys(HEROES) as HeroId[]).map((heroId) => ({
  heroId,
  seed: `training-${heroId}`,
  title: `${HEROES[heroId].name}'s lesson`,
  lesson: LESSON[heroId],
}));

export function trainingPreset(heroId: string | undefined): TrainingPreset | undefined {
  return TRAINING_PRESETS.find((preset) => preset.heroId === heroId);
}
