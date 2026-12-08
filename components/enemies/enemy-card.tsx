"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Portrait } from "@/components/portrait";
import { Icon } from "@/components/ui/icons";
import { Meter, Panel, StatPill } from "@/components/ui/frame";
import type { PublicEnemy, PublicIntention } from "@/lib/domain/public";
import { FAMILY_LABELS, roomLabel } from "@/lib/ui/display";

export function EnemyCard({
  enemy,
  intention,
  selected,
  onSelect,
  compact,
}: {
  enemy: PublicEnemy;
  intention?: PublicIntention;
  selected?: boolean;
  onSelect?: () => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <article className={`enemy-card${enemy.boss ? " boss" : ""}${selected ? " selected" : ""}${compact ? " compact" : ""}`} aria-labelledby={titleId}>
      {enemy.boss ? <Icon name="crown" size={28} className="icon crown-mark" /> : null}
      <div className="enemy-art">
        <Portrait artKey={enemy.artKey} name={enemy.name} boss={enemy.boss} size="fill" />
      </div>
      <h3 className="enemy-name" id={titleId}>{enemy.name}</h3>
      <p className="enemy-sub">{enemy.boss ? "Boss" : FAMILY_LABELS[enemy.family] ?? enemy.family} · {roomLabel(enemy.roomName)}</p>
      <Meter value={enemy.hp} max={enemy.maxHp} label={`${enemy.name} HP`} />
      <p className="enemy-stats">
        <StatPill icon="heart" label="HP" value={`${enemy.hp}/${enemy.maxHp}`} tone="hp" />
        <StatPill icon="ward" label="Ward" value={enemy.ward} tone="ward" />
        <StatPill icon="sparkle" label="Marks" value={enemy.marks} />
      </p>
      {enemy.boss && enemy.phaseLabel ? <p className="enemy-sub">Phase: {enemy.phaseLabel}</p> : null}
      {enemy.passiveText ? <p className="enemy-sub">{enemy.passiveText}</p> : null}
      <div className="parchment-inset enemy-intent">
        <p className="kicker">Current intention</p>
        <p>{intention?.text ?? (enemy.defeated ? "Defeated." : "No current intention.")}</p>
      </div>
      <div className="card-actions">
        {onSelect ? (
          <button type="button" className={selected ? "chosen" : "secondary"} onClick={onSelect} aria-pressed={selected} aria-label={`Select ${enemy.name}`}>
            {selected ? "Selected" : "Select"}
          </button>
        ) : null}
        <button type="button" className="secondary" onClick={() => setOpen(true)} aria-label={`Details for ${enemy.name}`}>
          Details
        </button>
      </div>
      {open ? <EnemyDetails enemy={enemy} intention={intention} onClose={() => setOpen(false)} /> : null}
    </article>
  );
}

function EnemyDetails({ enemy, intention, onClose }: { enemy: PublicEnemy; intention?: PublicIntention; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);
  return (
    <dialog ref={dialog} className="sheet" aria-label={`${enemy.name} details`} onClose={onClose} onClick={(event) => event.target === dialog.current && onClose()}>
      <Panel tone={enemy.boss ? "plum" : "night"} title={enemy.name} icon={enemy.boss ? "crown" : "swords"} kicker={enemy.boss ? "Boss encounter" : `${FAMILY_LABELS[enemy.family] ?? enemy.family} enemy`} headingLevel={3}>
        <button type="button" className="secondary btn-icon dialog-close" onClick={onClose} aria-label="Close details">
          <Icon name="close" />
        </button>
        <div className="intention-head">
          <Portrait artKey={enemy.artKey} name={enemy.name} boss={enemy.boss} size="lg" />
          <div className="stack-sm">
            <p>{enemy.blurb}</p>
            <p className="muted small">Location: {roomLabel(enemy.roomName)}. Family color marks the enemy family. It is not a Fading meter.</p>
          </div>
        </div>
        <dl className="summary-list">
          <div><dt><Icon name="heart" size={18} />HP</dt><dd>{enemy.hp} / {enemy.maxHp}</dd></div>
          <div><dt><Icon name="ward" size={18} />Ward</dt><dd>{enemy.ward}</dd></div>
          <div><dt><Icon name="sparkle" size={18} />Marks</dt><dd>{enemy.marks}</dd></div>
        </dl>
        {enemy.boss ? (
          <div className="inset stack-sm">
            <p className="kicker">Boss phase</p>
            <p>{enemy.phaseLabel}</p>
            {enemy.passiveText ? <p>{enemy.passiveText}</p> : null}
            {enemy.transitionNote ? <p className="note">{enemy.transitionNote}</p> : null}
          </div>
        ) : null}
        <div className="parchment-inset stack-sm">
          <p className="kicker">Current intention</p>
          <p>{intention?.text ?? "No current intention."}</p>
          {intention ? <p className="small">Target: {intention.targetLabel}</p> : null}
          {intention?.fallbackText ? <p className="small">If the target is gone: {intention.fallbackText}</p> : null}
          {intention?.dependencyNote ? <p className="small">{intention.dependencyNote}</p> : null}
        </div>
        <p className="muted small">Only the current intention is shown. Action pools and future plans stay hidden.</p>
      </Panel>
    </dialog>
  );
}
