"use client";

import type { CSSProperties, ReactNode } from "react";
import type { DigitalView } from "@/digital/server/view";
import { Glyph } from "@/components/game/emblems";
import { WardBadge, Bar } from "@/components/game/battle/stage";
import { HarmonyCrest } from "@/components/game/atelier";
import { heroIdentity, portraitFor } from "@/lib/presentation/heroes";
import { fadingStage } from "@/lib/presentation/world";

type Player = DigitalView["players"][number];

const PHASE_LABEL: Record<string, string> = {
  preparation: "Preparation",
  intention: "Enemies plan",
  action: "Your turn",
  library: "The Library",
  enemy: "Enemy turn",
  cleanup: "Cleanup",
  result: "Adventure ends",
};

export function phaseLabel(phase: string): string {
  return PHASE_LABEL[phase] ?? phase;
}

export function FadingMeter({ value, limit = 10 }: { value: number; limit?: number }) {
  const stage = fadingStage(value);
  return (
    <div className={`fading-meter stage-${stage.stage}`} role="meter" aria-label={`Fading ${value} of ${limit}. ${stage.label}`} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={value} title={stage.label}>
      <span className="fading-icon"><Glyph name="fading" size={18} /></span>
      <span className="fading-track">
        {Array.from({ length: 10 }, (_, index) => <span key={index} className={`fading-pip${index < Math.floor(value * 10 / limit) ? " on" : ""}${index >= 8 ? " last" : ""}`} />)}
      </span>
      <span className="fading-value">{value}<small>/{limit}</small></span>
    </div>
  );
}

export function RestoreLilies({ restored, goal, finalUnlocked }: { restored: number; goal: number; finalUnlocked: boolean }) {
  return (
    <div className="restore-lilies" aria-label={`${restored} of ${goal} rooms restored${finalUnlocked ? ". The final chamber is open" : ""}`}>
      {Array.from({ length: goal }, (_, index) => <span key={index} className={`lily${index < restored ? " on" : ""}`}><Glyph name="lily" size={16} /></span>)}
      <span className={`lily-crown${finalUnlocked ? " on" : ""}`} title={finalUnlocked ? "The final chamber is open" : "The final chamber is locked"}><Glyph name={finalUnlocked ? "crown" : "lock"} size={16} /></span>
    </div>
  );
}

export function TopBar({ view, roomName, children }: { view: DigitalView; roomName: string; children: ReactNode }) {
  return (
    <header className="top-bar">
      <div className="top-left">
        <span className="round-seal" aria-label={`Round ${view.round}`}><small>Round</small><b>{view.round}</b></span>
        <span className="phase-pill"><Glyph name="hourglass" size={14} />{phaseLabel(view.phase)}</span>
        <span className="room-name">{roomName}</span>
      </div>
      <div className="top-center">
        <RestoreLilies restored={view.restored} goal={view.restoreGoal} finalUnlocked={view.finalUnlocked} />
        <FadingMeter value={view.fading} limit={view.fadingLimit} />
        <HarmonyCrest value={view.harmony} max={view.harmonyMax} />
      </div>
      <nav className="top-right" aria-label="Game menu">{children}</nav>
    </header>
  );
}

function Orbs({ value, kind, label }: { value: number; kind: "ap" | "mana"; label: string }) {
  const shown = kind === "ap" ? 6 : 5;
  return (
    <span className={`orbs orbs-${kind}`} role="img" aria-label={`${value} ${label}`} title={`${value} ${label}`}>
      {Array.from({ length: Math.min(shown, 8) }, (_, index) => <span key={index} className={`orb${index < value ? " on" : ""}`} />)}
      {value > 8 ? <b>+{value - 8}</b> : null}
    </span>
  );
}

export function HeroHud({ player, recorded, onPassive }: { player: Player; recorded?: string | null; onPassive?: () => void }) {
  const hero = heroIdentity(player.heroId);
  const style = { "--hero-a": hero?.colors[0], "--hero-glow": hero?.colors[2] } as CSSProperties;
  return (
    <section className="hero-hud" style={style} aria-label={`${player.name} resources`}>
      <span className="hud-medallion">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={player.look?.portrait ?? portraitFor(player.heroId)} alt="" />
      </span>
      <div className="hud-body">
        <div className="hud-name">
          <b>{player.name}</b>
          {onPassive ? <button type="button" className="hud-passive" onClick={onPassive}>{player.passive?.name ?? hero?.passive.name}<small>{player.passive?.state}</small></button> : <small>{hero?.passive.name}</small>}
        </div>
        <div className="hud-hp"><Bar value={player.hp} max={player.maxHp} kind="hp" label="HP" /><WardBadge value={player.ward} /></div>
        <div className="hud-res">
          <span className="res res-ap"><Glyph name="ap" size={15} /><span className="res-label">AP</span><Orbs value={player.ap} kind="ap" label="AP" /></span>
          <span className="res res-mana"><Glyph name="mana" size={15} /><span className="res-label">Mana</span><Orbs value={player.mana} kind="mana" label="Mana" /></span>
          <span className="res res-essence" title={`${player.essence} Essence`}><Glyph name="essence" size={15} /><b>{player.essence}</b><span className="res-label">Essence</span></span>
          {hero?.counters.includes("petal") || player.petal ? <span className="res res-petal" title={`${player.petal} Petal`}><Glyph name="petal" size={15} /><b>{player.petal}</b><span className="res-label">Petal</span></span> : null}
          {hero?.counters.includes("momentum") || player.momentum ? <span className="res res-momentum" title={`${player.momentum} Momentum`}><Glyph name="momentum" size={15} /><b>{player.momentum}</b><span className="res-label">Momentum</span></span> : null}
          {hero?.counters.includes("fate") || player.fate ? <span className="res res-fate" title={`${player.fate} Fate`}><Glyph name="fate" size={15} /><b>{player.fate}</b><span className="res-label">Fate</span></span> : null}
          {recorded ? <span className="res res-echo" title="Recorded category"><Glyph name="echo" size={15} /><b>{recorded}</b></span> : null}
        </div>
        <div className="hud-deck">
          <span title="Cards in deck" className={player.look?.cardBack ? "has-back" : ""}>
            {player.look?.cardBack ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={player.look.cardBack} alt="" />
            ) : <Glyph name="book" size={13} />}
            {player.deckCount}
          </span>
          <span title="Cards in hand"><Glyph name="scroll" size={13} />{player.handCount}</span>
        </div>
      </div>
    </section>
  );
}

export function PartyRail({ view, activeId, roomOf, onSwitch }: { view: DigitalView; activeId: string | null; roomOf: (id: string) => string; onSwitch: (id: string) => void }) {
  const pendingOthers = Boolean(view.pending && !view.pending.yours);
  return (
    <aside className="party-rail" aria-label="Party">
      {view.players.map((player) => {
        const hero = heroIdentity(player.heroId);
        const state = player.downed ? "down" : player.finished ? "finished" : view.phase === "action" || view.phase === "library" ? "acting" : "waiting";
        const open = view.openSeats.some((seat) => seat.id === player.id);
        const content = (
          <>
            <span className="rail-portrait" style={{ "--hero-a": hero?.colors[0] } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={player.look?.portrait ?? portraitFor(player.heroId)} alt="" />
              <span className={`rail-dot dot-${open ? "open" : state}`} aria-hidden />
            </span>
            <span className="rail-info">
              <span className="rail-name">{player.name}{player.yours ? <small> · you</small> : null}</span>
              <Bar value={player.hp} max={player.maxHp} kind="hp" label={`${player.name} HP`} />
              <span className="rail-meta">
                <span>{open ? "Open seat" : state === "down" ? "Down" : state === "finished" ? "Finished" : state === "acting" ? "Choosing" : "Waiting"}</span>
                <span>{roomOf(player.roomId)}</span>
                <span title="Cards in hand"><Glyph name="scroll" size={11} />{player.handCount}</span>
              </span>
            </span>
          </>
        );
        return player.yours ? (
          <button key={player.id} type="button" className={`rail-row is-yours${player.id === activeId ? " is-active" : ""}`} onClick={() => onSwitch(player.id)} aria-pressed={player.id === activeId} aria-label={`Act as ${player.name}`}>
            {content}
          </button>
        ) : (
          <div key={player.id} className="rail-row">{content}</div>
        );
      })}
      {pendingOthers ? <p className="rail-note"><Glyph name="hourglass" size={13} />Waiting for another player to decide.</p> : null}
    </aside>
  );
}
