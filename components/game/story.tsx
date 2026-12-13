"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Glyph } from "@/components/game/emblems";
import { Modal } from "@/components/game/overlays";
import { audio } from "@/lib/presentation/audio";
import { heroIdentity, portraitFor, spriteFor } from "@/lib/presentation/heroes";
import { lineFor, type Story } from "@/lib/presentation/stories";
import { environmentFor } from "@/lib/presentation/world";

export interface StoryEntry {
  speaker: string | null;
  text: string;
  kind: "narration" | "dialogue" | "room" | "boss" | "discovery" | "ending";
}

/** Dialogue history for one adventure, kept on this device only. */
export function useStoryLog(sessionId: string) {
  const key = `wtff-story-log-${sessionId}`;
  const [entries, setEntries] = useState<StoryEntry[]>([]);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? "[]") as StoryEntry[];
      const timer = window.setTimeout(() => setEntries(stored), 0);
      return () => window.clearTimeout(timer);
    } catch {
      return undefined;
    }
  }, [key]);
  const add = useCallback((entry: StoryEntry | StoryEntry[]) => {
    setEntries((list) => {
      const next = [...list, ...(Array.isArray(entry) ? entry : [entry])].slice(-200);
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage full */ }
      return next;
    });
  }, [key]);
  return { entries, add };
}

export function introSteps(story: Story, heroIds: string[], seed: number): StoryEntry[] {
  const steps: StoryEntry[] = story.intro.map((text) => ({ speaker: null, text, kind: "narration" as const }));
  steps.push({ speaker: null, text: story.motivation, kind: "narration" });
  heroIds.slice(0, 3).forEach((heroId, index) => {
    const text = lineFor(heroId, "intro", seed + index);
    if (text) steps.push({ speaker: heroId, text, kind: "dialogue" });
  });
  return steps;
}

export function StoryIntro({ story, heroIds, seed, onDone }: { story: Story; heroIds: string[]; seed: number; onDone: (shown: StoryEntry[]) => void }) {
  const party = heroIds.join(",");
  const steps = useMemo(() => introSteps(story, party.split(","), seed), [story, party, seed]);
  const [index, setIndex] = useState(-1);
  const step = index >= 0 ? steps[index] : null;
  const hero = heroIdentity(step?.speaker);
  const env = environmentFor({ kind: story.art === "grand-hall" ? "entrance" : story.art, family: story.art });

  const next = useCallback(() => {
    audio().sfx("page");
    setIndex((value) => {
      if (value + 1 >= steps.length) {
        window.setTimeout(() => onDone(steps), 0);
        return value;
      }
      return value + 1;
    });
  }, [onDone, steps]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone(steps);
      else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); next(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [next, onDone, steps]);

  return (
    <div className="story-intro" role="dialog" aria-modal="true" aria-label={story.title} onClick={next} style={{ backgroundImage: `url(${env.src})` }}>
      <span className="story-veil" aria-hidden />
      {index < 0 ? (
        <div className="story-title-card">
          <span className="story-numeral">{story.numeral}</span>
          <h1>{story.title}</h1>
          <span className="story-tone">{story.tone}</span>
          <span className="story-hint">Click or press Enter to begin</span>
        </div>
      ) : step?.speaker && hero ? (
        <div className="story-dialogue" key={index} style={{ "--hero-a": hero.colors[0], "--hero-glow": hero.colors[2] } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="story-sprite" src={spriteFor(hero.id)} alt="" />
          <div className="dialogue-box">
            <span className="dialogue-name">{hero.name}<small>{hero.title}</small></span>
            <p>{step.text}</p>
            <span className="dialogue-next" aria-hidden>▾</span>
          </div>
        </div>
      ) : (
        <div className="story-narration" key={index}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={["/art/scenes/story-protect.webp", "/art/scenes/story-fading.webp", "/art/scenes/story-enter.webp"][index % 3]} alt="" />
          <p>{step?.text}</p>
        </div>
      )}
      <div className="story-controls" onClick={(event) => event.stopPropagation()}>
        <span className="story-progress">{Math.max(0, index + 1)}/{steps.length}</span>
        <button type="button" className="ghost-btn" onClick={() => onDone(steps)}>Skip <Glyph name="arrow" size={14} /></button>
      </div>
    </div>
  );
}

export function StoryHistory({ story, entries, onClose }: { story: Story; entries: StoryEntry[]; onClose: () => void }) {
  return (
    <Modal title={story.title} kicker={`Story ${story.numeral} · Dialogue history`} onClose={onClose} className="history-modal">
      {entries.length === 0 ? <p className="muted">Nothing has been said yet.</p> : (
        <ol className="history-list">
          {entries.map((entry, index) => {
            const hero = heroIdentity(entry.speaker);
            return (
              <li key={index} className={`history-${entry.kind}`}>
                {hero ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={portraitFor(hero.id)} alt="" />
                ) : <span className="history-mark"><Glyph name={entry.kind === "boss" ? "crown" : entry.kind === "room" ? "door" : "scroll"} size={16} /></span>}
                <p>{hero ? <b>{hero.name}: </b> : null}{entry.text}</p>
              </li>
            );
          })}
        </ol>
      )}
    </Modal>
  );
}
