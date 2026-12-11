"use client";

import { Glyph } from "@/components/game/emblems";
import { audio } from "@/lib/presentation/audio";
import { DEFAULT_SETTINGS, useGameSettings, writeSettings, type GameSettings } from "@/lib/presentation/settings";

const VOLUMES: { key: "master" | "music" | "sfx" | "ambience" | "voice"; label: string }[] = [
  { key: "master", label: "Master" },
  { key: "music", label: "Music" },
  { key: "sfx", label: "Sound effects" },
  { key: "ambience", label: "Ambience" },
  { key: "voice", label: "Voice" },
];

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="set-toggle">
      <span><b>{label}</b>{hint ? <small>{hint}</small> : null}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => { onChange(event.target.checked); audio().sfx("select"); }} />
      <span className="switch" aria-hidden />
    </label>
  );
}

function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  return (
    <fieldset className="set-choice">
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <button key={String(option.value)} type="button" className={option.value === value ? "on" : ""} aria-pressed={option.value === value} onClick={() => { onChange(option.value); audio().sfx("select"); }}>{option.label}</button>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsPanel() {
  const settings = useGameSettings();
  const set = (patch: Partial<GameSettings>) => writeSettings(patch);
  return (
    <div className="settings-panel">
      <section>
        <h3><Glyph name="speaker" size={18} />Sound</h3>
        {VOLUMES.map((volume) => (
          <label key={volume.key} className="set-slider">
            <span>{volume.label}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings[volume.key]}
              onChange={(event) => set({ [volume.key]: Number(event.target.value) })}
              onPointerUp={() => audio().sfx(volume.key === "music" ? "turn" : volume.key === "ambience" ? "page" : "confirm")}
            />
            <output>{Math.round(settings[volume.key] * 100)}</output>
          </label>
        ))}
        <Toggle label="Mute all" checked={settings.muted} onChange={(muted) => set({ muted })} />
        <p className="small muted">The score and effects are original and synthesized in your browser. Sound begins only after you click or press a key.</p>
      </section>
      <section>
        <h3><Glyph name="sparkle" size={18} />Motion &amp; presentation</h3>
        <Choice label="Animation speed" value={settings.animationSpeed} options={[{ value: 0.75, label: "Relaxed" }, { value: 1, label: "Normal" }, { value: 1.5, label: "Fast" }, { value: 2, label: "Fastest" }]} onChange={(animationSpeed) => set({ animationSpeed })} />
        <Toggle label="Reduced motion" hint="Replaces movement with gentle fades and shortens effects." checked={settings.reducedMotion} onChange={(reducedMotion) => set({ reducedMotion })} />
        <Toggle label="Ability cinematics" hint="Close-ups for major abilities. Always skippable." checked={settings.cinematics} onChange={(cinematics) => set({ cinematics })} />
        <Choice label="Character dialogue" value={settings.dialogue} options={[{ value: "normal", label: "Normal" }, { value: "rare", label: "Rare" }, { value: "off", label: "Off" }]} onChange={(dialogue) => set({ dialogue })} />
      </section>
      <section>
        <h3><Glyph name="eye" size={18} />Accessibility &amp; controls</h3>
        <Toggle label="Larger text" checked={settings.largeText} onChange={(largeText) => set({ largeText })} />
        <Toggle label="Drag cards to play" hint="Desktop only. Select-then-target always works too." checked={settings.dragToPlay} onChange={(dragToPlay) => set({ dragToPlay })} />
        <div className="keys-help">
          <h4>Keyboard</h4>
          <dl>
            <div><dt>1–9</dt><dd>Select a card</dd></div>
            <div><dt>← →</dt><dd>Move between cards</dd></div>
            <div><dt>Enter</dt><dd>Play / confirm</dd></div>
            <div><dt>Esc</dt><dd>Cancel / close</dd></div>
            <div><dt>Tab</dt><dd>Cycle targets</dd></div>
            <div><dt>E</dt><dd>End turn</dd></div>
            <div><dt>M</dt><dd>Castle map</dd></div>
            <div><dt>L</dt><dd>Adventure log</dd></div>
          </dl>
        </div>
        <button type="button" className="btn-ghost" onClick={() => set(DEFAULT_SETTINGS)}>Restore defaults</button>
      </section>
    </div>
  );
}
