import type { TreasureDef } from "@/lib/domain/types";

/** Reward text only. The app never learns the identity of a physical card. Tiers are proposed. */
export const TREASURES: TreasureDef[] = [
  {
    id: "T-ESSENCE",
    name: "Glass vial",
    tier: "common",
    instruction: "Gain 2 Essence. Enter the number yourself when you claim this.",
    complexityMin: 3,
  },
  {
    id: "T-WARD",
    name: "Pressed petal ward",
    tier: "common",
    instruction: "Gain 2 Ward. Enter the number yourself when you claim this.",
    complexityMin: 3,
  },
  {
    id: "T-AP",
    name: "Spare hour",
    tier: "rare",
    instruction: "Gain 2 AP. Enter the number yourself when you claim this.",
    complexityMin: 4,
  },
  {
    id: "T-MANA",
    name: "Arcane scrap",
    tier: "rare",
    instruction: "Gain 2 Mana. Enter the number yourself when you claim this.",
    complexityMin: 4,
  },
  {
    id: "T-EPIC",
    name: "Sunken locket",
    tier: "epic",
    instruction: "The table may grant 3 Essence and 2 Ward. Enter only the numbers you agree.",
    complexityMin: 5,
  },
  {
    id: "T-LEGEND",
    name: "Unnamed physical reward",
    tier: "legendary",
    instruction:
      "Obtain the eligible physical reward on the table. The app does not know that card. Enter any resulting numbers yourself.",
    complexityMin: 5,
  },
];
