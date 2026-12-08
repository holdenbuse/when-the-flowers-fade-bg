import type { ActionTag, EnemyDef, Family, Rarity } from "@/lib/domain/types";

const SPECIFIED = new Set(["C03", "S07", "R06", "S01", "N01", "N03"]);
const LEADERS = new Set(["N10", "C10", "S10", "R10", "F10"]);

function rarityFor(id: string, hp: number): Rarity {
  if (LEADERS.has(id) || hp >= 22) return "elite";
  if (hp >= 16) return "rare";
  if (hp >= 10) return "uncommon";
  return "common";
}

function blurb(name: string, family: Family): string {
  const place: Record<Family, string> = {
    nature: "among the spent gardens",
    crystal: "in the fractured glass",
    spirit: "where the halls remember",
    royal: "beneath a faded banner",
    fading: "at the edge of the color",
  };
  return `${name} is encountered ${place[family]}.`;
}

function enemy(
  id: string,
  name: string,
  hp: number,
  family: Family,
  specialty: string,
  actions: string[],
  personality: ActionTag[],
): EnemyDef {
  return {
    id,
    name,
    family,
    baseHp: hp,
    specialty,
    publicBlurb: blurb(name, family),
    artKey: `enemy-${id.toLowerCase()}`,
    role: specialty,
    rarity: rarityFor(id, hp),
    budget: Math.max(2, Math.round(hp / 3)),
    personality,
    actions,
    mappingStatus: SPECIFIED.has(id) ? "specified" : "proposed",
    minor: hp <= 7,
  };
}

/**
 * Names, base HP, and specialties are the manual's concept catalog.
 * Only the six fixture action lists are specified. Every other mapping is proposed.
 */
export const ENEMIES: EnemyDef[] = [
  enemy("N01", "Withered Bloom", 6, "nature", "Party debuffs", ["A01", "A02", "X01", "X03"], ["resourceDrain"]),
  enemy("N02", "Thornling", 5, "nature", "Small frequent attacks", ["A01", "A02", "A03"], ["damage"]),
  enemy("N03", "Hollow Treant", 18, "nature", "Ward / protection", ["A01", "D01", "D03", "D06", "D07"], ["protect"]),
  enemy("N04", "Briar Stalker", 10, "nature", "Vulnerable targets", ["A01", "A04", "A05"], ["damage"]),
  enemy("N05", "Weeping Willow", 16, "nature", "Mana drain", ["A01", "X01", "X05", "X09"], ["resourceDrain"]),
  enemy("N06", "Rotcap", 8, "nature", "Healing disruption", ["A01", "S05", "X01", "D04"], ["cleanse", "resourceDrain"]),
  enemy("N07", "Rootbound Knight", 15, "nature", "Defense / retaliation", ["A01", "A05", "D01", "D06"], ["protect", "damage"]),
  enemy("N08", "Blossom Mimic", 12, "nature", "Copy eligible actions", ["A01", "S06", "A02"], ["copy"]),
  enemy("N09", "Pale Dryad", 14, "nature", "Ally healing", ["A01", "S01", "D02", "S08"], ["heal"]),
  enemy("N10", "Heart of the Bramble", 22, "nature", "Summon / empower", ["A01", "S02", "S04", "S10"], ["summon", "buffDamage"]),
  enemy("C01", "Crystal Wisp", 6, "crystal", "Mana disruption", ["A02", "X01", "X06"], ["resourceDrain"]),
  enemy("C02", "Shardling", 7, "crystal", "Magical power", ["A01", "A07", "A08"], ["damage"]),
  enemy("C03", "Crystal Guardian", 20, "crystal", "Defense / attack", ["A01", "A02", "A08", "D01", "D02", "D04", "D07"], ["damage", "protect"]),
  enemy("C04", "Fractured Sentinel", 14, "crystal", "Low-health escalation", ["A01", "A04", "A08"], ["damage"]),
  enemy("C05", "Prism Weaver", 12, "crystal", "Mark manipulation", ["A01", "D04", "S05", "X02"], ["cleanse", "mark"]),
  enemy("C06", "Mirror Construct", 13, "crystal", "Reflection", ["A01", "D10", "A05"], ["damage"]),
  enemy("C07", "Amethyst Watcher", 11, "crystal", "Damage buffs", ["A01", "S02", "S07"], ["buffDamage"]),
  enemy("C08", "Resonant Colossus", 26, "crystal", "Charged attacks", ["A01", "A08", "S07", "D01"], ["damage", "buffDamage"]),
  enemy("C09", "Glass Revenant", 9, "crystal", "Escalates when weakened", ["A01", "A04", "A08"], ["damage"]),
  enemy("C10", "The Crystalline Eye", 17, "crystal", "Coordination", ["A01", "S02", "S09", "S10"], ["buffDamage"]),
  enemy("S01", "Forgotten Spirit", 8, "spirit", "Physical Fading pressure", ["A02", "F01", "F02", "F03", "F05"], ["fadingInstruction", "resourceDrain"]),
  enemy("S02", "Wandering Soul", 6, "spirit", "Attack / support", ["A01", "A02", "S02", "S03"], ["damage", "buffDamage"]),
  enemy("S03", "Silent Mourner", 10, "spirit", "Physical discard", ["A01", "X03", "X08"], ["resourceDrain"]),
  enemy("S04", "Echo of Yesterday", 12, "spirit", "Repeat prior action", ["A01", "S06"], ["copy"]),
  enemy("S05", "Memory Thief", 11, "spirit", "Resource drain", ["A01", "X01", "X05", "X10"], ["resourceDrain"]),
  enemy("S06", "Hollow Apparition", 9, "spirit", "Temporary protection", ["A02", "D01", "D08"], ["protect"]),
  enemy("S07", "Forgotten Scholar", 13, "spirit", "Heal / empower", ["A01", "S01", "S02", "S05", "S08"], ["heal", "buffDamage"]),
  enemy("S08", "The Faceless", 16, "spirit", "Unpredictable intentions", ["A01", "A02", "A03", "X02"], ["damage"]),
  enemy("S09", "Phantom Conductor", 15, "spirit", "Extra actions", ["A01", "S06", "S09"], ["copy"]),
  enemy("S10", "Keeper of Lost Memories", 23, "spirit", "Sequence manipulation", ["A01", "S06", "S09", "S10"], ["copy", "buffDamage"]),
  enemy("R01", "Fallen Squire", 8, "royal", "Basic offense", ["A01", "A02"], ["damage"]),
  enemy("R02", "Hollow Knight", 14, "royal", "Attack / defense", ["A01", "A05", "D01"], ["damage", "protect"]),
  enemy("R03", "Royal Phantom", 16, "royal", "Targets unprotected players", ["A01", "A04", "A06"], ["damage"]),
  enemy("R04", "Crownless Guard", 18, "royal", "Ally protection", ["A01", "D03", "D07"], ["protect"]),
  enemy("R05", "Forgotten Jester", 10, "royal", "Unpredictable targeting", ["A01", "A03", "A02"], ["damage"]),
  enemy("R06", "Palace Enchanter", 12, "royal", "Damage amplification", ["A01", "S02", "S03", "S07", "S10"], ["buffDamage"]),
  enemy("R07", "Withered Bishop", 14, "royal", "Healing / cleansing", ["A01", "S01", "S05", "D04"], ["heal", "cleanse"]),
  enemy("R08", "Golden Executioner", 20, "royal", "Charged heavy attacks", ["A01", "A08", "A10"], ["damage"]),
  enemy("R09", "The False Prince", 19, "royal", "Copies royal actions", ["A01", "S06", "A08"], ["copy", "damage"]),
  enemy("R10", "Crown of the Forsaken", 24, "royal", "Command / empower", ["A01", "S02", "S10", "S09"], ["buffDamage"]),
  enemy("F01", "Fading Fragment", 5, "fading", "Physical Fading pressure", ["A02", "F01"], ["fadingInstruction"]),
  enemy("F02", "Colorless Flower", 8, "fading", "Removes marks", ["A01", "D04", "S05"], ["cleanse"]),
  enemy("F03", "Ashen Wanderer", 12, "fading", "Resource drain", ["A01", "X02", "X05"], ["resourceDrain"]),
  enemy("F04", "The Unwritten", 10, "fading", "Draw disruption", ["A01", "X03", "X08"], ["resourceDrain"]),
  enemy("F05", "Petalless One", 14, "fading", "Resource-spending pressure", ["A01", "X02", "X05", "X10"], ["resourceDrain"]),
  enemy("F06", "Empty Vessel", 17, "fading", "Absorbs enemy power", ["A01", "S06", "D02"], ["copy", "heal"]),
  enemy("F07", "The Last Whisper", 11, "fading", "Physical Fading choices", ["A02", "F01", "F02"], ["fadingInstruction"]),
  enemy("F08", "Fractured Reality", 19, "fading", "Temporary combat rules", ["A01", "X04", "X06"], ["resourceDrain"]),
  enemy("F09", "Herald of the End", 22, "fading", "Escalating pressure", ["A02", "F01", "F06", "A10"], ["fadingInstruction", "damage"]),
  enemy("F10", "Embodiment of Silence", 28, "fading", "Multi-resource disruption", ["A01", "X01", "X07", "X09", "X10"], ["resourceDrain"]),
];

export const FIXTURE_ENEMY_IDS = ["C03", "S07", "R06", "S01", "N01", "N03"] as const;

export function enemyById(id: string): EnemyDef | undefined {
  return ENEMIES.find((entry) => entry.id === id);
}
