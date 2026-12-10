"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { HERO_NAME, HERO_ORDER } from "@/digital/content/cards";
import { GateNav } from "@/components/shell/gate-nav";
import { Portrait } from "@/components/portrait";
import { Icon, type IconName } from "@/components/ui/icons";
import { Panel, Plaque, SceneArt } from "@/components/ui/frame";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";
import type { DigitalView } from "@/digital/server/view";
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
  options: { value: T; label: string; numeral?: string; detail?: string; disabled?: boolean }[];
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
            <input type="radio" name={name} value={String(option.value)} checked={option.value === value} disabled={option.disabled} onChange={() => onChange(option.value)} />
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
  const [gate, setGate] = useState<{ id: string; view: DigitalView } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function toggle(hero: HeroId) {
    setHeroes((current) => {
      const next = current.includes(hero) ? current.filter((entry) => entry !== hero) : [...current, hero];
      return next.slice(0, 6);
    });
  }

  const maxOpen = Math.max(0, Math.min(5, 6 - heroes.length));
  const seats = Math.min(open, maxOpen);
  const gateId = gate?.id ?? null;

  useEffect(() => {
    if (!gateId) return;
    const pull = window.setInterval(() => {
      void (async () => {
        const response = await fetch(`/api/digital/sessions/${gateId}`, { cache: "no-store" });
        const body = await readJson<{ view?: DigitalView }>(response).catch(() => null);
        if (body?.view) setGate((current) => current && current.id === gateId ? { id: gateId, view: body.view as DigitalView } : current);
      })();
    }, 2000);
    return () => window.clearInterval(pull);
  }, [gateId]);

  async function begin(extra: { tutorial?: boolean; practice?: boolean } = {}) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/digital/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings, heroes, open: seats, ...extra }),
      });
      const body = await readJson<{ id?: string; view?: DigitalView; error?: { message?: string } }>(response);
      if (!response.ok || !body.id || !body.view) throw new Error(body.error?.message ?? "The adventure did not start.");
      if (seats > 0 && !extra.tutorial && !extra.practice) {
        setGate({ id: body.id, view: body.view });
        const drawn = await fetch(`/api/digital/sessions/${body.id}/qr`);
        const picture = await readJson<{ dataUrl?: string }>(drawn).catch(() => null);
        if (picture?.dataUrl) setQr(picture.dataUrl);
        setPending(false);
        return;
      }
      router.push(`/digital/${body.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The adventure did not start.");
      setPending(false);
    }
  }

  async function copyCode() {
    if (!gate) return;
    try {
      await navigator.clipboard.writeText(gate.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const difficulty = DIFFICULTIES.find((entry) => entry.level === settings.difficulty)!;
  const complexity = COMPLEXITIES.find((entry) => entry.level === settings.complexity)!;
  const duration = DURATIONS.find((entry) => entry.rooms === settings.durationRooms)!;
  const goal = RESTORE[settings.durationRooms] ?? 2;

  if (gate) {
    const waiting = gate.view.openSeats;
    const arrived = gate.view.players.filter((player) => !player.yours && !waiting.some((seat) => seat.id === player.id));
    return (
      <div className="gate-layout with-summary">
        <GateNav />
        <div className="gate-main">
          <div className="center">
            <Plaque sub="Share this code, then enter when you are ready">
              <h1>Friends can join</h1>
            </Plaque>
          </div>
          <Panel tone="parchment" vines as="div">
            <div className="row-between">
              <span className="field-label"><Icon name="key" size={16} /> Join code</span>
              <span className="code-box">
                <strong aria-label="Join code" style={{ letterSpacing: "0.04em", fontSize: "0.95rem", overflowWrap: "anywhere" }}>{gate.id}</strong>
                <button type="button" className="secondary btn-icon" onClick={() => void copyCode()} aria-label="Copy join code">
                  <Icon name={copied ? "check" : "copy"} size={18} />
                </button>
              </span>
            </div>
            {qr ? (
              <span className="qr-frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt={`QR code for join code ${gate.id}`} width={168} height={168} />
              </span>
            ) : <p className="small muted">The join code is loading.</p>}
            <p className="small">Friends open Join Adventure and enter this code, or scan the code. {waiting.length} {waiting.length === 1 ? "seat is" : "seats are"} still open.</p>
            <div className="char-grid" aria-label="Open seats">
              {gate.view.players.filter((player) => !player.yours).map((player) => (
                <article key={player.id} className="char-card">
                  <Portrait artKey={player.heroId} name={player.name} size="fill" />
                  <span className="char-plate">
                    <span className="char-name">{player.name}</span>
                    <span className="char-meta">{waiting.some((seat) => seat.id === player.id) ? "Open" : "Joined"}</span>
                  </span>
                </article>
              ))}
            </div>
            <button type="button" className="btn-primary btn-hero" onClick={() => router.push(`/digital/${gate.id}`)}>
              <Icon name="play" />
              Enter the castle
              <Icon name="arrow" />
            </button>
          </Panel>
        </div>
        <Panel tone="forest" title="At the gate" icon="door" as="aside">
          <SceneArt name="archive" alt="The castle archive" className="summary-scene" />
          <p className="small">You can enter before every seat is taken. Anyone with the code can still join from inside the castle.</p>
          <p className="small muted">{arrived.length} {arrived.length === 1 ? "friend has" : "friends have"} joined.</p>
        </Panel>
      </div>
    );
  }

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
            <ChoiceGroup
              legend="Open seats for friends"
              icon="party"
              name="open"
              value={seats}
              min={52}
              compact
              options={[0, 1, 2, 3, 4, 5].map((count) => ({ value: count, label: String(count), disabled: count > maxOpen }))}
              onChange={setOpen}
            />
            <p className="small muted">{seats === 0 ? "No one else is joining. The castle opens as soon as you begin." : `Friends get a code before you enter. ${maxOpen} ${maxOpen === 1 ? "seat fits" : "seats fit"} beside the heroes you chose.`}</p>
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
          <div><dt><Icon name="party" size={18} />Open seats</dt><dd>{seats}</dd></div>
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
