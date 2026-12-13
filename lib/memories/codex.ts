import { ACCOUNT_CURVE, DIFFICULTY_MULTIPLIERS, DIFFICULTY_NAMES, MIGRATION_POLICY, XP_REWARDS } from "@/lib/memories/config";
import { formatXp, xpForNextLevel } from "@/lib/memories/levels";

export function progressionCodex(): { title: string; body: string }[] {
  const samples = [1, 5, 10, 25, 50, 100, 1000]
    .map((level) => `Level ${level} needs ${formatXp(xpForNextLevel(level, ACCOUNT_CURVE))} XP for the next level.`)
    .join(" ");
  const rewards = Object.entries(XP_REWARDS).map(([kind, xp]) => `${kind.replace(/-/g, " ")} ${xp}`).join(", ");
  const multipliers = Object.entries(DIFFICULTY_MULTIPLIERS)
    .map(([level, points]) => `${DIFFICULTY_NAMES[Number(level)] ?? level} ${(points / 100).toFixed(2)}×`)
    .join(", ");
  return [
    { title: "Automatic player profiles", body: "Opening the game creates a private profile and keeps it with a browser credential. No email, password, or outside account is required. A display name is not a way to sign in." },
    { title: "Profile recovery", body: "A recovery credential can reopen a profile after this browser's data is cleared. Clearing the browser removes access unless another device is linked or the recovery credential was saved." },
    { title: "Device linking", body: "A transfer code works once, expires quickly, and links another phone, tablet, or computer to this profile. It does not open anyone else's profile." },
    { title: "Account experience", body: `Account level starts at 1 and has no maximum. The next level costs ${ACCOUNT_CURVE.base} + ${ACCOUNT_CURVE.linear}×level + ${ACCOUNT_CURVE.quadratic}×level². ${samples}` },
    { title: "Character mastery", body: "Orin, Rowan, Mira, Tilly, the White Prince, Arthur, and the Old Stranger each keep a separate mastery record. Mastery uses its own curve. It currently matches the account curve and can be balanced separately." },
    { title: "Unlimited leveling", body: "Extra experience carries into the next level. Several levels can arrive together. After level 1,000, every further 500 levels awards the next Eternal Prestige rank." },
    { title: "XP requirements", body: samples },
    { title: "Difficulty multipliers", body: multipliers },
    { title: "Achievements", body: "Achievements record verified play. Challenges the engine cannot yet prove stay marked planned and are not awarded. Opening this Codex does not discover the collection." },
    { title: "Collection discoveries", body: "The collection book counts the live catalog. A completion you already earned stays earned if a later update adds more cards, enemies, or stories." },
    { title: "Cosmetic rewards", body: "Cosmetics never change cards, damage, health, costs, or enemy behavior. A reward whose artwork is not drawn yet stays owned and shows its name. It cannot be equipped until a representation exists." },
    { title: "Multiplayer progression", body: "Each person earns account experience once for a shared accomplishment. Mastery is recorded for each hero they actually controlled. One person playing six heroes is one player." },
    { title: "Character selection", body: "In a shared lobby each person chooses an available hero. Two people cannot reserve the same hero. The host can also play extra heroes on the same device." },
    { title: "Character ownership", body: "Only the profile assigned to a hero can act for that hero, except where the existing rules let another hero help. Moving a hero later does not move experience already earned." },
    { title: "Reconnection", body: "Returning with the same browser credential restores the profile, the lobby or adventure, and the heroes that profile controls." },
    { title: "Combat stays fair", body: `Account level, mastery, titles, badges, cosmetics, achievements, and the collection book do not change hit points, mana, action points, essence, cards, or ability strength. Current rewards: ${rewards}. ${MIGRATION_POLICY}` },
  ];
}
