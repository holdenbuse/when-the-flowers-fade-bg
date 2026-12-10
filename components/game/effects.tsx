"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { PresentedEvent } from "@/digital/server/view";
import { Glyph } from "@/components/game/emblems";
import { audio } from "@/lib/presentation/audio";
import { cueFor, type Cue } from "@/lib/presentation/cues";
import { timing, type GameSettings } from "@/lib/presentation/settings";

interface Float {
  id: string;
  x: number;
  y: number;
  kind: string;
  text: string;
  tone?: string;
  glyph?: string;
}

const ACTOR_CLASS: Partial<Record<Cue["kind"], string>> = {
  damage: "fx-hit",
  absorb: "fx-absorb",
  heal: "fx-heal",
  ward: "fx-ward",
  mark: "fx-mark",
  consume: "fx-consume",
  convert: "fx-mark",
  passive: "fx-passive",
  "enemy-down": "fx-defeat",
  "hero-down": "fx-down",
  regen: "fx-heal",
  rescue: "fx-heal",
  prevent: "fx-ward",
  reaction: "fx-ward",
  gift: "fx-passive",
};

function pulse(element: Element | null, className: string, ms: number) {
  if (!element) return;
  element.classList.remove(className);
  void (element as HTMLElement).offsetWidth;
  element.classList.add(className);
  window.setTimeout(() => element.classList.remove(className), ms);
}

function anchor(stage: HTMLElement, id: string | undefined): { el: Element | null; x: number; y: number } | null {
  if (!id) return null;
  const el = stage.querySelector(`[data-actor="${CSS.escape(id)}"]`);
  if (!el) return null;
  const box = el.getBoundingClientRect();
  const base = stage.getBoundingClientRect();
  return { el, x: box.left - base.left + box.width / 2, y: box.top - base.top + box.height * 0.32 };
}

function floatsFor(cue: Cue, x: number, y: number): Float[] {
  const id = `${cue.id}-${cue.kind}`;
  const amount = cue.amount ?? 0;
  const absorbed = cue.absorbed ?? 0;
  switch (cue.kind) {
    case "damage": {
      const out: Float[] = [];
      if (absorbed > 0) out.push({ id: `${id}-w`, x: x - 28, y: y - 8, kind: "absorb", text: `${absorbed}`, glyph: "ward" });
      out.push({ id, x: x + (absorbed ? 18 : 0), y, kind: amount >= 5 ? "damage big" : "damage", text: `-${amount}` });
      return out;
    }
    case "absorb": return [{ id, x, y, kind: "absorb", text: `${absorbed}`, glyph: "ward" }];
    case "heal":
    case "regen":
    case "rescue": return amount > 0 || cue.kind === "rescue" ? [{ id, x, y, kind: "heal", text: cue.kind === "rescue" ? "Rescued" : `+${amount}`, glyph: "heal" }] : [];
    case "ward": return [{ id, x, y, kind: "ward", text: `+${amount}`, glyph: "ward" }];
    case "mark": return [{ id, x, y: y - 20, kind: `mark tone-${cue.tone}`, text: `+${amount}`, glyph: cue.tone }];
    case "consume": return [{ id, x, y: y - 20, kind: `consume tone-${cue.tone}`, text: `${amount} consumed`, glyph: cue.tone }];
    case "convert": return [{ id, x, y: y - 20, kind: "mark tone-resonance", text: `${amount} → Resonance`, glyph: "resonance" }];
    case "passive": return [{ id, x, y: y - 46, kind: `passive tone-${cue.tone}`, text: cue.label ?? "Passive", glyph: cue.tone === "lantern" ? "heal" : cue.tone === "familiar" ? "radiance" : cue.tone }];
    case "enemy-down": return [{ id, x, y: y - 10, kind: "defeat", text: "Defeated" }];
    case "hero-down": return [{ id, x, y, kind: "down", text: "Down" }];
    case "prevent": return [{ id, x, y, kind: "ward", text: "Prevented", glyph: "ward" }];
    case "reaction": return [{ id, x, y: y - 30, kind: "passive tone-ward", text: "Reaction +2 Ward", glyph: "reaction" }];
    case "gift": return [{ id, x, y: y - 30, kind: "passive tone-essence", text: "+1 Essence", glyph: "essence" }];
    default: return [];
  }
}

export interface CueHandlers {
  onCast?: (cue: Cue) => void;
  onBanner?: (cue: Cue) => void;
  onCue?: (cue: Cue) => void;
}

/**
 * Plays already-resolved engine events in order. Amounts are copied from the events;
 * nothing is computed. Visual state (HP bars) already shows the accepted result.
 */
export function EffectLayer({ stageRef, batch, batchKey, settings, handlers }: { stageRef: RefObject<HTMLElement | null>; batch: PresentedEvent[]; batchKey: number; settings: GameSettings; handlers: CueHandlers }) {
  const [floats, setFloats] = useState<Float[]>([]);
  const handlerRef = useRef(handlers);
  const settingsRef = useRef(settings);
  useEffect(() => {
    handlerRef.current = handlers;
    settingsRef.current = settings;
  });

  useEffect(() => {
    if (!batchKey || !batch.length) return;
    const timers: number[] = [];
    const current = settingsRef.current;
    const gap = timing(batch.length > 12 ? 140 : 260, current);
    let delay = 0;
    for (const event of batch) {
      const cue = cueFor(event);
      if (!cue) continue;
      const at = delay;
      delay += cue.kind === "draw" || cue.kind === "discard" ? gap * 0.35 : cue.major ? gap * 2.2 : gap;
      timers.push(window.setTimeout(() => {
        const stage = stageRef.current;
        if (cue.sfx) audio().sfx(cue.sfx, cue.kind === "damage" ? 0.7 + (cue.amount ?? 0) * 0.12 : 1);
        handlerRef.current.onCue?.(cue);
        if (cue.kind === "cast") handlerRef.current.onCast?.(cue);
        if (cue.kind === "round" || cue.kind === "restore" || cue.kind === "harmony" || cue.kind === "fading" || cue.kind === "boss-phase" || cue.kind === "objective" || cue.kind === "loss" || cue.kind === "corruption" || cue.kind === "spawn" || cue.kind === "fizzle" || cue.kind === "summon" || cue.kind === "reward" || cue.kind === "equip" || cue.kind === "redirect") handlerRef.current.onBanner?.(cue);
        if (!stage) return;
        if (cue.kind === "enemy-act") pulse(stage.querySelector(`[data-actor="${CSS.escape(cue.sourceId ?? "")}"]`), "fx-lunge", timing(620, current));
        if (cue.kind === "cast") pulse(stage.querySelector(`[data-actor="${CSS.escape(cue.targetId ?? "")}"]`), "fx-cast", timing(620, current));
        if (cue.kind === "restore") pulse(stage, "fx-restore", timing(1800, current));
        if (cue.kind === "harmony") pulse(stage, "fx-harmony", timing(1100, current));
        if (cue.kind === "fading") pulse(stage, (cue.amount ?? 0) > 0 ? "fx-fade-up" : "fx-fade-down", timing(1400, current));
        if (cue.kind === "damage" && (cue.amount ?? 0) >= 5 && !current.reducedMotion) pulse(stage, "fx-shake", timing(420, current));
        const spot = anchor(stage, cue.targetId);
        if (!spot) return;
        const cls = ACTOR_CLASS[cue.kind];
        if (cls) pulse(spot.el, cls, timing(cue.kind === "enemy-down" ? 1200 : 700, current));
        const made = floatsFor(cue, spot.x, spot.y);
        if (!made.length) return;
        setFloats((list) => [...list.slice(-24), ...made]);
        timers.push(window.setTimeout(() => setFloats((list) => list.filter((entry) => !made.includes(entry))), timing(1500, current) + 200));
      }, at));
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [batch, batchKey, stageRef]);

  return (
    <div className="fx-layer" aria-hidden>
      {floats.map((float) => (
        <span key={float.id} className={`fx-float fx-${float.kind.split(" ")[0]} ${float.kind}`} style={{ left: float.x, top: float.y }}>
          {float.glyph ? <Glyph name={float.glyph} size={18} /> : null}
          <b>{float.text}</b>
        </span>
      ))}
    </div>
  );
}
