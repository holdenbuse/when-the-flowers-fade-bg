"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { GateNav } from "@/components/shell/gate-nav";
import { Portrait } from "@/components/portrait";
import { Icon, type IconName } from "@/components/ui/icons";
import { Panel, Plaque, SceneArt } from "@/components/ui/frame";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";
import { readJson } from "@/lib/client/read-json";
import { COMPLEXITIES, DIFFICULTIES, DURATIONS } from "@/lib/domain/presets";
import { roman } from "@/lib/ui/display";

const RESTORE: Record<number, number> = { 4: 2, 6: 3, 10: 6, 15: 10, 20: 15 };

function ChoiceGroup<T extends string | number>({
  legend,
  icon,
  name,
  value,
  options,
  onChange,
  min,
  compact,
}: {
  legend: string;
  icon: IconName;
  name: string;
  value: T;
  options: { value: T; label: string; numeral?: string; detail?: string }[];
  onChange: (value: T) => void;
  min?: number;
  compact?: boolean;
}) {
  return (
    <fieldset className="choice-group">
      <legend className="choice-legend"><Icon name={icon} />{legend}</legend>
      <div className="choice-grid" style={min ? ({ "--choice-min": `${min}px` } as React.CSSProperties) : undefined}>
        {options.map((option) => (
          <label key={String(option.value)} className={`choice${compact ? " choice-compact" : ""}`}>
            <input type="radio" name={name} value={String(option.value)} checked={option.value === value} onChange={() => onChange(option.value)} />
            <span className="choice-face">
              {option.numeral ? <span className="numeral">{option.numeral}</span> : null}
              <span className="choice-name">{option.label}</span>
              {option.detail ? <span className="choice-detail">{option.detail}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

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

  const difficulty = DIFFICULTIES.find((entry) => entry.level === settings.difficulty)!;
  const complexity = COMPLEXITIES.find((entry) => entry.level === settings.complexity)!;
  const duration = DURATIONS.find((entry) => entry.rooms === settings.durationRooms)!;
  const goal = RESTORE[settings.durationRooms] ?? 2;

  return (
    <div className="gate-layout with-summary">
      <GateNav />
      <div className="gate-main">
        <div className="center">
          <Plaque sub="Set up a new journey through the castle">
            <h1>Create Adventure</h1>
          </Plaque>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void begin(); }}>
          <Panel tone="parchment" vines as="div">
            <p className="lede small">Choose who you play on this device. Open seats stay free until a friend joins with the code. The castle plays the rules.</p>
            <fieldset className="choice-group">
              <legend className="choice-legend"><Icon name="party" />Your heroes</legend>
              <div className="char-grid" role="group" aria-label="Your heroes">
                {HERO_ORDER.map((hero) => (
                  <button key={hero} type="button" className="char-card" aria-pressed={heroes.includes(hero)} onClick={() => toggle(hero)}>
                    <Portrait artKey={hero} name={HERO_NAME[hero]} size="fill" />
                    <span className="char-plate">
                      <span className="char-name">{HERO_NAME[hero]}</span>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              <span className="field-label">Open seats for friends</span>
              <input type="number" min={0} max={5} value={open} onChange={(event) => setOpen(Math.max(0, Math.min(5, Number(event.target.value) || 0)))} />
            </label>
            <ChoiceGroup
              legend="Difficulty"
              icon="lily"
              name="difficulty"
              value={settings.difficulty}
              options={DIFFICULTIES.map((entry) => ({ value: entry.level, numeral: roman(entry.level), label: entry.name, detail: entry.behavior }))}
              onChange={(level) => setSettings({ ...settings, difficulty: level as DigitalSettings["difficulty"] })}
            />
            <ChoiceGroup
              legend="Complexity"
              icon="scroll"
              name="complexity"
              value={settings.complexity}
              options={COMPLEXITIES.map((entry) => ({ value: entry.level, numeral: roman(entry.level), label: entry.name, detail: `${entry.level} ${entry.level === 1 ? "collection" : "collections"}` }))}
              onChange={(level) => setSettings({ ...settings, complexity: level as DigitalSettings["complexity"] })}
            />
            <ChoiceGroup
              legend="Duration"
              icon="hourglass"
              name="duration"
              value={settings.durationRooms}
              options={DURATIONS.map((entry) => ({ value: entry.rooms, label: entry.name, detail: `${entry.rooms} rooms` }))}
              onChange={(rooms) => setSettings({ ...settings, durationRooms: rooms })}
            />
            {error ? <p className="error" role="alert">{error}</p> : null}
            <button type="submit" className="btn-primary btn-hero" disabled={pending || heroes.length < 1}>
              <Icon name="swords" />
              {pending ? "Opening the castle…" : "Begin digital game"}
              <Icon name="arrow" />
            </button>
            <div className="button-row">
              <button className="secondary" type="button" disabled={pending || heroes.length < 1} onClick={() => void begin({ tutorial: true })}>Tutorial</button>
              <button className="secondary" type="button" disabled={pending || heroes.length < 1} onClick={() => void begin({ practice: true })}>Practice</button>
              <Link className="secondary" href="/digital/codex">Card codex</Link>
              <Link className="secondary" href="/digital/join">Join with a code</Link>
            </div>
          </Panel>
        </form>
      </div>
      <Panel tone="forest" title="Adventure Summary" icon="castle" as="aside">
        <SceneArt name="castle-night" alt="The castle at night" className="summary-scene" />
        <dl className="summary-list">
          <div><dt><Icon name="party" size={18} />You play</dt><dd>{heroes.map((hero) => HERO_NAME[hero]).join(", ") || "Choose a hero"}</dd></div>
          <div><dt><Icon name="party" size={18} />Open seats</dt><dd>{open}</dd></div>
          <div><dt><Icon name="lily" size={18} />Difficulty</dt><dd>{roman(difficulty.level)} · {difficulty.name}</dd></div>
          <div><dt><Icon name="scroll" size={18} />Complexity</dt><dd>{complexity.name}</dd></div>
          <div><dt><Icon name="hourglass" size={18} />Duration</dt><dd>{duration.name} · {settings.durationRooms} rooms</dd></div>
        </dl>
        <p className="kicker center">What this sets</p>
        <dl className="summary-list">
          <div><dt><Icon name="castle" size={18} />Castle rooms</dt><dd>{settings.durationRooms}</dd></div>
          <div><dt><Icon name="lily" size={18} />Rooms to restore</dt><dd>{goal}</dd></div>
          <div><dt><Icon name="swords" size={18} />Enemy behavior</dt><dd>{difficulty.behavior}</dd></div>
        </dl>
        <p className="small muted">Everyone starts in the Grand Hall. The final chamber opens after {goal} other rooms are restored.</p>
      </Panel>
    </div>
  );
}
