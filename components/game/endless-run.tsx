"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ENDLESS_RULE, type EndlessIssue } from "@/digital/content/endless";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";
import { readJson } from "@/lib/client/read-json";
import { COMPLEXITIES, DIFFICULTIES } from "@/lib/domain/presets";
import { sfx } from "@/components/game/runtime";

const BEST_KEY = "wtff-endless-best";

function loadBest(): number {
  try {
    const value = Number(localStorage.getItem(BEST_KEY) ?? "0");
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

export function EndlessRun({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [heroes, setHeroes] = useState<HeroId[]>(["orin"]);
  const [open, setOpen] = useState(0);
  const [seed, setSeed] = useState("");
  const [settings, setSettings] = useState<DigitalSettings>({ difficulty: 1, complexity: 1, durationRooms: 4 });
  const [best] = useState(loadBest);
  const [issues, setIssues] = useState<EndlessIssue[]>([]);
  const [pending, setPending] = useState(false);

  async function start() {
    setPending(true);
    setIssues([]);
    sfx("confirm");
    try {
      const response = await fetch("/api/digital/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endless: { heroes, open, seed, settings: { difficulty: settings.difficulty, complexity: settings.complexity } } }),
      });
      const payload = await readJson<{ id?: string; error?: { message?: string; issues?: EndlessIssue[] } }>(response);
      if (!response.ok || !payload.id) {
        setIssues(payload.error?.issues?.length ? payload.error.issues : [{ field: "endless", message: payload.error?.message ?? "The run did not open." }]);
        setPending(false);
        return;
      }
      router.push(`/digital/${payload.id}`);
    } catch (caught) {
      setIssues([{ field: "endless", message: caught instanceof Error ? caught.message : "The run did not open." }]);
      setPending(false);
    }
  }

  return (
    <div className="chamber-form">
      <p className="modal-kicker">Endless</p>
      <h2>Climb the floors</h2>
      <p className="small">{ENDLESS_RULE}</p>
      <p className="small">{best > 0 ? `Personal best in this browser: floor ${best}. A higher floor is also kept in the Book of Memories.` : "A higher floor is kept in the Book of Memories."}</p>
      <fieldset>
        <legend>Party</legend>
        <div className="chamber-picks">
          {HERO_ORDER.map((hero) => (
            <label key={hero}><input type="checkbox" checked={heroes.includes(hero)} onChange={() => setHeroes((current) => current.includes(hero) ? current.filter((entry) => entry !== hero) : [...current, hero])} />{HERO_NAME[hero]}</label>
          ))}
        </div>
        <label>Open seats <input type="number" min={0} max={5} value={open} onChange={(event) => setOpen(Number(event.target.value))} /></label>
      </fieldset>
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
      <label>Seed <input value={seed} aria-label="Seed" placeholder="Blank picks one at the start" onChange={(event) => setSeed(event.target.value)} /></label>
      {issues.length > 0 ? <ul className="error" role="alert">{issues.map((issue) => <li key={`${issue.field}-${issue.message}`}>{issue.message}</li>)}</ul> : null}
      <div className="overview-actions">
        <button type="button" className="btn-gold" disabled={pending} onClick={() => void start()}>{pending ? "Opening the floors…" : "Start the climb"}</button>
        <button type="button" className="btn-ghost" disabled={pending} onClick={onBack}>Back</button>
      </div>
    </div>
  );
}
