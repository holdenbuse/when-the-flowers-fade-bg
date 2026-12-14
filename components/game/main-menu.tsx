"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Glyph } from "@/components/game/emblems";
import { Modal } from "@/components/game/overlays";
import { useScore, sfx } from "@/components/game/runtime";
import { SettingsPanel } from "@/components/game/settings-panel";
import type { DigitalView } from "@/digital/server/view";
import { readJson } from "@/lib/client/read-json";
import { difficultyName, durationMeta, complexityName } from "@/lib/domain/presets";
import { portraitFor } from "@/lib/presentation/heroes";
import { storyFor } from "@/lib/presentation/stories";
import { GROUP_ART } from "@/lib/presentation/world";

const MENU_SCENE = "/art/scenes/menu.webp";

interface Listed {
  id: string;
  round: number;
  phase: string;
  view?: DigitalView | null;
}

const PHASE: Record<string, string> = { action: "Heroes acting", enemy: "Enemies acting", library: "In the Library", over: "Finished" };

export function MainMenu() {
  useScore("menu", "hall");
  const [sessions, setSessions] = useState<Listed[] | null>(null);
  const [listError, setListError] = useState(false);
  const [panel, setPanel] = useState<"continue" | "settings" | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const response = await fetch("/api/digital/sessions", { cache: "no-store" });
        if (!response.ok) throw new Error("sessions unavailable");
        const body = await readJson<{ sessions?: Listed[] }>(response);
        const listed = body.sessions ?? [];
        if (!live) return;
        setSessions(listed);
        const detailed = await Promise.all(listed.slice(0, 8).map(async (entry) => {
          const answer = await fetch(`/api/digital/sessions/${entry.id}`, { cache: "no-store" }).catch(() => null);
          const parsed = answer && answer.ok ? await readJson<{ view?: DigitalView }>(answer).catch(() => null) : null;
          return { ...entry, view: parsed?.view ?? null };
        }));
        if (live) setSessions([...detailed, ...listed.slice(8)]);
      } catch {
        if (!live) return;
        setListError(true);
        setSessions([]);
      }
    })();
    return () => { live = false; };
  }, []);

  async function remove(id: string) {
    setDeleting(true);
    setDeleteError(false);
    try {
      const response = await fetch(`/api/digital/sessions/${id}`, { method: "DELETE" });
      if (response.ok || response.status === 404) setSessions((current) => (current ?? []).filter((entry) => entry.id !== id));
      else setDeleteError(true);
    } catch {
      setDeleteError(true);
    }
    setConfirm(null);
    setDeleting(false);
  }

  const open = (sessions ?? []).filter((entry) => entry.phase !== "over" && !entry.view?.outcome);
  const latest = open[0] ?? null;

  return (
    <div className="main-menu" style={{ "--group": `url(${MENU_SCENE})`, "--party": `url(${GROUP_ART})` } as React.CSSProperties}>
      <span className="menu-art" aria-hidden />
      <span className="menu-glow" aria-hidden />
      <span className="menu-petals" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</span>
      <header className="menu-logo">
        <span className="logo-lily" aria-hidden><Glyph name="lily" size={46} /></span>
        <h1>When the <em>Flowers</em> Fade</h1>
        <p>A cooperative fairy-tale card adventure</p>
      </header>
      <nav className="menu-list" aria-label="Main menu">
        <Link className="menu-tile is-primary" href="/digital" onMouseEnter={() => sfx("hover")} onClick={() => sfx("confirm")}>
          <Glyph name="play" size={24} /><span><b>Begin Adventure</b><small>Choose heroes and set out</small></span>
        </Link>
        <button type="button" className="menu-tile" disabled={!sessions} onMouseEnter={() => sfx("hover")} onClick={() => { sfx("page"); setPanel("continue"); }}>
          <Glyph name="history" size={22} /><span><b>Continue</b><small>{sessions === null ? "Looking for saved adventures…" : open.length ? `${open.length} adventure${open.length === 1 ? "" : "s"} in progress` : "No adventure in progress"}</small></span>
        </button>
        <Link className="menu-tile" href="/digital/join" onMouseEnter={() => sfx("hover")}>
          <Glyph name="users" size={22} /><span><b>Join Friends</b><small>Enter a join code</small></span>
        </Link>
        <Link className="menu-tile" href="/characters" onMouseEnter={() => sfx("hover")}>
          <Glyph name="crown" size={22} /><span><b>Characters</b><small>Meet the seven heroes</small></span>
        </Link>
        <Link className="menu-tile" href="/library" onMouseEnter={() => sfx("hover")}>
          <Glyph name="book" size={22} /><span><b>Library</b><small>Browse every collection</small></span>
        </Link>
        <Link className="menu-tile" href="/profile" onMouseEnter={() => sfx("hover")}>
          <Glyph name="book" size={22} /><span><b>Book of Memories</b><small>Profile, mastery and history</small></span>
        </Link>
        <Link className="menu-tile" href="/digital/codex" onMouseEnter={() => sfx("hover")}>
          <Glyph name="scroll" size={22} /><span><b>Codex</b><small>Enemies, bosses and keywords</small></span>
        </Link>
        <button type="button" className="menu-tile" onMouseEnter={() => sfx("hover")} onClick={() => { sfx("page"); setPanel("settings"); }}>
          <Glyph name="gear" size={22} /><span><b>Settings</b><small>Sound, motion and controls</small></span>
        </button>
      </nav>
      {latest ? (
        <Link className="menu-resume" href={`/digital/${latest.id}`} onClick={() => sfx("confirm")}>
          <span className="resume-party">
            {(latest.view?.players ?? []).slice(0, 6).map((player) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={player.id} src={portraitFor(player.heroId)} alt="" />
            ))}
          </span>
          <span><small>Resume</small><b>{latest.view?.storyTitle ?? storyFor(latest.id).title}</b><em>Round {latest.round} · {PHASE[latest.phase] ?? latest.phase}</em></span>
          <Glyph name="arrow" size={18} />
        </Link>
      ) : null}
      <footer className="menu-foot">
        <Link href="/rules">How to play</Link>
        <span aria-hidden>·</span>
        <Link href="/adventure/new">Tabletop companion</Link>
      </footer>

      {panel === "continue" ? (
        <Modal title="Continue" kicker="Adventures in this browser" onClose={() => { setPanel(null); setConfirm(null); }} wide>
          {listError ? <p className="error" role="alert">This browser could not reach the castle. Check your connection, then reload.</p> : null}
          {!listError && sessions && sessions.length === 0 ? <p className="muted">No adventure is saved in this browser yet. Begin one, or join friends with a code.</p> : null}
          <ul className="save-list">
            {(sessions ?? []).map((entry) => {
              const story = { title: entry.view?.storyTitle ?? storyFor(entry.id).title };
              const settings = entry.view?.settings;
              const over = entry.phase === "over" || Boolean(entry.view?.outcome);
              return (
                <li key={entry.id} className={`save-row${over ? " is-over" : ""}`}>
                  <Link className="save-main" href={`/digital/${entry.id}`}>
                    <span className="save-party">
                      {(entry.view?.players ?? []).map((player) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={player.id} src={portraitFor(player.heroId)} alt={player.name} title={player.name} />
                      ))}
                    </span>
                    <span className="save-text">
                      <b>{story.title}</b>
                      <small>
                        Round {entry.round} · {over ? (entry.view?.outcome?.kind === "victory" ? "Victory" : "Ended") : PHASE[entry.phase] ?? entry.phase}
                        {settings ? ` · ${difficultyName(settings.difficulty)} · ${complexityName(settings.complexity)} · ${durationMeta(settings.durationRooms).name}` : ""}
                        {entry.view ? ` · ${entry.view.restored}/${entry.view.restoreGoal} restored` : ""}
                      </small>
                    </span>
                  </Link>
                  {confirm === entry.id ? (
                    <span className="save-confirm">
                      <button type="button" className="btn-gold danger small" disabled={deleting} onClick={() => void remove(entry.id)}>Delete forever</button>
                      <button type="button" className="btn-ghost small" disabled={deleting} onClick={() => setConfirm(null)}>Keep</button>
                    </span>
                  ) : (
                    <button type="button" className="icon-btn" aria-label={`Delete ${story.title}, round ${entry.round}`} onClick={() => setConfirm(entry.id)}><Glyph name="close" size={16} /></button>
                  )}
                </li>
              );
            })}
          </ul>
          {deleteError ? <p className="error" role="alert">That adventure could not be deleted. Try again.</p> : null}
        </Modal>
      ) : null}
      {panel === "settings" ? (
        <Modal title="Settings" kicker="Saved in this browser" onClose={() => setPanel(null)} wide>
          <SettingsPanel />
        </Modal>
      ) : null}
    </div>
  );
}
