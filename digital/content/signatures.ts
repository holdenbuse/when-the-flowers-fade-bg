/** One signature per hero. Three uses prepare it. It costs 1 Essence, resolves once, and stays hidden while Advanced Magic is off. */
export const SIGNATURES: { heroId: string; name: string; text: string }[] = [
  { heroId: "orin", name: "Bloom", text: "After Orin applies Growth three times, Bloom costs 1 Essence, deals 4, and applies up to 2 Growth, once." },
  { heroId: "rowan", name: "Refraction", text: "After Rowan converts marks into Resonance three times, Refraction costs 1 Essence and turns up to 3 marks into Resonance, or deals 3 if none remain, once." },
  { heroId: "mira", name: "Kept Light", text: "After Mira heals actual missing HP three times, Kept Light costs 1 Essence, heals 5, and grants 3 Ward to the most wounded ally here, once. In solo play, Mira qualifies." },
  { heroId: "tilly", name: "Familiar Chorus", text: "After Tilly applies Radiance three times, Familiar Chorus costs 1 Essence, grants 3 Ward, and adds 2 Harmony, once. The Harmony is not spent, so it credits no Essence." },
  { heroId: "white-prince", name: "Measured Charge", text: "After the White Prince uses Momentum to grant Ward three times, Measured Charge costs 1 Essence, spends the Momentum he has, and deals 3 plus that amount, once. The Momentum spent is at most 3." },
  { heroId: "arthur", name: "Faithful Copy", text: "After Arthur records a category three times, Faithful Copy costs 1 Essence, repeats that category for 4, and clears the record, once. With no record, it deals 3." },
  { heroId: "old-stranger", name: "Read Ahead", text: "After the Old Stranger reads the forecast three times, Read Ahead costs 1 Essence, deals 3, and gains 1 Fate, once." },
];
