/** The first and second thresholds belong to the individual boss. The UI
 * reads the same rules that resolve the transition. */
export const TACTICS = {
  bark: "Gains 3 Ward",
  cover: "Each surviving escort gains 2 Ward",
  thorns: "Reflects 1 damage on the next hit",
  regrow: "Heals 2 at the next enemy phase",
  unmake: "Strips 1 Ward from each hero here",
  hunger: "Unwarded heroes here lose 1 Mana",
  toll: "Unwarded heroes here lose 1 Essence",
  echo: "Next damaging action gains 1 damage",
  strike: "Next damaging action gains 2 damage",
  order: "Surviving escorts add 1 to their next attack",
  dusk: "Fading advances by 1",
  hush: "Unwarded heroes here lose their next passive round",
  prism: "Prevents the next hit",
  snare: "Unwarded heroes here draw one less card next round",
  harvest: "Removes marks and gains 1 Ward per mark, up to 3",
  shatter: "Trades all remaining Ward for up to 3 extra damage on its next attack",
} as const;

type Tactic = keyof typeof TACTICS;
export const BOSS_TACTICS: Record<string, [Tactic, Tactic]> = {
  "briar-regent": ["thorns", "bark"],
  "orchard-mourner": ["regrow", "hunger"],
  "thorn-matriarch": ["bark", "thorns"],
  "root-choir": ["cover", "regrow"],
  "bloom-that-remembers": ["echo", "thorns"],
  "green-eclipse": ["order", "dusk"],
  "prism-saint": ["bark", "prism"],
  "glass-confessor": ["hunger", "toll"],
  "shard-sovereign": ["cover", "shatter"],
  "resonant-tyrant": ["echo", "strike"],
  "mirror-cathedral": ["thorns", "shatter"],
  "unbroken-lens": ["prism", "strike"],
  "lantern-widow": ["snare", "echo"],
  "choir-of-one": ["regrow", "bark"],
  "archivist-wraith": ["snare", "hush"],
  "quiet-procession": ["hunger", "snare"],
  "memory-crown": ["order", "strike"],
  "the-unforgotten": ["toll", "dusk"],
  "banner-without-a-lord": ["cover", "strike"],
  "gilded-silence": ["hush", "strike"],
  "execution-bell": ["echo", "unmake"],
  "court-of-ash": ["echo", "dusk"],
  "last-coronation": ["order", "bark"],
  "pale-threshold": ["toll", "hunger"],
  "color-eater": ["harvest", "shatter"],
  "margin-walker": ["snare", "toll"],
  "unwritten-queen": ["echo", "hunger"],
  "second-dusk": ["dusk", "strike"],
  "still-garden": ["hunger", "dusk"],
};

export function bossPreview(id: string, phase: string) {
  const pair = BOSS_TACTICS[id];
  if (!pair) return "";
  return phase === "high" ? "At ⅔ HP • " + TACTICS[pair[0]]
    : phase === "mid" ? "At ⅓ HP • " + TACTICS[pair[1]] : "Final phase • " + TACTICS[pair[1]];
}
