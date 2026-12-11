"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { CardFace } from "@/digital/server/view";
import { GameCard } from "@/components/game/game-card";
import { audio } from "@/lib/presentation/audio";
import { defOf, cardName } from "@/lib/presentation/cards";

interface Drag {
  iid: string;
  x: number;
  y: number;
  over: string | null;
}

function actorAt(x: number, y: number): string | null {
  const element = document.elementFromPoint(x, y);
  return element?.closest<HTMLElement>("[data-actor]")?.dataset.actor ?? null;
}

export function Hand({
  cards,
  selected,
  blocked,
  highlight,
  dragEnabled,
  onSelect,
  onDrop,
  label = "Your hand",
}: {
  cards: CardFace[];
  selected: string | null;
  blocked: (card: CardFace) => string | null;
  highlight?: (card: CardFace) => boolean;
  dragEnabled: boolean;
  onSelect: (iid: string) => void;
  onDrop: (iid: string, actorId: string | null) => void;
  label?: string;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const start = useRef<{ iid: string; x: number; y: number; pointer: number } | null>(null);
  const suppressClick = useRef(false);
  const [seen, setSeen] = useState<{ ids: Set<string>; fresh: Set<string> }>(() => ({ ids: new Set(cards.map((card) => card.iid)), fresh: new Set() }));
  const key = cards.map((card) => card.iid).join(",");
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    const fresh = new Set(cards.filter((card) => !seen.ids.has(card.iid)).map((card) => card.iid));
    setSeen({ ids: new Set(cards.map((card) => card.iid)), fresh });
    setLastKey(key);
  }

  useEffect(() => {
    if (!seen.fresh.size) return;
    const timer = window.setTimeout(() => setSeen((value) => ({ ids: value.ids, fresh: new Set() })), 900);
    return () => window.clearTimeout(timer);
  }, [seen.fresh]);

  useEffect(() => {
    if (!drag) return;
    const move = (event: globalThis.PointerEvent) => setDrag((value) => (value ? { ...value, x: event.clientX, y: event.clientY, over: actorAt(event.clientX, event.clientY) } : value));
    const up = (event: globalThis.PointerEvent) => {
      const hand = document.querySelector(".hand-zone")?.getBoundingClientRect();
      const actor = actorAt(event.clientX, event.clientY);
      const aboveHand = hand ? event.clientY < hand.top - 20 : true;
      const iid = drag.iid;
      setDrag(null);
      start.current = null;
      if (actor || aboveHand) onDrop(iid, actor);
      else audio().sfx("cancel");
    };
    const cancel = (event: KeyboardEvent) => { if (event.key === "Escape") { setDrag(null); start.current = null; } };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    window.addEventListener("keydown", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("keydown", cancel);
    };
  }, [drag, onDrop]);

  function pointerDown(card: CardFace, event: PointerEvent<HTMLElement>) {
    if (!dragEnabled || event.pointerType === "touch" || event.button !== 0 || blocked(card)) return;
    start.current = { iid: card.iid, x: event.clientX, y: event.clientY, pointer: event.pointerId };
    const move = (moveEvent: globalThis.PointerEvent) => {
      const origin = start.current;
      if (!origin || moveEvent.pointerId !== origin.pointer) return;
      if (Math.hypot(moveEvent.clientX - origin.x, moveEvent.clientY - origin.y) > 12) {
        window.removeEventListener("pointermove", move);
        suppressClick.current = true;
        audio().sfx("select");
        setDrag({ iid: origin.iid, x: moveEvent.clientX, y: moveEvent.clientY, over: null });
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  const n = cards.length;
  const dragged = drag ? cards.find((card) => card.iid === drag.iid) : null;
  const draggedDef = dragged ? defOf(dragged.defId) : null;
  return (
    <div className={`hand-zone${drag ? " is-dragging" : ""}`} role="group" aria-label={label}>
      <div className="hand" style={{ "--n": n } as CSSProperties}>
        {cards.map((card, index) => {
          const def = defOf(card.defId);
          if (!def) return null;
          const reason = blocked(card);
          const lit = highlight?.(card) ?? false;
          const offset = index - (n - 1) / 2;
          return (
            <div
              key={card.iid}
              className={`hand-slot${seen.fresh.has(card.iid) ? " is-drawn" : ""}${selected === card.iid ? " is-selected" : ""}${drag?.iid === card.iid ? " is-lifted" : ""}${lit ? " is-lit" : ""}`}
              style={{ "--i": index, "--off": offset, "--abs": Math.abs(offset) } as CSSProperties}
              onPointerEnter={() => audio().sfx("hover")}
            >
              <GameCard
                def={def}
                size="hand"
                selected={selected === card.iid}
                blocked={reason}
                dataIid={card.iid}
                label={`${index < 9 ? `${index + 1}. ` : ""}${cardName(def.name)}. ${def.ap} AP${def.mana ? `, ${def.mana} Mana` : ""}${def.essence ? `, ${def.essence} Essence` : ""}. ${def.text}${reason ? ` Unavailable: ${reason}` : ""}`}
                onPointerDown={(event) => pointerDown(card, event)}
                onSelect={() => {
                  if (suppressClick.current) {
                    suppressClick.current = false;
                    return;
                  }
                  onSelect(card.iid);
                }}
              />
              {index < 9 ? <span className="hand-key" aria-hidden>{index + 1}</span> : null}
            </div>
          );
        })}
        {n === 0 ? <p className="hand-empty">Your hand is empty. New cards arrive at the start of the next round.</p> : null}
      </div>
      {drag && draggedDef ? (
        <div className={`drag-ghost${drag.over ? " over-target" : ""}`} style={{ left: drag.x, top: drag.y }} aria-hidden>
          <GameCard def={draggedDef} size="hand" />
        </div>
      ) : null}
    </div>
  );
}
