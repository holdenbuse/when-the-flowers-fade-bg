"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import type { DigitalView } from "@/digital/server/view";
import { Filigree, Glyph } from "@/components/game/emblems";
import { Particles } from "@/components/game/battle/stage";
import { heroIdentity, spriteFor } from "@/lib/presentation/heroes";
import type { Story } from "@/lib/presentation/stories";
import { complexityName, difficultyName, durationMeta } from "@/lib/domain/presets";

function clock(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

/** Shows only values the engine recorded. */
export function ResultsScreen({ view, story, busy, onReplay }: { view: DigitalView; story: Story; busy: boolean; onReplay: () => void }) {
  const victory = view.outcome?.kind === "victory";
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
            <img key={player.id} src={spriteFor(player.heroId)} alt="" className={player.downed ? "is-downed" : ""} style={{ "--i": index, "--n": view.players.length, "--hero-glow": hero?.colors[2] } as CSSProperties} />
          );
        })}
      </div>
      <div className="results-panel">
        <Filigree />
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
        <div className="results-actions">
          <button type="button" className="btn-gold" disabled={busy} onClick={onReplay}><Glyph name="play" size={16} />Play again</button>
          <Link className="btn-ghost" href="/digital">New adventure</Link>
          <Link className="btn-ghost" href="/">Main menu</Link>
        </div>
      </div>
    </div>
  );
}
