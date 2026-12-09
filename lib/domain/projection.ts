import { characterById } from "@/lib/domain/characters";
import { collectionsFor, complexityName, difficultyName, durationMeta, FADING_INSTRUCTION } from "@/lib/domain/presets";
import type { PublicEnemy, PublicIntention, PublicPlayer, PublicRoom, PublicSnapshot, PublicTreasure } from "@/lib/domain/public";
import type { EnemyInstance, PlayerState, RoomState, SessionState, TreasureInstance } from "@/lib/domain/types";

const ONLINE_MS = 15_000;

export function adjacentIds(state: SessionState, roomId: string): string[] {
  const ids = new Set<string>();
  for (const edge of state.edges) {
    if (edge.a === roomId) ids.add(edge.b);
    if (edge.b === roomId) ids.add(edge.a);
  }
  return [...ids].sort();
}

export function isEligibleRoom(state: SessionState, room: RoomState): boolean {
  const config = state.config;
  if (!config || room.isFinal) return false;
  if (room.isEntrance && !config.entranceCountsAsEligible) return false;
  if (room.isLibrary && !config.libraryCountsAsEligible) return false;
  return true;
}

export function restoredCount(state: SessionState): number {
  return state.rooms.filter((room) => room.restoreStatus === "restored" && isEligibleRoom(state, room)).length;
}

export function restoreGoal(state: SessionState): number | null {
  if (!state.settings || !state.config) return null;
  return state.config.restoreGoals[`${state.settings.difficulty}:${state.settings.durationRooms}`] ?? null;
}

export function finalChamberUnlocked(state: SessionState): boolean {
  const goal = restoreGoal(state);
  if (goal === null) return false;
  return restoredCount(state) >= goal;
}

export function isRoomLocked(state: SessionState, room: RoomState): boolean {
  return room.isFinal && !finalChamberUnlocked(state);
}

function roomName(state: SessionState, roomId: string | null): string | null {
  if (!roomId) return null;
  return state.rooms.find((room) => room.id === roomId)?.templateName ?? null;
}

function projectPlayer(state: SessionState, player: PlayerState): PublicPlayer {
  const membership = state.memberships.find((entry) => entry.playerId === player.id || entry.seatIds?.includes(player.id));
  const character = characterById(player.characterId);
  const seen = membership ? Date.now() - Date.parse(membership.lastSeen) : Number.POSITIVE_INFINITY;
  const seat = Number(player.id.replace("p", "")) || 0;
  return {
    id: player.id,
    seat,
    characterId: player.characterId,
    characterName: character?.name ?? null,
    isHost: membership?.isHost ?? false,
    ready: player.ready,
    phaseReady: player.phaseReady,
    hp: player.hp,
    maxHp: player.maxHp,
    ward: player.ward,
    ap: player.ap,
    mana: player.mana,
    essence: player.essence,
    roomId: player.roomId,
    roomName: roomName(state, player.roomId),
    downed: player.downed,
    connected: seen <= ONLINE_MS ? "online" : "stale",
  };
}

function projectTreasure(treasure: TreasureInstance | undefined, discovered: boolean): PublicTreasure | null {
  if (!treasure || !discovered) return null;
  return {
    id: treasure.id,
    name: treasure.name,
    tier: treasure.tier,
    instruction: treasure.instruction,
    claimed: treasure.claimed,
    roomId: treasure.roomId,
  };
}

function projectRoom(state: SessionState, room: RoomState): PublicRoom {
  const discovered = room.discovery === "discovered";
  const treasure = state.treasures.find((entry) => entry.roomId === room.id);
  return {
    id: room.id,
    templateId: room.templateId,
    templateName: room.templateName.replace(/^Placeholder — /, ""),
    theme: room.theme,
    x: room.x,
    y: room.y,
    discovery: room.discovery,
    restoreStatus: room.restoreStatus,
    locked: isRoomLocked(state, room),
    isEntrance: room.isEntrance,
    isLibrary: room.isLibrary,
    isFinal: room.isFinal,
    countsTowardRestore: isEligibleRoom(state, room),
    adjacentIds: adjacentIds(state, room.id),
    enemyIds: discovered ? state.enemies.filter((enemy) => enemy.roomId === room.id).map((enemy) => enemy.id) : [],
    treasure: projectTreasure(treasure, discovered),
  };
}

function projectEnemy(state: SessionState, enemy: EnemyInstance): PublicEnemy {
  return {
    id: enemy.id,
    name: enemy.name,
    family: enemy.family,
    artKey: enemy.artKey,
    blurb: enemy.blurb,
    roomId: enemy.roomId,
    roomName: roomName(state, enemy.roomId) ?? "Unknown room",
    hp: enemy.hp,
    maxHp: enemy.maxHp,
    ward: enemy.ward,
    marks: enemy.marks,
    defeated: enemy.defeated,
    boss: enemy.boss,
    phaseLabel: enemy.phaseLabel,
    passiveText: enemy.passiveText,
    transitionNote: enemy.transitionNote,
  };
}

function projectIntention(state: SessionState, intention: SessionState["intentions"][number]): PublicIntention {
  const enemy = state.enemies.find((entry) => entry.id === intention.enemyInstanceId);
  return {
    id: intention.id,
    round: intention.round,
    order: intention.order,
    enemyInstanceId: intention.enemyInstanceId,
    enemyName: enemy?.name ?? "Enemy",
    text: intention.text,
    targetLabel: intention.targetLabel,
    fallbackText: intention.fallbackText,
    dependencyNote: intention.dependencyNote,
    resolution: intention.resolution,
    confirmedBy: [...intention.confirmedBy],
    durationText: intention.durationText,
  };
}

function phasePrompt(state: SessionState): string {
  const hand = state.round <= 1 ? state.config?.openingHand ?? 4 : state.config?.laterHand ?? 5;
  switch (state.phase) {
    case "lobby":
      return "Choose characters and ready the table. Nothing is generated until the host starts.";
    case "setup":
      return "Lay out the physical room cards from this guide. Everyone starts in the Grand Hall. It has no enemies. Hidden enemies stay off this screen until you enter their room.";
    case "preparation":
      return state.round <= 1
        ? `Draw an opening hand of ${hand} cards. You are in the Grand Hall. When everyone is ready, your turn begins. Moving spends AP and does not require the room to be restored.`
        : `Draw ${hand} cards. AP and Mana were refreshed, and Essence was added once. Living enemies already show this round's intention. Correct the numbers if a card changes them.`;
    case "intention":
    case "action":
      return "Your turn. Play cards in any order, move to a neighboring room, or restore the room you are in once its enemies are defeated. Each move spends AP automatically. A cleared room stays cleared.";
    case "library":
      return "Track Essence only. Purchases, equipment, and card names stay on the table. You can still move; each move spends AP.";
    case "enemy":
      return "Resolve each intention at the table, change the numbers yourselves, then confirm. Confirming does not change stats. You can still move to a neighboring room.";
    case "cleanup":
      return "Discard your hand and played cards unless a physical effect lets you keep them. Ready to start the next round. The Fading tracker moves only if an instruction told you to.";
    case "results":
      return "The table can confirm how the adventure ended. The physical Fading tracker was never stored here.";
    default:
      return "";
  }
}

export function projectSession(state: SessionState): PublicSnapshot {
  const settings = state.settings;
  const intentions = state.intentions.filter((intention) => intention.round === state.round).sort((a, b) => a.order - b.order);
  const current = intentions.find((intention) => intention.resolution === "pending") ?? null;
  const boss = state.enemies.find((enemy) => enemy.boss);
  const finalRoom = state.rooms.find((room) => room.isFinal);
  const library = state.rooms.find((room) => room.isLibrary);
  const goal = restoreGoal(state);
  const essenceGrant = !state.config
    ? 0
    : state.settings && state.settings.durationRooms <= state.config.shortModeRooms
      ? state.config.essenceShortMode
      : state.config?.essencePerRound ?? 0;
  return {
    sessionId: state.id,
    joinCode: state.joinCode,
    status: state.status,
    paused: state.paused,
    round: state.round,
    phase: state.phase,
    revision: state.revision,
    contentVersion: state.contentVersion,
    generatorVersion: state.generatorVersion,
    settings: settings
      ? {
          ...settings,
          difficultyName: difficultyName(settings.difficulty),
          complexityName: complexityName(settings.complexity),
          durationName: durationMeta(settings.durationRooms).name,
          durationLabel: durationMeta(settings.durationRooms).label,
        }
      : null,
    seatedPlayers: state.players.length,
    displayCount: state.memberships.filter((membership) => membership.role === "display").length,
    restoredCount: restoredCount(state),
    restoreGoal: goal,
    finalChamberUnlocked: finalChamberUnlocked(state),
    libraryDiscovered: library?.discovery === "discovered",
    players: state.players.map((player) => projectPlayer(state, player)),
    rooms: state.rooms.map((room) => projectRoom(state, room)),
    enemies: state.enemies.map((enemy) => projectEnemy(state, enemy)),
    intentions: intentions.map((intention) => projectIntention(state, intention)),
    currentIntentionId: current?.id ?? null,
    recentLog: state.log.slice(-40).map((entry) => ({
      id: entry.id,
      revision: entry.revision,
      actorName: entry.actorName,
      summary: entry.summary,
      at: entry.at,
    })),
    pendingRoomLoss: state.pendingRoomLoss
      ? {
          roomId: state.pendingRoomLoss.roomId,
          roomName: roomName(state, state.pendingRoomLoss.roomId) ?? "Room",
        }
      : null,
    outcome: state.outcome,
    collections: settings ? collectionsFor(settings.complexity) : [],
    fadingInstruction: FADING_INSTRUCTION,
    phasePrompt: phasePrompt(state),
    proposals: state.config
      ? {
          movementAp: state.config.movementAp,
          restoreAp: state.config.restoreAp,
          restoreMana: state.config.restoreMana,
          refreshAp: state.config.refreshAp,
          refreshMana: state.config.refreshMana,
          essenceGrant,
          openingHand: state.config.openingHand,
          laterHand: state.config.laterHand,
        }
      : null,
    bossDefeated: Boolean(boss && boss.defeated),
    finalRoomRestored: finalRoom?.restoreStatus === "restored",
  };
}
