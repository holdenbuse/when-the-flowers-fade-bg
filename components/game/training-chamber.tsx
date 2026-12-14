"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CHAMBER_CARDS, CHAMBER_EQUIPMENT, CHAMBER_FOES, CHAMBER_PRESETS, CHAMBER_RESOURCE_BASE, CHAMBER_TREASURES, type TrainingIssue } from "@/digital/content/training-chamber";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import type { HeroId } from "@/digital/engine/types";
import { readJson } from "@/lib/client/read-json";
import { sfx } from "@/components/game/runtime";

const SAVED_KEY = "wtff-chamber-presets";

interface SavedPreset {
  name: string;
  chamber: Record<string, unknown>;
}

interface FoeDraft {
  defId: string;
  hp: number;
  boss: boolean;
}

interface GrantDraft {
  heroId: HeroId;
  defId: string;
}

interface CardDraft extends GrantDraft {
  zone: "hand" | "deck";
}

function loadSaved(): SavedPreset[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]") as SavedPreset[];
    return Array.isArray(parsed) ? parsed.filter((entry) => entry && typeof entry.name === "string" && entry.chamber) : [];
  } catch {
    return [];
  }
}

function foeDraft(id: string): FoeDraft {
  const known = CHAMBER_FOES.find((foe) => foe.id === id) ?? CHAMBER_FOES[0]!;
  return { defId: known.id, hp: known.boss ? 20 : 8, boss: known.boss };
}

export function TrainingChamber({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [presetId, setPresetId] = useState<string>("orin");
  const [heroes, setHeroes] = useState<HeroId[]>(["orin"]);
  const [foes, setFoes] = useState<FoeDraft[]>([foeDraft("N01")]);
  const [cards, setCards] = useState<CardDraft[]>([]);
  const [equipment, setEquipment] = useState<GrantDraft[]>([]);
  const [treasures, setTreasures] = useState<GrantDraft[]>([]);
  const [resources, setResources] = useState({ ...CHAMBER_RESOURCE_BASE });
  const [cardId, setCardId] = useState("ORI-01");
  const [cardZone, setCardZone] = useState<"hand" | "deck">("hand");
  const [cardHero, setCardHero] = useState<HeroId>("orin");
  const [equipId, setEquipId] = useState(CHAMBER_EQUIPMENT[0]?.id ?? "ARTI-01");
  const [treasureId, setTreasureId] = useState(CHAMBER_TREASURES[0]?.id ?? "TRS-C01");
  const [saved, setSaved] = useState<SavedPreset[]>(() => loadSaved());
  const [saveName, setSaveName] = useState("");
  const [issues, setIssues] = useState<TrainingIssue[]>([]);
  const [pending, setPending] = useState(false);

  const preset = CHAMBER_PRESETS.find((entry) => entry.presetId === presetId);
  const custom = presetId === "custom";

  function toggleHero(hero: HeroId) {
    setHeroes((current) => {
      const next = current.includes(hero) ? current.filter((entry) => entry !== hero) : [...current, hero];
      if (next.length > 0) {
        setCardHero(next[0]!);
      }
      return next;
    });
  }

  function customBody(): Record<string, unknown> {
    return {
      presetId: "custom",
      heroes,
      enemies: foes,
      cards,
      equipment,
      treasures,
      resources,
    };
  }

  function applySaved(entry: SavedPreset) {
    const chamber = entry.chamber;
    setPresetId("custom");
    if (Array.isArray(chamber.heroes)) setHeroes(chamber.heroes.filter((hero): hero is HeroId => HERO_ORDER.includes(hero as HeroId)));
    if (Array.isArray(chamber.enemies)) setFoes(chamber.enemies as FoeDraft[]);
    if (Array.isArray(chamber.cards)) setCards(chamber.cards as CardDraft[]);
    if (Array.isArray(chamber.equipment)) setEquipment(chamber.equipment as GrantDraft[]);
    if (Array.isArray(chamber.treasures)) setTreasures(chamber.treasures as GrantDraft[]);
    if (chamber.resources && typeof chamber.resources === "object") setResources({ ...CHAMBER_RESOURCE_BASE, ...(chamber.resources as typeof resources) });
    setIssues([]);
  }

  function remember() {
    const name = saveName.trim();
    if (!name) {
      setIssues([{ field: "save", message: "Name this setup before saving it. The castle checks it again when you start." }]);
      return;
    }
    const next = [...saved.filter((entry) => entry.name !== name), { name, chamber: customBody() }];
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    setSaved(next);
    setSaveName("");
    sfx("select");
  }

  function forget(name: string) {
    const next = saved.filter((entry) => entry.name !== name);
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    setSaved(next);
  }

  async function start() {
    setPending(true);
    setIssues([]);
    sfx("confirm");
    try {
      const chamber = custom ? customBody() : { presetId };
      const response = await fetch("/api/digital/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chamber }),
      });
      const body = await readJson<{ id?: string; error?: { message?: string; issues?: TrainingIssue[] } }>(response);
      if (!response.ok || !body.id) {
        setIssues(body.error?.issues?.length ? body.error.issues : [{ field: "chamber", message: body.error?.message ?? "The chamber did not open." }]);
        setPending(false);
        return;
      }
      router.push(`/digital/${body.id}`);
    } catch (caught) {
      setIssues([{ field: "chamber", message: caught instanceof Error ? caught.message : "The chamber did not open." }]);
      setPending(false);
    }
  }

  return (
    <div className="chamber-form">
      <p className="modal-kicker">Training chamber</p>
      <h2>Build a practice fight</h2>
      <p className="small">The fight uses the real heroes, foes, cards, equipment, and treasure. It is practice, so the Book of Memories does not record it. Restart rebuilds the same setup.</p>
      <label>
        Lesson
        <select value={presetId} onChange={(event) => { setPresetId(event.target.value); setIssues([]); }}>
          {CHAMBER_PRESETS.map((entry) => <option key={entry.presetId} value={entry.presetId}>{entry.title}</option>)}
          <option value="custom">Custom</option>
        </select>
      </label>
      {preset ? <p>{preset.lesson}</p> : null}
      {custom ? (
        <>
          <fieldset>
            <legend>Heroes</legend>
            <div className="chamber-picks">
              {HERO_ORDER.map((hero) => (
                <label key={hero}><input type="checkbox" checked={heroes.includes(hero)} onChange={() => toggleHero(hero)} />{HERO_NAME[hero]}</label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Foes</legend>
            {foes.map((foe, index) => (
              <div key={`${foe.defId}-${index}`} className="chamber-row">
                <select value={foe.defId} aria-label={`Foe ${index + 1}`} onChange={(event) => {
                  const next = foeDraft(event.target.value);
                  setFoes((current) => current.map((entry, entryIndex) => entryIndex === index ? next : entry));
                }}>
                  <optgroup label="Enemies">
                    {CHAMBER_FOES.filter((entry) => !entry.boss).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                  </optgroup>
                  <optgroup label="Bosses">
                    {CHAMBER_FOES.filter((entry) => entry.boss).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                  </optgroup>
                </select>
                <label>HP <input type="number" min={1} max={80} value={foe.hp} onChange={(event) => setFoes((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, hp: Number(event.target.value) } : entry))} /></label>
                <button type="button" className="btn-ghost small" onClick={() => setFoes((current) => current.filter((_, entryIndex) => entryIndex !== index))}>Remove</button>
              </div>
            ))}
            <button type="button" className="btn-ghost small" disabled={foes.length >= 4} onClick={() => setFoes((current) => [...current, foeDraft("N01")])}>Add foe</button>
          </fieldset>
          <fieldset>
            <legend>Extra cards</legend>
            <p className="small">These are added after the opening deck. Hand has room for 2 more cards. The rest belong in the deck.</p>
            <div className="chamber-row">
              <select value={cardHero} aria-label="Card hero" onChange={(event) => setCardHero(event.target.value as HeroId)}>
                {(heroes.length ? heroes : HERO_ORDER).map((hero) => <option key={hero} value={hero}>{HERO_NAME[hero]}</option>)}
              </select>
              <input list="chamber-cards" value={cardId} aria-label="Card id" onChange={(event) => setCardId(event.target.value)} />
              <datalist id="chamber-cards">
                {CHAMBER_CARDS.map((card) => <option key={card.id} value={card.id}>{card.name}</option>)}
              </datalist>
              <select value={cardZone} aria-label="Card place" onChange={(event) => setCardZone(event.target.value as "hand" | "deck")}>
                <option value="hand">Hand</option>
                <option value="deck">Deck</option>
              </select>
              <button type="button" className="btn-ghost small" onClick={() => { if (cardId.trim()) setCards((current) => [...current, { heroId: cardHero, defId: cardId.trim(), zone: cardZone }]); }}>Add card</button>
            </div>
            <ul>{cards.map((card, index) => <li key={`${card.defId}-${index}`}>{HERO_NAME[card.heroId]} · {card.defId} · {card.zone} <button type="button" className="btn-ghost small" onClick={() => setCards((current) => current.filter((_, entryIndex) => entryIndex !== index))}>Remove</button></li>)}</ul>
          </fieldset>
          <fieldset>
            <legend>Equipment and treasure</legend>
            <div className="chamber-row">
              <select value={equipId} aria-label="Equipment" onChange={(event) => setEquipId(event.target.value)}>
                {CHAMBER_EQUIPMENT.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <button type="button" className="btn-ghost small" onClick={() => setEquipment((current) => [...current, { heroId: cardHero, defId: equipId }])}>Wear it</button>
              <select value={treasureId} aria-label="Treasure" onChange={(event) => setTreasureId(event.target.value)}>
                {CHAMBER_TREASURES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <button type="button" className="btn-ghost small" onClick={() => setTreasures((current) => [...current, { heroId: cardHero, defId: treasureId }])}>Claim it</button>
            </div>
            <ul>
              {equipment.map((item, index) => <li key={`eq-${item.defId}-${index}`}>{HERO_NAME[item.heroId]} wears {item.defId} <button type="button" className="btn-ghost small" onClick={() => setEquipment((current) => current.filter((_, entryIndex) => entryIndex !== index))}>Remove</button></li>)}
              {treasures.map((item, index) => <li key={`tr-${item.defId}-${index}`}>{HERO_NAME[item.heroId]} claims {item.defId} <button type="button" className="btn-ghost small" onClick={() => setTreasures((current) => current.filter((_, entryIndex) => entryIndex !== index))}>Remove</button></li>)}
            </ul>
          </fieldset>
          <fieldset>
            <legend>Starting resources</legend>
            <p className="small">Harmony and Fading are shared. The other numbers apply to every hero. Treasure is claimed after these numbers.</p>
            <div className="chamber-resources">
              {(Object.keys(CHAMBER_RESOURCE_BASE) as (keyof typeof CHAMBER_RESOURCE_BASE)[]).map((key) => (
                <label key={key}>{key}<input type="number" min={0} value={resources[key]} onChange={(event) => setResources((current) => ({ ...current, [key]: Number(event.target.value) }))} /></label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Saved setups</legend>
            <div className="chamber-row">
              <input value={saveName} aria-label="Setup name" placeholder="Name this setup" onChange={(event) => setSaveName(event.target.value)} />
              <button type="button" className="btn-ghost small" onClick={remember}>Save setup</button>
            </div>
            <ul>
              {saved.map((entry) => (
                <li key={entry.name}>{entry.name} <button type="button" className="btn-ghost small" onClick={() => applySaved(entry)}>Load</button> <button type="button" className="btn-ghost small" onClick={() => forget(entry.name)}>Delete</button></li>
              ))}
            </ul>
          </fieldset>
        </>
      ) : null}
      {issues.length > 0 ? (
        <ul className="error" role="alert">
          {issues.map((issue) => <li key={`${issue.field}-${issue.message}`}>{issue.message}</li>)}
        </ul>
      ) : null}
      <div className="overview-actions">
        <button type="button" className="btn-gold" disabled={pending} onClick={() => void start()}>{pending ? "Opening the chamber…" : "Start the chamber"}</button>
        <button type="button" className="btn-ghost" disabled={pending} onClick={onBack}>Back to adventure</button>
      </div>
    </div>
  );
}
