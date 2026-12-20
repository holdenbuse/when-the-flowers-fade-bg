"use client";

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import type { DigitalView } from "@/digital/server/view";
import { Glyph } from "@/components/game/emblems";
import { SpeechBubble } from "@/components/game/overlays";
import { enemyIllustration, enemySprite, INTENT_GLYPH, intentKind, intentNumber } from "@/lib/presentation/enemies";
import { heroIdentity, spriteFor } from "@/lib/presentation/heroes";

type Player = DigitalView["players"][number];
type Enemy = DigitalView["enemies"][number];

export function Bar({ value, max, kind, label }: { value: number; max: number; kind: "hp" | "enemy" | "boss"; label: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className={`bar bar-${kind}${pct <= 30 ? " is-low" : ""}`} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span className="bar-ghost" style={{ width: `${pct}%` }} />
      <span className="bar-fill" style={{ width: `${pct}%` }} />
      <span className="bar-text">{value}<small>/{max}</small></span>
    </span>
  );
}

export function WardBadge({ value }: { value: number }) {
  if (value <= 0) return null;
  return <span className="ward-badge" title={`${value} Ward absorbs damage before HP`}><Glyph name="ward" size={14} /><b>{value}</b><span className="visually-hidden"> Ward</span></span>;
}

export type TargetState = "valid" | "invalid" | null;

export function HeroFigure({ player, index, active, threatened, target, bubble, awaiting, onPick }: {
  player: Player;
  index: number;
  active: boolean;
  threatened: boolean;
  target: TargetState;
  bubble?: string | null;
  awaiting?: boolean;
  onPick?: () => void;
}) {
  const hero = heroIdentity(player.heroId);
  const style = { "--slot": index, "--hero-a": hero?.colors[0], "--hero-b": hero?.colors[1], "--hero-glow": hero?.colors[2] } as CSSProperties;
  const classes = ["hero-fig", active ? "is-active" : "", player.downed ? "is-downed" : "", player.finished ? "is-finished" : "", threatened ? "is-threatened" : "", target ? `target-${target}` : "", player.yours ? "is-yours" : ""].filter(Boolean).join(" ");
  const status = player.downed ? "Down" : player.finished ? "Finished" : awaiting ? "Deciding" : active ? "Your turn" : null;
  const body = (
    <>
      <span className="fig-aura" aria-hidden />
      <span className="fig-shadow" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="fig-sprite" src={player.look?.sprite ?? spriteFor(player.heroId)} alt="" draggable={false} />
      {player.look?.familiar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="fig-familiar" src={player.look.familiar} alt="" title="Familiar" />
      ) : null}
      {player.equipped.slice(0, 2).map((item, gearIndex) => (
        <span key={item.iid} className={`fig-relic relic-${gearIndex}`} title={`${item.name}. ${item.text}`}><Glyph name="gear" size={14} /></span>
      ))}
      {threatened ? <span className="fig-threat" title="An enemy intends to act on this character"><Glyph name="sword" size={14} /></span> : null}
      <span className="fig-plate">
        <span className="fig-name">{player.name}{player.yours ? <small> · you</small> : null}</span>
        <span className="fig-bars">
          <Bar value={player.hp} max={player.maxHp} kind="hp" label={`${player.name} HP`} />
          <WardBadge value={player.ward} />
        </span>
        {status ? <span className={`fig-status status-${status.toLowerCase().replace(/\s/g, "-")}`}>{status}</span> : null}
      </span>
      {bubble ? <SpeechBubble heroId={player.heroId} text={bubble} /> : null}
    </>
  );
  if (onPick) {
    return (
      <button type="button" className={classes} style={style} data-actor={player.id} onClick={onPick} aria-label={`${player.name}, ${player.hp} of ${player.maxHp} HP${player.ward ? `, ${player.ward} Ward` : ""}${target === "valid" ? ". Choose as target" : ""}`}>
        {body}
      </button>
    );
  }
  return <div className={classes} style={style} data-actor={player.id} aria-label={`${player.name}, ${player.hp} of ${player.maxHp} HP`}>{body}</div>;
}

const MARK_ORDER = ["growth", "radiance", "resonance"] as const;

function Marks({ enemy }: { enemy: Enemy }) {
  const kinds = MARK_ORDER.filter((kind) => (enemy.markKinds?.[kind] ?? 0) > 0);
  const generic = Math.max(0, enemy.marks - MARK_ORDER.reduce((sum, kind) => sum + (enemy.markKinds?.[kind] ?? 0), 0));
  if (!kinds.length && !generic) return null;
  return (
    <span className="marks" aria-label="Marks">
      {kinds.map((kind) => (
        <span key={kind} className={`mark mark-${kind}`} title={`${enemy.markKinds[kind]} ${kind}`}><Glyph name={kind} size={13} /><b>{enemy.markKinds[kind]}</b></span>
      ))}
      {generic ? <span className="mark mark-generic" title={`${generic} mark${generic === 1 ? "" : "s"}`}><Glyph name="sparkle" size={12} /><b>{generic}</b></span> : null}
    </span>
  );
}

export function EnemyFigure({ enemy, index, count, target, focused, acting, onPick, onFocus }: {
  enemy: Enemy;
  index: number;
  count: number;
  target: TargetState;
  focused: boolean;
  acting: boolean;
  onPick?: () => void;
  onFocus?: (on: boolean) => void;
}) {
  const [broken, setBroken] = useState(false);
  const sprite = enemySprite(enemy);
  const kind = intentKind(enemy.intention, enemy.intentionGlobal);
  const number = intentNumber(enemy.intention);
  const classes = ["enemy-fig", enemy.boss ? "is-boss" : "", enemy.defeated ? "is-defeated" : "", target ? `target-${target}` : "", focused ? "is-focused" : "", acting ? "is-acting" : ""].filter(Boolean).join(" ");
  const style = { "--slot": index, "--count": count } as CSSProperties;
  const label = `${enemy.name}${enemy.boss ? ", boss" : ""}, ${enemy.hp} of ${enemy.maxHp} HP${enemy.ward ? `, ${enemy.ward} Ward` : ""}${enemy.marks ? `, ${enemy.marks} marks` : ""}. ${enemy.intention ? `Intends: ${enemy.intention}` : "No intention shown."}${target === "valid" ? " Choose as target." : ""}`;
  const body = (
    <>
      {enemy.intention && !enemy.defeated ? (
        <span className={`intent intent-${kind}`} title={enemy.intention}>
          <Glyph name={INTENT_GLYPH[kind]} size={16} />
          {number ? <b>{number}</b> : null}
          <span className="intent-text">{enemy.intention}</span>
        </span>
      ) : null}
      <span className="fig-shadow" aria-hidden />
      {broken || !sprite ? (
        <span className="enemy-frame" style={{ backgroundImage: `url(${enemyIllustration(enemy)})` }} aria-hidden />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="fig-sprite" src={sprite} alt="" draggable={false} onError={() => setBroken(true)} />
      )}
      <span className="fig-plate">
        <span className="fig-name">{enemy.name}</span>
        {enemy.boss && enemy.phaseLabel ? <span className="fig-phase">{enemy.phaseLabel}</span> : null}
        <span className="fig-bars">
          <Bar value={enemy.hp} max={enemy.maxHp} kind={enemy.boss ? "boss" : "enemy"} label={`${enemy.name} HP`} />
          <WardBadge value={enemy.ward} />
        </span>
        <Marks enemy={enemy} />
      </span>
      {target === "valid" ? <span className="target-reticle" aria-hidden /> : null}
    </>
  );
  return (
    <button
      type="button"
      className={classes}
      style={style}
      data-actor={enemy.id}
      aria-label={label}
      onClick={onPick}
      onPointerEnter={() => onFocus?.(true)}
      onPointerLeave={() => onFocus?.(false)}
      onFocus={() => onFocus?.(true)}
      onBlur={() => onFocus?.(false)}
      disabled={enemy.defeated}
    >
      {body}
    </button>
  );
}

/** Draws a line from an enemy to each character its public intention names. */
export function ThreatLines({ stageRef, enemy, version }: { stageRef: RefObject<HTMLElement | null>; enemy: Enemy | null; version: string }) {
  const [lines, setLines] = useState<{ x1: number; y1: number; x2: number; y2: number; id: string }[]>([]);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !enemy || !enemy.intentionTargets.length) {
      setLines([]);
      return;
    }
    const base = stage.getBoundingClientRect();
    const from = stage.querySelector(`[data-actor="${CSS.escape(enemy.id)}"]`)?.getBoundingClientRect();
    if (!from) {
      setLines([]);
      return;
    }
    const next = enemy.intentionTargets.flatMap((id) => {
      const to = stage.querySelector(`[data-actor="${CSS.escape(id)}"]`)?.getBoundingClientRect();
      if (!to) return [];
      return [{ id, x1: from.left - base.left + from.width * 0.3, y1: from.top - base.top + from.height * 0.4, x2: to.left - base.left + to.width * 0.6, y2: to.top - base.top + to.height * 0.4 }];
    });
    setLines(next);
  }, [stageRef, enemy, version]);
  if (!lines.length) return null;
  return (
    <svg className="threat-lines" aria-hidden>
      <defs>
        <marker id="threat-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="currentColor" />
        </marker>
      </defs>
      {lines.map((line) => {
        const mx = (line.x1 + line.x2) / 2;
        const my = Math.min(line.y1, line.y2) - 70;
        return <path key={line.id} d={`M${line.x1} ${line.y1} Q${mx} ${my} ${line.x2} ${line.y2}`} markerEnd="url(#threat-head)" />;
      })}
    </svg>
  );
}

export function Particles({ kind, fading }: { kind: string; fading: "petals" | "mixed" | "ash" }) {
  const resolved = fading === "ash" ? "ash" : fading === "mixed" && kind === "petals" ? "mixed" : kind;
  return (
    <div className={`particles particles-${resolved}`} aria-hidden>
      {Array.from({ length: 18 }, (_, index) => <span key={index} style={{ "--i": index } as CSSProperties} />)}
    </div>
  );
}
