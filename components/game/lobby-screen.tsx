"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HERO_ORDER } from "@/digital/content/cards";
import type { HeroId } from "@/digital/engine/types";
import { Glyph } from "@/components/game/emblems";
import { sfx } from "@/components/game/runtime";
import { Plate, ScreenShell } from "@/components/game/screen-shell";
import { readJson } from "@/lib/client/read-json";
import { castleRooms } from "@/digital/engine/economy";
import { HEROES, portraitFor } from "@/lib/presentation/heroes";

interface LobbySeat {
  id: string;
  heroId: HeroId | null;
  ready: boolean;
  local: boolean;
  profileId: string | null;
}

interface LobbyMember {
  profileId: string;
  displayName: string;
  portraitId: string | null;
  title?: string | null;
  badges?: string[];
  outfits?: Record<string, string>;
  level: number | null;
}

interface LobbyView {
  code: string;
  hostProfileId: string;
  status: string;
  gameId: string | null;
  settings: { difficulty: number; complexity: number; durationRooms: number };
  partySize: number;
  notice: string | null;
  members: LobbyMember[];
  seats: LobbySeat[];
}

interface BookSlice {
  activeId: string;
  book: {
    mastery: { id: HeroId; name: string; level: number }[];
  };
}

const DIFFICULTY = ["", "Blossom", "Bloom", "Thorn", "Wither", "Fade"];

export function LobbyScreen({ code }: { code: string }) {
  const router = useRouter();
  const [lobby, setLobby] = useState<LobbyView | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [mastery, setMastery] = useState<Record<string, number>>({});
  const [focus, setFocus] = useState<HeroId>("orin");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function refresh() {
    const response = await fetch(`/api/memories/lobbies?code=${encodeURIComponent(code)}`, { cache: "no-store" });
    const body = await readJson<{ lobby?: LobbyView; error?: { message?: string } }>(response);
    if (!response.ok || !body.lobby) throw new Error(body.error?.message ?? "That join code did not open a lobby.");
    setLobby(body.lobby);
    if (body.lobby.gameId && body.lobby.status === "started") router.push(`/digital/${body.lobby.gameId}`);
  }

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const profile = await fetch("/api/memories", { cache: "no-store" });
        const book = await readJson<BookSlice>(profile);
        if (live && book.activeId) {
          setMe(book.activeId);
          setMastery(Object.fromEntries((book.book?.mastery ?? []).map((entry) => [entry.id, entry.level])));
        }
      } catch {
        if (live) setMe(null);
      }
      try {
        if (live) await refresh();
      } catch (caught) {
        if (live) setError(caught instanceof Error ? caught.message : "The lobby did not open.");
      }
    })();
    const timer = window.setInterval(() => {
      void refresh().catch(() => undefined);
    }, 2000);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
    // The lobby code is the only input. Refresh is stable for this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/memories/lobbies", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, action, ...extra }),
      });
      const body = await readJson<{ lobby?: LobbyView; gameId?: string; error?: { message?: string } }>(response);
      if (!response.ok) throw new Error(body.error?.message ?? "The lobby did not update.");
      if (body.gameId) {
        router.push(`/digital/${body.gameId}`);
        return;
      }
      if (body.lobby) setLobby(body.lobby);
      else await refresh();
    } catch (caught) {
      sfx("error");
      setError(caught instanceof Error ? caught.message : "The lobby did not update.");
    } finally {
      setPending(false);
    }
  }

  const host = Boolean(me && lobby && lobby.hostProfileId === me);
  const mine = lobby?.seats.find((seat) => seat.profileId === me && !seat.local) ?? null;
  const taken = new Set(lobby?.seats.map((seat) => seat.heroId).filter(Boolean));
  const hero = HEROES[focus];
  const focusSeat = lobby?.seats.find((seat) => seat.heroId === focus);
  const focusOwner = focusSeat?.profileId ? lobby?.members.find((entry) => entry.profileId === focusSeat.profileId) : lobby?.members.find((entry) => entry.profileId === me);
  const spotlightFace = focusOwner?.outfits?.[focus] ?? portraitFor(focus);

  return (
    <ScreenShell backdrop="/art/environments/grand-hall.webp" title="Adventure Lobby" kicker="Everyone chooses a hero" theme="story">
      <div className="book-layout lobby-board">
        <Plate className="lobby-code">
          <span className="field-label"><Glyph name="lock" size={14} /> Join code</span>
          <p className="book-code" aria-label="Join code">{code}</p>
          <p className="small muted">Share this code. It opens this lobby only. It is not a profile password.</p>
          {lobby ? <p className="small">{DIFFICULTY[lobby.settings.difficulty] ?? "Adventure"} · {castleRooms(lobby.settings.durationRooms)} rooms · {lobby.partySize} {lobby.partySize === 1 ? "character" : "characters"} · {lobby.members.length} {lobby.members.length === 1 ? "player" : "players"}</p> : null}
          {lobby?.notice ? <p className="error" role="status">{lobby.notice}</p> : null}
          {error ? <p className="error" role="alert">{error}</p> : null}
        </Plate>
        <div className="hero-roster" role="group" aria-label="Choose your hero">
          {HERO_ORDER.map((id) => {
            const identity = HEROES[id];
            const seat = lobby?.seats.find((entry) => entry.heroId === id);
            const yours = seat?.profileId === me;
            const reserved = Boolean(seat && !yours);
            const owner = seat?.profileId ? lobby?.members.find((entry) => entry.profileId === seat.profileId) : null;
            const face = owner?.outfits?.[id] ?? (yours ? lobby?.members.find((entry) => entry.profileId === me)?.outfits?.[id] : null) ?? portraitFor(id);
            return (
              <button key={id} type="button" className={`hero-pick${yours ? " is-chosen" : ""}${focus === id ? " is-focus" : ""}`} disabled={pending || reserved} aria-pressed={yours} onClick={() => { setFocus(id); if (!reserved) void act("choose", { heroId: id }); }} onMouseEnter={() => setFocus(id)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={face} alt="" />
                <span className="pick-name">{identity.name}</span>
                <span className="pick-tag">{reserved ? "Reserved" : yours ? "You" : `Mastery ${mastery[id] ?? 1}`}</span>
              </button>
            );
          })}
        </div>
        <Plate className="hero-spotlight">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="spot-sprite" src={spotlightFace} alt="" />
          <div>
            <h2>{hero.name}</h2>
            <p>{hero.identity}</p>
            <p className="spot-passive"><b>{hero.passive.name}.</b> {hero.passive.text}</p>
            <p className="small">Your mastery level: {mastery[focus] ?? 1}. Cosmetics do not change the cards or strength of this hero.</p>
            <p className="small">{mine?.heroId === focus ? "You have this hero." : taken.has(focus) ? "Another player has this hero." : "Available until someone reserves it."}</p>
          </div>
        </Plate>
        <Plate className="lobby-party">
          <h2>Party</h2>
          <ul className="book-list">
            {(lobby?.seats ?? []).map((seat) => {
              const member = lobby?.members.find((entry) => entry.profileId === seat.profileId);
              const name = seat.heroId ? HEROES[seat.heroId].name : "Open seat";
              return (
                <li key={seat.id}>
                  <b>{name}</b>
                  <span>{member ? member.displayName : "Waiting"}{member?.title ? ` · ${member.title}` : ""}{member?.level ? ` · Level ${member.level}` : ""}{member?.badges?.length ? ` · ${member.badges.join(", ")}` : ""}{seat.local ? " · Same device" : ""}{seat.ready ? " · Ready" : seat.profileId ? " · Choosing" : ""}</span>
                  {seat.profileId === me ? <button type="button" className="btn-ghost small" disabled={pending} onClick={() => void act("clear", { seatId: seat.id })}>Release</button> : null}
                </li>
              );
            })}
          </ul>
          <div className="overview-actions">
            <button type="button" className="btn-gold" disabled={pending || !mine?.heroId} onClick={() => { sfx("confirm"); void act("ready", { ready: !mine?.ready }); }}>{mine?.ready ? "Not ready" : "Ready"}</button>
            {host ? <button type="button" className="btn-gold" disabled={pending} onClick={() => { sfx("confirm"); void act("start"); }}>Start adventure</button> : null}
            {host ? <button type="button" className="btn-ghost" disabled={pending} onClick={() => { void act("close"); router.push("/digital"); }}>Close lobby</button> : <button type="button" className="btn-ghost" disabled={pending} onClick={() => { void act("leave"); router.push("/"); }}>Leave</button>}
          </div>
        </Plate>
      </div>
    </ScreenShell>
  );
}
