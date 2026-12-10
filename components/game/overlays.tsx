"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { CollectionEmblem, Filigree, Glyph } from "@/components/game/emblems";
import { artFor, artSrc, collectionOf, defOf, cardName } from "@/lib/presentation/cards";
import { heroIdentity, portraitFor, spriteFor } from "@/lib/presentation/heroes";
import { timing, type GameSettings } from "@/lib/presentation/settings";

function useAutoClose(onDone: () => void, ms: number) {
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    const timer = window.setTimeout(() => done.current(), ms);
    return () => window.clearTimeout(timer);
  }, [ms]);
}

/** A short close-up for a major ability. Click, Escape or Space skips it. */
export function Cinematic({ heroId, defId, settings, onDone }: { heroId: string; defId: string; settings: GameSettings; onDone: () => void }) {
  const hero = heroIdentity(heroId);
  const def = defOf(defId);
  const collection = collectionOf(def);
  useAutoClose(onDone, timing(1500, settings));
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" || event.key === " ") onDone(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onDone]);
  if (!def) return null;
  const style = { "--hero-a": hero?.colors[0] ?? collection.colors.edge, "--hero-b": hero?.colors[1] ?? collection.colors.frame, "--hero-glow": hero?.colors[2] ?? collection.colors.glow } as CSSProperties;
  return (
    <button type="button" className={`cinematic fx-${hero?.effect ?? "radiant"}`} style={style} onClick={onDone} aria-label={`${cardName(def.name)}. Skip`}>
      <span className="cine-band" />
      <span className="cine-art" style={{ backgroundImage: `url(${artSrc(artFor(def))})` }} />
      {hero ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="cine-hero" src={spriteFor(hero.id)} alt="" />
      ) : null}
      <span className="cine-title">
        <span className="cine-kicker"><CollectionEmblem emblem={collection.emblem} size={16} />{hero ? hero.name : collection.name}</span>
        <span className="cine-name">{cardName(def.name)}</span>
      </span>
      <span className="cine-skip">Skip ›</span>
    </button>
  );
}

export function Banner({ text, tone, settings, onDone }: { text: string; tone: string; settings: GameSettings; onDone: () => void }) {
  useAutoClose(onDone, timing(tone === "round" ? 1300 : 1900, settings));
  return (
    <div className={`banner banner-${tone}`} role="status">
      <span className="banner-wing" aria-hidden />
      <span className="banner-text">{text}</span>
      <span className="banner-wing right" aria-hidden />
    </div>
  );
}

export function BossIntro({ name, blurb, line, art, phase, settings, onDone }: { name: string; blurb: string; line: string; art: string; phase: string | null; settings: GameSettings; onDone: () => void }) {
  useAutoClose(onDone, settings.cinematics ? timing(5200, settings) : timing(2600, settings));
  return (
    <button type="button" className="boss-intro" onClick={onDone} aria-label={`${name}. ${line} Continue`}>
      <span className="boss-intro-art" style={{ backgroundImage: `url(${art})` }} />
      <span className="boss-intro-veil" />
      <span className="boss-intro-text">
        <span className="boss-intro-kicker">The heart of the castle</span>
        <span className="boss-intro-name">{name}</span>
        <span className="boss-intro-blurb">{blurb}</span>
        <span className="boss-intro-line">{line}</span>
        {phase ? <span className="boss-intro-phase">{phase}</span> : null}
      </span>
      <span className="cine-skip">Continue ›</span>
    </button>
  );
}

export function PhaseShift({ name, label, passive, settings, onDone }: { name: string; label: string; passive: string | null; settings: GameSettings; onDone: () => void }) {
  useAutoClose(onDone, timing(3000, settings));
  return (
    <button type="button" className="phase-shift" onClick={onDone} aria-label={`${name} changes. ${label}. ${passive ?? ""} Continue`}>
      <span className="phase-crack" aria-hidden />
      <span className="phase-text">
        <span className="boss-intro-kicker">{name} changes</span>
        <span className="phase-label">{label}</span>
        {passive ? <span className="phase-passive">{passive}</span> : null}
      </span>
    </button>
  );
}

export function RoomCaption({ title, kicker, text, speaker, line, settings, onDone }: { title: string; kicker: string; text: string; speaker?: string | null; line?: string | null; settings: GameSettings; onDone: () => void }) {
  useAutoClose(onDone, timing(5200, settings));
  const hero = heroIdentity(speaker);
  return (
    <div className="room-caption" role="status">
      <span className="room-caption-kicker">{kicker}</span>
      <span className="room-caption-title">{title}</span>
      <span className="room-caption-text">{text}</span>
      {hero && line ? (
        <span className="room-caption-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={portraitFor(hero.id)} alt="" />
          <span><b>{hero.name}</b> {line}</span>
        </span>
      ) : null}
      <button type="button" className="room-caption-close" onClick={onDone} aria-label="Dismiss">×</button>
    </div>
  );
}

export function SpeechBubble({ heroId, text }: { heroId: string; text: string }) {
  const hero = heroIdentity(heroId);
  return (
    <span className="speech" style={{ "--hero-a": hero?.colors[0] } as CSSProperties} role="status">
      <b>{hero?.name}</b>
      {text}
    </span>
  );
}

export function Modal({ title, kicker, children, onClose, wide, className }: { title: string; kicker?: string; children: ReactNode; onClose?: () => void; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>("button, [href], input, select, [tabindex]:not([tabindex='-1'])");
    first?.focus();
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && onClose) { event.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      previous?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="modal-scrim" onClick={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
      <div ref={ref} className={`modal-panel${wide ? " wide" : ""}${className ? ` ${className}` : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <Filigree />
        <header className="modal-head">
          {kicker ? <span className="modal-kicker">{kicker}</span> : null}
          <h2>{title}</h2>
          {onClose ? <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Close"><Glyph name="close" size={18} /></button> : null}
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
