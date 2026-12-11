"use client";

import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import type { CardDef } from "@/digital/engine/types";
import { HERO_NAME } from "@/digital/content/cards";
import { CollectionEmblem, Glyph } from "@/components/game/emblems";
import { artFor, artSrc, collectionOf, defOf, keywordsOf, KEYWORD_HELP, cardName } from "@/lib/presentation/cards";
import { heroIdentity, portraitFor } from "@/lib/presentation/heroes";

export type CardSize = "hand" | "inspect" | "mini" | "shelf";

function typeLine(def: CardDef): string {
  const owner = def.owner ? HERO_NAME[def.owner] : null;
  if (def.kind === "corruption") return "Corruption · Not an ability";
  if (def.kind === "evolution") return `Evolution${owner ? ` · ${owner}` : ""}`;
  if (def.kind === "equipment") return "Equipment";
  if (def.kind === "enchant") return "Enchantment";
  if (def.timing === "reaction") return `Reaction${owner ? ` · ${owner}` : ""}`;
  return owner ? `${def.collection === "Starter" ? "Starter" : "Personal"} · ${owner}` : "Ability";
}

export function GameCard({
  def,
  size = "hand",
  selected,
  blocked,
  dimmed,
  price,
  owned,
  onSelect,
  onPointerDown,
  label,
  style,
  className,
  tabIndex,
  dataIid,
}: {
  def: CardDef;
  size?: CardSize;
  selected?: boolean;
  blocked?: string | null;
  dimmed?: boolean;
  price?: number;
  owned?: boolean;
  onSelect?: () => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  label?: string;
  style?: CSSProperties;
  className?: string;
  tabIndex?: number;
  dataIid?: string;
}) {
  const collection = collectionOf(def);
  const art = artFor(def);
  const hero = heroIdentity(def.owner);
  const keywords = keywordsOf(`${def.text}${def.timing === "reaction" ? " Reaction" : ""}${def.exhaust ? " Exhaust" : ""}`);
  const replaced = def.replaces ? defOf(def.replaces) : undefined;
  const vars = {
    "--cc-frame": collection.colors.frame,
    "--cc-edge": collection.colors.edge,
    "--cc-ink": collection.colors.ink,
    "--cc-glow": hero && (collection.key === "personal" || collection.key === "starter") ? hero.colors[2] : collection.colors.glow,
    "--cc-plate": collection.colors.plate,
    "--hero-tint": hero?.colors[0] ?? collection.colors.edge,
    ...style,
  } as CSSProperties;
  const classes = [
    "gcard",
    `gcard-${size}`,
    `cc-${collection.key}`,
    `border-${collection.border}`,
    def.kind === "evolution" ? "is-evolution" : "",
    def.kind === "corruption" ? "is-corruption" : "",
    def.timing === "reaction" ? "is-reaction" : "",
    selected ? "is-selected" : "",
    blocked ? "is-blocked" : "",
    dimmed ? "is-dimmed" : "",
    className ?? "",
  ].filter(Boolean).join(" ");
  const costs = (
    <span className="gcard-costs">
      <span className="cost cost-ap" title={`${def.ap} AP`}><Glyph name="ap" size={12} /><b>{def.ap}</b><span className="visually-hidden"> AP</span></span>
      {def.mana > 0 ? <span className="cost cost-mana" title={`${def.mana} Mana`}><Glyph name="mana" size={12} /><b>{def.mana}</b><span className="visually-hidden"> Mana</span></span> : null}
      {def.essence > 0 ? <span className="cost cost-essence" title={`${def.essence} Essence`}><Glyph name="essence" size={12} /><b>{def.essence}</b><span className="visually-hidden"> Essence</span></span> : null}
    </span>
  );
  const body = (
    <>
      <span className="gcard-frame" aria-hidden />
      <span className="gcard-top">
        {def.kind === "corruption" ? <span className="gcard-costs"><span className="cost cost-none">—</span></span> : costs}
        <span className="gcard-emblem" title={collection.name}><CollectionEmblem emblem={collection.emblem} size={size === "mini" ? 14 : 18} /></span>
      </span>
      <span className="gcard-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={artSrc(art)} alt="" loading="lazy" draggable={false} />
        {hero ? (
          <span className="gcard-crest" title={hero.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={portraitFor(hero.id)} alt="" loading="lazy" draggable={false} />
          </span>
        ) : null}
        {def.kind === "evolution" ? <span className="gcard-ribbon">Evolved</span> : null}
        {def.timing === "reaction" ? <span className="gcard-ribbon ribbon-reaction">Reaction</span> : null}
      </span>
      <span className="gcard-name">{cardName(def.name)}</span>
      <span className="gcard-type">{typeLine(def)}</span>
      {size !== "mini" ? (
        <span className="gcard-text">
          {replaced ? <span className="gcard-replaces">Replaces {cardName(replaced.name)}.</span> : null}
          {def.text.replace(/^Replaces [^.]+\.\s*/, "")}
        </span>
      ) : null}
      {size !== "mini" && keywords.length ? (
        <span className="gcard-keys">
          {keywords.map((keyword) => (
            <span key={keyword.key} className={`kw kw-${keyword.key}`} title={KEYWORD_HELP[keyword.key]}><Glyph name={keyword.key} size={11} />{keyword.label}</span>
          ))}
        </span>
      ) : null}
      <span className="gcard-foot">
        <span className="gcard-collection"><CollectionEmblem emblem={collection.emblem} size={10} />{collection.name}</span>
        {price !== undefined ? <span className="gcard-price"><Glyph name="essence" size={11} />{price}</span> : null}
        {owned ? <span className="gcard-owned">In hand</span> : null}
      </span>
      {blocked ? <span className="gcard-blocked" role="note">{blocked}</span> : null}
    </>
  );
  if (onSelect) {
    return (
      <button
        type="button"
        className={classes}
        style={vars}
        aria-pressed={selected}
        aria-label={label ?? `${cardName(def.name)}. ${def.ap} AP${def.mana ? `, ${def.mana} Mana` : ""}${def.essence ? `, ${def.essence} Essence` : ""}. ${def.text}${blocked ? ` Unavailable: ${blocked}` : ""}`}
        aria-disabled={Boolean(blocked) || undefined}
        onClick={onSelect}
        onPointerDown={onPointerDown}
        onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => { if (event.key === " ") event.stopPropagation(); }}
        tabIndex={tabIndex}
        data-iid={dataIid}
      >
        {body}
      </button>
    );
  }
  return <article className={classes} style={vars} aria-label={label ?? cardName(def.name)} data-iid={dataIid}>{body}</article>;
}
