"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CollectionEmblem, Glyph } from "@/components/game/emblems";
import { sfx } from "@/components/game/runtime";
import { Plate, ScreenShell } from "@/components/game/screen-shell";
import { HERO_ORDER } from "@/digital/content/cards";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";
import type { DigitalView } from "@/digital/server/view";
import { readJson } from "@/lib/client/read-json";
import { DIFFICULTIES, DURATIONS } from "@/lib/domain/presets";
import { COLLECTIONS, LIBRARY_COLLECTIONS } from "@/lib/presentation/cards";
import { RESTORE_GOALS } from "@/digital/engine/economy";
import { HEROES, portraitFor, spriteFor } from "@/lib/presentation/heroes";

/** Mirrors the engine's restore goals by castle size so the overview can say what to expect. */
const RESTORE_GOAL = RESTORE_GOALS;

const STEPS = [
  { id: "party", label: "Party", glyph: "users" },
  { id: "difficulty", label: "Difficulty", glyph: "lily" },
  { id: "collections", label: "Collections", glyph: "book" },
  { id: "length", label: "Length", glyph: "map" },
  { id: "overview", label: "Overview", glyph: "scroll" },
] as const;
type Step = (typeof STEPS)[number]["id"];

const DIFFICULTY_LOOK: Record<number, { stage: string; mood: string }> = {
  1: { stage: "A closed bud", mood: "Enemies take simple, separate actions. A gentle first visit." },
  2: { stage: "A flower opening", mood: "Enemies begin to help one another." },
  3: { stage: "Thorns along the stem", mood: "Enemies remember what happened and act on conditions." },
  4: { stage: "Petals curling at the edge", mood: "Enemies chain their actions and charge larger plans." },
  5: { stage: "The last petal", mood: "Enemies use rare, advanced plans. For seasoned parties." },
};

const COLLECTION_ADDS: Record<number, string> = {
  1: "Natural, accessible cards. The rules you meet first.",
  2: "Adds knowledge and spellcraft cards to the Library.",
  3: "Adds equipment and inventions. Cleared rooms can be restored or spent.",
  4: "Adds forbidden magic and Corruption, and lets you Cleanse in the Library.",
  5: "Adds legendary cards. Every system is in play.",
};

function next<T>(list: readonly T[], value: T, delta: number): T {
  const index = list.indexOf(value);
  return list[Math.max(0, Math.min(list.length - 1, index + delta))]!;
}

export function SetupScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("party");
  const [settings, setSettings] = useState<DigitalSettings>({ difficulty: 1, complexity: 1, durationRooms: 4 });
  const [heroes, setHeroes] = useState<HeroId[]>(["orin"]);
  const [focus, setFocus] = useState<HeroId>("orin");
  const [open, setOpen] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [gate, setGate] = useState<{ id: string; view: DigitalView } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const maxOpen = Math.max(0, Math.min(5, 6 - heroes.length));
  const seats = Math.min(open, maxOpen);
  const friendHeroes = HERO_ORDER.filter((hero) => !heroes.includes(hero)).slice(0, seats);
  const gateId = gate?.id ?? null;

  useEffect(() => {
    if (!gateId) return;
    const pull = window.setInterval(() => {
      void (async () => {
        const response = await fetch(`/api/digital/sessions/${gateId}`, { cache: "no-store" });
        const body = await readJson<{ view?: DigitalView }>(response).catch(() => null);
        if (body?.view) setGate((current) => (current && current.id === gateId ? { id: gateId, view: body.view as DigitalView } : current));
      })();
    }, 2000);
    return () => window.clearInterval(pull);
  }, [gateId]);

  function toggle(hero: HeroId) {
    setFocus(hero);
    setHeroes((current) => {
      if (current.includes(hero)) {
        sfx("cancel");
        return current.filter((entry) => entry !== hero);
      }
      if (current.length >= 6) return current;
      sfx("select");
      return [...current, hero];
    });
  }

  async function begin(extra: { tutorial?: boolean; practice?: boolean } = {}) {
    if (pending || heroes.length === 0) return;
    setPending(true);
    setError(null);
    sfx("confirm");
    try {
      const response = await fetch("/api/digital/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings, heroes, open: extra.tutorial || extra.practice ? 0 : seats, ...extra }),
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

  if (gate) {
    const waiting = gate.view.openSeats;
    return (
      <ScreenShell backdrop="/art/environments/grand-hall.webp" title="Friends Can Join" kicker="At the castle gate" back={null} theme="story">
        <Plate className="gate-plate">
          <div className="gate-code">
            <span className="field-label"><Glyph name="lock" size={14} /> Join code</span>
            <strong aria-label="Join code">{gate.id}</strong>
            <button type="button" className="btn-ghost small" onClick={() => void copyCode()}><Glyph name={copied ? "check" : "scroll"} size={14} />{copied ? "Copied" : "Copy code"}</button>
          </div>
          {qr ? (
            <span className="qr-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`QR code for join code ${gate.id}`} width={168} height={168} />
            </span>
          ) : <p className="small muted">The QR code is loading.</p>}
          <p className="small">Friends open <b>Join Friends</b> and enter this code, or scan it. {waiting.length} {waiting.length === 1 ? "seat is" : "seats are"} still open. You can enter before every seat is taken.</p>
          <div className="gate-seats" aria-label="Seats">
            {gate.view.players.map((player) => {
              const isOpen = waiting.some((seat) => seat.id === player.id);
              return (
                <span key={player.id} className={`gate-seat${isOpen ? " is-open" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={portraitFor(player.heroId)} alt="" />
                  <b>{player.name}</b>
                  <small>{player.yours ? "You" : isOpen ? "Waiting…" : "Joined"}</small>
                </span>
              );
            })}
          </div>
          <button type="button" className="btn-gold" onClick={() => { sfx("confirm"); router.push(`/digital/${gate.id}`); }}>
            <Glyph name="door" size={18} />Enter the castle
          </button>
        </Plate>
      </ScreenShell>
    );
  }

  const stepIndex = STEPS.findIndex((entry) => entry.id === step);
  const focusHero = HEROES[focus];
  const difficulty = DIFFICULTIES.find((entry) => entry.level === settings.difficulty)!;
  const duration = DURATIONS.find((entry) => entry.rooms === settings.durationRooms)!;
  const goal = RESTORE_GOAL[settings.durationRooms] ?? 2;

  return (
    <ScreenShell backdrop="/art/environments/grand-hall.webp" title="Begin Adventure" kicker={`Step ${stepIndex + 1} of ${STEPS.length}`} theme="story">
      <div className="setup">
        <nav className="setup-steps" aria-label="Setup steps">
          {STEPS.map((entry, index) => (
            <button key={entry.id} type="button" className={`setup-step${entry.id === step ? " is-on" : ""}${index < stepIndex ? " is-done" : ""}`} aria-current={entry.id === step ? "step" : undefined} disabled={entry.id !== "party" && heroes.length === 0} onClick={() => { sfx("page"); setStep(entry.id); }}>
              <span className="step-seal"><Glyph name={index < stepIndex ? "check" : entry.glyph} size={16} /></span>
              <span>{entry.label}</span>
            </button>
          ))}
        </nav>

        <div className="setup-stage" key={step}>
          {step === "party" ? (
            <div className="setup-party">
              <div className="hero-roster" role="group" aria-label="Choose the heroes you will play">
                {HERO_ORDER.map((hero) => {
                  const identity = HEROES[hero];
                  const chosen = heroes.includes(hero);
                  const friend = friendHeroes.includes(hero);
                  return (
                    <button key={hero} type="button" className={`hero-pick${chosen ? " is-chosen" : ""}${friend ? " is-friend" : ""}${focus === hero ? " is-focus" : ""}`} style={{ "--hero-a": identity.colors[0], "--hero-glow": identity.colors[2] } as React.CSSProperties} aria-pressed={chosen} onClick={() => toggle(hero)} onMouseEnter={() => setFocus(hero)} onFocus={() => setFocus(hero)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={portraitFor(hero)} alt="" />
                      <span className="pick-name">{identity.name}</span>
                      <span className="pick-tag">{chosen ? "You" : friend ? "Friend seat" : identity.title}</span>
                      {chosen ? <span className="pick-check"><Glyph name="check" size={14} /></span> : null}
                    </button>
                  );
                })}
              </div>
              <Plate className="hero-spotlight" style={{ "--hero-a": focusHero.colors[0], "--hero-glow": focusHero.colors[2] } as React.CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="spot-sprite" src={spriteFor(focus)} alt="" key={focus} />
                <div className="spot-text">
                  <span className="modal-kicker">{focusHero.title}</span>
                  <h2>{focusHero.name}</h2>
                  <p className="spot-epithet">“{focusHero.epithet}”</p>
                  <p>{focusHero.identity}</p>
                  <p className="spot-passive"><b>{focusHero.passive.name}.</b> {focusHero.passive.text}</p>
                  <ul className="spot-strengths">{focusHero.strengths.map((strength) => <li key={strength}><Glyph name="sparkle" size={12} />{strength}</li>)}</ul>
                  <p className="spot-handling" aria-label={`Handling ${focusHero.handling} of 3`}>Handling {Array.from({ length: 3 }, (_, i) => <i key={i} className={i < focusHero.handling ? "on" : ""} />)}</p>
                </div>
              </Plate>
              <div className="setup-seats">
                <span className="field-label"><Glyph name="users" size={14} /> Seats for friends on other devices</span>
                <div className="seg" role="radiogroup" aria-label="Open seats for friends">
                  {[0, 1, 2, 3, 4, 5].map((count) => (
                    <button key={count} type="button" role="radio" aria-checked={seats === count} className={seats === count ? "is-on" : ""} disabled={count > maxOpen} onClick={() => { sfx("select"); setOpen(count); }}>{count}</button>
                  ))}
                </div>
                <p className="small muted">{heroes.length === 0 ? "Choose at least one hero to play on this device." : seats === 0 ? `You play ${heroes.length === 1 ? "one hero" : `${heroes.length} heroes`} on this device.` : `Friends will play ${friendHeroes.map((hero) => HEROES[hero].name).join(", ")}. They join with a code.`}</p>
              </div>
            </div>
          ) : null}

          {step === "difficulty" ? (
            <div className="choice-row" role="radiogroup" aria-label="Difficulty">
              {DIFFICULTIES.map((entry) => (
                <button key={entry.level} type="button" role="radio" aria-checked={settings.difficulty === entry.level} className={`choice-tile diff-${entry.level}${settings.difficulty === entry.level ? " is-on" : ""}`} onClick={() => { sfx("select"); setSettings({ ...settings, difficulty: entry.level as DigitalSettings["difficulty"] }); }}>
                  <span className={`bloom-icon bloom-${entry.level}`} aria-hidden><i /><i /><i /><i /><i /></span>
                  <b>{entry.name}</b>
                  <small className="tile-stage">{DIFFICULTY_LOOK[entry.level]!.stage}</small>
                  <span className="tile-text">{DIFFICULTY_LOOK[entry.level]!.mood}</span>
                  <small className="tile-foot">Enemy behavior: {entry.behavior}</small>
                </button>
              ))}
            </div>
          ) : null}

          {step === "collections" ? (
            <div className="choice-row" role="radiogroup" aria-label="Collections in play">
              {LIBRARY_COLLECTIONS.map((key, index) => {
                const collection = COLLECTIONS[key];
                const level = index + 1;
                const included = level <= settings.complexity;
                return (
                  <button key={key} type="button" role="radio" aria-checked={settings.complexity === level} className={`collection-tile cc-${key}${included ? " is-in" : ""}${settings.complexity === level ? " is-on" : ""}`} style={{ "--cc-frame": collection.colors.frame, "--cc-edge": collection.colors.edge, "--cc-glow": collection.colors.glow, "--cc-ink": collection.colors.ink, "--cc-bg": `url(${collection.background})` } as React.CSSProperties} onClick={() => { sfx("page"); setSettings({ ...settings, complexity: level as DigitalSettings["complexity"] }); }}>
                    <span className="coll-emblem"><CollectionEmblem emblem={collection.emblem} size={34} /></span>
                    <b>{collection.name}</b>
                    <small className="tile-stage">{collection.theme}</small>
                    <span className="tile-text">{COLLECTION_ADDS[level]}</span>
                    <small className="tile-foot">{included ? (settings.complexity === level ? `${level} collection${level === 1 ? "" : "s"} in play` : "Included") : "Not in play"}</small>
                  </button>
                );
              })}
            </div>
          ) : null}

          {step === "length" ? (
            <div className="choice-row" role="radiogroup" aria-label="Adventure length">
              {DURATIONS.map((entry) => (
                <button key={entry.rooms} type="button" role="radio" aria-checked={settings.durationRooms === entry.rooms} className={`choice-tile length-tile${settings.durationRooms === entry.rooms ? " is-on" : ""}`} onClick={() => { sfx("select"); setSettings({ ...settings, durationRooms: entry.rooms }); }}>
                  <span className="room-dots" aria-hidden>{Array.from({ length: Math.min(entry.rooms, 20) }, (_, i) => <i key={i} />)}</span>
                  <b>{entry.name}</b>
                  <small className="tile-stage">{entry.rooms} castle rooms</small>
                  <span className="tile-text">Restore {RESTORE_GOAL[entry.rooms]} rooms to open the final chamber.</span>
                </button>
              ))}
            </div>
          ) : null}

          {step === "overview" ? (
            <div className="setup-overview">
              <Plate className="overview-plate">
                <span className="modal-kicker">Your adventure</span>
                <h2>{difficulty.name} · {duration.name}</h2>
                <div className="overview-party">
                  {heroes.map((hero) => (
                    <span key={hero} className="ov-hero">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={portraitFor(hero)} alt="" /><b>{HEROES[hero].name}</b><small>You</small>
                    </span>
                  ))}
                  {friendHeroes.map((hero) => (
                    <span key={hero} className="ov-hero is-friend">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={portraitFor(hero)} alt="" /><b>{HEROES[hero].name}</b><small>Friend seat</small>
                    </span>
                  ))}
                </div>
                <dl className="overview-list">
                  <div><dt><Glyph name="lily" size={16} />Difficulty</dt><dd>{difficulty.name} — {DIFFICULTY_LOOK[settings.difficulty]!.mood}</dd></div>
                  <div><dt><Glyph name="book" size={16} />Collections</dt><dd className="ov-colls">{LIBRARY_COLLECTIONS.slice(0, settings.complexity).map((key) => <span key={key}><CollectionEmblem emblem={COLLECTIONS[key].emblem} size={14} />{COLLECTIONS[key].name}</span>)}</dd></div>
                  <div><dt><Glyph name="map" size={16} />Castle</dt><dd>{settings.durationRooms} rooms. Restore {goal} to open the final chamber. You also need to find the Library and clear an encounter.</dd></div>
                  <div><dt><Glyph name="fading" size={16} />The Fading</dt><dd>Starts at 0. If it reaches 10, the flowers fade and the adventure ends.</dd></div>
                </dl>
                {error ? <p className="error" role="alert">{error}</p> : null}
                <div className="overview-actions">
                  <button type="button" className="btn-gold big" disabled={pending || heroes.length === 0} onClick={() => void begin()}>
                    <Glyph name="door" size={20} />{pending ? "Opening the castle…" : seats ? "Open the gate" : "Enter the castle"}
                  </button>
                  <button type="button" className="btn-ghost" disabled={pending || heroes.length === 0} onClick={() => void begin({ tutorial: true })}>Tutorial</button>
                  <button type="button" className="btn-ghost" disabled={pending || heroes.length === 0} onClick={() => void begin({ practice: true })}>Practice</button>
                </div>
              </Plate>
            </div>
          ) : null}
        </div>

        <footer className="setup-foot">
          <button type="button" className="btn-ghost" disabled={stepIndex === 0} onClick={() => { sfx("page"); setStep(next(STEPS, STEPS[stepIndex]!, -1).id); }}>Back</button>
          <span className="setup-summary">
            {heroes.length ? heroes.map((hero) => HEROES[hero].name).join(", ") : "No hero chosen"}{seats ? ` + ${seats} friend${seats === 1 ? "" : "s"}` : ""} · {difficulty.name} · {COLLECTIONS[LIBRARY_COLLECTIONS[settings.complexity - 1]!].name} · {duration.name}
          </span>
          {step !== "overview" ? (
            <button type="button" className="btn-gold" disabled={heroes.length === 0} onClick={() => { sfx("page"); setStep(next(STEPS, STEPS[stepIndex]!, 1).id); }}>Next<Glyph name="arrow" size={16} /></button>
          ) : <span />}
        </footer>
      </div>
    </ScreenShell>
  );
}
