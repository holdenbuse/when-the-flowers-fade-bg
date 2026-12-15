"use client";

import { useEffect, useState } from "react";
import { Glyph } from "@/components/game/emblems";
import { sfx } from "@/components/game/runtime";
import { Plate, ScreenShell } from "@/components/game/screen-shell";
import { CARDS } from "@/digital/content/cards";
import { MANUAL } from "@/digital/content/manual";
import { ESSENCE_ON_KILL, ESSENCE_PER_HARMONY, EXTRACT_ESSENCE, STARTING_ESSENCE } from "@/digital/engine/economy";
import { ESSENCE_CAP, HARMONY_CAP } from "@/digital/engine/ops";
import { PASSIVES } from "@/digital/content/passives";
import type { CodexBoss, CodexEnemy } from "@/digital/server/codex";
import { progressionCodex } from "@/lib/memories/codex";
import { KEYWORD_HELP } from "@/lib/presentation/cards";
import { enemyIllustration, INTENT_GLYPH, type IntentKind } from "@/lib/presentation/enemies";
import { seenBosses } from "@/lib/presentation/stories";
import { fadingStage } from "@/lib/presentation/world";

const FAMILY: Record<string, string> = { nature: "Garden", crystal: "Crystal", spirit: "Spirit", royal: "Royal", fading: "Fading" };
const TABS = [
  { id: "rules", label: "Rules", glyph: "scroll" },
  { id: "cards", label: "Cards", glyph: "book" },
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
  { glyph: "ap", name: "Action Points", text: "Spent to play cards, strike, defend, and travel. A fight refreshes 3 AP (configuration A). Ending a quiet round does not draw cards or grant Essence. Travel costs 1 AP. Entering a new fight tops AP back up to 3." },
  { glyph: "mana", name: "Mana", text: "Paid by stronger cards. Cap 5. Each new combat round adds 1 Mana. Quiet rooms do not." },
  { glyph: "essence", name: "Essence", text: `Spent in the Library, up to ${ESSENCE_CAP}. Adventures start with ${STARTING_ESSENCE}. Defeating an enemy grants ${ESSENCE_ON_KILL} to every hero. Extracting a room grants ${EXTRACT_ESSENCE}. A resolved Harmony spend grants ${ESSENCE_PER_HARMONY} Essence per Harmony spent, and only the hero who spent it receives that reward. Generating Harmony does not. Ending a round does not grant Essence.` },
  { glyph: "harmony", name: "Harmony", text: `Shared by the party, up to ${HARMONY_CAP}. Spending 2, 3, 5, or 6, or resolving a card that spends Harmony, credits ${ESSENCE_PER_HARMONY} Essence per Harmony actually spent to the acting hero. The party does not each receive a copy. Failed, canceled, and replayed commands credit nothing. The log shows the amount that fit.` },
  { glyph: "hp", name: "HP", text: "At 0 a hero is downed. An ally can spend 2 AP to bring them back to 2 HP; they act next round. When a fight ends and someone is still standing, every downed hero in that room returns at half health, rounded up. A total party wipe is not revived. Cleared rooms do not revive anyone again." },
  { glyph: "ward", name: "Ward", text: "Absorbs damage before HP, up to 6. The number on an enemy intention is the damage that will land, including any increase from difficulty or Fading. 3 Ward against that 3 loses no HP. 3 Ward against 5 loses the 3 Ward and 2 HP. Piercing damage ignores Ward. End Turn and a new round do not clear it. Leaving the room sets it to 0. Defend is only legal during a fight." },
];

export function CodexScreen({ catalog }: { catalog: { enemies: CodexEnemy[]; bosses: CodexBoss[] } }) {
  const [tab, setTab] = useState<Tab>("rules");
  const [query, setQuery] = useState("");
  const [seen, setSeen] = useState<string[]>([]);
  const needle = query.trim().toLowerCase();
  useEffect(() => {
    const timer = window.setTimeout(() => setSeen(seenBosses()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <ScreenShell backdrop="/art/environments/observatory.webp" title="Codex" kicker="What the castle has taught us" theme="library" ambience="observatory">
      <div className="codex">
        <label className="codex-search">Search
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search rules, cards, passives" />
        </label>
        <nav className="lib-tabs codex-tabs" aria-label="Codex sections">
          {TABS.map((entry) => (
            <button key={entry.id} type="button" className={`codex-tab${tab === entry.id ? " is-on" : ""}`} aria-pressed={tab === entry.id} onClick={() => { sfx("page"); setTab(entry.id); }}>
              <Glyph name={entry.glyph} size={16} /><span>{entry.label}</span>
            </button>
          ))}
        </nav>
        <div className="codex-body" key={tab}>
          {tab === "rules" ? (
            <div className="glossary">
              {MANUAL.filter((entry) => !needle || `${entry.title} ${entry.text} ${entry.category}`.toLowerCase().includes(needle)).map((entry) => (
                <Plate key={entry.id} as="article" className="gloss">
                  <b>{entry.title}</b>
                  <small>{entry.category}</small>
                  <p>{entry.text}</p>
                </Plate>
              ))}
              {Object.entries(PASSIVES).filter(([, passive]) => !needle || `${passive.name} ${passive.text}`.toLowerCase().includes(needle)).map(([id, passive]) => (
                <Plate key={id} as="article" className="gloss">
                  <b>{passive.name}</b>
                  <p>{passive.text}</p>
                  <p className="small">{passive.example}</p>
                </Plate>
              ))}
            </div>
          ) : null}
          {tab === "cards" ? (
            <div className="glossary">
              {CARDS.filter((card) => !needle || `${card.name} ${card.text} ${card.collection ?? ""} ${card.id}`.toLowerCase().includes(needle)).slice(0, 80).map((card) => (
                <Plate key={card.id} as="article" className="gloss">
                  <b>{card.name}</b>
                  <small>{card.collection} · {card.ap} AP{card.mana ? ` · ${card.mana} Mana` : ""}{card.essence ? ` · ${card.essence} Essence` : ""}</small>
                  <p>{card.text}</p>
                </Plate>
              ))}
            </div>
          ) : null}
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
