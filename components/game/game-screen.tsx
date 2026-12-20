"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CARDS } from "@/digital/content/cards";
import { harmonySpendPreview } from "@/digital/engine/harmony";
import { harmonyEssenceReward } from "@/digital/engine/economy";
import { MANUAL } from "@/digital/content/manual";
import type { CardFace, DigitalView } from "@/digital/server/view";
import { Atelier, TreasureReveal } from "@/components/game/atelier";
import { EffectLayer } from "@/components/game/effects";
import { Glyph } from "@/components/game/emblems";
import { Hand } from "@/components/game/battle/hand";
import { HeroHud, PartyRail, TopBar, phaseLabel } from "@/components/game/battle/hud";
import { EnemyFigure, HeroFigure, Particles, ThreatLines, type TargetState } from "@/components/game/battle/stage";
import { LibraryOverlay } from "@/components/game/library-overlay";
import { CastleMapOverlay } from "@/components/game/map-overlay";
import { Banner, BossIntro, Cinematic, Modal, PhaseShift, RoomCaption } from "@/components/game/overlays";
import { ResultsScreen } from "@/components/game/results";
import { useScore } from "@/components/game/runtime";
import { SettingsPanel } from "@/components/game/settings-panel";
import { StoryHistory, StoryIntro, useStoryLog, type StoryEntry } from "@/components/game/story";
import { TutorialCoach } from "@/components/game/tutorial-coach";
import { useNewEvents, useSession } from "@/components/game/use-session";
import { audio, type ThemeKey } from "@/lib/presentation/audio";
import { collectionOf, defOf, targetingFor, cardName } from "@/lib/presentation/cards";
import type { Cue } from "@/lib/presentation/cues";
import { enemyIllustration } from "@/lib/presentation/enemies";
import { hashString, lineFor, speakerFor, storyById, storyFor, type Moment, rememberBoss } from "@/lib/presentation/stories";
import { useGameSettings } from "@/lib/presentation/settings";
import { environmentFor, fadingStage } from "@/lib/presentation/world";

type Player = DigitalView["players"][number];
type Mode = { kind: "card"; iid: string } | { kind: "strike" } | null;
type Picks = { enemyId?: string; allyId?: string; hostId?: string };

interface BannerItem {
  id: number;
  text: string;
  tone: string;
}

function stored(key: string): boolean {
  try { return localStorage.getItem(key) === "1"; } catch { return false; }
}

function remember(key: string) {
  try { localStorage.setItem(key, "1"); } catch { /* storage unavailable */ }
}

function harmonyCreditLine(steps: { op: string }[] | undefined, name: string, essence: number, cap: number): string {
  const preview = harmonySpendPreview((steps ?? []) as Parameters<typeof harmonySpendPreview>[0]);
  if (preview.spent <= 0) return "";
  const offered = harmonyEssenceReward(preview.spent);
  if (preview.conditional) return ` If it resolves, up to ${offered} Essence is credited to ${name} only. The log shows the amount that fit.`;
  const credited = Math.min(offered, Math.max(0, cap - essence));
  if (credited === offered) return ` ${name} is credited ${credited} Essence for ${preview.spent} Harmony. No other hero receives it.`;
  return ` ${name} is credited ${credited} of ${offered} Essence. ${offered - credited} does not fit. No other hero receives it.`;
}

export function GameScreen({ sessionId }: { sessionId: string }) {
  const { view, connection, busy, error, setError, send, reset } = useSession(sessionId);
  const settings = useGameSettings();
  const { batch, key: batchKey } = useNewEvents(view);
  const story = useMemo(() => (view?.storyId ? storyById(view.storyId) : undefined) ?? storyFor(sessionId), [view, sessionId]);
  const storyLog = useStoryLog(sessionId);
  const addStory = storyLog.add;
  const stageRef = useRef<HTMLElement>(null);

  const [seatId, setSeatId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [picks, setPicks] = useState<Picks>({});
  const [strikeTarget, setStrikeTarget] = useState<string | null>(null);
  const [focusEnemy, setFocusEnemy] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [spendPetal, setSpendPetal] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [panel, setPanel] = useState<null | "map" | "log" | "menu" | "settings" | "history" | "surrender" | "risk" | "story" | "passive" | "codex" | "belongings" | "treasure">(null);
  const [storyPick, setStoryPick] = useState<string | null>(null);
  const [codexQuery, setCodexQuery] = useState("");
  const [browsing, setBrowsing] = useState(false);
  const stuckLibrary = useRef(false);
  const closingLibrary = useRef(false);
  const [cinematic, setCinematic] = useState<{ heroId: string; defId: string; key: number } | null>(null);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [castToast, setCastToast] = useState<{ text: string; key: number; tone: string } | null>(null);
  const [bossIntro, setBossIntro] = useState<{ id: string; name: string; blurb: string; line: string; art: string; phase: string | null } | null>(null);
  const [phaseShift, setPhaseShift] = useState<{ name: string; label: string; passive: string | null; key: number } | null>(null);
  const [caption, setCaption] = useState<{ title: string; kicker: string; text: string; speaker: string | null; line: string | null; key: string } | null>(null);
  const [bubbles, setBubbles] = useState<Record<string, string>>({});
  const [introDone, setIntroDone] = useState<boolean | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [defeated, setDefeated] = useState<Set<string>>(new Set());
  const lastCinematic = useRef(0);
  const lastBubble = useRef(0);
  const lastRoom = useRef<string | null>(null);
  const lastFinal = useRef<boolean | null>(null);
  const lastStage = useRef<number | null>(null);

  useEffect(() => {
    if (view?.tutorial) {
      const timer = window.setTimeout(() => setIntroDone(true), 0);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setIntroDone(stored(`wtff-intro-${sessionId}`)), 0);
    return () => window.clearTimeout(timer);
  }, [sessionId, view?.tutorial]);

  const current = view;
  const mine = current?.players.filter((player) => player.yours) ?? [];
  const responding = current?.pending?.seatIds ?? [];
  const availableSeats = responding.length ? mine.filter((player) => responding.includes(player.id)) : mine;
  const ready = (player: Player) => !player.finished && !player.downed;
  const chosen = availableSeats.find((player) => player.id === seatId);
  const seat: Player | null = (chosen && (ready(chosen) || !availableSeats.some(ready)) ? chosen : null) ?? availableSeats.find(ready) ?? availableSeats[0] ?? mine[0] ?? null;
  const room = current?.rooms.find((entry) => entry.id === seat?.roomId) ?? current?.rooms[0] ?? null;
  const env = environmentFor(room);
  const fadeValue = current ? Math.floor(current.fading * 10 / current.fadingLimit) : 0;
  const fade = fadingStage(fadeValue);
  const partyHere = current?.players.filter((player) => player.roomId === room?.id) ?? [];
  const enemiesHere = current?.enemies.filter((enemy) => enemy.roomId === room?.id && (!enemy.defeated || defeated.has(enemy.id))) ?? [];
  const liveEnemies = enemiesHere.filter((enemy) => !enemy.defeated);
  const bossHere = liveEnemies.find((enemy) => enemy.boss) ?? null;
  const localAllies = current?.players.filter((player) => !player.downed && player.roomId === seat?.roomId && (current.players.length === 1 || player.id !== seat?.id)) ?? [];
  const downedHere = current?.players.filter((player) => player.downed && player.roomId === seat?.roomId && player.id !== seat?.id) ?? [];
  const live = Boolean(current && !current.pending && !current.paused && !current.outcome);
  const canAct = Boolean(seat && !seat.finished && !seat.downed && current?.phase === "action" && live);
  const canShop = Boolean(seat && !seat.finished && !seat.downed && room?.kind === "library" && liveEnemies.length === 0 && (current?.phase === "action" || current?.phase === "library") && live);
  const canReact = current?.pending?.kind === "reaction" && Boolean(seat && responding.includes(seat.id));
  const hand = seat?.hand ?? [];
  const orinWithPetal = current?.players.some((player) => player.heroId === "orin" && player.petal > 0 && !player.downed) ?? false;

  const victory = current?.outcome?.kind === "victory";
  const theme: ThemeKey = !current ? "menu" : current.outcome ? (victory ? "victory" : "defeat") : introDone === false ? "story" : bossHere ? (room?.kind === "final" ? "boss-final" : "boss") : liveEnemies.length ? (liveEnemies.length >= 3 || liveEnemies.some((enemy) => enemy.maxHp >= 16) ? "elite" : "combat") : current.phase === "library" || room?.kind === "library" ? "library" : env.key === "nature" ? "garden" : env.key === "crystal" ? "crystal" : env.key === "royal" ? "royal" : "explore";
  useScore(theme, current ? env.ambience : "none", fadeValue);

  const pushBanner = useCallback((text: string, tone: string) => {
    setBanners((list) => {
      const trimmed = list.length > 2 ? list.filter((entry) => entry.tone !== "muted" && entry.tone !== "objective") : list;
      return [...trimmed.slice(-3), { id: Date.now() + Math.random(), text, tone }];
    });
  }, []);

  const say = useCallback((heroId: string | null | undefined, playerId: string | undefined, moment: Moment, seed: number, force = false) => {
    if (!heroId || !playerId || settings.dialogue === "off") return;
    const now = Date.now();
    const gap = settings.dialogue === "rare" ? 12000 : 4500;
    if (!force && now - lastBubble.current < gap) return;
    if (settings.dialogue === "rare" && !force && seed % 3 !== 0) return;
    const text = lineFor(heroId, moment, seed);
    if (!text) return;
    lastBubble.current = now;
    setBubbles((value) => ({ ...value, [playerId]: text }));
    addStory({ speaker: heroId, text, kind: "dialogue" });
    window.setTimeout(() => setBubbles((value) => {
      if (value[playerId] !== text) return value;
      const next = { ...value };
      delete next[playerId];
      return next;
    }), 3600);
  }, [settings.dialogue, addStory]);

  const viewRef = useRef(view);
  const seatRoomRef = useRef<string | null>(null);
  useEffect(() => {
    viewRef.current = view;
    seatRoomRef.current = seat?.roomId ?? null;
  });

  const onCue = useCallback((cue: Cue) => {
    const now = viewRef.current;
    if (!now) return;
    const player = now.players.find((entry) => entry.id === cue.targetId);
    if (cue.kind === "enemy-down" && cue.targetId) {
      setDefeated((value) => new Set(value).add(cue.targetId!));
      window.setTimeout(() => setDefeated((value) => { const next = new Set(value); next.delete(cue.targetId!); return next; }), 1500);
      const slayer = now.players.find((entry) => entry.id === cue.sourceId);
      say(slayer?.heroId, slayer?.id, "enemyDown", cue.id);
    }
    if (cue.kind === "damage" && player && (cue.amount ?? 0) >= 3) say(player.heroId, player.id, "hurt", cue.id);
    if (cue.kind === "ward" && player && cue.sourceId && cue.sourceId !== player.id) say(player.heroId, player.id, "protected", cue.id);
    if (cue.kind === "harmony") {
      const here = now.players.filter((entry) => entry.roomId === seatRoomRef.current);
      const speaker = speakerFor(here.map((entry) => entry.heroId), "combo", cue.id);
      const who = here.find((entry) => entry.heroId === speaker);
      say(who?.heroId, who?.id, "combo", cue.id);
    }
    if (cue.kind === "restore" && player) say(player.heroId, player.id, "restore", cue.id, true);
    if (cue.kind === "cast") {
      const def = defOf(cue.sourceId);
      const caster = now.players.find((entry) => entry.id === cue.targetId);
      if (def && caster) setCastToast({ text: `${caster.name} · ${cardName(def.name)}`, key: cue.id, tone: collectionOf(def).key });
    }
  }, [say]);

  const onCast = useCallback((cue: Cue) => {
    if (!cue.major || !cue.sourceId || !cue.targetId) return;
    const now = viewRef.current;
    const caster = now?.players.find((entry) => entry.id === cue.targetId);
    if (!caster) return;
    const def = defOf(cue.sourceId);
    const legendary = def ? collectionOf(def).key === "legendary" || def.kind === "evolution" : false;
    const at = Date.now();
    if (!settings.cinematics || settings.reducedMotion) {
      if (def) pushBanner(cardName(def.name), "cast");
      return;
    }
    if (!legendary && at - lastCinematic.current < 6000) return;
    lastCinematic.current = at;
    setCinematic({ heroId: caster.heroId, defId: cue.sourceId, key: cue.id });
  }, [pushBanner, settings.cinematics, settings.reducedMotion]);

  const onBanner = useCallback((cue: Cue) => {
    const now = viewRef.current;
    switch (cue.kind) {
      case "round": pushBanner(`Round ${cue.amount ?? ""}`, "round"); break;
      case "restore": pushBanner(story.discovery.restore, "restore"); addStory({ speaker: null, text: story.discovery.restore, kind: "discovery" }); break;
      case "harmony": pushBanner(cue.text, "harmony"); break;
      case "fading": pushBanner((cue.amount ?? 0) > 0 ? `The castle fades · ${cue.text.match(/to (\d+)/)?.[1] ?? ""}` : "Color returns", (cue.amount ?? 0) > 0 ? "fading" : "bloom"); break;
      case "boss-phase": {
        const enemy = now?.enemies.find((entry) => entry.id === cue.targetId);
        if (enemy) {
          setPhaseShift({ name: enemy.name, label: enemy.phaseLabel ?? "A new phase", passive: enemy.passiveText, key: cue.id });
          addStory({ speaker: null, text: cue.text, kind: "boss" });
        }
        break;
      }
      case "objective":
      case "reward":
      case "equip": pushBanner(cue.text, cue.kind === "reward" ? "restore" : "objective"); break;
      case "move": if (/travels to/.test(cue.text)) pushBanner("A path of light opens", "restore"); break;
      case "gift": pushBanner(cue.text, "harmony"); break;
      case "loss":
      case "corruption": pushBanner(cue.text, "fading"); break;
      case "summon": pushBanner(cue.text, "danger"); break;
      case "redirect": pushBanner(cue.text, "fate"); break;
      case "fizzle": pushBanner(cue.text, "muted"); break;
      default: break;
    }
  }, [pushBanner, story, addStory]);

  const handlers = useMemo(() => ({ onCue, onCast, onBanner }), [onCue, onCast, onBanner]);

  useEffect(() => {
    if (!castToast) return;
    const timer = window.setTimeout(() => setCastToast(null), 1700);
    return () => window.clearTimeout(timer);
  }, [castToast]);

  // Room entry captions and discovery dialogue.
  useEffect(() => {
    if (!current || !room || introDone !== true) return;
    if (current.tutorial) {
      lastRoom.current = room.id;
      return;
    }
    if (lastRoom.current === room.id) return;
    const first = lastRoom.current === null;
    lastRoom.current = room.id;
    const seed = hashString(`${sessionId}:${room.id}`);
    const roomText = story.rooms[env.key] ?? env.label;
    const extra = room.kind === "library" ? story.discovery.library : room.kind === "research" ? story.discovery.research : null;
    const moment: Moment | null = current.enemies.some((enemy) => enemy.roomId === room.id && enemy.boss && !enemy.defeated) ? null : current.enemies.some((enemy) => enemy.roomId === room.id && !enemy.defeated) ? "combat" : room.kind === "library" || room.kind === "research" ? "discovery" : first ? null : "restore";
    const heroIds = current.players.filter((player) => player.roomId === room.id).map((player) => player.heroId);
    const allow = settings.dialogue === "normal" || (settings.dialogue === "rare" && seed % 3 === 0);
    const speaker = moment && moment !== "restore" && allow ? speakerFor(heroIds, moment, seed) : null;
    const line = speaker && moment ? lineFor(speaker, moment, seed) : null;
    const timer = window.setTimeout(() => {
      setCaption({ title: room.name, kicker: env.label, text: extra ? `${roomText} ${extra}` : roomText, speaker, line, key: room.id });
      if (!first) audio().sfx("discover");
      addStory([{ speaker: null, text: `${room.name}. ${roomText}`, kind: "room" }, ...(extra ? [{ speaker: null, text: extra, kind: "discovery" as const }] : []), ...(speaker && line ? [{ speaker, text: line, kind: "dialogue" as const }] : [])]);
    }, first ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [current, room, env, introDone, sessionId, settings.dialogue, story, addStory]);

  // Final chamber unlock.
  useEffect(() => {
    if (!current) return;
    if (lastFinal.current === false && current.finalUnlocked) {
      const timer = window.setTimeout(() => {
        pushBanner(story.discovery.unlock, "crown");
        addStory({ speaker: null, text: story.discovery.unlock, kind: "discovery" });
      }, 0);
      lastFinal.current = current.finalUnlocked;
      return () => window.clearTimeout(timer);
    }
    lastFinal.current = current.finalUnlocked;
  }, [current, pushBanner, story, addStory]);

  // Fading stage dialogue.
  useEffect(() => {
    if (!current) return;
    const stage = fade.stage;
    if (lastStage.current !== null && stage > lastStage.current && seat) say(seat.heroId, seat.id, "fading", current.fading, true);
    lastStage.current = stage;
  }, [current, fade.stage, say, seat]);

  // Boss introduction, once per adventure on this device.
  useEffect(() => {
    if (!bossHere || introDone !== true || bossIntro) return;
    const seenKey = `wtff-boss-${sessionId}-${bossHere.id}`;
    rememberBoss(bossHere.defId);
    if (stored(seenKey)) return;
    remember(seenKey);
    const line = story.bossIntro.replace("{boss}", bossHere.name);
    const timer = window.setTimeout(() => {
      audio().sfx("boss-intro");
      setBossIntro({ id: bossHere.id, name: bossHere.name, blurb: bossHere.blurb, line, art: enemyIllustration(bossHere), phase: bossHere.passiveText || bossHere.phaseLabel });
      addStory({ speaker: null, text: line, kind: "boss" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [bossHere, bossIntro, introDone, sessionId, story, addStory]);

  // Results appear after the final blow has been seen.
  useEffect(() => {
    if (!current?.outcome) {
      const timer = window.setTimeout(() => setShowResults(false), 0);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => {
      setShowResults(true);
      const lines = current.outcome?.kind === "victory" ? story.victory : story.defeat;
      if (!stored(`wtff-ending-${sessionId}-${current.hash}`)) {
        remember(`wtff-ending-${sessionId}-${current.hash}`);
        addStory(lines.map((text) => ({ speaker: null, text, kind: "ending" as const })));
      }
    }, batch.length ? 1800 : 200);
    return () => window.clearTimeout(timer);
  }, [current?.outcome, current?.hash, batch.length, sessionId, story, addStory]);

  // Clear a selection that is no longer valid.
  const selectedCard = mode?.kind === "card" ? hand.find((card) => card.iid === mode.iid) ?? null : null;
  useEffect(() => {
    if (mode?.kind === "card" && !selectedCard) {
      const timer = window.setTimeout(() => { setMode(null); setPicks({}); }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [mode, selectedCard]);

  function costShort(card: CardFace): string | null {
    if (!seat) return "You have no seat.";
    if (seat.ap < card.ap) return `Needs ${card.ap - seat.ap} more AP.`;
    if (seat.mana < card.mana) return `Needs ${card.mana - seat.mana} more Mana.`;
    if (seat.essence < card.essence) return `Needs ${card.essence - seat.essence} more Essence.`;
    return null;
  }

  function blocked(card: CardFace): string | null {
    const def = defOf(card.defId);
    if (!current || !seat || !def) return "This card is not available.";
    if (canReact) return def.timing === "reaction" ? costShort(card) : "Only a reaction can answer this.";
    if (def.kind === "corruption") return "Corruption cannot be played.";
    if (def.timing === "reaction") return "Played when an enemy is about to act.";
    if (current.outcome) return "The adventure is over.";
    if (current.paused) return "The game is paused.";
    if (current.pending) return current.pending.yours ? "Answer the waiting choice first." : "Waiting for another player's choice.";
    if (current.phase !== "action") return current.phase === "library" ? "Close the Library to return to the room." : "Wait for your turn.";
    if (seat.downed) return `${seat.name} is down.`;
    if (seat.finished) return "You have ended your turn.";
    const cost = costShort(card);
    if (cost) return cost;
    const targeting = targetingFor(def);
    if (targeting.enemy && liveEnemies.length === 0) return "No enemy in this room.";
    if (targeting.host && hand.filter((entry) => entry.iid !== card.iid && entry.kind === "action").length === 0) return "No action card in hand to enchant.";
    return null;
  }

  const hostCandidates = selectedCard ? hand.filter((card) => card.iid !== selectedCard.iid && card.kind === "action") : [];
  const plan = (() => {
    if (mode?.kind === "strike") {
      const enemyId = picks.enemyId ?? strikeTarget ?? (liveEnemies.length === 1 ? liveEnemies[0]!.id : undefined);
      return { needEnemy: true, needAlly: false, needHost: false, enemyId, allyId: undefined as string | undefined, hostId: undefined as string | undefined, step: enemyId ? null : "enemy" as const };
    }
    if (!selectedCard) return null;
    const targeting = targetingFor(defOf(selectedCard.defId));
    const enemyId = targeting.enemy ? picks.enemyId ?? (liveEnemies.length === 1 ? liveEnemies[0]!.id : undefined) : undefined;
    const allyId = targeting.ally ? picks.allyId ?? (localAllies.length === 1 ? localAllies[0]!.id : undefined) : undefined;
    const hostId = targeting.host ? picks.hostId ?? (hostCandidates.length === 1 ? hostCandidates[0]!.iid : undefined) : undefined;
    const step = targeting.enemy && !enemyId ? "enemy" as const : targeting.ally && !allyId && localAllies.length > 1 ? "ally" as const : targeting.host && !hostId ? "host" as const : null;
    return { needEnemy: targeting.enemy, needAlly: targeting.ally, needHost: targeting.host, enemyId, allyId, hostId, step };
  })();

  const cancel = useCallback(() => {
    setMode(null);
    setPicks({});
    setHint(null);
    audio().sfx("cancel");
  }, []);

  async function commit(command: Record<string, unknown>) {
    if (!seat || busy) return false;
    if (command.type !== "finish") setConfirmEnd(false);
    const result = await send(seat.id, command);
    if (!result.ok) {
      audio().sfx("error");
      if (result.error) setHint(result.error);
      return false;
    }
    setHint(null);
    return true;
  }

  async function playSelected(override: Picks = {}) {
    if (!seat) return;
    if (mode?.kind === "strike") {
      const enemyId = override.enemyId ?? plan?.enemyId;
      if (!enemyId) return;
      if (await commit({ type: "strike", enemyId })) { setMode(null); setPicks({}); setStrikeTarget(enemyId); }
      return;
    }
    if (!selectedCard || !plan) return;
    const reason = blocked(selectedCard);
    if (reason) { setHint(reason); audio().sfx("error"); return; }
    const enemyId = override.enemyId ?? plan.enemyId;
    const allyId = override.allyId ?? plan.allyId;
    const hostId = override.hostId ?? plan.hostId;
    if (plan.needEnemy && !enemyId) { setHint("Choose an enemy."); return; }
    if (plan.needHost && !hostId) { setHint("Choose a card to enchant."); return; }
    const worn = seat.equipped ?? [];
    const playingGear = defOf(selectedCard.defId)?.kind === "equipment";
    if (playingGear && worn.length >= 2 && !hostId) { setHint("Choose which equipped item to replace."); return; }
    const command: Record<string, unknown> = { type: "play", cardIid: selectedCard.iid };
    if (enemyId) command.enemyId = enemyId;
    if (allyId) command.allyId = allyId;
    if (hostId) command.choiceId = hostId;
    if (spendPetal && targetingFor(defOf(selectedCard.defId)).consumes) command.spendPetal = true;
    audio().sfx("confirm");
    if (await commit(command)) { setMode(null); setPicks({}); }
  }

  async function react(card: CardFace) {
    const reason = blocked(card);
    if (reason) { setHint(reason); audio().sfx("error"); return; }
    await commit({ type: "react", cardIid: card.iid });
  }

  function selectCard(iid: string) {
    if (busy) return;
    const card = hand.find((entry) => entry.iid === iid);
    if (!card) return;
    if (canReact && defOf(card.defId)?.timing === "reaction") { void react(card); return; }
    if (plan?.step === "host" && hostCandidates.some((entry) => entry.iid === iid)) {
      const next = { ...picks, hostId: iid };
      setPicks(next);
      void playSelected(next);
      return;
    }
    if (mode?.kind === "card" && mode.iid === iid) {
      if (plan && !plan.step) void playSelected();
      else cancel();
      return;
    }
    const reason = blocked(card);
    setMode({ kind: "card", iid });
    setPicks({});
    setHint(reason);
    audio().sfx(reason ? "error" : "select");
  }

  function pickEnemy(id: string) {
    if (busy) return;
    if (mode && plan?.needEnemy) {
      const next = { ...picks, enemyId: id };
      setPicks(next);
      const allyPending = plan.needAlly && !plan.allyId && localAllies.length > 1;
      const hostPending = plan.needHost && !plan.hostId;
      if (!allyPending && !hostPending) void playSelected(next);
      else audio().sfx("select");
      return;
    }
    setStrikeTarget(id);
    audio().sfx("select");
  }

  function pickHero(id: string) {
    if (busy) return;
    if (plan?.needAlly && localAllies.some((ally) => ally.id === id)) {
      const next = { ...picks, allyId: id };
      setPicks(next);
      if (!plan.needEnemy || plan.enemyId || next.enemyId) void playSelected(next);
      return;
    }
    if (mine.some((player) => player.id === id)) setSeatId(id);
  }

  async function drop(iid: string, actorId: string | null) {
    if (busy) return;
    const card = hand.find((entry) => entry.iid === iid);
    if (!card) return;
    const reason = blocked(card);
    if (reason) { setHint(reason); audio().sfx("error"); return; }
    const targeting = targetingFor(defOf(card.defId));
    const isEnemy = actorId ? liveEnemies.some((enemy) => enemy.id === actorId) : false;
    const isAlly = actorId ? localAllies.some((ally) => ally.id === actorId) : false;
    setMode({ kind: "card", iid });
    const next: Picks = {};
    if (targeting.enemy) {
      if (isEnemy) next.enemyId = actorId!;
      else if (liveEnemies.length === 1) next.enemyId = liveEnemies[0]!.id;
      else { setPicks({}); setHint("Drop the card on an enemy."); return; }
    }
    if (targeting.ally && isAlly) next.allyId = actorId!;
    if (targeting.host) { setPicks(next); setHint("Choose a card to enchant."); return; }
    setPicks(next);
    if (harmonySpendPreview(defOf(card.defId)?.steps ?? []).spent > 0) return;
    if (targeting.ally && !isAlly && localAllies.length > 1) { setHint("Choose an ally."); return; }
    {
      const command: Record<string, unknown> = { type: "play", cardIid: iid, ...(next.enemyId ? { enemyId: next.enemyId } : {}), ...(next.allyId ? { allyId: next.allyId } : localAllies.length === 1 && targeting.ally ? { allyId: localAllies[0]!.id } : {}) };
      if (spendPetal && targeting.consumes) command.spendPetal = true;
      audio().sfx("confirm");
      if (await commit(command)) { setMode(null); setPicks({}); }
    }
  }

  async function endTurn() {
    if (!seat || busy || !canAct) return;
    const playable = hand.some((card) => !blocked(card));
    if (!confirmEnd && canAct && (seat.ap > 0 && (playable || liveEnemies.length > 0))) {
      setConfirmEnd(true);
      window.setTimeout(() => setConfirmEnd(false), 3500);
      audio().sfx("select");
      return;
    }
    setConfirmEnd(false);
    setMode(null);
    audio().sfx("turn");
    await commit({ type: "finish" });
  }

  function closeLibrary() {
    setBrowsing(false);
    if (current?.phase === "library" && seat) void send(seat.id, { type: "browse", open: false });
  }

  // Keyboard controls.
  const keyRef = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.repeat || busy || cinematic || bossIntro || introDone === false) return;
      if (event.key === "Escape") {
        if (browsing) { closeLibrary(); return; }
        if (panel) setPanel(null);
        else if (mode) cancel();
        else setPanel("menu");
        return;
      }
      if (panel === "map" && event.key.toLowerCase() === "m") { setPanel(null); return; }
      if (panel || browsing || current?.paused || current?.pending) return;
      const digit = Number(event.key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= 9 && hand[digit - 1]) { selectCard(hand[digit - 1]!.iid); event.preventDefault(); return; }
      if ((event.key === "ArrowRight" || event.key === "ArrowLeft") && hand.length) {
        const index = selectedCard ? hand.findIndex((card) => card.iid === selectedCard.iid) : -1;
        const next = (index + (event.key === "ArrowRight" ? 1 : -1) + hand.length) % hand.length;
        selectCard(hand[next]!.iid);
        event.preventDefault();
        return;
      }
      if (event.key === "Enter" && mode && plan && !plan.step) { void playSelected(); event.preventDefault(); return; }
      if (event.key.toLowerCase() === "e" && canAct && !browsing) { void endTurn(); return; }
      if (event.key.toLowerCase() === "m") { setPanel((value) => (value === "map" ? null : "map")); return; }
      if (event.key.toLowerCase() === "l") { setPanel((value) => (value === "log" ? null : "log")); return; }
    };
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyRef.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  useEffect(() => {
    if (!view || !seat || view.outcome || view.phase !== "library") return;
    const here = view.rooms.find((entry) => entry.id === seat.roomId);
    const fighting = view.enemies.some((enemy) => !enemy.defeated && enemy.roomId === seat.roomId);
    if (here?.kind === "library" && !fighting) {
      if (!stuckLibrary.current) {
        stuckLibrary.current = true;
        setBrowsing(true);
      }
      return;
    }
    if (closingLibrary.current) return;
    closingLibrary.current = true;
    void send(seat.id, { type: "browse", open: false }).finally(() => { closingLibrary.current = false; });
  }, [view, seat, send]);

  if (!current) {
    return (
      <div className="game-screen is-loading">
        {connection === "missing" ? (
          <div className="game-missing">
            <h1>The Way Is Barred</h1>
            <p role="alert">{error}</p>
            <Link className="btn-gold" href="/digital">Create Adventure</Link>
            <Link className="btn-ghost" href="/">Main menu</Link>
          </div>
        ) : (
          <div className="game-loading" role="status"><span className="loading-bloom" aria-hidden /><p>Opening the castle…</p></div>
        )}
      </div>
    );
  }

  const view2 = current;
  const enemyTarget = (id: string): TargetState => {
    if (!plan) return null;
    if (plan.step === "enemy") return "valid";
    if (plan.needEnemy && plan.enemyId === id) return "valid";
    return plan.step === "ally" ? "invalid" : null;
  };
  const heroTarget = (player: Player): TargetState => {
    if (!plan || plan.step !== "ally") return null;
    return localAllies.some((ally) => ally.id === player.id) ? "valid" : "invalid";
  };
  const threatened = new Set(liveEnemies.flatMap((enemy) => enemy.intentionTargets));
  const focused = liveEnemies.find((enemy) => enemy.id === focusEnemy) ?? null;
  const roomName = (id: string) => {
    const entry = view2.rooms.find((candidate) => candidate.id === id);
    return entry?.discovered ? entry.name : "Unexplored";
  };
  const libraryOpen = browsing && room?.kind === "library" && liveEnemies.length === 0 && !view2.outcome && (view2.phase === "action" || view2.phase === "library");
  const fadeStyle = { "--fade-sat": fade.saturation, "--fade-bright": fade.brightness, "--fade-vignette": fade.vignette, "--fade-accent": fade.accent, "--fade-portrait": fade.portraitSaturation, "--env-tint": env.tint } as CSSProperties;
  const prompt = (() => {
    if (canReact) return { text: view2.pending?.prompt ?? "An enemy is about to act.", sub: "Choose a reaction card, or pass." };
    if (mode?.kind === "strike") return { text: plan?.step === "enemy" ? "Strike: choose an enemy" : "Strike", sub: "1 AP · 1 damage" };
    if (selectedCard && plan) {
      const def = defOf(selectedCard.defId);
      const reason = blocked(selectedCard);
      const credit = seat ? harmonyCreditLine(def?.steps, seat.name, seat.essence, view2.essenceCap) : "";
      if (reason) return { text: def ? cardName(def.name) : "Card", sub: reason, bad: true };
      if (plan.step === "enemy") return { text: `${cardName(def?.name ?? "")}: choose an enemy`, sub: `Click a glowing enemy, or drag the card onto it.${credit}` };
      if (plan.step === "ally") return { text: `${cardName(def?.name ?? "")}: choose an ally`, sub: `Click a glowing ally.${credit}` };
      if (plan.step === "host") return { text: `${cardName(def?.name ?? "")}: choose a card to enchant`, sub: "Click a glowing card in your hand." };
      return { text: def ? cardName(def.name) : "", sub: `Choose the card again, or press Enter, to play it.${credit}` };
    }
    return null;
  })();

  return (
    <div className={`game-screen fade-stage-${fade.stage}${settings.reducedMotion ? " is-reduced" : ""}${view2.tutorial ? " has-tutorial" : ""}${seat?.look?.cursor === "cursor-petal" ? " cursor-petal" : ""}`} style={fadeStyle} data-phase={view2.phase}>
      <TopBar view={view2} roomName={room?.name ?? "The castle"}>
        <button type="button" className="icon-btn" onClick={() => setPanel("map")} aria-label="Castle map (M)" title="Castle map (M)"><Glyph name="map" size={20} /></button>
        <button type="button" className="icon-btn" onClick={() => setPanel("history")} aria-label="Story so far" title="Story so far"><Glyph name="history" size={20} /></button>
        <button type="button" className="icon-btn" onClick={() => setPanel("log")} aria-label="Adventure log (L)" title="Adventure log (L)"><Glyph name="scroll" size={20} /></button>
        <button type="button" className="icon-btn" onClick={() => setPanel("settings")} aria-label="Settings" title="Settings"><Glyph name="gear" size={20} /></button>
        <button type="button" className="icon-btn" onClick={() => setPanel("menu")} aria-label="Menu (Esc)" title="Menu (Esc)"><Glyph name="menu" size={20} /></button>
      </TopBar>
      {view2.tutorial ? <TutorialCoach view={view2} /> : null}

      <main className="battlefield" ref={stageRef} aria-label={`${room?.name ?? "Room"} battlefield`}>
        <div className="env-layer" style={{ backgroundImage: `url(${env.src})` }} aria-hidden />
        <div className="env-light" aria-hidden />
        <Particles kind={env.particles} fading={fade.particles} />
        <div className="env-vignette" aria-hidden />
        <ThreatLines stageRef={stageRef} enemy={focused} version={`${view2.hash}:${focusEnemy}`} />
        <div className={`heroes-side n-${partyHere.length}`}>
          {partyHere.map((player, index) => (
            <HeroFigure
              key={player.id}
              player={player}
              index={index}
              active={player.id === seat?.id}
              threatened={threatened.has(player.id)}
              target={heroTarget(player)}
              bubble={bubbles[player.id]}
              awaiting={Boolean(view2.pending?.seatIds.includes(player.id))}
              onPick={() => pickHero(player.id)}
            />
          ))}
        </div>
        <div className={`enemies-side n-${enemiesHere.length}${bossHere ? " has-boss" : ""}`}>
          {enemiesHere.map((enemy, index) => (
            <EnemyFigure
              key={enemy.id}
              enemy={enemy}
              index={index}
              count={enemiesHere.length}
              target={enemyTarget(enemy.id)}
              focused={focusEnemy === enemy.id || strikeTarget === enemy.id}
              acting={false}
              onPick={() => pickEnemy(enemy.id)}
              onFocus={(on) => setFocusEnemy(on ? enemy.id : null)}
            />
          ))}
          {enemiesHere.length === 0 ? (
            <div className="room-calm">
              <Glyph name={room?.restored ? "lily" : room?.lost ? "fading" : "door"} size={28} />
              <p>{room?.restored ? "This room is restored." : room?.lost ? "This room is lost, but you can still cross it." : room?.cleared ? (room.kind === "entrance" ? "The Grand Hall is quiet. Choose a door on the map." : "The room is clear. Restore it to bring the color back.") : "No enemies here."}</p>
            </div>
          ) : null}
        </div>
        <EffectLayer stageRef={stageRef} batch={batch} batchKey={batchKey} settings={settings} handlers={handlers} />
        {(() => {
          const aimed = new Map<string, string[]>();
          for (const enemy of liveEnemies) {
            for (const target of enemy.intentionTargets) {
              const list = aimed.get(target) ?? [];
              list.push(enemy.name);
              aimed.set(target, list);
            }
          }
          const combos = [...aimed.entries()].filter(([, names]) => names.length > 1);
          if (!combos.length) return null;
          return (
            <div className="combo-warn" role="status">
              {combos.map(([target, names]) => {
                const hero = partyHere.find((player) => player.id === target);
                return <p key={target}>{names.join(" and ")} are aiming at {hero?.name ?? "the same hero"}. Their intentions stack.</p>;
              })}
            </div>
          );
        })()}
        {castToast ? <span key={castToast.key} className={`cast-toast cc-${castToast.tone}`}>{castToast.text}</span> : null}
        <div className="banner-stack">
          {banners.slice(0, 1).map((banner) => (
            <Banner key={banner.id} text={banner.text} tone={banner.tone} settings={settings} onDone={() => setBanners((list) => list.filter((entry) => entry.id !== banner.id))} />
          ))}
        </div>
        {caption ? <RoomCaption key={caption.key} title={caption.title} kicker={caption.kicker} text={caption.text} speaker={caption.speaker} line={caption.line} settings={settings} onDone={() => setCaption(null)} /> : null}
      </main>

      <PartyRail view={view2} activeId={seat?.id ?? null} roomOf={roomName} onSwitch={(id) => { setSeatId(id); setMode(null); setPicks({}); setStrikeTarget(null); setConfirmEnd(false); }} />

      <section className="command-deck" aria-label="Your turn">
        {seat ? <HeroHud player={seat} recorded={seat.recorded} onPassive={() => setPanel("passive")} /> : <div className="hero-hud spectator"><p>You are watching this adventure.</p></div>}
        <div className="deck-center">
          {prompt ? (
            <div className={`play-prompt${prompt.bad ? " is-bad" : ""}${canReact ? " is-reaction" : ""}`} role="status">
              <b>{prompt.text}</b><span>{prompt.sub}</span>
              {canReact ? <button type="button" className="btn-ghost small" disabled={busy} onClick={() => void commit({ type: "pass" })}>Pass</button> : null}
              {mode ? <button type="button" className="btn-ghost small" onClick={cancel}>Cancel</button> : null}
              {mode && plan && !plan.step && !prompt.bad ? <button type="button" className="btn-gold small" disabled={busy} onClick={() => void playSelected()}>Play</button> : null}
              {selectedCard && targetingFor(defOf(selectedCard.defId)).consumes && orinWithPetal ? (
                <label className="petal-toggle"><input type="checkbox" checked={spendPetal} onChange={(event) => setSpendPetal(event.target.checked)} /><Glyph name="petal" size={14} />Ask Orin to spend a Petal</label>
              ) : null}
            </div>
          ) : hint || error ? (
            <div className="play-prompt is-bad" role="alert"><b>{hint ?? error}</b><button type="button" className="btn-ghost small" onClick={() => { setHint(null); setError(null); }}>OK</button></div>
          ) : null}
          {view2.endless?.pending ? (
            <div className="endless-bar">
              <p className="small">Floor {view2.endless.floor} is clear. Recovery and study each cost 2 Essence, once. Every seated hero agrees before the climb.</p>
              <button type="button" className="btn-gold small" disabled={busy || !seat || view2.endless.readyIds.includes(seat.id)} onClick={() => void commit({ type: "endless", optionId: "continue" })}>{seat && view2.endless.readyIds.includes(seat.id) ? "Waiting" : "Continue"}</button>
              <button type="button" className="btn-ghost small" disabled={busy || !seat || view2.endless.recovered} onClick={() => void commit({ type: "endless", optionId: "recover" })}>Recover</button>
              <button type="button" className="btn-ghost small" disabled={busy || !seat || view2.endless.studied} onClick={() => void commit({ type: "endless", optionId: "study" })}>Study</button>
              <button type="button" className="btn-ghost small" disabled={busy || !seat} onClick={() => void commit({ type: "endless", optionId: "finish" })}>Finish</button>
            </div>
          ) : null}
          {view2.adventure?.advancedMagic && seat?.signature && !seat.signature.used ? (
            <p className="small">{seat.signature.ready ? "Your signature is ready." : `Signature ${seat.signature.progress} of 3.`}</p>
          ) : null}
          <Hand
            cards={hand}
            selected={mode?.kind === "card" ? mode.iid : null}
            blocked={blocked}
            highlight={(card) => (plan?.step === "host" ? hostCandidates.some((entry) => entry.iid === card.iid) : canReact ? defOf(card.defId)?.timing === "reaction" && !blocked(card) : false)}
            dragEnabled={settings.dragToPlay}
            onSelect={selectCard}
            onDrop={drop}
          />
        </div>
        <div className="action-dock" aria-label="Actions">
          {(view2.tutorial ? room?.choices.filter((choice) => choice.id === "restore") : room?.choices)?.map((choice) => (
            <button key={choice.id} type="button" className="act-btn act-restore act-room" disabled={busy || !canAct || !choice.legal} title={choice.reason ?? choice.detail} onClick={() => void commit({ type: "decide", optionId: choice.id as "restore" | "essence" | "recover" | "relic" })}>
              <Glyph name={choice.id === "restore" ? "lily" : choice.id === "recover" ? "heal" : "essence"} size={20} /><span>{choice.id === "restore" ? "Restore room" : choice.label}</span><span className="act-why">{choice.legal ? choice.detail : choice.reason ?? choice.detail}</span>
            </button>
          ))}
          <button type="button" className="act-btn act-belongings" onClick={() => setPanel("belongings")}>
            <Glyph name="gear" size={20} /><span>Belongings</span><small>{seat?.equipped.length ? `${seat.equipped.length} worn` : "Gear"}</small>
          </button>
          {room?.treasures?.length ? (
            <button type="button" className="act-btn act-treasure" onClick={() => { audio().sfx("discover"); setPanel("treasure"); }}>
              <Glyph name="essence" size={20} /><span>Treasure</span><small>{room.treasures.length === 1 ? room.treasures[0]!.rarity : `${room.treasures.length} choices`}</small>
            </button>
          ) : null}
          <button type="button" className={`act-btn act-strike${mode?.kind === "strike" ? " on" : ""}`} disabled={busy || !canAct || (seat?.ap ?? 0) < 1 || liveEnemies.length === 0} onClick={() => {
            if (mode?.kind === "strike") cancel();
            else if (liveEnemies.length === 1) void commit({ type: "strike", enemyId: liveEnemies[0]!.id });
            else { setMode({ kind: "strike" }); setPicks({}); audio().sfx("select"); }
          }} title="1 AP · deal 1 damage">
            <Glyph name="sword" size={20} /><span>Strike</span><small>1 AP</small>
          </button>
          <button type="button" className="act-btn act-defend" disabled={busy || !canAct || (seat?.ap ?? 0) < 1 || liveEnemies.length === 0} onClick={() => void commit({ type: "defend" })} title="Gain 1 Ward. Block a whole hit to counter for 2 damage, or 3 with Rowan.">
            <Glyph name="ward" size={20} /><span>Defend</span><small>1 AP</small>
          </button>
          {view2.adventure?.advancedMagic && seat?.signature?.ready && !seat.signature.used && !seat.signature.consent.includes(seat.id) ? (
            <button type="button" className="act-btn act-risk" disabled={busy || !canAct} onClick={() => void commit({ type: "signature" })} title="Use this signature once. Seated heroes agree first.">
              <Glyph name="lily" size={20} /><span>Signature</span><small>Once</small>
            </button>
          ) : null}
          {view2.adventure?.advancedMagic && seat && view2.players.some((ally) => ally.id !== seat.id && ally.signature?.ready && !ally.signature.used && !ally.signature.consent.includes(seat.id)) ? (
            <button type="button" className="act-btn act-risk" disabled={busy || !canAct} onClick={() => void commit({ type: "signature" })} title="Agree so the ready signature can resolve.">
              <Glyph name="lily" size={20} /><span>Agree</span><small>Signature</small>
            </button>
          ) : null}
          {view2.fusions?.filter((fusion) => fusion.ready && seat && !fusion.consent.includes(seat.id)).map((fusion) => (
            <button key={fusion.id} type="button" className="act-btn act-risk" disabled={busy || !canAct} onClick={() => void commit({ type: "fusion", optionId: fusion.id })} title="Both heroes have used their own mechanic. Seated heroes agree, and this resolves once.">
              <Glyph name="harmony" size={20} /><span>{fusion.name}</span><small>Fusion</small>
            </button>
          ))}
          {room?.kind === "research" && !room.cleared ? (
            <button type="button" className="act-btn act-research" disabled={busy || !canAct || (seat?.ap ?? 0) < 1} onClick={() => void commit({ type: "progress" })}>
              <Glyph name="eye" size={20} /><span>Research {room.progress}/{room.progressNeed}</span><small>1 AP</small>
            </button>
          ) : null}
          {room?.kind === "risk" && !room.cleared ? (
            <button type="button" className="act-btn act-risk" disabled={busy || !canAct} onClick={() => setPanel("risk")}>
              <Glyph name="flag" size={20} /><span>Face the risk</span>
            </button>
          ) : null}
          {seat?.storyOffer ? (
            <button type="button" className="act-btn act-risk" disabled={busy || !canAct} onClick={() => { setStoryPick(null); setPanel("story"); }}>
              <Glyph name="book" size={20} /><span>{seat.storyOffer.bossGate ? "Before the chamber" : "A story moment"}</span>
            </button>
          ) : null}
          {downedHere.map((ally) => (
            <button key={ally.id} type="button" className="act-btn act-rescue" disabled={busy || !canAct || (seat?.ap ?? 0) < 2} onClick={() => void commit({ type: "rescue", allyId: ally.id })}>
              <Glyph name="heal" size={20} /><span>Rescue {ally.name}</span><small>2 AP</small>
            </button>
          ))}
          {mode?.kind === "card" ? (
            <button type="button" className="act-btn" disabled={busy || !canAct} onClick={() => void commit({ type: "discard", cardIid: mode.iid })} title="Discard one card. Nothing is drawn. Once each combat round.">
              <Glyph name="scroll" size={20} /><span>Discard</span><small>Once</small>
            </button>
          ) : null}
          {seat?.heroId === "old-stranger" && liveEnemies.length > 0 ? (
            <button type="button" className="act-btn act-inspect" disabled={busy || !canAct || (seat.fate ?? 0) < 1} onClick={() => void commit({ type: "delay", enemyId: (focusEnemy && liveEnemies.some((enemy) => enemy.id === focusEnemy) ? focusEnemy : liveEnemies[0]!.id) })} title="Spend 1 Fate to delay this enemy's intention until next round.">
              <Glyph name="hourglass" size={20} /><span>Delay</span><small>1 Fate</small>
            </button>
          ) : null}
          {seat?.heroId === "old-stranger" ? (
            <button type="button" className="act-btn act-inspect" disabled={busy || !canAct || liveEnemies.length === 0} onClick={() => void commit({ type: "inspect" })}>
              <Glyph name="fate" size={20} /><span>Read forecast</span>
            </button>
          ) : null}
          <button type="button" className="act-btn act-map" onClick={() => setPanel("map")}>
            <Glyph name="map" size={20} /><span>Travel</span><small>{liveEnemies.length ? "Map" : "1 AP"}</small>
          </button>
          {canShop && !browsing ? (
            <button type="button" className="act-btn act-library" onClick={() => { audio().sfx("page"); setBrowsing(true); }}><Glyph name="book" size={20} /><span>Open Library</span></button>
          ) : null}
          <button type="button" className={`act-btn act-end${confirmEnd ? " confirm" : ""}`} disabled={busy || !canAct} onClick={() => void endTurn()}>
            <Glyph name="hourglass" size={20} /><span>{confirmEnd ? "End anyway?" : "End turn"}</span><small>{confirmEnd ? `${seat?.ap ?? 0} AP left` : "E"}</small>
          </button>
        </div>
      </section>

      {liveEnemies.length > 0 && !focused && !prompt && !panel && room?.roundsLeft && !bossIntro && !view2.outcome ? (
        <div className="tactical-readout" role="status">
          <b>{room.roundsLeft === 1 ? "+1 Fading this round" : `Fading in ${room.roundsLeft} rounds`}</b>
          {room.bell ? <b>Bell · {room.bell.damage} to all {room.bell.due === 1 ? "this turn" : "in " + room.bell.due + " turns"} · Ward blocks</b> : null}
          <span>{(room.kind === "elite" || bossHere) && view2.settings.difficulty >= 2
            ? room.bell ? "Defeat the boss to silence it." : "Alternate attackers or use marks or Ward to avoid empowering repeated hits."
            : "Block a whole hit to counter for " + (seat?.heroId === "rowan" ? 3 : 2) + "."}</span>
        </div>
      ) : null}
      {focused && focused.intention ? (
        <div className="intent-detail" role="status">
          <b>{focused.name}</b> · {focused.intention}
          {focused.intentionTargets.length ? <span> {view2.players.filter(p => focused.intentionTargets.includes(p.id)).map(p => p.name).join(", ")}</span> : null}
          {focused.passiveText ? <span className="small"> · {focused.passiveText}</span> : null}
          {focused.forecast ? <span className="small"> · Forecast: {focused.forecast}</span> : null}
        </div>
      ) : null}

      {connection === "reconnecting" ? <div className="reconnect-banner" role="alert"><Glyph name="wifi" size={16} />Reconnecting to the castle…</div> : null}
      {view2.pending && !view2.pending.yours ? <div className="waiting-banner" role="status"><Glyph name="hourglass" size={14} />{view2.pending.kind === "reaction" ? "An enemy is acting. Waiting for reactions…" : "Waiting for another player to decide…"}</div> : null}
      {!view2.outcome && seat?.finished && view2.players.some((player) => !player.finished && !player.downed) ? <div className="waiting-banner low" role="status"><Glyph name="users" size={14} />Waiting for {view2.players.filter((player) => !player.finished && !player.downed).map((player) => player.name).join(", ")}</div> : null}
      {view2.openSeats.length ? <div className="waiting-banner seats" role="status"><Glyph name="users" size={14} />Open seats: {view2.openSeats.map((entry) => entry.name).join(", ")} · Join code <b aria-label="Join code">{view2.id}</b></div> : null}

      {libraryOpen ? <LibraryOverlay view={view2} seat={seat} canShop={canShop} busy={busy} send={(command) => (seat ? send(seat.id, command) : Promise.resolve({ ok: false }))} onClose={closeLibrary} /> : null}

      {view2.pending?.yours && view2.pending.kind !== "reaction" ? (
        <Modal title="A choice awaits" kicker={seat?.name}>
          <p className="choice-prompt">{view2.pending.prompt}</p>
          <div className="choice-options">
            {view2.pending.options.map((option) => (
              <button key={option.id} type="button" className="btn-gold" disabled={busy} onClick={() => void commit({ type: "answer", optionId: option.id })}>{option.label}</button>
            ))}
          </div>
        </Modal>
      ) : null}

      {view2.paused && !view2.outcome ? (
        <div className="pause-veil" role="dialog" aria-label="Paused">
          <h2>Paused</h2>
          <button type="button" className="btn-gold" disabled={busy || !seat} onClick={() => void commit({ type: "pause", paused: false })}><Glyph name="play" size={16} />Resume</button>
        </div>
      ) : null}

      {panel === "belongings" && seat ? (
        <Atelier
          view={view2}
          seat={seat}
          canAct={canAct}
          canShop={canShop}
          busy={busy}
          enemyId={liveEnemies[0]?.id}
          replacing={Boolean(selectedCard && defOf(selectedCard.defId)?.kind === "equipment" && seat.equipped.length >= 2)}
          onCommit={(command) => void commit(command)}
          onReplace={(iid) => { void playSelected({ hostId: iid }); setPanel(null); }}
          onClose={() => setPanel(null)}
        />
      ) : null}
      {panel === "treasure" && room?.treasures.length && seat ? (
        <TreasureReveal
          treasures={room.treasures}
          actor={seat.name}
          busy={busy}
          sealed={!room.cleared}
          onClaim={(id) => void (async () => { if (await commit({ type: "claim", optionId: id })) setPanel(null); })()}
          onClose={() => setPanel(null)}
        />
      ) : null}
      {panel === "map" ? (
        <CastleMapOverlay
          onRetreat={liveEnemies.length && partyHere.length === 1 && !view2.endless && !view2.training && !view2.tutorial && !room?.retreated && !bossHere
            ? () => void (async () => { if (await commit({ type: "retreat" })) setPanel(null); })() : undefined}
          view={view2} currentRoomId={seat?.roomId ?? null} canTravel={canAct && (seat?.ap ?? 0) >= 1 && !busy} seenKey={`wtff-map-${sessionId}`} onClose={() => setPanel(null)} onTravel={(roomId) => void (async () => { if (await commit({ type: "move", roomId })) setPanel(null); })()} onFastTravel={(roomId) => void (async () => { if (await commit({ type: "travel", roomId })) setPanel(null); })()} />
      ) : null}
      {panel === "log" ? (
        <aside className="log-drawer" role="dialog" aria-label="Adventure log">
          <header><h2>Adventure log</h2><button type="button" className="icon-btn" onClick={() => setPanel(null)} aria-label="Close log"><Glyph name="close" size={18} /></button></header>
          <ol aria-label="Full log">
            {[...view2.events].reverse().map((event) => <li key={event.n} className={`log-${event.type}`}>{event.text}</li>)}
          </ol>
        </aside>
      ) : null}
      {panel === "history" ? <StoryHistory story={story} entries={storyLog.entries} onClose={() => setPanel(null)} /> : null}
      {panel === "settings" ? <Modal title="Settings" kicker="Presentation" onClose={() => setPanel(null)} wide><SettingsPanel /></Modal> : null}
      {panel === "passive" && seat ? (
        <Modal title={seat.passive.name} kicker={seat.passive.state} onClose={() => setPanel(null)}>
          <p>{seat.passive.text}</p>
          <p className="small">{seat.passive.detail}</p>
          {seat.recorded ? <p className="small">Recorded category: {seat.recorded}.</p> : null}
          <button type="button" className="btn-ghost" onClick={() => { setCodexQuery(seat.passive.name); setPanel("codex"); }}>Open in the Codex</button>
        </Modal>
      ) : null}
      {panel === "codex" ? (
        <Modal title="Codex" kicker="The rules of this adventure" onClose={() => setPanel(null)} wide>
          <label className="codex-search">Search
            <input value={codexQuery} onChange={(event) => setCodexQuery(event.target.value)} placeholder="Growth, Ward, a card name" />
          </label>
          <div className="glossary">
            {MANUAL.filter((entry) => !codexQuery.trim() || `${entry.title} ${entry.text}`.toLowerCase().includes(codexQuery.trim().toLowerCase())).map((entry) => (
              <article key={entry.id} className="gloss"><b>{entry.title}</b><p>{entry.text}</p></article>
            ))}
            {CARDS.filter((card) => codexQuery.trim() && `${card.name} ${card.text} ${card.id}`.toLowerCase().includes(codexQuery.trim().toLowerCase())).slice(0, 12).map((card) => (
              <article key={card.id} className="gloss"><b>{card.name}</b><small>{card.collection} · {card.ap} AP{card.mana ? ` · ${card.mana} Mana` : ""}</small><p>{card.text}</p></article>
            ))}
          </div>
        </Modal>
      ) : null}
      {panel === "story" && seat?.storyOffer ? (
        <Modal title={seat.storyOffer.title} kicker={seat.storyOffer.bossGate ? "Before the final chamber" : story.title} onClose={() => { setPanel(null); setStoryPick(null); }}>
          <p className="choice-prompt">{seat.storyOffer.prompt}</p>
          <div className="risk-options">
            {seat.storyOffer.choices.map((choice) => (
              <button key={choice.id} type="button" className={`risk-btn story-choice${storyPick === choice.id ? " on" : ""}`} onClick={() => setStoryPick(choice.id)}>
                <b>{choice.label}</b>
                <span>{choice.consequence}{choice.personal ? " Only you receive it." : ""}</span>
              </button>
            ))}
          </div>
          <button type="button" className="btn-gold" disabled={busy || !canAct || !storyPick} onClick={() => void (async () => { if (storyPick && await commit({ type: "story", optionId: storyPick })) { setPanel(null); setStoryPick(null); } })()}>Confirm</button>
        </Modal>
      ) : null}
      {panel === "risk" ? (
        <Modal title={room?.name ?? "A risk"} kicker="Face the risk" onClose={() => setPanel(null)}>
          <div className="risk-options">
            <button type="button" className="risk-btn" disabled={busy || !canAct} onClick={() => void (async () => { if (await commit({ type: "risk", optionId: "secure" })) setPanel(null); })()}><Glyph name="ward" size={22} /><b>Secure the risk</b><span>Settle the room safely.</span></button>
            <button type="button" className="risk-btn" disabled={busy || !canAct} onClick={() => void (async () => { if (await commit({ type: "risk", optionId: "take" })) setPanel(null); })()}><Glyph name="essence" size={22} /><b>Take the risk</b><span>Gain Essence, but the castle fades a little.</span></button>
            <button type="button" className="risk-btn danger" disabled={busy || !canAct} onClick={() => void (async () => { if (await commit({ type: "risk", optionId: "abandon" })) setPanel(null); })()}><Glyph name="fading" size={22} /><b>Abandon the room</b><span>The room is lost, but can still be crossed.</span></button>
          </div>
        </Modal>
      ) : null}
      {panel === "menu" ? (
        <Modal title="Paused menu" kicker={story.title} onClose={() => setPanel(null)}>
          <div className="menu-list">
            <button type="button" className="btn-gold" onClick={() => setPanel(null)}><Glyph name="play" size={16} />Resume</button>
            <button type="button" className="btn-ghost" onClick={() => setPanel("history")}><Glyph name="history" size={16} />Story so far</button>
            <button type="button" className="btn-ghost" onClick={() => setPanel("settings")}><Glyph name="gear" size={16} />Settings</button>
            <button type="button" className="btn-ghost" onClick={() => setPanel("codex")}><Glyph name="book" size={16} />Codex</button>
            <a className="btn-ghost" href="/digital/codex" target="_blank" rel="noreferrer"><Glyph name="scroll" size={16} />Full Codex</a>
            {!view2.paused && seat ? <button type="button" className="btn-ghost" disabled={busy} onClick={() => void (async () => { await commit({ type: "pause", paused: true }); setPanel(null); })()}><Glyph name="pause" size={16} />Pause for everyone</button> : null}
            {view2.training ? <p className="small">{view2.training.title}. {view2.training.lesson}</p> : null}
            {view2.adventure ? <p className="small">{view2.adventure.title}. {view2.adventure.summary} {view2.adventure.qualifying ? "The Book of Memories records this setup." : "The Book of Memories does not record this setup."}{view2.adventure.blessing ? ` Blessing: ${view2.adventure.blessing}.` : ""}{view2.adventure.curse ? ` Curse: ${view2.adventure.curse}.` : ""}</p> : null}
            {view2.endless ? <p className="small">Floor {view2.endless.floor}. {view2.endless.rule}</p> : null}
            {view2.training?.chamber ? <button type="button" className="btn-ghost" disabled={busy} onClick={() => void reset()}>Restart the chamber</button> : null}
            {view2.practice && !view2.training?.chamber ? <button type="button" className="btn-ghost" disabled={busy} onClick={() => void reset()}>Restart practice</button> : null}
            <p className="small muted">Join code <b>{view2.id}</b> · {phaseLabel(view2.phase)} · Round {view2.round}</p>
            <Link className="btn-ghost" href={`/digital/${sessionId}?classic=1`}><Glyph name="scroll" size={16} />Classic board</Link>
            {seat && !view2.outcome ? <button type="button" className="btn-ghost danger" onClick={() => setPanel("surrender")}><Glyph name="flag" size={16} />Surrender</button> : null}
            <Link className="btn-ghost" href="/"><Glyph name="door" size={16} />Leave to main menu</Link>
          </div>
        </Modal>
      ) : null}
      {panel === "surrender" ? (
        <Modal title="Surrender?" kicker="This ends the adventure for everyone" onClose={() => setPanel(null)}>
          <p>{view2.practice ? "This ends the lesson. It is not written into the Book of Memories." : view2.endless ? "This ends the climb. A higher floor is kept in the Book of Memories." : view2.adventure && !view2.adventure.qualifying ? "This ends the adventure. The Book of Memories does not record it. A separate note is kept." : "The castle will record a defeat."}</p>
          <div className="choice-options">
            <button type="button" className="btn-ghost" onClick={() => setPanel(null)}>Keep playing</button>
            <button type="button" className="btn-gold danger" disabled={busy} onClick={() => void (async () => { await commit({ type: "surrender" }); setPanel(null); })()}>Surrender</button>
          </div>
        </Modal>
      ) : null}

      {phaseShift ? <PhaseShift key={phaseShift.key} name={phaseShift.name} label={phaseShift.label} passive={phaseShift.passive} settings={settings} onDone={() => setPhaseShift(null)} /> : null}
      {bossIntro ? <BossIntro {...bossIntro} settings={settings} onDone={() => { setBossIntro(null); const speaker = partyHere[0]; if (speaker) say(speaker.heroId, speaker.id, "boss", hashString(bossIntro.id), true); }} /> : null}
      {cinematic ? <Cinematic key={cinematic.key} heroId={cinematic.heroId} defId={cinematic.defId} settings={settings} onDone={() => setCinematic(null)} /> : null}
      {introDone === false ? (
        <StoryIntro story={story} heroIds={view2.players.map((player) => player.heroId)} seed={hashString(sessionId)} onDone={(shown: StoryEntry[]) => { remember(`wtff-intro-${sessionId}`); addStory(shown); setIntroDone(true); }} />
      ) : null}
      {showResults && view2.outcome ? <ResultsScreen view={view2} story={story} busy={busy} onReplay={() => { void reset(); setShowResults(false); }} /> : null}
    </div>
  );
}
