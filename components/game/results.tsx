"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import type { DigitalView } from "@/digital/server/view";
import { Filigree, Glyph } from "@/components/game/emblems";
import { Particles } from "@/components/game/battle/stage";
import { readJson } from "@/lib/client/read-json";
import { heroIdentity, spriteFor } from "@/lib/presentation/heroes";
import type { Story } from "@/lib/presentation/stories";
import { complexityName, difficultyName, durationMeta } from "@/lib/domain/presets";

function clock(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

interface ProgressJournal {
  accountXp: string;
  levelBefore: number;
  levelAfter: number;
  masteryXp: { characterId: string; xp: string; levelBefore: number; levelAfter: number }[];
  achievements: string[];
  discoveries: { category: string; entryId: string }[];
  titles: string[];
  badges: string[];
  cosmetics: string[];
  xp: { id: string; label: string; accountXp: string }[];
}

function ProgressionSummary({ sessionId, active }: { sessionId: string; active: boolean }) {
  const [journal, setJournal] = useState<ProgressJournal | null | undefined>(undefined);
  useEffect(() => {
    if (!active) return;
    let live = true;
    void (async () => {
      try {
        const response = await fetch(`/api/memories/adventures/${sessionId}`, { cache: "no-store" });
        const body = await readJson<{ journal?: ProgressJournal | null }>(response);
        if (live) setJournal(response.ok ? body.journal ?? null : null);
      } catch {
        if (live) setJournal(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [sessionId, active]);
  if (!active) return null;
  if (journal === undefined) return <p className="small">Recording this adventure…</p>;
  if (!journal) return <p className="small">This adventure has no saved progression yet. Combat is unchanged either way.</p>;
  return (
    <div className="book-layout">
      <p>Account XP {journal.accountXp}. Level {journal.levelBefore} to {journal.levelAfter}.</p>
      {journal.masteryXp.length ? <ul className="book-list">{journal.masteryXp.map((entry) => <li key={entry.characterId}><b>{entry.characterId}</b><span>{entry.xp} mastery XP · level {entry.levelBefore} to {entry.levelAfter}</span></li>)}</ul> : null}
      {journal.xp.length ? <ul className="book-list">{journal.xp.map((line) => <li key={line.id}><span>{line.label}</span><b>{line.accountXp} XP</b></li>)}</ul> : <p className="small">No experience was awarded for this adventure.</p>}
      <p className="small">Achievements: {journal.achievements.length ? journal.achievements.join(", ") : "None this adventure"}</p>
      <p className="small">Discoveries: {journal.discoveries.length}. Titles: {journal.titles.length}. Badges: {journal.badges.length}. Cosmetics: {journal.cosmetics.length}.</p>
      <div className="results-actions">
        <Link className="btn-ghost" href="/profile">Book of Memories</Link>
      </div>
    </div>
  );
}

/** Shows only values the engine recorded. */
export function ResultsScreen({ view, story, busy, onReplay }: { view: DigitalView; story: Story; busy: boolean; onReplay: () => void }) {
  const victory = view.outcome?.kind === "victory";
  useEffect(() => {
    if (!view.endless || !view.outcome) return;
    try {
      const prior = Number(localStorage.getItem("wtff-endless-best") ?? "0");
      if (view.endless.floor > prior) localStorage.setItem("wtff-endless-best", String(view.endless.floor));
    } catch {
      // This browser can still finish the run without storing the best.
    }
  }, [view.endless, view.outcome]);
  const lines = victory ? story.victory : story.defeat;
  const stats: [string, string, string][] = [
    ["flag", "Rounds", String(view.round)],
    ["lily", "Rooms restored", `${view.restored} of ${view.restoreGoal}`],
    ["sword", "Encounters cleared", String(view.encountersCleared)],
    ["fading", "Final Fading", `${view.fading} of 10`],
    ["harmony", "Harmony held", String(view.harmony)],
    ["hourglass", "Time at the table", clock(view.activeMs)],
    ["check", "Actions taken", String(view.commandCount)],
  ];
  return (
    <div className={`results ${victory ? "is-victory" : "is-defeat"}`} role="dialog" aria-modal="true" aria-label={victory ? "Victory" : "Defeat"}>
      <Particles kind={victory ? "petals" : "ash"} fading={victory ? "petals" : "ash"} />
      <div className="results-party" aria-hidden>
        {view.players.map((player, index) => {
          const hero = heroIdentity(player.heroId);
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={player.id} src={player.look?.sprite ?? spriteFor(player.heroId)} alt="" className={player.downed ? "is-downed" : ""} style={{ "--i": index, "--n": view.players.length, "--hero-glow": hero?.colors[2] } as CSSProperties} />
          );
        })}
      </div>
      <div className="results-panel">
        <Filigree />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="results-plate" src={victory ? "/art/scenes/story-victory.webp" : "/art/scenes/story-fading.webp"} alt="" />
        <span className="results-kicker">Story {story.numeral} · {story.title}</span>
        <h1 className="results-title">{victory ? "Victory" : "The Flowers Fade"}</h1>
        <div className="results-lines">{lines.map((line) => <p key={line}>{line}</p>)}</div>
        <p className="results-reason">{view.outcome?.reason}</p>
        <dl className="results-stats">
          {stats.map(([icon, label, value]) => (
            <div key={label}><dt><Glyph name={icon} size={16} />{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <ul className="results-heroes">
          {view.players.map((player) => (
            <li key={player.id} className={player.downed ? "is-downed" : ""}>
              <b>{player.name}</b>
              <span>{player.downed ? "Down at the end" : `${player.hp}/${player.maxHp} HP`}</span>
            </li>
          ))}
        </ul>
        <p className="results-settings">{difficultyName(view.settings.difficulty)} · {complexityName(view.settings.complexity)} · {durationMeta(view.settings.durationRooms).name}</p>
        {view.training ? <p className="small">{view.training.lesson}</p> : view.endless ? <p className="small">Endless floor {view.endless.floor}. A higher floor is kept in the Book of Memories. It does not change the next fight.</p> : view.practice ? <p className="small">Practice stays on this table. It is not written into the Book of Memories.</p> : view.adventure && !view.adventure.qualifying ? <p className="small">{view.adventure.title}. {view.adventure.summary} The Book of Memories does not record this setup. A separate note is kept with the adventure.</p> : <ProgressionSummary sessionId={view.id} active={Boolean(view.outcome)} />}
        <div className="results-actions">
          <button type="button" className="btn-gold" disabled={busy} onClick={onReplay}><Glyph name="play" size={16} />{view.training?.chamber ? "Restart the chamber" : "Play again"}</button>
          {view.training || view.endless || view.practice || (view.adventure && !view.adventure.qualifying) ? <Link className="btn-ghost" href="/profile">Book of Memories</Link> : null}
          <Link className="btn-ghost" href="/digital">New adventure</Link>
          <Link className="btn-ghost" href="/">Main menu</Link>
        </div>
      </div>
    </div>
  );
}
