"use client";

import { useState } from "react";
import { Glyph } from "@/components/game/emblems";
import { GameCard } from "@/components/game/game-card";
import { Modal } from "@/components/game/overlays";
import { sfx } from "@/components/game/runtime";
import { Plate, ScreenShell } from "@/components/game/screen-shell";
import { CARDS, HERO_ORDER } from "@/digital/content/cards";
import type { CardDef, HeroId } from "@/digital/engine/types";
import { cardName } from "@/lib/presentation/cards";
import { HEROES, portraitFor, spriteFor } from "@/lib/presentation/heroes";
import { lineFor } from "@/lib/presentation/stories";

const COUNTER_LABEL: Record<string, string> = { petal: "Petals", momentum: "Momentum", fate: "Fate" };
const VOICE_LABEL: Record<string, string> = {
  gentle: "Gentle and warm", precise: "Precise and curious", reassuring: "Steady and reassuring", playful: "Playful and bright",
  regal: "Regal and kind", mysterious: "Quiet and mysterious", ancient: "Old as the castle",
};

export function CharactersScreen() {
  const [hero, setHero] = useState<HeroId>("orin");
  const [inspect, setInspect] = useState<CardDef | null>(null);
  const identity = HEROES[hero];
  const owned = CARDS.filter((card) => card.owner === hero);
  const starters = owned.filter((card) => card.collection === "Starter" || card.opening);
  const personal = owned.filter((card) => card.collection === "Personal" && card.kind !== "evolution" && !card.opening);
  const evolutions = owned.filter((card) => card.kind === "evolution");
  const quote = lineFor(hero, "intro", 3) ?? identity.epithet;

  return (
    <ScreenShell backdrop="/art/environments/royal.webp" title="Characters" kicker="The seven heroes of the castle" theme="story" ambience="royal">
      <div className="chars" style={{ "--hero-a": identity.colors[0], "--hero-b": identity.colors[1], "--hero-glow": identity.colors[2] } as React.CSSProperties}>
        <nav className="chars-roster" aria-label="Heroes">
          {HERO_ORDER.map((id) => (
            <button key={id} type="button" className={`hero-pick small${id === hero ? " is-focus is-chosen" : ""}`} style={{ "--hero-a": HEROES[id].colors[0], "--hero-glow": HEROES[id].colors[2] } as React.CSSProperties} aria-pressed={id === hero} onClick={() => { sfx("page"); setHero(id); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={portraitFor(id)} alt="" />
              <span className="pick-name">{HEROES[id].name}</span>
            </button>
          ))}
        </nav>
        <section className="chars-stage" key={hero} aria-label={identity.name}>
          <span className="chars-aura" aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="chars-sprite" src={spriteFor(hero)} alt={`${identity.name}, ${identity.title}`} />
        </section>
        <Plate className="chars-info" key={`info-${hero}`}>
          <span className="modal-kicker">{identity.title}</span>
          <h2>{identity.name}</h2>
          <p className="spot-epithet">“{quote}”</p>
          <p>{identity.identity}</p>
          <div className="chars-facts">
            <span><Glyph name="sparkle" size={14} /><b>Passive</b> {identity.passive.name}</span>
            <span><Glyph name="hourglass" size={14} /><b>Handling</b> {["Light", "Moderate", "Involved"][identity.handling - 1]}</span>
            {identity.counters.length ? <span><Glyph name={identity.counters[0]!} size={14} /><b>Tracks</b> {identity.counters.map((counter) => COUNTER_LABEL[counter]).join(", ")}</span> : null}
            <span><Glyph name="speaker" size={14} /><b>Voice</b> {VOICE_LABEL[identity.voice]}</span>
          </div>
          <p className="spot-passive"><b>{identity.passive.name}.</b> {identity.passive.text}</p>
          <ul className="spot-strengths">{identity.strengths.map((strength) => <li key={strength}><Glyph name="sparkle" size={12} />{strength}</li>)}</ul>
          <p className="small muted">Look: {identity.motif}.</p>
        </Plate>
        <section className="chars-cards" aria-label={`${identity.name}'s cards`}>
          {[{ title: "Opening hand", cards: starters }, { title: "Personal techniques", cards: personal }, { title: "Evolutions", cards: evolutions }].map((group) => group.cards.length ? (
            <div key={group.title} className="chars-shelf">
              <h3 className="shelf-title">{group.title} <small>{group.cards.length}</small></h3>
              <div className="shelf-cards">
                {group.cards.map((card) => (
                  <GameCard key={card.id} def={card} size="mini" onSelect={() => { sfx("page"); setInspect(card); }} label={`Inspect ${card.name}`} />
                ))}
              </div>
            </div>
          ) : null)}
        </section>
      </div>
      {inspect ? (
        <Modal title={cardName(inspect.name)} kicker={identity.name} onClose={() => setInspect(null)} className="inspect-modal">
          <div className="inspect-single"><GameCard def={inspect} size="inspect" /></div>
        </Modal>
      ) : null}
    </ScreenShell>
  );
}
