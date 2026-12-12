"use client";

import { useEffect, useState } from "react";
import { Glyph } from "@/components/game/emblems";
import { sfx } from "@/components/game/runtime";
import { Plate, ScreenShell } from "@/components/game/screen-shell";
import type { CodexBoss, CodexEnemy } from "@/digital/server/codex";
import { progressionCodex } from "@/lib/memories/codex";
import { KEYWORD_HELP } from "@/lib/presentation/cards";
import { enemyIllustration, INTENT_GLYPH, type IntentKind } from "@/lib/presentation/enemies";
import { seenBosses } from "@/lib/presentation/stories";
import { fadingStage } from "@/lib/presentation/world";

const FAMILY: Record<string, string> = { nature: "Garden", crystal: "Crystal", spirit: "Spirit", royal: "Royal", fading: "Fading" };
const TABS = [
  { id: "bestiary", label: "Bestiary", glyph: "skull" },
  { id: "bosses", label: "Bosses", glyph: "crown" },
  { id: "keywords", label: "Keywords", glyph: "sparkle" },
  { id: "intents", label: "Intentions", glyph: "eye" },
  { id: "fading", label: "The Fading", glyph: "fading" },
  { id: "memories", label: "Memories", glyph: "book" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const INTENT_HELP: Record<IntentKind, string> = {
  attack: "Damage to one hero. The number is the damage written on the intention.",
  area: "Affects every hero in the room, or the whole party.",
  guard: "The enemy protects itself or an ally.",
  heal: "The enemy restores HP.",
  summon: "More enemies arrive.",
  drain: "Takes Mana, Essence, cards or AP.",
  fading: "Pushes the Fading higher.",
  buff: "The enemy prepares something stronger.",
  copy: "Repeats or copies another action.",
  mystery: "Not yet revealed. Watch the enemy.",
};

const RESOURCES = [
  { glyph: "ap", name: "Action Points", text: "Spent to play cards, strike, defend, travel and restore. Refilled each round." },
  { glyph: "mana", name: "Mana", text: "Paid by stronger cards. Restoring a room costs 2." },
  { glyph: "essence", name: "Essence", text: "Spent in the Library to add or evolve cards." },
  { glyph: "hp", name: "HP", text: "At 0 a hero is downed until an ally rescues them." },
  { glyph: "ward", name: "Ward", text: "Absorbs damage before HP." },
];

export function CodexScreen({ catalog }: { catalog: { enemies: CodexEnemy[]; bosses: CodexBoss[] } }) {
  const [tab, setTab] = useState<Tab>("bestiary");
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    const timer = window.setTimeout(() => setSeen(seenBosses()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <ScreenShell backdrop="/art/environments/observatory.webp" title="Codex" kicker="What the castle has taught us" theme="library" ambience="observatory">
      <div className="codex">
        <nav className="lib-tabs codex-tabs" aria-label="Codex sections">
          {TABS.map((entry) => (
            <button key={entry.id} type="button" className={`codex-tab${tab === entry.id ? " is-on" : ""}`} aria-pressed={tab === entry.id} onClick={() => { sfx("page"); setTab(entry.id); }}>
              <Glyph name={entry.glyph} size={16} /><span>{entry.label}</span>
            </button>
          ))}
        </nav>
        <div className="codex-body" key={tab}>
          {tab === "bestiary" ? (
            <div className="bestiary">
              {catalog.enemies.map((enemy) => (
                <article key={enemy.id} className={`beast fam-${enemy.family} rarity-${enemy.rarity}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={enemyIllustration({ artKey: enemy.artKey, defId: enemy.id, boss: false })} alt="" loading="lazy" />
                  <div className="beast-text">
                    <b>{enemy.name}</b>
                    <small>{FAMILY[enemy.family]} · {enemy.rarity} · <Glyph name="hp" size={11} /> {enemy.baseHp}</small>
                    <span>{enemy.specialty}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : null}
          {tab === "bosses" ? (
            <div className="bestiary bosses">
              <p className="small muted codex-note">{seen.length} of {catalog.bosses.length} bosses met in this browser. The others stay sealed until you face them.</p>
              {catalog.bosses.map((boss) => seen.includes(boss.id) ? (
                <article key={boss.id} className={`beast is-boss fam-${boss.family}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={enemyIllustration({ artKey: boss.id, defId: boss.id, boss: true })} alt="" loading="lazy" />
                  <div className="beast-text">
                    <b>{boss.name}</b>
                    <small>{FAMILY[boss.family]} · {boss.phases} {boss.phases === 1 ? "phase" : "phases"} · <Glyph name="hp" size={11} /> {boss.baseHp}</small>
                    <span>{boss.publicBlurb}</span>
                  </div>
                </article>
              ) : (
                <article key={boss.id} className={`beast is-boss is-sealed fam-${boss.family}`} aria-label="A boss not yet met">
                  <span className="beast-seal" aria-hidden><Glyph name="lock" size={34} /></span>
                  <div className="beast-text">
                    <b>Unknown</b>
                    <small>{FAMILY[boss.family]} family</small>
                    <span>Not yet met.</span>
                  </div>
                </article>
              ))}
            </div>
          ) : null}
          {tab === "keywords" ? (
            <div className="glossary">
              {Object.entries(KEYWORD_HELP).map(([key, text]) => (
                <Plate key={key} as="article" className="gloss">
                  <span className="gloss-icon"><Glyph name={key} size={26} /></span>
                  <b>{key[0]!.toUpperCase() + key.slice(1)}</b>
                  <p>{text}</p>
                </Plate>
              ))}
              {RESOURCES.map((entry) => (
                <Plate key={entry.glyph} as="article" className="gloss is-resource">
                  <span className="gloss-icon"><Glyph name={entry.glyph} size={26} /></span>
                  <b>{entry.name}</b>
                  <p>{entry.text}</p>
                </Plate>
              ))}
            </div>
          ) : null}
          {tab === "intents" ? (
            <div className="glossary">
              {(Object.keys(INTENT_GLYPH) as IntentKind[]).map((kind) => (
                <Plate key={kind} as="article" className={`gloss intent-${kind}`}>
                  <span className="gloss-icon intent-icon"><Glyph name={INTENT_GLYPH[kind]} size={26} /></span>
                  <b>{kind[0]!.toUpperCase() + kind.slice(1)}</b>
                  <p>{INTENT_HELP[kind]}</p>
                </Plate>
              ))}
              <p className="small muted codex-note">Every enemy shows its next intention above its head. The icon is a reading aid; the written text is what the castle will do. Hover or focus an enemy to read it.</p>
            </div>
          ) : null}
          {tab === "fading" ? (
            <div className="fading-scale">
              {Array.from({ length: 11 }, (_, value) => {
                const stage = fadingStage(value);
                return (
                  <div key={value} className={`fade-step stage-${stage.stage}`} style={{ filter: `saturate(${stage.saturation}) brightness(${stage.brightness})`, borderColor: stage.accent }}>
                    <b>{value}</b>
                    <small>{stage.label}</small>
                  </div>
                );
              })}
              <p className="codex-note">Enemy intentions, risky choices and some forbidden cards raise the Fading; a few cards lower it. The world loses its color as it climbs. At 10 the flowers have faded and the adventure is lost.</p>
            </div>
          ) : null}
          {tab === "memories" ? (
            <div className="codex-keywords">
              {progressionCodex().map((entry) => (
                <article key={entry.title}>
                  <h2>{entry.title}</h2>
                  <p>{entry.body}</p>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </ScreenShell>
  );
}
