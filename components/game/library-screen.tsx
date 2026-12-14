"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { CollectionEmblem, Glyph } from "@/components/game/emblems";
import { GameCard } from "@/components/game/game-card";
import { sfx } from "@/components/game/runtime";
import { ScreenShell } from "@/components/game/screen-shell";
import { CARDS, HERO_NAME } from "@/digital/content/cards";
import type { CardDef } from "@/digital/engine/types";
import { cardName, collectionOf, COLLECTIONS, defOf, keywordsOf, KEYWORD_HELP, type CollectionKey } from "@/lib/presentation/cards";

const TABS: CollectionKey[] = ["foundations", "arcane", "artificer", "forbidden", "legendary", "personal", "starter", "corruption"];
const TYPES = [
  { id: "all", label: "All types" },
  { id: "action", label: "Actions" },
  { id: "reaction", label: "Reactions" },
  { id: "equipment", label: "Equipment" },
  { id: "enchant", label: "Enchantments" },
  { id: "evolution", label: "Evolutions" },
] as const;
type TypeId = (typeof TYPES)[number]["id"];

function typeOf(card: CardDef): TypeId {
  if (card.kind === "evolution") return "evolution";
  if (card.timing === "reaction") return "reaction";
  if (card.kind === "equipment") return "equipment";
  if (card.kind === "enchant") return "enchant";
  return "action";
}

export function LibraryScreen() {
  const [tab, setTab] = useState<CollectionKey | "all">("all");
  const [type, setType] = useState<TypeId>("all");
  const [query, setQuery] = useState("");
  const [keyword, setKeyword] = useState<string | null>(null);
  const [inspect, setInspect] = useState<CardDef | null>(null);
  const deferred = useDeferredValue(query.trim().toLowerCase());

  const counts = useMemo(() => {
    const result = new Map<CollectionKey, number>();
    for (const card of CARDS) result.set(collectionOf(card).key, (result.get(collectionOf(card).key) ?? 0) + 1);
    return result;
  }, []);

  const keywords = useMemo(() => {
    const seen = new Map<string, string>();
    for (const card of CARDS) for (const entry of keywordsOf(card.text)) seen.set(entry.key, entry.label);
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, []);

  const shown = useMemo(() => CARDS.filter((card) => {
    if (tab !== "all" && collectionOf(card).key !== tab) return false;
    if (type !== "all" && typeOf(card) !== type) return false;
    if (keyword && !keywordsOf(card.text).some((entry) => entry.key === keyword)) return false;
    if (deferred) {
      const hay = `${card.name} ${card.text} ${card.owner ? HERO_NAME[card.owner] : ""} ${card.collection ?? ""}`.toLowerCase();
      if (!hay.includes(deferred)) return false;
    }
    return true;
  }), [tab, type, keyword, deferred]);

  const base = inspect?.replaces ? defOf(inspect.replaces) : undefined;
  const evolvesTo = inspect ? CARDS.filter((card) => card.replaces === inspect.id) : [];
  const inspectCollection = inspect ? collectionOf(inspect) : null;

  return (
    <ScreenShell backdrop="/art/environments/library.webp" title="The Library" kicker={`${CARDS.length} cards on the shelves`} theme="library" ambience="library">
      <div className="lib-browse">
        <nav className="lib-tabs" aria-label="Collections">
          <button type="button" className={`codex-tab${tab === "all" ? " is-on" : ""}`} aria-pressed={tab === "all"} onClick={() => { sfx("page"); setTab("all"); }}>
            <Glyph name="book" size={16} /><span>Every shelf</span><small>{CARDS.length}</small>
          </button>
          {TABS.map((key) => (
            <button key={key} type="button" className={`codex-tab cc-${key}${tab === key ? " is-on" : ""}`} aria-pressed={tab === key} style={{ "--cc-glow": COLLECTIONS[key].colors.glow, "--cc-edge": COLLECTIONS[key].colors.edge } as React.CSSProperties} onClick={() => { sfx("page"); setTab(key); }}>
              <CollectionEmblem emblem={COLLECTIONS[key].emblem} size={16} /><span>{COLLECTIONS[key].name}</span><small>{counts.get(key) ?? 0}</small>
            </button>
          ))}
        </nav>
        <div className="lib-main">
          <div className="lib-filters">
            <label className="lib-search">
              <Glyph name="search" size={16} />
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search names, text or heroes" aria-label="Search cards" />
            </label>
            <div className="lib-filter" role="group" aria-label="Card type">
              {TYPES.map((entry) => (
                <button key={entry.id} type="button" className={type === entry.id ? "is-on" : ""} aria-pressed={type === entry.id} onClick={() => setType(entry.id)}>{entry.label}</button>
              ))}
            </div>
            <div className="lib-filter keywords" role="group" aria-label="Keyword">
              {keywords.map(([key, label]) => (
                <button key={key} type="button" className={keyword === key ? "is-on" : ""} aria-pressed={keyword === key} title={KEYWORD_HELP[key]} onClick={() => setKeyword(keyword === key ? null : key)}>
                  <Glyph name={key} size={12} />{label}
                </button>
              ))}
            </div>
          </div>
          {tab !== "all" ? (
            <p className="lib-theme" style={COLLECTIONS[tab].banner ? { backgroundImage: `url(${COLLECTIONS[tab].banner})` } : undefined}><CollectionEmblem emblem={COLLECTIONS[tab].emblem} size={18} /><b>{COLLECTIONS[tab].name}.</b> {COLLECTIONS[tab].theme}</p>
          ) : null}
          <p className="small muted lib-count" aria-live="polite">{shown.length} {shown.length === 1 ? "card" : "cards"}</p>
          <div className="lib-grid">
            {shown.map((card) => (
              <GameCard key={card.id} def={card} size="shelf" onSelect={() => { sfx("page"); setInspect(card); }} label={`Inspect ${cardName(card.name)}`} />
            ))}
          </div>
          {shown.length === 0 ? <p className="muted center">No card on these shelves matches. Clear a filter to see more.</p> : null}
        </div>
      </div>
      {inspect && inspectCollection ? (
        <div className="inspect-scrim" onClick={(event) => { if (event.target === event.currentTarget) setInspect(null); }} onKeyDown={(event) => { if (event.key === "Escape") setInspect(null); }}>
          <div className="inspect-panel" role="dialog" aria-modal="true" aria-label={`Inspect ${cardName(inspect.name)}`}>
            <button type="button" className="icon-btn modal-close" onClick={() => setInspect(null)} aria-label="Close" autoFocus><Glyph name="close" size={18} /></button>
            <div className={`inspect-cards${base ? " compare" : ""}`}>
              {base ? (
                <>
                  <figure><GameCard def={base} size="inspect" /><figcaption>Before</figcaption></figure>
                  <span className="evolve-arrow" aria-hidden><Glyph name="arrow" size={34} /></span>
                  <figure><GameCard def={inspect} size="inspect" /><figcaption>Evolved</figcaption></figure>
                </>
              ) : <GameCard def={inspect} size="inspect" />}
            </div>
            <div className="inspect-meta">
              <span className="inspect-collection"><CollectionEmblem emblem={inspectCollection.emblem} size={18} />{inspectCollection.name}<small>{inspectCollection.theme}</small></span>
              {inspect.owner ? <p className="small">Belongs to <b>{HERO_NAME[inspect.owner]}</b>.</p> : null}
              {inspect.price ? <p className="small">Library price: <Glyph name="essence" size={12} /> {inspect.price} Essence.</p> : null}
              {inspect.minComplexity > 1 ? <p className="small">Appears when {COLLECTIONS[(["foundations", "arcane", "artificer", "forbidden", "legendary"] as const)[Math.min(4, inspect.minComplexity - 1)]].name} is in play.</p> : null}
              {base ? <p className="small">Evolving replaces <b>{cardName(base.name)}</b> with <b>{cardName(inspect.name)}</b>.</p> : null}
              {evolvesTo.length ? (
                <p className="small">Can evolve into {evolvesTo.map((card, index) => <span key={card.id}>{index ? ", " : ""}<button type="button" className="link-btn" onClick={() => setInspect(card)}>{cardName(card.name)}</button></span>)}.</p>
              ) : null}
              <ul className="inspect-keywords">
                {keywordsOf(inspect.text).map((entry) => <li key={entry.key}><Glyph name={entry.key} size={14} /><b>{entry.label}.</b> {KEYWORD_HELP[entry.key] ?? ""}</li>)}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </ScreenShell>
  );
}
