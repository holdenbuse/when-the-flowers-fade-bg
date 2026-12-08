"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GateNav } from "@/components/shell/gate-nav";
import { Icon, type IconName } from "@/components/ui/icons";
import { Panel, Plaque, SceneArt } from "@/components/ui/frame";
import { collectionsFor, COMPLEXITIES, DIFFICULTIES, DURATIONS, proposedRestoreGoal } from "@/lib/domain/presets";
import type { AdventureSettings } from "@/lib/domain/public";
import { roman } from "@/lib/ui/display";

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
  options: { value: T; label: string; numeral?: string; detail?: string; icon?: IconName }[];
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
              {option.icon ? <Icon name={option.icon} size={20} /> : null}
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

export function CreateForm() {
  const router = useRouter();
  const [settings, setSettings] = useState<AdventureSettings>({
    adventureSource: "volume-1",
    difficulty: 1,
    complexity: 1,
    durationRooms: 4,
    playerCount: 3,
  });
  const [hostPlays, setHostPlays] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const creating = useRef(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (creating.current) return;
    creating.current = true;
    setPending(true);
    setError(null);
    try {
      await fetch("/api/auth/anonymous", { method: "POST" });
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings, hostPlays }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? "The adventure could not be created.");
        setPending(false);
        creating.current = false;
        return;
      }
      if (body.recoveryCode) sessionStorage.setItem(`wtff-recovery-${body.snapshot.sessionId}`, body.recoveryCode);
      router.push(`/session/${body.snapshot.sessionId}/lobby`);
    } catch {
      setError("The castle could not be reached. Check your connection and try again.");
      setPending(false);
      creating.current = false;
    }
  }

  const difficulty = DIFFICULTIES.find((entry) => entry.level === settings.difficulty)!;
  const complexity = COMPLEXITIES.find((entry) => entry.level === settings.complexity)!;
  const duration = DURATIONS.find((entry) => entry.rooms === settings.durationRooms)!;
  const [minutes] = duration.label.split(" / ");

  return (
    <div className="gate-layout with-summary">
      <GateNav />
      <div className="gate-main">
        <div className="center">
          <Plaque sub="Set up a new journey through the castle">
            <h1>Create Adventure</h1>
          </Plaque>
        </div>
        <form onSubmit={onSubmit}>
          <Panel tone="parchment" vines as="div">
            <p className="lede small">{hostPlays
              ? "You take one seat on this device, so a solo adventure can be played here. Other players join with the code. A shared display never takes a seat."
              : "This device is only the table and does not take a seat. Players join with the code."}</p>
            <ChoiceGroup
              legend="Your device"
              icon="party"
              name="host"
              value={hostPlays ? "play" : "table"}
              min={160}
              options={[
                { value: "play", label: "I am playing", detail: "Takes a seat" },
                { value: "table", label: "Table only", detail: "No seat here" },
              ]}
              onChange={(value) => setHostPlays(value === "play")}
            />
            <ChoiceGroup
              legend="Story"
              icon="book"
              name="story"
              value={settings.adventureSource}
              min={150}
              options={[
                { value: "volume-1", label: "Story Volume", detail: "Volume I", icon: "book" },
                { value: "random", label: "Random Adventure", detail: "A fresh castle", icon: "dice" },
              ]}
              onChange={(adventureSource) => setSettings({ ...settings, adventureSource })}
            />
            <ChoiceGroup
              legend="Player count"
              icon="party"
              name="players"
              value={settings.playerCount}
              min={52}
              compact
              options={[1, 2, 3, 4, 5, 6].map((count) => ({ value: count, label: String(count) }))}
              onChange={(playerCount) => setSettings({ ...settings, playerCount })}
            />
            <ChoiceGroup
              legend="Difficulty"
              icon="lily"
              name="difficulty"
              value={settings.difficulty}
              options={DIFFICULTIES.map((entry) => ({ value: entry.level, numeral: roman(entry.level), label: entry.name, detail: entry.behavior }))}
              onChange={(level) => setSettings({ ...settings, difficulty: level })}
            />
            <ChoiceGroup
              legend="Complexity"
              icon="scroll"
              name="complexity"
              value={settings.complexity}
              options={COMPLEXITIES.map((entry) => ({ value: entry.level, numeral: roman(entry.level), label: entry.name, detail: `${entry.level} ${entry.level === 1 ? "collection" : "collections"}` }))}
              onChange={(level) => setSettings({ ...settings, complexity: level })}
            />
            <ChoiceGroup
              legend="Duration"
              icon="hourglass"
              name="duration"
              value={settings.durationRooms}
              options={DURATIONS.map((entry) => ({ value: entry.rooms, label: entry.name, detail: entry.label }))}
              onChange={(rooms) => setSettings({ ...settings, durationRooms: rooms })}
            />
            {error ? <p className="error" role="alert">{error}</p> : null}
            <button type="submit" className="btn-primary btn-hero" disabled={pending}>
              <Icon name="swords" />
              {pending ? "Opening the castle…" : "Create Lobby"}
              <Icon name="arrow" />
            </button>
          </Panel>
        </form>
      </div>
      <Panel tone="forest" title="Adventure Summary" icon="castle" as="aside">
        <SceneArt name="castle-night" alt="Placeholder illustration of the castle at night" className="summary-scene" />
        <dl className="summary-list">
          <div><dt><Icon name="book" size={18} />Story</dt><dd>{settings.adventureSource === "random" ? "Random" : "Volume I"}</dd></div>
          <div><dt><Icon name="party" size={18} />Players</dt><dd>{settings.playerCount}</dd></div>
          <div><dt><Icon name="lily" size={18} />Difficulty</dt><dd>{roman(difficulty.level)} · {difficulty.name}</dd></div>
          <div><dt><Icon name="scroll" size={18} />Complexity</dt><dd>{complexity.name}</dd></div>
          <div><dt><Icon name="hourglass" size={18} />Duration</dt><dd>{duration.name} · {minutes}</dd></div>
        </dl>
        <p className="kicker center">What this sets</p>
        <dl className="summary-list">
          <div><dt><Icon name="castle" size={18} />Castle rooms</dt><dd>{settings.durationRooms}</dd></div>
          <div><dt><Icon name="lily" size={18} />Rooms to restore</dt><dd>{proposedRestoreGoal(settings)}</dd></div>
          <div><dt><Icon name="swords" size={18} />Enemy behavior</dt><dd>{difficulty.behavior}</dd></div>
          <div><dt><Icon name="book" size={18} />Collections</dt><dd>{collectionsFor(settings.complexity).length}</dd></div>
        </dl>
        <p className="small muted">
          Restore goal before the final chamber: {proposedRestoreGoal(settings)}. Collections in play: {collectionsFor(settings.complexity).join(", ")}. Later story volumes are not available yet.
        </p>
        <p className="small muted">All seven characters stay available at every complexity. Settings lock when the adventure begins.</p>
      </Panel>
    </div>
  );
}
