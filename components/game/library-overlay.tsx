"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DigitalView } from "@/digital/server/view";
import { CollectionEmblem, Filigree, Glyph } from "@/components/game/emblems";
import { GameCard } from "@/components/game/game-card";
import type { SendResult } from "@/components/game/use-session";
import { audio } from "@/lib/presentation/audio";
import { PURCHASE_CAP } from "@/digital/engine/economy";
import { bannerFor, collectionOf, defOf, cardName } from "@/lib/presentation/cards";
import { portraitFor } from "@/lib/presentation/heroes";

type Player = DigitalView["players"][number];
type Offer = DigitalView["market"][number]["offers"][number];

export function LibraryOverlay({ view, seat, canShop, busy, send, onClose }: {
  view: DigitalView;
  seat: Player | null;
  canShop: boolean;
  busy: boolean;
  send: (command: Record<string, unknown>) => Promise<SendResult>;
  onClose: () => void;
}) {
  const [inspect, setInspect] = useState<Offer | null>(null);
  const [retireId, setRetireId] = useState<string | null>(null);
  const [acquired, setAcquired] = useState<{ defId: string; kind: string; key: number } | null>(null);
  const [tab, setTab] = useState<"market" | "deck">("market");
  const count = useRef(0);
  const clearAcquired = useCallback(() => setAcquired(null), []);
  const essence = seat?.essence ?? 0;
  const allies = view.players.filter((player) => player.id !== seat?.id);
  const hand = seat?.hand ?? [];
  const corruption = hand.filter((card) => card.kind === "corruption");

  async function acquire(offer: Offer) {
    const evolution = offer.kind === "evolution";
    const result = await send({ type: evolution ? "evolve" : "buy", offerId: offer.id });
    if (result.ok) {
      setAcquired({ defId: offer.defId, kind: evolution ? "evolve" : "buy", key: (count.current += 1) });
      setInspect(null);
    } else audio().sfx("error");
  }

  const impact = (offer: Offer): string => {
    const after = Math.max(0, essence - offer.price);
    const handCount = seat?.handCount ?? hand.length;
    const deckCount = seat?.deckCount ?? 0;
    const discardCount = seat?.discardCount ?? 0;
    if (offer.kind === "evolution") {
      const base = offer.replacesName ?? "the card you own";
      return `Costs ${offer.price} Essence (${essence} now, ${after} after). ${base} leaves the deck. ${offer.name} enters the discard. Hand ${handCount}, deck ${deckCount}, discard ${discardCount} until you draw. Nothing is equipped.`;
    }
    return `Costs ${offer.price} Essence (${essence} now, ${after} after). ${offer.name} enters the discard. Hand ${handCount}, deck ${deckCount}, and discard ${discardCount} stay until a later draw. Nothing is equipped.`;
  };

  const reason = (offer: Offer): string | null => {
    if (!seat) return "You have no seat here.";
    if (!canShop) return seat.finished ? "You have left the Library this round." : "The Library is closed right now.";
    if (seat.purchases >= (seat.purchaseCap ?? PURCHASE_CAP)) return "Both purchases are already used this visit.";
    if (offer.kind === "evolution" && seat.evolved) return "One evolution is allowed each Library visit.";
    if (offer.owner && offer.owner !== seat.heroId) return "That card belongs to another hero.";
    if (offer.kind === "evolution" && offer.replacesId && !(seat.collectionIds ?? []).includes(offer.replacesId)) return `You do not own ${offer.replacesName ?? "the card this replaces"}.`;
    if (essence < offer.price) return `Needs ${offer.price - essence} more Essence.`;
    return null;
  };

  return (
    <div className="library-overlay" role="dialog" aria-modal="true" aria-label="The Library">
      <div className="library-frame">
        <Filigree />
        <header className="library-head">
          <div>
            <span className="modal-kicker">Shelves of living knowledge</span>
            <h2>The Library</h2>
          </div>
          <div className="library-purse" aria-label={`${essence} Essence, ${seat?.purchases ?? 0} of ${seat?.purchaseCap ?? PURCHASE_CAP} purchases used`}>
            <Glyph name="essence" size={20} /><b>{essence}</b><small>Essence · {seat?.purchases ?? 0}/{seat?.purchaseCap ?? PURCHASE_CAP} bought</small>
          </div>
          <div className="library-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "market"} className={tab === "market" ? "on" : ""} onClick={() => setTab("market")}>Shelves</button>
            <button type="button" role="tab" aria-selected={tab === "deck"} className={tab === "deck" ? "on" : ""} onClick={() => setTab("deck")}>Your hand</button>
          </div>
          <button type="button" className="btn-ghost library-back" onClick={onClose}>Back</button>
          <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Close the Library"><Glyph name="close" size={18} /></button>
        </header>
        {tab === "market" ? (
          <div className="library-shelves">
            {view.market.map((row) => (
              <section key={row.id} className="shelf" aria-label={row.title}>
                <h3 className="shelf-title" style={bannerFor(row.title) ? { backgroundImage: `url(${bannerFor(row.title)})` } : undefined}>{row.title}</h3>
                <div className="shelf-cards">
                  {row.offers.map((offer) => {
                    const def = defOf(offer.defId);
                    if (!def) return null;
                    const blocked = reason(offer);
                    return (
                      <div key={offer.id} className={`shelf-slot${offer.kind === "evolution" ? " is-evolution" : ""}`}>
                        <GameCard def={def} size="shelf" price={offer.price} blocked={null} onSelect={() => { audio().sfx("page"); setInspect(offer); }} label={`${cardName(def.name)}, ${offer.price} Essence. Inspect.`} />
                        <button type="button" className={`buy-btn${blocked ? " is-blocked" : ""}`} disabled={busy} title={blocked ?? impact(offer)} onClick={() => { audio().sfx("page"); setInspect(offer); }}>
                          {offer.kind === "evolution" ? "Review evolution" : "Review purchase"} · <Glyph name="essence" size={12} />{offer.price}
                        </button>
                        {blocked ? <span className="buy-reason">{blocked}</span> : null}
                      </div>
                    );
                  })}
                  {row.offers.length === 0 ? <p className="muted">This shelf is empty.</p> : null}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="library-deck">
            <p className="small muted">Retire one card from your hand this visit for 1 Essence. Drawable action cards: {seat?.drawable ?? 0}. At least 8 must remain. Hand {seat?.handCount ?? 0}, deck {seat?.deckCount ?? 0}, discard {seat?.discardCount ?? 0}. Confirming retires only the card you choose.</p>
            <div className="shelf-cards">
              {hand.map((card) => {
                const def = defOf(card.defId);
                if (!def) return null;
                return (
                  <div key={card.iid} className="shelf-slot">
                    <GameCard def={def} size="shelf" />
                    {card.kind === "corruption" && view.settings.complexity >= 4 ? (
                      <button type="button" className="buy-btn" disabled={busy || !canShop || essence < 2} title={essence < 2 ? "Cleansing costs 2 Essence." : "Spend 2 Essence. The card leaves your hand."} onClick={() => void send({ type: "cleanse", cardIid: card.iid })}>Cleanse · <Glyph name="essence" size={12} />2</button>
                    ) : card.kind !== "corruption" && card.kind !== "enchant" ? (
                      <button type="button" className="buy-btn ghost" disabled={busy || !canShop || Boolean(seat?.retiredOnce) || (seat?.drawable ?? 0) - 1 < 8} title={seat?.retiredOnce ? "You already retired a card this visit." : (seat?.drawable ?? 0) - 1 < 8 ? "At least 8 drawable action cards must remain." : "Review, then confirm. Pays 1 Essence."} onClick={() => setRetireId(card.iid)}>Retire for 1 Essence</button>
                    ) : null}
                    {retireId === card.iid ? (
                      <span className="harmony-confirm">
                        <p className="small">Retire {cardName(def.name)} for 1 Essence. Drawable cards go from {seat?.drawable ?? 0} to {(seat?.drawable ?? 0) - 1}. No other card changes.</p>
                        <button type="button" className="btn-gold small" disabled={busy || !canShop} onClick={() => void send({ type: "retire", cardIid: card.iid }).then(() => setRetireId(null))}>Confirm retire</button>
                        <button type="button" className="btn-ghost small" disabled={busy} onClick={() => setRetireId(null)}>Cancel</button>
                      </span>
                    ) : null}
                    {card.kind === "equipment" ? (
                      (seat?.equipped.length ?? 0) >= 2 ? seat?.equipped.map((item) => (
                        <button key={item.iid} type="button" className="buy-btn" disabled={busy || !canShop} onClick={() => void send({ type: "play", cardIid: card.iid, choiceId: item.iid })}>Replace {item.name}</button>
                      )) : (
                        <button type="button" className="buy-btn" disabled={busy || !canShop} onClick={() => void send({ type: "play", cardIid: card.iid })}>Equip from hand</button>
                      )
                    ) : null}
                  </div>
                );
              })}
              {hand.length === 0 ? <p className="muted">No cards in hand.</p> : null}
              {(seat?.reserve ?? []).map((card) => (
                <div key={card.iid} className="shelf-slot">
                  <p className="small"><b>{card.name}</b> is in your discard. {card.text}</p>
                  {(seat?.equipped.length ?? 0) >= 2 ? seat?.equipped.map((item) => (
                    <button key={item.iid} type="button" className="buy-btn" disabled={busy || !canShop} onClick={() => void send({ type: "play", cardIid: card.iid, choiceId: item.iid })}>Replace {item.name}</button>
                  )) : (
                    <button type="button" className="buy-btn" disabled={busy || !canShop} onClick={() => void send({ type: "play", cardIid: card.iid })}>Equip from discard</button>
                  )}
                </div>
              ))}
            </div>
            {corruption.length && view.settings.complexity < 4 ? <p className="small muted">Cleansing corruption arrives with the Forbidden Wing.</p> : null}
          </div>
        )}
        <footer className="library-foot">
          {allies.length ? (
            <div className="gift-row" aria-label="Give Essence">
              <span className="small">Give Essence:</span>
              {allies.map((ally) => {
                const roomLeft = view.essenceCap - ally.essence;
                const giveAll = Math.min(essence, Math.max(0, roomLeft));
                return (
                  <span key={ally.id}>
                    <button type="button" className="gift-btn" disabled={busy || essence < 1 || roomLeft < 1} onClick={() => void send({ type: "gift", allyId: ally.id, amount: 1 })} aria-label={`Give 1 Essence to ${ally.name}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={portraitFor(ally.heroId)} alt="" />1 to {ally.name}
                    </button>
                    <button type="button" className="gift-btn" disabled={busy || giveAll < 1} title={roomLeft < essence ? `Only ${roomLeft} Essence fits.` : "Give every Essence that fits."} onClick={() => void send({ type: "gift", allyId: ally.id, amount: giveAll })}>Give {giveAll}</button>
                  </span>
                );
              })}
            </div>
          ) : <span />}
          <button type="button" className="btn-gold" disabled={busy} onClick={onClose}>
            Leave the Library <Glyph name="arrow" size={16} />
          </button>
        </footer>
      </div>
      {inspect ? <OfferInspect offer={inspect} blocked={reason(inspect)} detail={impact(inspect)} busy={busy} onAcquire={() => void acquire(inspect)} onClose={() => setInspect(null)} /> : null}
      {acquired ? <Acquired key={acquired.key} defId={acquired.defId} kind={acquired.kind} onDone={clearAcquired} /> : null}
    </div>
  );
}

function OfferInspect({ offer, blocked, detail, busy, onAcquire, onClose }: { offer: Offer; blocked: string | null; detail: string; busy: boolean; onAcquire: () => void; onClose: () => void }) {
  const def = defOf(offer.defId);
  if (!def) return null;
  const base = def.replaces ? defOf(def.replaces) : undefined;
  const collection = collectionOf(def);
  return (
    <div className="inspect-scrim" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="inspect-panel" role="dialog" aria-modal="true" aria-label={`Inspect ${cardName(def.name)}`}>
        <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Close"><Glyph name="close" size={18} /></button>
        <div className={`inspect-cards${base ? " compare" : ""}`}>
          {base ? (
            <>
              <figure><GameCard def={base} size="inspect" /><figcaption>Current</figcaption></figure>
              <span className="evolve-arrow" aria-hidden><Glyph name="arrow" size={34} /></span>
              <figure><GameCard def={def} size="inspect" /><figcaption>Evolved</figcaption></figure>
            </>
          ) : <GameCard def={def} size="inspect" />}
        </div>
        <div className="inspect-meta">
          <span className="inspect-collection"><CollectionEmblem emblem={collection.emblem} size={18} />{collection.name}<small>{collection.theme}</small></span>
          {base ? <p className="small">Before: <b>{cardName(base.name)}</b>. After confirm: <b>{cardName(def.name)}</b> replaces it and waits in the discard.</p> : <p className="small">Before confirm, your deck is unchanged.</p>}
          <p className="small">{detail}</p>
          <button type="button" className="btn-gold" disabled={busy || Boolean(blocked)} onClick={onAcquire}>
            {blocked ? "Unavailable" : offer.kind === "evolution" ? "Confirm evolution" : "Confirm purchase"} · <Glyph name="essence" size={14} />{offer.price}
          </button>
          {blocked ? <p className="small muted">{blocked}</p> : null}
        </div>
      </div>
    </div>
  );
}

function Acquired({ defId, kind, onDone }: { defId: string; kind: string; onDone: () => void }) {
  const def = defOf(defId);
  useEffect(() => {
    const timer = window.setTimeout(onDone, 2300);
    return () => window.clearTimeout(timer);
  }, [onDone]);
  if (!def) return null;
  return (
    <div className={`acquired acquired-${kind}`} onClick={onDone} role="status">
      <span className="acquired-rays" aria-hidden />
      <GameCard def={def} size="inspect" />
      <span className="acquired-text">{kind === "evolve" ? "Evolved" : "Added to your deck"}</span>
    </div>
  );
}
