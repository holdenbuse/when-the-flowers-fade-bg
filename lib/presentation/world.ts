export type EnvironmentKey = "grand-hall" | "library" | "nature" | "crystal" | "spirit" | "royal" | "fading" | "observatory" | "final" | "treasury" | "sanctuary" | "discovery";

export interface Environment {
  key: EnvironmentKey;
  label: string;
  src: string;
  ambience: "hall" | "library" | "garden" | "crystal" | "spirit" | "royal" | "fading" | "observatory" | "throne";
  particles: "petals" | "dust" | "motes" | "wisps" | "ash" | "stars" | "embers";
  tint: string;
}

const ENVIRONMENTS: Record<EnvironmentKey, Environment> = {
  "grand-hall": { key: "grand-hall", label: "Grand Hall", src: "/art/environments/grand-hall.webp", ambience: "hall", particles: "petals", tint: "#f5d9a8" },
  library: { key: "library", label: "The Library", src: "/art/environments/library.webp", ambience: "library", particles: "dust", tint: "#f2c879" },
  nature: { key: "nature", label: "Enchanted garden", src: "/art/environments/nature.webp", ambience: "garden", particles: "petals", tint: "#d8f0b0" },
  crystal: { key: "crystal", label: "Crystal chamber", src: "/art/environments/crystal.webp", ambience: "crystal", particles: "motes", tint: "#9ff2e0" },
  spirit: { key: "spirit", label: "Quiet sanctuary", src: "/art/environments/spirit.webp", ambience: "spirit", particles: "wisps", tint: "#cfd6ff" },
  royal: { key: "royal", label: "Royal hall", src: "/art/environments/royal.webp", ambience: "royal", particles: "dust", tint: "#ffd98a" },
  fading: { key: "fading", label: "Fading corridor", src: "/art/environments/fading.webp", ambience: "fading", particles: "ash", tint: "#cfc6d6" },
  observatory: { key: "observatory", label: "Celestial observatory", src: "/art/environments/observatory.webp", ambience: "observatory", particles: "stars", tint: "#c7b8ff" },
  final: { key: "final", label: "Final chamber", src: "/art/environments/final.webp", ambience: "throne", particles: "embers", tint: "#e7a6ff" },
  treasury: { key: "treasury", label: "Treasury", src: "/art/environments/treasury.webp", ambience: "royal", particles: "dust", tint: "#ffd98a" },
  sanctuary: { key: "sanctuary", label: "Sanctuary", src: "/art/environments/sanctuary.webp", ambience: "spirit", particles: "wisps", tint: "#e7d8ff" },
  discovery: { key: "discovery", label: "Hidden chamber", src: "/art/environments/discovery.webp", ambience: "observatory", particles: "stars", tint: "#d8c8ff" },
};

export function environmentSrc(key: string): string | null {
  return key in ENVIRONMENTS ? ENVIRONMENTS[key as EnvironmentKey].src : null;
}

export function environmentFor(room: { kind: string; family: string } | null | undefined): Environment {
  if (!room) return ENVIRONMENTS["grand-hall"];
  if (room.kind === "entrance") return ENVIRONMENTS["grand-hall"];
  if (room.kind === "library") return ENVIRONMENTS.library;
  if (room.kind === "final") return ENVIRONMENTS.final;
  if (room.kind === "research") return ENVIRONMENTS.observatory;
  if (room.kind === "treasury") return ENVIRONMENTS.treasury;
  if (room.kind === "sanctuary") return ENVIRONMENTS.sanctuary;
  if (room.kind === "discovery") return ENVIRONMENTS.discovery;
  if (room.kind === "garden") return ENVIRONMENTS.nature;
  if (room.family in ENVIRONMENTS) return ENVIRONMENTS[room.family as EnvironmentKey];
  return ENVIRONMENTS.royal;
}

export const MAP_BACKDROP = "/art/environments/castle-map.webp";
export const GROUP_ART = "/art/scenes/heroes.webp";

export interface FadingStage {
  stage: 0 | 1 | 2 | 3 | 4 | 5;
  label: string;
  saturation: number;
  brightness: number;
  warmth: number;
  vignette: number;
  portraitSaturation: number;
  particles: "petals" | "mixed" | "ash";
  accent: string;
}

/** Presentation only. The engine owns the Fading value and its thresholds. */
export function fadingStage(value: number): FadingStage {
  const v = Math.max(0, Math.min(10, value));
  const t = v / 10;
  const stage: FadingStage["stage"] = v <= 2 ? 0 : v <= 4 ? 1 : v <= 6 ? 2 : v <= 8 ? 3 : v <= 9 ? 4 : 5;
  const labels = ["The castle is warm", "A cooler light", "Color is thinning", "The air grows tense", "On the edge of fading", "The flowers have faded"];
  const accents = ["#efd593", "#e3cfa0", "#c9b9d8", "#b79ad8", "#a98fc4", "#9a8aa8"];
  return {
    stage,
    label: labels[stage]!,
    saturation: 1.12 - t * 0.62,
    brightness: 1.04 - t * 0.28,
    warmth: Math.max(0, 0.22 - t * 0.32),
    vignette: 0.25 + t * 0.5,
    portraitSaturation: 1 - t * 0.3,
    particles: v <= 4 ? "petals" : v <= 7 ? "mixed" : "ash",
    accent: accents[stage]!,
  };
}
