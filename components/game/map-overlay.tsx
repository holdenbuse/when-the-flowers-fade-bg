"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { DigitalView } from "@/digital/server/view";
import { Filigree, Glyph } from "@/components/game/emblems";
import { audio } from "@/lib/presentation/audio";
import { heroIdentity, portraitFor } from "@/lib/presentation/heroes";
import { environmentFor, MAP_BACKDROP } from "@/lib/presentation/world";

type Room = DigitalView["rooms"][number];

const KIND_GLYPH: Record<string, string> = {
  entrance: "door",
  library: "book",
  combat: "sword",
  minor: "sword",
  elite: "skull",
  sanctuary: "heal",
  garden: "lily",
  treasury: "essence",
  discovery: "eye",
  research: "eye",
  risk: "flag",
  final: "crown",
  unknown: "door",
};

const KIND_LABEL: Record<string, string> = {
  entrance: "Entrance",
  library: "Library",
  combat: "Encounter",
  minor: "Minor encounter",
  elite: "Elite encounter",
  sanctuary: "Sanctuary",
  garden: "Garden",
  treasury: "Treasury",
  discovery: "Discovery",
  research: "Research",
  risk: "Risk",
  final: "Final chamber",
  unknown: "Unexplored",
};

export function CastleMapOverlay({ view, currentRoomId, canTravel, onTravel, onClose, seenKey, onFastTravel, onRetreat }: {
  view: DigitalView;
  currentRoomId: string | null;
  canTravel: boolean;
  onTravel: (roomId: string) => void;
  onClose: () => void;
  seenKey: string;
  onRetreat?: () => void;
  onFastTravel?: (roomId: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const boardRef = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(currentRoomId);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [seen] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      return new Set(JSON.parse(localStorage.getItem(seenKey) ?? "[]") as string[]);
    } catch {
      return new Set();
    }
  });
  const discovered = useMemo(() => new Set(view.rooms.filter((room) => room.discovered).map((room) => room.id)), [view.rooms]);
  useEffect(() => {
    localStorage.setItem(seenKey, JSON.stringify([...discovered]));
    if ([...discovered].some((id) => !seen.has(id)) && seen.size) audio().sfx("discover");
  }, [discovered, seen, seenKey]);

  const fogged = view.rooms.filter((room) => !room.discovered && room.links.some((id) => discovered.has(id)));
  const visible = [...view.rooms.filter((room) => room.discovered), ...fogged];
  const visibleIds = new Set(visible.map((room) => room.id));
  const fighting = view.enemies.some(enemy => !enemy.defeated && enemy.roomId === currentRoomId);
  const cols = Math.max(...visible.map((room) => room.x)) + 1;
  const rows = Math.max(...visible.map((room) => room.y)) + 1;
  const pos = (room: Room) => ({ left: `${((room.x + 0.5) / cols) * 100}%`, top: `${((room.y + 0.5) / rows) * 100}%` });
  const current = view.rooms.find((room) => room.id === currentRoomId);
  useEffect(() => {
    const node = boardRef.current?.querySelector<HTMLElement>(".is-here");
    node?.scrollIntoView({ block: "center", inline: "center" });
  }, [currentRoomId, zoom]);
  const edges: [Room, Room][] = [];
  for (const room of visible) {
    for (const id of room.links) {
      const other = view.rooms.find((entry) => entry.id === id);
      if (other && visibleIds.has(other.id) && room.id < other.id && (room.discovered || other.discovered)) edges.push([room, other]);
    }
  }

  function panStart(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (!target || typeof target.closest !== "function" || target.closest(".map-room, button, a")) return;
    const board = boardRef.current;
    if (!board) return;
    const origin = { x: event.clientX, y: event.clientY, left: board.scrollLeft, top: board.scrollTop };
    const move = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - origin.x) + Math.abs(ev.clientY - origin.y) < 6) return;
      board.scrollLeft = origin.left - (ev.clientX - origin.x);
      board.scrollTop = origin.top - (ev.clientY - origin.y);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function travel(room: Room) {
    setPickedId(room.id);
    if (!current || !current.links.includes(room.id)) {
      setNote(room.id === current?.id ? "You are here." : "That room is not connected to yours.");
      audio().sfx("error");
      return;
    }
    if (room.kind === "final" && !view.finalUnlocked) {
      setNote(`The final chamber stays sealed until ${view.restoreGoal} rooms are restored.`);
      audio().sfx("error");
      return;
    }
    if (fighting) {
      setNote("Finish this fight before traveling.");
      return;
    }
    if (!canTravel) {
      setNote("Traveling costs 1 AP during your turn.");
      audio().sfx("error");
      return;
    }
    onTravel(room.id);
  }

  return (
    <div className="map-overlay" role="dialog" aria-modal="true" aria-label="Castle map">
      <div className="map-frame">
        <Filigree />
        <header className="map-head">
          <span className="modal-kicker">The enchanted castle</span>
          <h2>Castle Map</h2>
          <span className="map-legend">
            {!view.endless ? <span><Glyph name="sword" size={14} />{view.encountersCleared}/{view.fightGoal} fights</span> : null}
            {!view.endless ? <span><Glyph name="book" size={14} />{view.libraryDiscovered ? "Library found" : "Find the Library"}</span> : null}
            {view.endless ? <span><Glyph name="crown" size={14} />Floor {view.endless.floor} · {view.endless.pending ? "Checkpoint" : "Defeat the floor boss"}</span> : <>
            <span><Glyph name="lily" size={14} />{view.restored}/{view.restoreGoal} restored</span>
            <span><Glyph name={view.finalUnlocked ? "crown" : "lock"} size={14} />{view.finalUnlocked ? "Final chamber open" : "Final chamber sealed"}</span>
            </>}
          </span>
          <span className="map-zoom">
            <button type="button" className="icon-btn" onClick={() => setZoom((value) => Math.max(0.7, value - 0.15))} aria-label="Zoom out">−</button>
            <button type="button" className="icon-btn" onClick={() => setZoom((value) => Math.min(1.8, value + 0.15))} aria-label="Zoom in">+</button>
            <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Close map"><Glyph name="close" size={18} /></button>
          </span>
        </header>
        <div
          className="map-viewport"
          ref={boardRef}
          onWheel={(event) => setZoom((value) => Math.max(0.7, Math.min(1.8, value - event.deltaY * 0.001)))}
          onPointerDown={panStart}
        >
          <div className="map-canvas" style={{ "--zoom": zoom, backgroundImage: `url(${MAP_BACKDROP})`, minHeight: Math.max(320, rows * 142 * zoom), minWidth: Math.max(270, cols * 116 * zoom) } as CSSProperties}>
            <svg className="map-edges" viewBox={`0 0 ${cols * 100} ${rows * 100}`} preserveAspectRatio="none" aria-hidden>
              {edges.map(([a, b]) => {
                const open = a.discovered && b.discovered;
                const here = (a.id === currentRoomId || b.id === currentRoomId);
                return <line key={`${a.id}-${b.id}`} className={`${open ? "open" : "fog"}${here ? " here" : ""}`} x1={(a.x + 0.5) * 100} y1={(a.y + 0.5) * 100} x2={(b.x + 0.5) * 100} y2={(b.y + 0.5) * 100} />;
              })}
            </svg>
            {visible.map((room) => {
              const isFog = !room.discovered;
              const isHere = room.id === currentRoomId;
              const linked = Boolean(current?.links.includes(room.id));
              const locked = room.kind === "final" && !view.finalUnlocked;
              const env = environmentFor(room);
              const party = view.players.filter((player) => player.roomId === room.id);
              const foes = room.discovered ? view.enemies.filter((enemy) => enemy.roomId === room.id && !enemy.defeated) : [];
              const boss = foes.some((enemy) => enemy.boss);
              const isNew = room.discovered && seen.size > 0 && !seen.has(room.id);
              const name = isFog ? (room.kind === "final" && locked ? "A sealed door" : KIND_LABEL[room.kind] ?? "Unexplored") : room.name;
              const preview = isFog && room.preview ? ` ${KIND_LABEL[room.kind] ?? room.kind}. ${room.rewardHint}` : "";
              const classes = ["map-room", `kind-${room.kind}`, isFog ? "" : `fam-${room.family}`, isFog ? "is-fog" : "", isHere ? "is-here" : "", linked ? "is-linked" : "", locked ? "is-locked" : "", !isFog && room.restored ? "is-restored" : "", !isFog && room.lost ? "is-lost" : "", !isFog && room.cleared ? "is-cleared" : "", isNew ? "is-new" : "", linked && canTravel && !locked && !fighting ? "can-travel" : ""].filter(Boolean).join(" ");
              return (
                <button key={room.id} type="button" className={classes} style={pos(room)}
                  onMouseEnter={() => { setNote(null); setPickedId(room.id); }}
                  onFocus={() => { setNote(null); setPickedId(room.id); }}
                  title={room.rewardHint} onClick={() => travel(room)} aria-label={`${name}. ${isFog ? `Not yet explored.${preview}` : `${KIND_LABEL[room.kind] ?? room.kind}. ${room.restored ? "Restored." : room.lost ? "Lost." : room.cleared ? "Clear." : foes.length ? `${foes.length} enemies.` : ""}`}${isHere ? " You are here." : linked ? (locked ? " Sealed." : " Travel for 1 AP.") : ""}`}>
                  <span className="map-medallion" style={{ backgroundImage: `url(${env.src})` }}>
                    <Glyph name={locked ? "lock" : KIND_GLYPH[room.kind] ?? "door"} size={22} />
                  </span>
                  <span className="map-name">{name}</span>
                  {isFog && <span className="map-yield">{({ combat: "Card + Essence", minor: "Essence", treasury: "Pick a relic", elite: "Relic + restore", sanctuary: "Heal 2", garden: "+1 Mana", research: "−1 Fading", discovery: "Pick a relic", risk: "Wager", library: "Study spells", final: "Boss" } as Record<string, string>)[room.kind]}</span>}
                  {room.restored ? <span className="map-flag flag-restored"><Glyph name="lily" size={12} /></span> : null}
                  {room.lost ? <span className="map-flag flag-lost"><Glyph name="fading" size={12} /></span> : null}
                  {foes.length ? <span className={`map-flag flag-foes${boss ? " boss" : ""}`}><Glyph name={boss ? "crown" : "sword"} size={12} />{foes.length}</span> : null}
                  {room.kind === "research" && room.discovered && !room.cleared ? <span className="map-flag flag-progress">{room.progress}/{room.progressNeed}</span> : null}
                  {party.length ? (
                    <span className="map-party">
                      {party.map((player) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={player.id} src={player.look?.portrait ?? portraitFor(player.heroId)} alt="" title={player.name} style={{ borderColor: heroIdentity(player.heroId)?.colors[0] }} />
                      ))}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
        <footer className="map-foot">
          {(() => {
            const picked = view.rooms.find((room) => room.id === pickedId);
            if (!picked) return note ? <p role="status">{note}</p> : <p>Choose a room. A connected room costs 1 AP.</p>;
            const env = environmentFor(picked);
            const foes = picked.discovered ? view.enemies.filter((enemy) => enemy.roomId === picked.id && !enemy.defeated) : [];
            const linked = Boolean(current?.links.includes(picked.id));
            return (
              <div className="map-preview">
                <span className="map-preview-art" style={{ backgroundImage: `url(${picked.discovered || picked.preview ? env.src : MAP_BACKDROP})` }} />
                <div>
                  <b>{picked.discovered ? picked.name : KIND_LABEL[picked.kind]}</b>
                  <span>{KIND_LABEL[picked.kind] ?? picked.kind}{picked.rewardHint ? ` · ${picked.rewardHint}` : ""}</span>
                  <span>{picked.restored ? "Restored." : picked.lost ? "Lost, still passable." : foes.length ? `${foes.length} ${foes.some((enemy) => enemy.boss) ? "foes, including a boss" : "foes"}.` : picked.discovered ? "Quiet." : "Details revealed on entry."}</span>
                  {picked.treasures.length ? <span>{picked.treasures.length} unclaimed {picked.treasures.length === 1 ? "treasure" : "treasures"}.</span> : null}
                  {note ? <span role="status">{note}</span> : <span>{linked ? "Travel costs 1 AP." : picked.id === currentRoomId ? "You are here." : "Not connected to your room."}</span>}
                </div>
              </div>
            );
          })()}
          {onRetreat && fighting ? <div className="travel-confirm">
            {confirmId === "retreat" ? <>
              Return to the Hall for all remaining AP and +2 Fading. Enemies keep their wounds. Once per fight.
              <button type="button" className="act-btn" disabled={!canTravel} onClick={onRetreat}>Confirm retreat</button>
              <button type="button" className="act-btn" onClick={() => setConfirmId(null)}>Stay</button>
            </> : <button type="button" className="act-btn" disabled={!canTravel} onClick={() => setConfirmId("retreat")}>Retreat · +2 Fading</button>}
          </div> : null}
          {onFastTravel && !fighting ? (
            <span className="gear-row">
              {view.rooms.filter((room) => room.discovered && (room.kind === "entrance" || room.kind === "library") && room.id !== currentRoomId).map((room) => (
                confirmId === room.id ? (
                  <span key={room.id} className="travel-confirm">
                    <span>{room.kind === "library" ? "The Library" : "The Grand Hall"} costs your whole turn, {view.actionAp} AP, and only while you are not in a fight.</span>
                    <button type="button" className="act-btn" onClick={() => onFastTravel(room.id)}>Confirm</button>
                    <button type="button" className="act-btn" onClick={() => setConfirmId(null)}>Cancel</button>
                  </span>
                ) : (
                  <button key={room.id} type="button" className={`act-btn travel-${room.kind}`} onClick={() => { setConfirmId(room.id); audio().sfx("select"); }}>{room.kind === "library" ? "Travel to the Library" : "Travel to the Grand Hall"}<small>{view.actionAp} AP</small></button>
                )
              ))}
            </span>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
