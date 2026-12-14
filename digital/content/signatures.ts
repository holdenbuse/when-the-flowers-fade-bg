/** One signature per hero. The engine applies these once, after three meaningful uses, and only while Advanced Magic is on. */
export const SIGNATURES: { heroId: string; name: string; text: string }[] = [
  { heroId: "orin", name: "Bloom", text: "After Orin applies Growth three times, Bloom deals 3 damage and applies up to 2 Growth, once." },
  { heroId: "rowan", name: "Refraction", text: "After Rowan converts marks into Resonance three times, Refraction turns up to 2 marks into Resonance, or deals 2 if none remain, once." },
  { heroId: "mira", name: "Kept Light", text: "After Mira heals actual missing HP three times, Kept Light heals 4 and grants 2 Ward to the most wounded ally here, once. In solo play, Mira qualifies." },
  { heroId: "tilly", name: "Familiar Chorus", text: "After Tilly applies Radiance three times, Familiar Chorus grants 2 Ward and 1 Harmony, once. The Harmony is not spent, so it credits no Essence." },
  { heroId: "white-prince", name: "Measured Charge", text: "After the White Prince uses Momentum to grant Ward three times, Measured Charge spends the Momentum he has and deals 2 plus that amount, once." },
  { heroId: "arthur", name: "Faithful Copy", text: "After Arthur records a category three times, Faithful Copy repeats that category for 3 and clears the record, once. With no record, it deals 2." },
  { heroId: "old-stranger", name: "Read Ahead", text: "After the Old Stranger reads the forecast three times, Read Ahead deals 2 and gains 1 Fate, once." },
];
