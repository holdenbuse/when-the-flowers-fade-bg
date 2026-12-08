"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CharacterSelect } from "@/components/characters/character-select";
import { PartyRoster } from "@/components/session/parts";
import { Icon } from "@/components/ui/icons";
import { Panel, Plaque, SceneArt } from "@/components/ui/frame";
import { COMPLEXITIES, DIFFICULTIES, DURATIONS } from "@/lib/domain/presets";
import type { AdventureSettings, PublicSnapshot } from "@/lib/domain/public";
import { roman } from "@/lib/ui/display";

type Send = (type: string, payload?: Record<string, unknown>) => Promise<boolean>;

export function Lobby({
  sessionId,
  snapshot,
  viewer,
  recoveryCode,
  pending,
  send,
}: {
  sessionId: string;
  snapshot: PublicSnapshot;
  viewer: { isHost: boolean; playerId: string | null; role: string };
  recoveryCode: string | null;
  pending: boolean;
  send: Send;
}) {
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  useEffect(() => {
    void fetch(`/api/sessions/${sessionId}/qr`).then(async (response) => {
      const body = await response.json();
      if (body.dataUrl) setQr(body.dataUrl);
    });
  }, [sessionId]);
  const me = snapshot.players.find((player) => player.id === viewer.playerId) ?? null;
  const settings = snapshot.settings;
  const seatsOpen = (settings?.playerCount ?? 0) - snapshot.seatedPlayers;
  const notReady = snapshot.players.filter((player) => !player.characterId || !player.ready).length;

  async function copy(kind: "code" | "link") {
    const text = kind === "code" ? snapshot.joinCode : `${window.location.origin}/join/${snapshot.joinCode}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  const party = (
    <Panel tone="forest" title={`Party (${snapshot.seatedPlayers}/${settings?.playerCount ?? "—"})`} icon="party">
      <div className="row-between">
        <span className="field-label"><Icon name="key" size={16} /> Adventure code</span>
        <span className="code-box">
          <strong aria-label="Game code">{snapshot.joinCode}</strong>
          <button type="button" className="secondary btn-icon" onClick={() => void copy("code")} aria-label="Copy adventure code">
            <Icon name={copied === "code" ? "check" : "copy"} size={18} />
          </button>
        </span>
      </div>
          <button type="button" className="secondary" onClick={() => void copy("link")}>
            <Icon name={copied === "link" ? "check" : "link"} size={18} />
            {copied === "link" ? "Invite link copied" : "Copy invite link"}
          </button>
          {qr ? (
            <span className="qr-frame">
              {/* Session QR codes are data URLs. They stay as a plain image so the host does not optimize them. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`QR code for game ${snapshot.joinCode}`} width={168} height={168} />
            </span>
          ) : (
            <p className="small muted">The join code is loading.</p>
          )}
          <p className="small">Scan this code to join. A shared display uses the same code and stays off the player seats.</p>
      {viewer.role === "table" ? <p className="small">This device is the table. It does not take a seat. Only players who join are counted.</p> : null}
      <PartyRoster snapshot={snapshot} viewerPlayerId={viewer.playerId} />
      {seatsOpen > 0 ? <p className="small muted">{seatsOpen} {seatsOpen === 1 ? "seat is" : "seats are"} still open. Share the code.</p> : null}
      {me ? (
        <button
          type="button"
          className={me.ready ? "secondary btn-lg" : "btn-ready btn-lg"}
          disabled={pending || !me.characterId}
          onClick={() => void send("set_ready", { ready: !me.ready })}
        >
          <Icon name={me.ready ? "undo" : "check"} />
          {me.ready ? "Not ready" : "Ready"}
        </button>
      ) : null}
      {me && !me.characterId ? <p className="small muted">Confirm a character before you ready.</p> : null}
      {viewer.isHost ? (
        <>
          <button type="button" className="btn-primary btn-hero" disabled={pending} onClick={() => void send("start_adventure")}>
            <Icon name="play" />
            Begin Adventure
          </button>
          <p className="small muted center">
            {seatsOpen > 0 ? "Every seat must be filled first." : notReady > 0 ? `Waiting for ${notReady} ${notReady === 1 ? "player" : "players"} to ready.` : "Everyone is ready."}
          </p>
        </>
      ) : null}
      {recoveryCode ? (
        <p className="inset small">
          Recovery code for this seat, shown once: <strong>{recoveryCode}</strong>. A game code alone cannot take your seat.
        </p>
      ) : null}
    </Panel>
  );

  return (
    <div className="stack">
      <div className="center">
        <Plaque sub={settings ? `${settings.adventureSource === "random" ? "Random adventure" : "Volume I"} · ${settings.difficultyName} · ${settings.complexityName} · ${settings.durationName}` : undefined}>
          <h1>Multiplayer Lobby</h1>
        </Plaque>
      </div>
      <div className="lobby-layout">
        <AdventureSetup snapshot={snapshot} isHost={viewer.isHost} pending={pending} send={send} />
        {me ? (
          <Panel tone="forest" vines label="Character selection">
            <CharacterSelect snapshot={snapshot} me={me} pending={pending} onClaim={(characterId) => void send("claim_character", { characterId })} />
          </Panel>
        ) : (
          party
        )}
        {me ? (
          party
        ) : (
          <Panel tone="forest" title="Invite Players" icon="link">
            {qr ? (
              <span className="qr-frame">
                {/* Session QR codes are data URLs. They stay as a plain image so Vercel does not optimize them. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt={`QR code for game ${snapshot.joinCode}`} width={168} height={168} />
              </span>
            ) : null}
            <p className="small">Players scan the code or open Join Adventure on their own devices. A shared display joins the same way and does not use a player seat.</p>
            <SceneArt name="castle-night" alt="Placeholder illustration of the castle awaiting the party" />
            <Link className="link-quiet small" href="/">Return to the main menu</Link>
          </Panel>
        )}
      </div>
    </div>
  );
}

function AdventureSetup({ snapshot, isHost, pending, send }: { snapshot: PublicSnapshot; isHost: boolean; pending: boolean; send: Send }) {
  const current = snapshot.settings;
  const [draft, setDraft] = useState<AdventureSettings | null>(current);
  if (!current || !draft) return null;
  const changed = (["adventureSource", "difficulty", "complexity", "durationRooms", "playerCount"] as const).some((key) => draft[key] !== current[key]);
  return (
    <Panel tone="parchment" title="Adventure Setup" icon="scroll" as="section">
      {isHost ? (
        <div className="stack-sm">
          <label>
            <span className="field-label">Story</span>
            <select value={draft.adventureSource} onChange={(event) => setDraft({ ...draft, adventureSource: event.target.value as AdventureSettings["adventureSource"] })}>
              <option value="volume-1">Volume I</option>
              <option value="random">Random adventure</option>
            </select>
          </label>
          <label>
            <span className="field-label">Difficulty</span>
            <select value={draft.difficulty} onChange={(event) => setDraft({ ...draft, difficulty: Number(event.target.value) as AdventureSettings["difficulty"] })}>
              {DIFFICULTIES.map((entry) => <option key={entry.level} value={entry.level}>{roman(entry.level)} · {entry.name}</option>)}
            </select>
          </label>
          <label>
            <span className="field-label">Complexity</span>
            <select value={draft.complexity} onChange={(event) => setDraft({ ...draft, complexity: Number(event.target.value) as AdventureSettings["complexity"] })}>
              {COMPLEXITIES.map((entry) => <option key={entry.level} value={entry.level}>{roman(entry.level)} · {entry.name}</option>)}
            </select>
          </label>
          <label>
            <span className="field-label">Duration</span>
            <select value={draft.durationRooms} onChange={(event) => setDraft({ ...draft, durationRooms: Number(event.target.value) as AdventureSettings["durationRooms"] })}>
              {DURATIONS.map((entry) => <option key={entry.rooms} value={entry.rooms}>{entry.name} · {entry.label}</option>)}
            </select>
          </label>
          <label>
            <span className="field-label">Party size</span>
            <select value={draft.playerCount} onChange={(event) => setDraft({ ...draft, playerCount: Number(event.target.value) })}>
              {[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count}</option>)}
            </select>
          </label>
          <button type="button" className="secondary" disabled={pending || !changed} onClick={() => void send("update_settings", { settings: draft })}>
            <Icon name="quill" size={18} />
            Save settings
          </button>
          <p className="small muted">Saving a change clears every ready mark. Settings lock when the adventure begins.</p>
        </div>
      ) : (
        <dl className="summary-list">
          <div><dt><Icon name="book" size={18} />Story</dt><dd>{current.adventureSource === "random" ? "Random adventure" : "Volume I"}</dd></div>
          <div><dt><Icon name="lily" size={18} />Difficulty</dt><dd>{roman(current.difficulty)} · {current.difficultyName}</dd></div>
          <div><dt><Icon name="scroll" size={18} />Complexity</dt><dd>{roman(current.complexity)} · {current.complexityName}</dd></div>
          <div><dt><Icon name="hourglass" size={18} />Duration</dt><dd>{current.durationName}</dd></div>
          <div><dt><Icon name="party" size={18} />Players</dt><dd>{current.playerCount}</dd></div>
        </dl>
      )}
      <p className="small muted">{current.durationLabel}. Physical collections: {snapshot.collections.join(", ")}.</p>
      <p className="small muted">Every character is available at every complexity.</p>
    </Panel>
  );
}
