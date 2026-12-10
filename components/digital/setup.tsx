"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { Panel } from "@/components/ui/frame";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";
import { readJson } from "@/lib/client/read-json";

const DURATIONS = [4, 6, 10, 15, 20] as const;

export function DigitalSetup() {
  const router = useRouter();
  const [settings, setSettings] = useState<DigitalSettings>({ difficulty: 1, complexity: 1, durationRooms: 4 });
  const [heroes, setHeroes] = useState<HeroId[]>(["orin"]);
  const [open, setOpen] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function toggle(hero: HeroId) {
    setHeroes((current) => {
      const next = current.includes(hero) ? current.filter((entry) => entry !== hero) : [...current, hero];
      return next.slice(0, 6);
    });
  }

  async function begin(extra: { tutorial?: boolean; practice?: boolean } = {}) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/digital/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings, heroes, open, ...extra }),
      });
      const body = await readJson<{ id?: string; error?: { message?: string } }>(response);
      if (!response.ok || !body.id) throw new Error(body.error?.message ?? "The adventure did not start.");
      router.push(`/digital/${body.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The adventure did not start.");
      setPending(false);
    }
  }

  return (
    <main className="gate-layout stack">
      <Panel title="Create Adventure" kicker="Automated rules">
        <p>The castle plays the rules. You choose the actions. Cards marked as candidates are playable stand-ins until the source catalog is in the repo.</p>
        <p><Link href="/digital/codex">Card codex</Link> · <Link href="/digital/join">Join with a code</Link> · <Link href="/">Home</Link></p>
      </Panel>
      <form className="stack" onSubmit={(event) => { event.preventDefault(); void begin(); }}>
        <fieldset className="choice-group">
          <legend className="choice-legend">Difficulty</legend>
          <div className="choice-grid">
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className="choice choice-compact">
                <input type="radio" name="difficulty" value={value} checked={settings.difficulty === value} onChange={() => setSettings({ ...settings, difficulty: value as DigitalSettings["difficulty"] })} />
                <span className="choice-face"><span className="choice-name">{value}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="choice-group">
          <legend className="choice-legend">Complexity</legend>
          <div className="choice-grid">
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className="choice choice-compact">
                <input type="radio" name="complexity" value={value} checked={settings.complexity === value} onChange={() => setSettings({ ...settings, complexity: value as DigitalSettings["complexity"] })} />
                <span className="choice-face"><span className="choice-name">{value}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="choice-group">
          <legend className="choice-legend">Duration</legend>
          <div className="choice-grid">
            {DURATIONS.map((value) => (
              <label key={value} className="choice choice-compact">
                <input type="radio" name="duration" value={value} checked={settings.durationRooms === value} onChange={() => setSettings({ ...settings, durationRooms: value })} />
                <span className="choice-face"><span className="choice-name">{value} rooms</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="choice-group">
          <legend className="choice-legend">Your heroes</legend>
          <div className="choice-grid">
            {HERO_ORDER.map((hero) => (
              <label key={hero} className="choice choice-compact">
                <input type="checkbox" name="hero" value={hero} checked={heroes.includes(hero)} onChange={() => toggle(hero)} />
                <span className="choice-face"><span className="choice-name">{HERO_NAME[hero]}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          Open seats for friends
          <input type="number" min={0} max={5} value={open} onChange={(event) => setOpen(Math.max(0, Math.min(5, Number(event.target.value) || 0)))} />
        </label>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <div className="stack-sm">
          <button className="btn" type="submit" disabled={pending || heroes.length < 1}>Begin digital game</button>
          <button className="btn secondary" type="button" disabled={pending} onClick={() => void begin({ tutorial: true })}>Tutorial</button>
          <button className="btn secondary" type="button" disabled={pending} onClick={() => void begin({ practice: true })}>Practice</button>
        </div>
      </form>
    </main>
  );
}
