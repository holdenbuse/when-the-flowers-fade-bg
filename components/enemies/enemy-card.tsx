"use client";

import { useId, useState } from "react";
import { Portrait } from "@/components/portrait";
import type { PublicEnemy, PublicIntention } from "@/lib/domain/public";

export function EnemyCard({
  enemy,
  intention,
  selected,
  onSelect,
}: {
  enemy: PublicEnemy;
  intention?: PublicIntention;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <article className="enemy-card" aria-labelledby={titleId}>
      <Portrait artKey={enemy.artKey} name={enemy.name} family={enemy.family} />
      <strong id={titleId}>{enemy.name}</strong>
      <p>HP {enemy.hp}/{enemy.maxHp} · Ward {enemy.ward} · Marks {enemy.marks}</p>
      {enemy.boss && enemy.phaseLabel ? <p>Phase: {enemy.phaseLabel}</p> : null}
      <p className="parchment-inset">{intention?.text ?? (enemy.defeated ? "Defeated." : "No current intention.")}</p>
      <div className="button-row">
        {onSelect ? (
          <button type="button" className={selected ? "chosen" : "secondary"} onClick={onSelect} aria-pressed={selected}>
            {selected ? "Selected" : "Select"}
          </button>
        ) : null}
        <button type="button" className="secondary" onClick={() => setOpen(true)}>Details</button>
      </div>
      {open ? (
        <dialog open aria-label={`${enemy.name} details`}>
          <div className="panel">
            <h3 className="serif">{enemy.name}</h3>
            <p>{enemy.blurb}</p>
            <p>Family color marks the enemy family. It is not a Fading meter.</p>
            <p>HP {enemy.hp}/{enemy.maxHp}. Ward {enemy.ward}. Marks {enemy.marks}. Growth {enemy.growth}. Resonance {enemy.resonance}. Radiance {enemy.radiance}.</p>
            {enemy.passiveText ? <p>{enemy.passiveText}</p> : null}
            {enemy.transitionNote ? <p>{enemy.transitionNote}</p> : null}
            {enemy.effects.length > 0 ? <p>Statuses: {enemy.effects.join(", ")}</p> : null}
            <p>{intention?.text ?? "No current intention."}</p>
            {intention?.fallbackText ? <p>Fallback: {intention.fallbackText}</p> : null}
            {intention?.dependencyNote ? <p>{intention.dependencyNote}</p> : null}
            <button type="button" onClick={() => setOpen(false)}>Close details</button>
          </div>
        </dialog>
      ) : null}
    </article>
  );
}
