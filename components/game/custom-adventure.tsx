"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BLESSINGS, CURSES } from "@/digital/content/advanced-magic";
import { ADVENTURE_MODIFIERS, ADVENTURE_PRESETS, type AdventureIssue } from "@/digital/content/adventures";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import type { AdventureModifierId, AdventureSetup, DigitalSettings, HeroId } from "@/digital/engine/types";
import { castleRooms } from "@/digital/engine/economy";
import { readJson } from "@/lib/client/read-json";
import { COMPLEXITIES, DIFFICULTIES, DURATIONS } from "@/lib/domain/presets";
import { sfx } from "@/components/game/runtime";

const SAVED_KEY = "wtff-adventure-presets";

interface SavedPreset {
  name: string;
  adventure: Record<string, unknown>;
}

function loadSaved(): SavedPreset[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]") as SavedPreset[];
    return Array.isArray(parsed) ? parsed.filter((entry) => entry && typeof entry.name === "string" && entry.adventure) : [];
  } catch {
    return [];
  }
}

export function CustomAdventure({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [presetId, setPresetId] = useState("quiet-garden");
  const [heroes, setHeroes] = useState<HeroId[]>(["orin"]);
  const [open, setOpen] = useState(0);
  const [seed, setSeed] = useState("");
  const [settings, setSettings] = useState<DigitalSettings>({ difficulty: 1, complexity: 1, durationRooms: 4 });
  const [enemyScale, setEnemyScale] = useState<1 | 2 | 3>(1);
  const [advancedMagic, setAdvancedMagic] = useState(false);
  const [blessingId, setBlessingId] = useState("");
  const [curseId, setCurseId] = useState("");
  const [modifiers, setModifiers] = useState<AdventureModifierId[]>([]);
  const [saved, setSaved] = useState<SavedPreset[]>(() => loadSaved());
  const [saveName, setSaveName] = useState("");
  const [issues, setIssues] = useState<AdventureIssue[]>([]);
  const [pending, setPending] = useState(false);
  const custom = presetId === "custom";
  const preset = ADVENTURE_PRESETS.find((entry) => entry.id === presetId);
  const visibleModifiers = ADVENTURE_MODIFIERS.filter((entry) => !entry.gated || advancedMagic);

  function toggleHero(hero: HeroId) {
    setHeroes((current) => current.includes(hero) ? current.filter((entry) => entry !== hero) : [...current, hero]);
  }

  function toggleModifier(id: AdventureModifierId) {
    setModifiers((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]);
  }

  function body(): Record<string, unknown> {
    if (!custom && preset) return { presetId: preset.id, heroes, open, seed };
    return {
      presetId: "custom",
      heroes,
      open,
      seed,
      settings,
      enemyScale,
      advancedMagic,
      modifiers: advancedMagic ? modifiers : modifiers.filter((id) => id !== "unstable-magic"),
      blessingId: advancedMagic ? blessingId : "",
      curseId: advancedMagic ? curseId : "",
    };
  }

  function applySaved(entry: SavedPreset) {
    const adventure = entry.adventure;
    setPresetId(typeof adventure.presetId === "string" ? adventure.presetId : "custom");
    if (Array.isArray(adventure.heroes)) setHeroes(adventure.heroes.filter((hero): hero is HeroId => HERO_ORDER.includes(hero as HeroId)));
    if (typeof adventure.open === "number") setOpen(adventure.open);
    if (typeof adventure.seed === "string") setSeed(adventure.seed);
    if (adventure.settings && typeof adventure.settings === "object") setSettings({ ...settings, ...(adventure.settings as DigitalSettings) });
    if (adventure.enemyScale === 1 || adventure.enemyScale === 2 || adventure.enemyScale === 3) setEnemyScale(adventure.enemyScale);
    setAdvancedMagic(adventure.advancedMagic === true);
    setBlessingId(typeof adventure.blessingId === "string" ? adventure.blessingId : "");
    setCurseId(typeof adventure.curseId === "string" ? adventure.curseId : "");
    if (Array.isArray(adventure.modifiers)) setModifiers(adventure.modifiers.filter((id): id is AdventureModifierId => ADVENTURE_MODIFIERS.some((entry) => entry.id === id)));
    setIssues([]);
  }

  function remember() {
    const name = saveName.trim();
    if (!name) {
      setIssues([{ field: "save", message: "Name this setup before saving it. The castle checks it again when you start." }]);
      return;
    }
    const next = [...saved.filter((entry) => entry.name !== name), { name, adventure: body() }];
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
      const response = await fetch("/api/digital/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adventure: body() }),
      });
      const payload = await readJson<{ id?: string; view?: { adventure?: AdventureSetup | null }; error?: { message?: string; issues?: AdventureIssue[] } }>(response);
      if (!response.ok || !payload.id) {
        setIssues(payload.error?.issues?.length ? payload.error.issues : [{ field: "adventure", message: payload.error?.message ?? "The adventure did not open." }]);
        setPending(false);
        return;
      }
      router.push(`/digital/${payload.id}`);
    } catch (caught) {
      setIssues([{ field: "adventure", message: caught instanceof Error ? caught.message : "The adventure did not open." }]);
      setPending(false);
    }
  }

  const share = custom
    ? `Custom adventure\nDifficulty ${settings.difficulty}, Library ${settings.complexity}, ${castleRooms(settings.durationRooms)} rooms.\nEnemy scale ${enemyScale}. Advanced Magic ${advancedMagic ? "on" : "off"}.\n${modifiers.length ? `Rules: ${modifiers.join(", ")}.` : "No extra rules."}\nA changed setup is checked again at the start. Only a validated preset is written into the Book of Memories.`
    : preset ? `${preset.title}\n${preset.summary}\nThe Book of Memories records this preset.` : "";

  return (
    <div className="chamber-form">
      <p className="modal-kicker">Custom adventure</p>
      <h2>Choose a castle</h2>
      <p className="small">Difficulty, the Library, the length, the party, the seed, and the enemy scale are chosen here. A validated preset is written into the Book of Memories. Any other setup keeps a separate note when it ends.</p>
      <label>
        Adventure
        <select value={presetId} onChange={(event) => { setPresetId(event.target.value); setIssues([]); }}>
          {ADVENTURE_PRESETS.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
          <option value="custom">Custom</option>
        </select>
      </label>
      {preset && !custom ? <p>{preset.summary}</p> : null}
      <fieldset>
        <legend>Party</legend>
        <div className="chamber-picks">
          {HERO_ORDER.map((hero) => (
            <label key={hero}><input type="checkbox" checked={heroes.includes(hero)} onChange={() => toggleHero(hero)} />{HERO_NAME[hero]}</label>
          ))}
        </div>
        <label>Open seats
          <input type="number" min={0} max={5} value={open} onChange={(event) => setOpen(Number(event.target.value))} />
        </label>
      </fieldset>
      <label>Seed <input value={seed} aria-label="Seed" placeholder="Blank picks one at the start" onChange={(event) => setSeed(event.target.value)} /></label>
      {custom ? (
        <>
          <fieldset>
            <legend>Castle</legend>
            <label>Difficulty
              <select value={settings.difficulty} onChange={(event) => setSettings({ ...settings, difficulty: Number(event.target.value) as DigitalSettings["difficulty"] })}>
                {DIFFICULTIES.map((entry) => <option key={entry.level} value={entry.level}>{entry.level} · {entry.name}</option>)}
              </select>
            </label>
            <label>Library
              <select value={settings.complexity} onChange={(event) => setSettings({ ...settings, complexity: Number(event.target.value) as DigitalSettings["complexity"] })}>
                {COMPLEXITIES.map((entry) => <option key={entry.level} value={entry.level}>{entry.level} · {entry.name}</option>)}
              </select>
            </label>
            <label>Length
              <select value={settings.durationRooms} onChange={(event) => setSettings({ ...settings, durationRooms: Number(event.target.value) as DigitalSettings["durationRooms"] })}>
                {DURATIONS.map((entry) => <option key={entry.rooms} value={entry.rooms}>{entry.name} · {castleRooms(entry.rooms)} rooms</option>)}
              </select>
            </label>
            <label>Enemy scale
              <select value={enemyScale} onChange={(event) => setEnemyScale(Number(event.target.value) as 1 | 2 | 3)}>
                <option value={1}>1 · normal</option>
                <option value={2}>2 · one quarter more life</option>
                <option value={3}>3 · half again as much life</option>
              </select>
            </label>
          </fieldset>
          <fieldset>
            <legend>Rules</legend>
            <label><input type="checkbox" checked={advancedMagic} onChange={(event) => { setAdvancedMagic(event.target.checked); if (!event.target.checked) { setModifiers((current) => current.filter((id) => id !== "unstable-magic")); setBlessingId(""); setCurseId(""); } }} />Advanced Magic</label>
            <p className="small">{advancedMagic ? "Advanced Magic is on. You may add Unstable Magic, one blessing, and one curse. Signatures and fusions are earned in the adventure. They are not chosen here." : "Advanced Magic is off. Unstable Magic, blessings, curses, signatures, and fusions stay hidden."}</p>
            {advancedMagic ? (
              <>
                <label>Blessing
                  <select value={blessingId} onChange={(event) => setBlessingId(event.target.value)}>
                    <option value="">None</option>
                    {BLESSINGS.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                  </select>
                </label>
                <label>Curse
                  <select value={curseId} onChange={(event) => setCurseId(event.target.value)}>
                    <option value="">None</option>
                    {CURSES.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                  </select>
                </label>
                <p className="small">{BLESSINGS.find((entry) => entry.id === blessingId)?.text ?? "No blessing."} {CURSES.find((entry) => entry.id === curseId)?.text ?? "No curse."}</p>
              </>
            ) : null}
            {visibleModifiers.map((entry) => (
              <label key={entry.id}><input type="checkbox" checked={modifiers.includes(entry.id)} onChange={() => toggleModifier(entry.id)} />{entry.name}<span className="small"> {entry.text}</span></label>
            ))}
          </fieldset>
        </>
      ) : null}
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
      <label>Share this setup
        <textarea readOnly rows={6} value={`${share}\n\n${JSON.stringify(body())}`} />
      </label>
      {issues.length > 0 ? (
        <ul className="error" role="alert">
          {issues.map((issue) => <li key={`${issue.field}-${issue.message}`}>{issue.message}</li>)}
        </ul>
      ) : null}
      <div className="overview-actions">
        <button type="button" className="btn-gold" disabled={pending} onClick={() => void start()}>{pending ? "Opening the castle…" : "Start this adventure"}</button>
        <button type="button" className="btn-ghost" disabled={pending} onClick={onBack}>Back</button>
      </div>
    </div>
  );
}
