"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BLESSINGS, CURSES } from "@/digital/content/advanced-magic";
import { ADVENTURE_MODIFIERS, ADVENTURE_PRESETS, matchingPreset, readSharedSetup, type AdventureIssue } from "@/digital/content/adventures";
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
  const [importText, setImportText] = useState("");
  const [issues, setIssues] = useState<AdventureIssue[]>([]);
  const [pending, setPending] = useState(false);
  const visibleModifiers = ADVENTURE_MODIFIERS.filter((entry) => !entry.gated || advancedMagic);
  const matched = matchingPreset({ settings, enemyScale, advancedMagic, modifiers, blessingId, curseId });

  function toggleHero(hero: HeroId) {
    setHeroes((current) => current.includes(hero) ? current.filter((entry) => entry !== hero) : [...current, hero]);
  }

  function shownModifiers(nextAdvanced: boolean, nextModifiers: AdventureModifierId[]) {
    return nextAdvanced ? nextModifiers : nextModifiers.filter((id) => id !== "unstable-magic");
  }

  function choosePreset(id: string) {
    setIssues([]);
    const preset = ADVENTURE_PRESETS.find((entry) => entry.id === id);
    if (!preset) return;
    setSettings({ ...preset.settings });
    setEnemyScale(preset.enemyScale);
    setAdvancedMagic(preset.advancedMagic);
    setModifiers([...preset.modifiers]);
    setBlessingId("");
    setCurseId("");
  }

  function toggleModifier(id: AdventureModifierId) {
    const next = modifiers.includes(id) ? modifiers.filter((entry) => entry !== id) : [...modifiers, id];
    const usable = shownModifiers(advancedMagic, next);
    setModifiers(usable);
  }

  function body(): Record<string, unknown> {
    return {
      presetId: matched?.id ?? "custom",
      heroes,
      open,
      seed,
      settings,
      enemyScale,
      advancedMagic,
      modifiers: shownModifiers(advancedMagic, modifiers),
      blessingId: advancedMagic ? blessingId : "",
      curseId: advancedMagic ? curseId : "",
    };
  }

  function applySetup(adventure: Record<string, unknown>) {
    const named = ADVENTURE_PRESETS.find((entry) => entry.id === adventure.presetId);
    const locked = Boolean(named) && adventure.settings === undefined && adventure.modifiers === undefined && adventure.enemyScale === undefined;
    const nextSettings = locked && named ? { ...named.settings } : adventure.settings && typeof adventure.settings === "object" ? { ...settings, ...(adventure.settings as DigitalSettings) } : settings;
    const nextScale = adventure.enemyScale === 1 || adventure.enemyScale === 2 || adventure.enemyScale === 3 ? adventure.enemyScale : locked && named ? named.enemyScale : enemyScale;
    const nextAdvanced = adventure.advancedMagic === true || (locked && named ? named.advancedMagic : false);
    const nextBlessing = typeof adventure.blessingId === "string" ? adventure.blessingId : "";
    const nextCurse = typeof adventure.curseId === "string" ? adventure.curseId : "";
    const listed = Array.isArray(adventure.modifiers)
      ? adventure.modifiers.filter((id): id is AdventureModifierId => ADVENTURE_MODIFIERS.some((entry) => entry.id === id))
      : locked && named ? [...named.modifiers] : modifiers;
    const nextModifiers = shownModifiers(nextAdvanced, listed);
    if (Array.isArray(adventure.heroes)) setHeroes(adventure.heroes.filter((hero): hero is HeroId => HERO_ORDER.includes(hero as HeroId)));
    if (typeof adventure.open === "number") setOpen(adventure.open);
    if (typeof adventure.seed === "string") setSeed(adventure.seed);
    setSettings(nextSettings);
    setEnemyScale(nextScale);
    setAdvancedMagic(nextAdvanced);
    setBlessingId(nextAdvanced ? nextBlessing : "");
    setCurseId(nextAdvanced ? nextCurse : "");
    setModifiers(nextModifiers);
    setIssues([]);
  }

  function importSetup() {
    const shared = readSharedSetup(importText);
    if (!shared.setup) {
      setIssues([{ field: "import", message: shared.message ?? "That shared setup could not be read." }]);
      return;
    }
    applySetup(shared.setup);
    setImportText("");
    sfx("select");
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

  const ruleNames = shownModifiers(advancedMagic, modifiers).map((id) => ADVENTURE_MODIFIERS.find((entry) => entry.id === id)?.name ?? id);
  const share = matched
    ? `${matched.title}\n${matched.summary}\nThe Book of Memories records this preset.`
    : `Custom adventure\nDifficulty ${settings.difficulty}, Library ${settings.complexity}, ${castleRooms(settings.durationRooms)} rooms.\nEnemy scale ${enemyScale}. Advanced Magic ${advancedMagic ? "on" : "off"}.\n${ruleNames.length ? `Rules: ${ruleNames.join(", ")}.` : "No extra rules."}\nThis setup is not one of the validated presets. A finished run keeps a separate note.`;

  return (
    <div className="chamber-form">
      <p className="modal-kicker">Custom adventure</p>
      <h2>Choose a castle</h2>
      <p className="small">Difficulty, the Library, the length, the party, the seed, and the enemy scale are chosen here. A validated preset is written into the Book of Memories. Any other setup keeps a separate note when it ends.</p>
      <label>
        Adventure
        <select value={matched?.id ?? "custom"} onChange={(event) => choosePreset(event.target.value)}>
          {ADVENTURE_PRESETS.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
          <option value="custom">Custom</option>
        </select>
      </label>
      <p>{matched ? matched.summary : "Each rule can be turned on by itself. This setup is not one of the validated presets, so the Book of Memories keeps a separate note."}</p>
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
          <fieldset>
            <legend>Castle</legend>
            <label>Difficulty
              <select value={settings.difficulty} onChange={(event) => {
                const next = { ...settings, difficulty: Number(event.target.value) as DigitalSettings["difficulty"] };
                setSettings(next);
              }}>
                {DIFFICULTIES.map((entry) => <option key={entry.level} value={entry.level}>{entry.level} · {entry.name}</option>)}
              </select>
            </label>
            <label>Library
              <select value={settings.complexity} onChange={(event) => {
                const next = { ...settings, complexity: Number(event.target.value) as DigitalSettings["complexity"] };
                setSettings(next);
              }}>
                {COMPLEXITIES.map((entry) => <option key={entry.level} value={entry.level}>{entry.level} · {entry.name}</option>)}
              </select>
            </label>
            <label>Length
              <select value={settings.durationRooms} onChange={(event) => {
                const next = { ...settings, durationRooms: Number(event.target.value) as DigitalSettings["durationRooms"] };
                setSettings(next);
              }}>
                {DURATIONS.map((entry) => <option key={entry.rooms} value={entry.rooms}>{entry.name} · {castleRooms(entry.rooms)} rooms</option>)}
              </select>
            </label>
            <label>Enemy scale
              <select value={enemyScale} onChange={(event) => {
                setEnemyScale(Number(event.target.value) as 1 | 2 | 3);
              }}>
                <option value={1}>1 · normal</option>
                <option value={2}>2 · one quarter more life</option>
                <option value={3}>3 · half again as much life</option>
              </select>
            </label>
          </fieldset>
          <fieldset>
            <legend>Rules</legend>
            <label><input type="checkbox" checked={advancedMagic} onChange={(event) => {
              const nextAdvanced = event.target.checked;
              const nextModifiers = shownModifiers(nextAdvanced, modifiers);
              setAdvancedMagic(nextAdvanced);
              setModifiers(nextModifiers);
              if (!nextAdvanced) { setBlessingId(""); setCurseId(""); }
            }} />Advanced Magic</label>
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
      <fieldset>
        <legend>Saved setups</legend>
        <div className="chamber-row">
          <input value={saveName} aria-label="Setup name" placeholder="Name this setup" onChange={(event) => setSaveName(event.target.value)} />
          <button type="button" className="btn-ghost small" onClick={remember}>Save setup</button>
        </div>
        <ul>
          {saved.map((entry) => (
            <li key={entry.name}>{entry.name} <button type="button" className="btn-ghost small" onClick={() => applySetup(entry.adventure)}>Load</button> <button type="button" className="btn-ghost small" onClick={() => forget(entry.name)}>Delete</button></li>
          ))}
        </ul>
      </fieldset>
      <label>Share this setup
        <textarea readOnly rows={6} value={`${share}\n\n${JSON.stringify(body())}`} />
      </label>
      <label>Import a shared setup
        <textarea rows={4} value={importText} aria-label="Import a shared setup" placeholder="Paste a shared setup" onChange={(event) => setImportText(event.target.value)} />
      </label>
      <button type="button" className="btn-ghost" onClick={importSetup}>Load the shared setup</button>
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
