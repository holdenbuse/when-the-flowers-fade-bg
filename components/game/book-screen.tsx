"use client";

import { useEffect, useState } from "react";
import { sfx } from "@/components/game/runtime";
import { Plate, ScreenShell } from "@/components/game/screen-shell";
import { readJson } from "@/lib/client/read-json";
import { portraitFor } from "@/lib/presentation/heroes";

type Section = "overview" | "mastery" | "history" | "achievements" | "collection" | "custom" | "settings";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "mastery", label: "Character Mastery" },
  { id: "history", label: "Adventure History" },
  { id: "achievements", label: "Achievements" },
  { id: "collection", label: "Collection Book" },
  { id: "custom", label: "Customization" },
  { id: "settings", label: "Profile Settings" },
];

interface BookResponse {
  activeId: string;
  profiles: { id: string; displayName: string; portraitId: string; publicCode: string }[];
  book: {
    status: { durable: boolean; warnings: string[] };
    profile: {
      displayName: string;
      createdAt: string;
      portraitId: string;
      title: string | null;
      badges: string[];
      level: number;
      xp: string;
      need: string;
      lifetimeXp: string;
      mostPlayed: string | null;
      winRate: number | null;
      lifetime: {
        adventures: number;
        victories: number;
        defeats: number;
        abandoned: number;
        playtimeMs: number;
        enemiesDefeated: number;
        bossesDefeated: number;
        roomsRestored: number;
        highestCompletedDifficulty: number;
      };
    };
    mastery: {
      id: string;
      name: string;
      level: number;
      xp: string;
      need: string;
      lifetimeXp: string;
      adventures: number;
      victories: number;
      defeats: number;
      winRate: number | null;
      playtimeMs: number;
      highestCompletedDifficulty: number;
      cardsPlayed: number;
      damageDealt: number;
      healingPerformed: number;
      damagePrevented: number;
      passiveActivations: number;
      specific: { label: string; value: number }[];
      upcoming: string | null;
    }[];
    achievements: { id: string; name: string; requirement: string; status: string; progress: number; goal: number; completedAt: string | null; reward: string }[];
    collection: { id: string; label: string; rule: string; discovered: number; total: number; entries: { id: string; name: string; discovered: boolean; art: string | null }[] }[];
    cosmetics: { id: string; name: string; category: string; state: string; note: string | null }[];
    adventures: { sessionKey: string; outcome: string; startedAt: string; completedAt: string | null; difficulty: number; characters: string[]; playerCount: number; characterCount: number; playtimeMs: number; accountXp: string; levelBefore: number; levelAfter: number }[];
    devices: { id: string; label: string; lastSeenAt: string; revokedAt: string | null; current: boolean }[];
    preferences: { shareDisplayName: boolean; sharePortrait: boolean; shareAccountLevel: boolean };
    equipped: { titleId: string | null; badgeIds: string[]; portraitId: string; backgroundId: string | null; borderId: string | null; cardBackId: string | null; themeId: string | null };
  };
}

function clock(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "0m";
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function rate(value: number | null): string {
  if (value === null) return "—";
  return `${Math.round(value * 100)}%`;
}

function portraitSrc(id: string): string {
  const hero = id.split(".").pop() ?? "orin";
  return portraitFor(hero);
}

export function BookScreen() {
  const [data, setData] = useState<BookResponse | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [hero, setHero] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/memories", { cache: "no-store" });
    const body = await readJson<BookResponse & { error?: { message?: string } }>(response);
    if (!response.ok) throw new Error(body.error?.message ?? "The Book of Memories could not be opened.");
    setData(body);
    setName(body.book.profile.displayName);
  }

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const response = await fetch("/api/memories", { cache: "no-store" });
        const body = await readJson<BookResponse & { error?: { message?: string } }>(response);
        if (!live) return;
        if (!response.ok) throw new Error(body.error?.message ?? "The Book of Memories could not be opened.");
        setData(body);
        setName(body.book.profile.displayName);
      } catch (caught) {
        if (live) setError(caught instanceof Error ? caught.message : "The Book of Memories could not be opened.");
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  async function send(path: string, method: string, body?: unknown) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const payload = await readJson<{ error?: { message?: string }; code?: string; warning?: string }>(response);
      if (!response.ok) throw new Error(payload.error?.message ?? "That could not be saved.");
      if (payload.code) setSecret(`${payload.code}${payload.warning ? ` — ${payload.warning}` : ""}`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  const book = data?.book;
  const profile = book?.profile;
  const abilities = book?.collection.find((entry) => entry.id === "abilities");
  const focus = book?.mastery[hero];

  return (
    <ScreenShell backdrop="/art/environments/observatory.webp" title="Book of Memories" kicker={profile ? profile.displayName : "Your private history"} theme="library">
      <div className="book-layout">
        <nav className="lib-tabs codex-tabs" aria-label="Profile sections">
          {SECTIONS.map((entry) => (
            <button key={entry.id} type="button" className={`codex-tab${section === entry.id ? " is-on" : ""}`} aria-pressed={section === entry.id} onClick={() => { sfx("page"); setSection(entry.id); }}>{entry.label}</button>
          ))}
        </nav>
        {error ? <p className="error" role="alert">{error}</p> : null}
        {book && !book.status.durable ? <p className="small muted" role="status">{book.status.warnings[0]}</p> : null}
        {!book ? <p>Opening your profile…</p> : null}
        {book && profile && section === "overview" ? (
          <Plate className="book-overview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="book-portrait" src={portraitSrc(profile.portraitId)} alt="" />
            <div>
              <h2>{profile.displayName}</h2>
              <p>{profile.title ?? "No title equipped"} · Level {profile.level}</p>
              <p>Experience {profile.xp} / {profile.need} · Lifetime {profile.lifetimeXp}</p>
              <p className="small">Featured badges: {profile.badges.length ? profile.badges.join(", ") : "None yet"}</p>
              <p className="small">Profile opened {new Date(profile.createdAt).toLocaleDateString()} · Most played {profile.mostPlayed ?? "No adventures yet"}</p>
            </div>
            <dl className="results-stats book-stats">
              {[
                ["Adventures", String(profile.lifetime.adventures)],
                ["Completed", String(profile.lifetime.victories + profile.lifetime.defeats)],
                ["Victories", String(profile.lifetime.victories)],
                ["Defeats", String(profile.lifetime.defeats)],
                ["Abandoned", String(profile.lifetime.abandoned)],
                ["Win rate", rate(profile.winRate)],
                ["Active playtime", clock(profile.lifetime.playtimeMs)],
                ["Enemies defeated", String(profile.lifetime.enemiesDefeated)],
                ["Bosses defeated", String(profile.lifetime.bossesDefeated)],
                ["Rooms restored", String(profile.lifetime.roomsRestored)],
                ["Abilities discovered", abilities ? `${abilities.discovered} of ${abilities.total}` : "0"],
                ["Achievements", String(book.achievements.filter((entry) => entry.completedAt).length)],
                ["Highest difficulty won", profile.lifetime.highestCompletedDifficulty ? String(profile.lifetime.highestCompletedDifficulty) : "None"],
              ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </Plate>
        ) : null}
        {book && focus && section === "mastery" ? (
          <Plate>
            <div className="book-mastery-nav">
              {book.mastery.map((entry, index) => (
                <button key={entry.id} type="button" className={index === hero ? "is-on" : ""} onClick={() => setHero(index)}>{entry.name}</button>
              ))}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="book-portrait" src={portraitFor(focus.id)} alt="" />
            <h2>{focus.name}</h2>
            <p>Mastery {focus.level} · {focus.xp} / {focus.need} · Lifetime {focus.lifetimeXp}</p>
            <dl className="results-stats book-stats">
              {[
                ["Adventures", String(focus.adventures)],
                ["Victories", String(focus.victories)],
                ["Defeats", String(focus.defeats)],
                ["Win rate", rate(focus.winRate)],
                ["Active playtime", clock(focus.playtimeMs)],
                ["Highest difficulty won", focus.highestCompletedDifficulty ? String(focus.highestCompletedDifficulty) : "None"],
                ["Cards played", String(focus.cardsPlayed)],
                ["Damage dealt", String(focus.damageDealt)],
                ["Healing performed", String(focus.healingPerformed)],
                ["Damage prevented", String(focus.damagePrevented)],
                ["Passive activations", String(focus.passiveActivations)],
                ...focus.specific.map((field) => [field.label, String(field.value)] as [string, string]),
              ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
            <p className="small">Next milestone: {focus.upcoming ?? "Prestige continues past the named ranks."}</p>
          </Plate>
        ) : null}
        {book && section === "history" ? (
          <Plate>
            {book.adventures.length === 0 ? <p>No adventures are recorded yet.</p> : (
              <ul className="book-list">
                {book.adventures.map((entry) => (
                  <li key={entry.sessionKey}>
                    <b>{entry.outcome}</b>
                    <span>{entry.characters.join(", ") || "No character"} · difficulty {entry.difficulty} · {entry.playerCount} {entry.playerCount === 1 ? "player" : "players"} · {entry.characterCount} {entry.characterCount === 1 ? "character" : "characters"}</span>
                    <span>{clock(entry.playtimeMs)} · {entry.accountXp} account XP · level {entry.levelBefore} to {entry.levelAfter}</span>
                  </li>
                ))}
              </ul>
            )}
          </Plate>
        ) : null}
        {book && section === "achievements" ? (
          <Plate>
            <ul className="book-list">
              {book.achievements.map((entry) => (
                <li key={entry.id}>
                  <b>{entry.name}</b>
                  <span>{entry.requirement}</span>
                  <span>{entry.status === "planned" ? "Planned — not awarded yet" : entry.completedAt ? `Earned · ${entry.reward}` : `${entry.progress} / ${entry.goal}`}</span>
                </li>
              ))}
            </ul>
          </Plate>
        ) : null}
        {book && section === "collection" ? (
          <div className="book-collection">
            {book.collection.map((category) => (
              <Plate key={category.id}>
                <h2>{category.label}</h2>
                <p className="small">{category.discovered} of {category.total}. {category.rule}</p>
                <ul className="book-discoveries">
                  {category.entries.map((entry) => (
                    <li key={entry.id} className={entry.discovered ? "is-found" : "is-hidden"}>
                      {entry.discovered && entry.art ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={entry.art.startsWith("/") ? entry.art : portraitFor("orin")} alt="" />
                      ) : <span className="book-mystery" aria-hidden>?</span>}
                      <span>{entry.discovered ? entry.name : "Unknown"}</span>
                    </li>
                  ))}
                </ul>
              </Plate>
            ))}
          </div>
        ) : null}
        {book && section === "custom" ? (
          <Plate>
            <p className="small">Only cosmetics with a working representation can be equipped. Locked and unfinished artwork stay listed so the reward is not lost.</p>
            <ul className="book-list">
              {book.cosmetics.filter((entry) => entry.state !== "locked" || entry.category === "title" || entry.category === "badge").slice(0, 80).map((entry) => (
                <li key={entry.id}>
                  <b>{entry.name}</b>
                  <span>{entry.category} · {entry.state === "awaiting-art" ? "Awaiting final artwork" : entry.state}</span>
                  {entry.note ? <span>{entry.note}</span> : null}
                  {entry.state === "available" || entry.state === "equipped" ? (
                    <button type="button" className="btn-ghost small" disabled={busy || entry.state === "equipped"} onClick={() => {
                      const field = entry.category === "title" ? "titleId" : entry.category === "badge" ? "badgeIds" : entry.category === "portrait" ? "portraitId" : entry.category === "background" ? "backgroundId" : entry.category === "border" ? "borderId" : entry.category === "card-back" ? "cardBackId" : entry.category === "theme" ? "themeId" : null;
                      if (!field) return;
                      const payload = field === "badgeIds" ? { badgeIds: [entry.id] } : { [field]: entry.id };
                      void send("/api/memories", "PATCH", payload);
                    }}>{entry.state === "equipped" ? "Equipped" : "Equip"}</button>
                  ) : null}
                </li>
              ))}
            </ul>
          </Plate>
        ) : null}
        {book && data && section === "settings" ? (
          <Plate>
            <form onSubmit={(event) => { event.preventDefault(); void send("/api/memories", "PATCH", { displayName: name }); }}>
              <label className="join-field">Display name <input value={name} onChange={(event) => setName(event.target.value)} maxLength={24} /></label>
              <button className="btn-gold" type="submit" disabled={busy}>Save name</button>
            </form>
            <p className="small">A display name is optional. It is not a password and cannot be used to open this profile.</p>
            <fieldset>
              <legend>What other players in a lobby may see</legend>
              <label><input type="checkbox" checked={book.preferences.shareDisplayName} onChange={(event) => void send("/api/memories", "PATCH", { preferences: { ...book.preferences, shareDisplayName: event.target.checked } })} /> Display name</label>
              <label><input type="checkbox" checked={book.preferences.sharePortrait} onChange={(event) => void send("/api/memories", "PATCH", { preferences: { ...book.preferences, sharePortrait: event.target.checked } })} /> Portrait</label>
              <label><input type="checkbox" checked={book.preferences.shareAccountLevel} onChange={(event) => void send("/api/memories", "PATCH", { preferences: { ...book.preferences, shareAccountLevel: event.target.checked } })} /> Account level</label>
            </fieldset>
            <h2>Profiles on this device</h2>
            <ul className="book-list">
              {data.profiles.map((entry) => (
                <li key={entry.id}>
                  <b>{entry.displayName}</b>
                  <span>{entry.publicCode}</span>
                  {entry.id !== data.activeId ? <button type="button" className="btn-ghost small" disabled={busy} onClick={() => void send("/api/memories", "PATCH", { switchTo: entry.id })}>Switch</button> : <span>Active</span>}
                </li>
              ))}
            </ul>
            <button type="button" className="btn-ghost" disabled={busy} onClick={() => void send("/api/memories", "POST")}>Create another profile</button>
            <h2>Recovery and devices</h2>
            <p className="small">Clearing data in this browser can remove access to this profile unless you keep a recovery credential or another linked device.</p>
            <div className="overview-actions">
              <button type="button" className="btn-ghost" disabled={busy} onClick={() => void send("/api/memories/recovery", "POST", {})}>Create recovery credential</button>
              <button type="button" className="btn-ghost" disabled={busy} onClick={() => void send("/api/memories/transfer", "POST", {})}>Create device link</button>
            </div>
            <form onSubmit={(event) => { event.preventDefault(); const field = new FormData(event.currentTarget); void send("/api/memories/recovery", "POST", { code: String(field.get("code") ?? "") }); }}>
              <label className="join-field">Recover or link <input name="code" aria-label="Recovery or transfer code" autoComplete="off" /></label>
              <button className="btn-ghost" type="submit" disabled={busy}>Use recovery credential</button>
              <button className="btn-ghost" type="button" disabled={busy} onClick={(event) => { const form = event.currentTarget.form; const field = form ? new FormData(form) : null; void send("/api/memories/transfer", "POST", { code: String(field?.get("code") ?? "") }); }}>Use transfer code</button>
            </form>
            {secret ? <p className="book-secret" role="status">{secret}</p> : null}
            <ul className="book-list">
              {book.devices.filter((device) => !device.revokedAt).map((device) => (
                <li key={device.id}>
                  <b>{device.label}</b>
                  <span>{device.current ? "This browser" : "Linked"}</span>
                  <button type="button" className="btn-ghost small" disabled={busy} onClick={() => void send("/api/memories/devices", "DELETE", { deviceId: device.id })}>Revoke</button>
                </li>
              ))}
            </ul>
            <form onSubmit={(event) => { event.preventDefault(); const field = new FormData(event.currentTarget); void send("/api/memories", "DELETE", { confirmation: String(field.get("confirmation") ?? "") }); }}>
              <label className="join-field">Delete this profile <input name="confirmation" aria-label="Type DELETE to confirm" placeholder="Type DELETE" /></label>
              <button className="btn-ghost" type="submit" disabled={busy}>Delete profile</button>
            </form>
          </Plate>
        ) : null}
      </div>
    </ScreenShell>
  );
}
