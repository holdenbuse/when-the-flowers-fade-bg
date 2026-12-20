import type { HeroId } from "@/digital/engine/types";

export interface PassiveDef {
  name: string;
  text: string;
  conditions: string;
  frequency: string;
  resources: string;
  targets: string;
  reset: string;
  restrictions: string;
  example: string;
}

export const PASSIVES: Record<HeroId, PassiveDef> = {
  mira: {
    name: "Gentle Lantern",
    text: "Once each combat round, the first time Mira grants Ward, the character who received it also heals 1. Solo play counts Mira as her own ally.",
    conditions: "Mira plays or triggers a card that grants at least 1 Ward.",
    frequency: "Once each combat round. Exploring a quiet room does not refresh it.",
    resources: "No extra cost. The Ward comes from the card or from Defend.",
    targets: "Whoever received the Ward.",
    reset: "At the start of the next combat round.",
    restrictions: "Does nothing while her innate ability is silenced. A second Ward grant in the same round does not heal again.",
    example: "Mira plays Lantern Ray on herself for 2 Ward. She heals 1. A later Ward card this round grants Ward and no healing.",
  },
  "white-prince": {
    name: "Royal Momentum",
    text: "Once each combat round, the first time the White Prince deals damage with a card, he gains 1 Momentum, up to 3. At full Momentum he gains 1 Ward if unprotected. Momentum stays until spent.",
    conditions: "A card he plays deals at least 1 damage.",
    frequency: "Once each combat round.",
    resources: "Momentum, cap 3. It is not refreshed by ending a round.",
    targets: "Himself.",
    reset: "The once-a-round limit resets when the next combat round begins. Momentum itself remains.",
    restrictions: "A basic Strike does not grant Momentum. Silenced: no Momentum from the passive.",
    example: "Opening Feint deals 2 and grants 1 Momentum. A second damaging card this round does not grant another.",
  },
  tilly: {
    name: "Pip the Familiar",
    text: "Once each combat round, the first time Tilly applies Radiance, Pip grants 1 Ward to the chosen ally, or to Tilly when she is alone.",
    conditions: "A card applies at least 1 Radiance, or consumes Radiance.",
    frequency: "Once each combat round.",
    resources: "No extra cost.",
    targets: "The ally chosen for the card, otherwise Tilly.",
    reset: "Next combat round.",
    restrictions: "Does not chain off the Ward it just granted. Silenced: Pip stays quiet.",
    example: "Radiant Harmony applies 1 Radiance. Pip gives Tilly 1 Ward. Harmony may still rise from the mark rule, separately.",
  },
  rowan: {
    name: "Resonant Core",
    text: "Converting marks grants up to 2 Ward. A full block counters for 3. Once each combat round, the first time Rowan converts marks into Resonance, he gains 1 Mana, up to the Mana cap.",
    conditions: "A convert effect moves at least 1 mark into Resonance.",
    frequency: "Once each combat round.",
    resources: "Mana, cap 5 under the current economy.",
    targets: "Himself.",
    reset: "Next combat round.",
    restrictions: "No Mana if he is already at the cap, or if the conversion moved nothing. Silenced: no Mana.",
    example: "Crystal Resonance turns 1 Growth into Resonance and deals 3. Rowan gains 1 Mana.",
  },
  orin: {
    name: "Petalkeeper",
    text: "Once each combat round, the first time Orin applies Growth, he gains 1 Petal, up to 3. When an ally consumes a mark, they may ask Orin to spend 1 Petal to heal that ally 1. That heal can happen once each combat round.",
    conditions: "Orin applies at least 1 Growth. The heal needs a mark consumption and a spare Petal.",
    frequency: "One Petal from the passive each combat round. One Petal heal each combat round.",
    resources: "Petals, cap 3. They last between rounds.",
    targets: "The character who consumed the mark.",
    reset: "Both limits reset at the next combat round. Petals remain.",
    restrictions: "Silenced: no new Petal. A Petal is not spent unless the player chooses it.",
    example: "Wild Growth deals 2 and applies 2 Growth. Orin gains 1 Petal. Petalcraft can then consume that Growth.",
  },
  arthur: {
    name: "Recorder",
    text: "Once each combat round, Arthur records one category from a resolved card: Damage, Ward, Heal, or Mark. If he already holds a different category, he chooses whether to keep it or replace it. The record lasts until he replaces it. Echo the Minute reproduces the stored category in a small way: 3 damage, 3 Ward, 3 healing, or 1 Growth. With nothing recorded, the echo deals 2. In solo play he records his own cards. With allies, he records an ally's card, not his own.",
    conditions: "A qualifying card resolves with at least one of those categories.",
    frequency: "One recording choice each combat round. The stored category persists across rounds.",
    resources: "No cost to record. Echo is a card.",
    targets: "The echo uses Arthur's later target.",
    reset: "The once-a-round choice resets next combat round. The memory does not.",
    restrictions: "Silenced: he cannot record. He does not record his own card while an ally is in the party.",
    example: "An ally deals damage and grants Ward. Arthur chooses Damage. Later, Echo the Minute deals 3.",
  },
  "old-stranger": {
    name: "Foresight",
    text: "Once each combat round, during the action phase, the Old Stranger may read the committed forecast and gain 1 Fate, up to 3. He may also spend 1 Fate once each combat round to delay one enemy intention in his room until the next combat round. Fate remains until a card or that delay spends it.",
    conditions: "Read: the action phase of a combat round. Delay: an enemy in his room has an intention, and he has at least 1 Fate.",
    frequency: "One reading and one delay each combat round.",
    resources: "Fate, cap 3.",
    targets: "Delay: one enemy in his room. Reading shows forecasts he is allowed to see.",
    reset: "Both uses reset next combat round. Fate remains. Quiet rooms do not refresh either use.",
    restrictions: "He cannot read the forecast twice, and he cannot delay the same round twice. Silenced: he cannot read. Delay still spends Fate if it is used.",
    example: "He reads the forecast, gains 1 Fate, then spends it to push a heavy attack into the next round.",
  },
};
