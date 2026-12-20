import type { PresentedEvent } from "@/digital/server/view";
import type { SfxKey } from "@/lib/presentation/audio";
import { collectionOf, defOf } from "@/lib/presentation/cards";
import { TREASURES } from "@/digital/content/treasures";

/**
 * A cue is a presentation of one engine event that already happened.
 * Cues never compute an outcome. Amounts are copied from the event.
 */
export type CueKind =
  | "damage" | "absorb" | "heal" | "ward" | "mark" | "consume" | "convert" | "passive" | "harmony" | "fading"
  | "enemy-down" | "hero-down" | "enemy-act" | "fizzle" | "spawn" | "restore" | "move" | "buy" | "evolve"
  | "draw" | "discard" | "boss-phase" | "round" | "victory" | "defeat" | "reaction" | "cast" | "summon" | "regen" | "prevent" | "reward" | "objective" | "loss" | "redirect" | "corruption" | "rescue" | "equip" | "gift";

export interface Cue {
  id: number;
  kind: CueKind;
  targetId?: string;
  sourceId?: string;
  amount?: number;
  absorbed?: number;
  tone?: string;
  label?: string;
  text: string;
  sfx?: SfxKey;
  major?: boolean;
}

function markTone(text: string): string {
  if (/radiance/i.test(text)) return "radiance";
  if (/resonance/i.test(text)) return "resonance";
  return "growth";
}

function passiveCue(event: PresentedEvent): Pick<Cue, "tone" | "label" | "sfx"> {
  const text = event.text;
  if (/Momentum/.test(text)) return { tone: "momentum", label: "+1 Momentum", sfx: "momentum" };
  if (/spends 1 Petal/.test(text)) return { tone: "petal", label: "Petal heal", sfx: "petal" };
  if (/Petal/.test(text)) return { tone: "petal", label: "+1 Petal", sfx: "petal" };
  if (/Resonance/.test(text)) return { tone: "resonance", label: "+1 Mana", sfx: "resonance" };
  if (/familiar/i.test(text)) return { tone: "familiar", label: `Pip +${event.amount ?? 1} Ward`, sfx: "familiar" };
  if (/warded ally/.test(text)) return { tone: "lantern", label: "Lantern +1 HP", sfx: "heal" };
  if (/records/.test(text)) return { tone: "echo", label: text.replace(/^Arthur records /, "Recorded: ").replace(/\.$/, ""), sfx: "echo" };
  if (/forecast/.test(text)) return { tone: "fate", label: "+1 Fate", sfx: "fate" };
  if (/crown/.test(text)) return { tone: "ward", label: "+2 Ward", sfx: "ward" };
  return { tone: "passive", label: "Passive", sfx: "select" };
}

/** True when a card should earn a cinematic close-up. Based only on catalog data. */
export function isMajorCard(defId: string | undefined): boolean {
  const def = defOf(defId);
  if (!def) return false;
  const collection = collectionOf(def).key;
  if (collection === "legendary" || def.kind === "evolution") return true;
  if (def.ap + def.mana >= 3) return true;
  return def.steps.some((step) => (step.op === "damage" && (step.n >= 5 || step.to === "all-enemies" || step.to === "all-enemies-here")));
}

export function cueFor(event: PresentedEvent): Cue | null {
  const base = { id: event.n, targetId: event.targetId, sourceId: event.sourceId, amount: event.amount, absorbed: event.absorbed, text: event.text };
  switch (event.type) {
    case "damage": {
      if ((event.amount ?? 0) === 0 && (event.absorbed ?? 0) > 0) return { ...base, kind: "absorb", sfx: "ward-break" };
      return { ...base, kind: "damage", sfx: (event.amount ?? 0) >= 5 ? "heavy-hit" : "hit" };
    }
    case "downed": return { ...base, kind: "hero-down", sfx: "heavy-hit" };
    case "heal": return (event.amount ?? 0) > 0 ? { ...base, kind: "heal", sfx: "heal" } : null;
    case "ward":
    case "barrier": return (event.amount ?? 0) > 0 ? { ...base, kind: "ward", sfx: "ward" } : null;
    case "mark": return { ...base, kind: "mark", tone: markTone(event.text), sfx: markTone(event.text) as SfxKey };
    case "consume": return { ...base, kind: "consume", tone: markTone(event.text), sfx: "play" };
    case "convert": return { ...base, kind: "convert", tone: "resonance", sfx: "resonance" };
    case "passive": return { ...base, kind: "passive", ...passiveCue(event) };
    case "harmony": return { ...base, kind: "harmony", sfx: "harmony" };
    case "fading": return (event.amount ?? 0) !== 0 ? { ...base, kind: "fading", sfx: (event.amount ?? 0) > 0 ? "fading-up" : "fading-down" } : null;
    case "defeat-enemy": return { ...base, kind: "enemy-down", sfx: "enemy-down" };
    case "enemy-action": return { ...base, kind: "enemy-act", sfx: "enemy-act" };
    case "fizzle": return { ...base, kind: "fizzle" };
    case "spawn": return { ...base, kind: "spawn", sfx: "intention" };
    case "restore": return { ...base, kind: "restore", sfx: "restore", major: true };
    case "move": return { ...base, kind: "move", sfx: /travels to/.test(event.text) ? "travel" : "move" };
    case "treasure": {
      const found = TREASURES.find((entry) => event.text.includes(entry.name));
      const legendary = found?.rarity === "legendary" || found?.rarity === "epic";
      return { ...base, kind: "reward", sfx: legendary ? "treasure-rare" : "treasure", major: found?.rarity === "legendary" };
    }
    case "buy": return { ...base, kind: "buy", sfx: "purchase" };
    case "evolve": return { ...base, kind: "evolve", sfx: "evolve", major: true };
    case "draw": return { ...base, kind: "draw", sfx: "draw" };
    case "discard": return { ...base, kind: "discard", sfx: "discard" };
    case "phase": return { ...base, kind: "boss-phase", sfx: "boss-phase", major: true };
    case "round": return { ...base, kind: "round", sfx: "turn" };
    case "victory": return { ...base, kind: "victory", sfx: "victory", major: true };
    case "defeat": return { ...base, kind: "defeat", sfx: "defeat", major: true };
    case "reaction": return { ...base, kind: "reaction", sfx: "ward" };
    case "pay": return { ...base, kind: "cast", sfx: "play", major: isMajorCard(event.sourceId) };
    case "summon": return { ...base, kind: "summon", sfx: "intention" };
    case "regen": return { ...base, kind: "regen", sfx: "heal" };
    case "prevent": return { ...base, kind: "prevent", sfx: "ward" };
    case "counter": return { ...base, kind: "objective", sfx: "ward-break" };
    case "combo": return { ...base, kind: "objective", sfx: "ward" };
    case "pressure": return { ...base, kind: "loss", sfx: "intention" };
    case "influence": return { ...base, kind: "objective", sfx: "boss-phase" };
    case "reward": return { ...base, kind: "reward", sfx: "purchase" };
    case "objective": return { ...base, kind: "objective", sfx: "page" };
    case "loss": return { ...base, kind: "loss", sfx: "fading-up" };
    case "redirect": return { ...base, kind: "redirect", sfx: "fate" };
    case "corruption": return { ...base, kind: "corruption", sfx: "fading-up" };
    case "rescue": return { ...base, kind: "rescue", sfx: "heal" };
    case "equip":
    case "attach": return { ...base, kind: "equip", sfx: "evolve" };
    case "gift": return { ...base, kind: "gift", sfx: "purchase" };
    default: return null;
  }
}
