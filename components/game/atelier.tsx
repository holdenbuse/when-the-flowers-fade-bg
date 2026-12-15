"use client";

import { useState, type CSSProperties } from "react";
import type { DigitalView } from "@/digital/server/view";
import { harmonyEssenceReward } from "@/digital/engine/economy";
import { Glyph } from "@/components/game/emblems";

type Player = DigitalView["players"][number];
type Treasure = DigitalView["rooms"][number]["treasures"][number];

const HARMONY: { cost: 2 | 3 | 5 | 6; name: string; text: string; needsEnemy: boolean }[] = [
  { cost: 2, name: "Shared ward", text: "You gain 2 Ward.", needsEnemy: false },
  { cost: 3, name: "Second wind", text: "You heal 3 and draw 1 card.", needsEnemy: false },
  { cost: 5, name: "United strike", text: "Deal 5 damage to an enemy in this room.", needsEnemy: true },
  { cost: 6, name: "Castle's answer", text: "Deal 6 damage, and every standing hero here gains 2 Ward.", needsEnemy: true },
];

const CONTAINERS: Record<string, { src: string; label: string }> = {
  common: { src: "/art/treasures/containers/wooden-chest.webp", label: "A carved wooden chest" },
  uncommon: { src: "/art/treasures/containers/silver-reliquary.webp", label: "A silver reliquary" },
  rare: { src: "/art/treasures/containers/crystal.webp", label: "A crystal casket" },
  epic: { src: "/art/treasures/containers/grimoire.webp", label: "A forgotten grimoire" },
  legendary: { src: "/art/treasures/containers/legendary-artifact.webp", label: "A floating artifact" },
};

export function HarmonyCrest({ value, max }: { value: number; max: number }) {
  const petals = Math.max(max, 1);
  return (
    <span className="harmony-crest" role="meter" aria-label={`Harmony ${value} of ${max}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} title={`${value} of ${max} Harmony. Earned when the party supports each other.`}>
      {Array.from({ length: petals }, (_, index) => (
        <i key={index} className={index < value ? "on" : ""} style={{ "--p": index, "--n": petals } as CSSProperties} />
      ))}
      <b>{value}</b>
    </span>
  );
}

export function TreasureReveal({ treasures, actor, busy, sealed = false, onClaim, onClose }: {
  treasures: Treasure[];
  actor: string;
  busy: boolean;
  sealed?: boolean;
  onClaim: (id: string) => void;
  onClose: () => void;
}) {
  const finest = treasures.some((entry) => entry.rarity === "legendary") ? "legendary" : treasures.some((entry) => entry.rarity === "epic") ? "epic" : treasures[0]?.rarity ?? "common";
  const container = CONTAINERS[finest] ?? CONTAINERS.common!;
  return (
    <div className={`treasure-reveal rarity-${finest}`} role="dialog" aria-modal="true" aria-label="Treasure">
      <div className="treasure-sheet">
        <header>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={container.src} alt="" />
          <div>
            <span className="modal-kicker">{container.label}</span>
            <h2>{treasures.length === 1 ? "A treasure waits" : `${treasures.length} treasures wait`}</h2>
            <p>{sealed ? "Clear this room, then claim one treasure." : `${actor} can claim one. The record is permanent. The effect lasts for this adventure.`}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Glyph name="close" size={18} /></button>
        </header>
        <div className={`treasure-row n-${treasures.length}`}>
          {treasures.map((treasure) => (
            <article key={treasure.id} className={`treasure-card rarity-${treasure.rarity}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/art/treasures/${treasure.id}.webp`} alt="" />
              <span className="treasure-rarity">{treasure.rarity}</span>
              <h3>{treasure.name}</h3>
              <p>{treasure.text}</p>
              <p className="small">Unclaimed. {actor} receives it.</p>
              <button type="button" className="btn-gold" disabled={busy || sealed} onClick={() => onClaim(treasure.id)}>{sealed ? "Clear the room first" : "Claim"}</button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Atelier({ view, seat, canAct, canShop, busy, enemyId, replacing, onCommit, onReplace, onClose }: {
  view: DigitalView;
  seat: Player;
  canAct: boolean;
  canShop: boolean;
  busy: boolean;
  enemyId?: string;
  replacing: boolean;
  onCommit: (command: Record<string, unknown>) => void;
  onReplace: (iid: string) => void;
  onClose: () => void;
}) {
  const ready = canAct || canShop;
  const harmony = view.harmony;
  const allies = view.players.filter((player) => player.id !== seat.id);
  const [pending, setPending] = useState<(typeof HARMONY)[number] | null>(null);
  const rewardLine = (cost: 2 | 3 | 5 | 6) => {
    const offered = harmonyEssenceReward(cost);
    const room = Math.max(0, view.essenceCap - seat.essence);
    const credited = Math.min(offered, room);
    const exact = cost === 2 || cost === 3;
    if (!exact) return `Up to ${offered} Essence for ${seat.name} after this resolves. A shared defeat reward is separate. The log shows what was credited. No other hero receives the Harmony reward.`;
    if (credited === offered) return `${seat.name} is credited ${credited} Essence. No other hero receives it.`;
    return `${seat.name} is credited ${credited} of ${offered} Essence. ${offered - credited} does not fit. No other hero receives it.`;
  };
  return (
    <div className="atelier" role="dialog" aria-modal="true" aria-label="Belongings">
      <div className="atelier-sheet">
        <header>
          <span className="modal-kicker">{seat.name}</span>
          <h2>Belongings</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Glyph name="close" size={18} /></button>
        </header>
        <section aria-label="Harmony">
          <h3><HarmonyCrest value={harmony} max={view.harmonyMax} /> Harmony</h3>
          <p className="small">The party earns Harmony by supporting each other. Spending it is a shared act, and it does not cost AP. The hero who spends it is credited 1 Essence per Harmony spent. Other heroes are not. Harmony is not equipment. These four spends stay at 2, 3, 5, and 6.</p>
          <div className="harmony-options">
            {HARMONY.map((option) => {
              const short = harmony < option.cost;
              const noEnemy = option.needsEnemy && !enemyId;
              const offered = harmonyEssenceReward(option.cost);
              return (
                <button key={option.cost} type="button" aria-pressed={pending?.cost === option.cost} disabled={busy || !canAct || short || noEnemy} onClick={() => setPending(option)}>
                  <b>{option.cost} · {option.name}</b>
                  <span>{option.text} Credits {offered} Essence to {seat.name}.{short ? " Not enough Harmony." : ""}{noEnemy ? " Needs an enemy here." : ""}</span>
                </button>
              );
            })}
          </div>
          {pending ? (
            <div className="harmony-confirm" role="group" aria-label={`Confirm spending ${pending.cost} Harmony`}>
              <p>Spend {pending.cost} Harmony. {pending.text} {rewardLine(pending.cost)}</p>
              <button type="button" className="btn-gold" disabled={busy || !canAct} onClick={() => { onCommit({ type: "harmony", amount: pending.cost, enemyId }); setPending(null); }}>Confirm</button>
              <button type="button" className="btn-ghost" disabled={busy} onClick={() => setPending(null)}>Cancel</button>
            </div>
          ) : null}
        </section>
        <section aria-label="Equipment">
          <h3>Equipment</h3>
          <p className="small">Buy gear from the Library shelves when the Artificer’s Collection is in play. The shelf shows the Essence price and the effect. Playing the card also spends its printed AP and Mana. You can wear two items. Equip one from your hand, or from your discard while you stand in the Library with no enemies present. A third item replaces one you choose. Worn items are marked Equipped below.</p>
          {seat.equipped.length === 0 ? <p className="small">Nothing is equipped. 0 of 2 worn.</p> : <p className="small">{seat.equipped.length} of 2 worn.</p>}
          <ul className="gear-list">
            {seat.equipped.map((item) => (
              <li key={item.iid}>
                <b>{item.name}</b>
                <span>{item.text}</span>
                <span className="small">{item.auto ? "Equipped. Resolves on its own." : item.used ? "Equipped. Already used this round." : "Equipped. Ready to use."}{item.charges !== null ? ` ${item.charges} charges left.` : ""}</span>
                <span className="gear-actions">
                  {!item.auto && item.name !== "Living Wreath" ? (
                    <button type="button" disabled={busy || !ready || item.used || item.charges === 0} onClick={() => onCommit({ type: "trigger", cardIid: item.iid, enemyId })}>Use</button>
                  ) : null}
                  <button type="button" disabled={busy || !ready || Boolean(enemyId)} title={enemyId ? "Unequip waits until the room is clear." : "Set this item aside."} onClick={() => onCommit({ type: "unequip", cardIid: item.iid })}>Unequip</button>
                  {replacing ? <button type="button" disabled={busy} onClick={() => onReplace(item.iid)}>Replace with the selected card</button> : null}
                </span>
              </li>
            ))}
          </ul>
          {(seat.reserve ?? []).some((item) => item.kind === "equipment") ? (
            <>
              <h3>Waiting in your discard</h3>
              <ul className="gear-list">
                {(seat.reserve ?? []).filter((item) => item.kind === "equipment").map((item) => (
                  <li key={item.iid}>
                    <b>{item.name}</b>
                    <span>{item.text}</span>
                    <span className="small">{canShop ? "In your discard. You can equip it here." : "In your discard. Stand in the Library, with no enemies, to equip it."}{seat.equipped.length >= 2 ? " Unequip one worn item first." : ""}</span>
                    <span className="gear-actions">
                      <button type="button" disabled={busy || !canShop || seat.equipped.length >= 2} onClick={() => onCommit({ type: "play", cardIid: item.iid })}>Equip</button>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="small">No equipment is waiting in your discard. Buy a piece from the Library shelves, then equip it.</p>}
        </section>
        {allies.length ? (
          <section aria-label="Give Essence">
            <h3>Give Essence</h3>
            <p className="small">You hold {seat.essence}. A hero can hold {view.essenceCap}.</p>
            <ul className="gear-list">
              {allies.map((ally) => {
                const roomLeft = view.essenceCap - ally.essence;
                const giveAll = Math.min(seat.essence, Math.max(0, roomLeft));
                return (
                  <li key={ally.id}>
                    <b>{ally.name}</b>
                    <span className="small">{ally.essence} Essence. {roomLeft > 0 ? `Room for ${roomLeft} more.` : "Cannot hold more."}</span>
                    <span className="gear-actions">
                      <button type="button" disabled={busy || !ready || seat.essence < 1 || roomLeft < 1} onClick={() => onCommit({ type: "gift", allyId: ally.id, amount: 1 })}>Give 1</button>
                      <button type="button" disabled={busy || !ready || giveAll < 1} onClick={() => onCommit({ type: "gift", allyId: ally.id, amount: giveAll })}>Give {giveAll}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
