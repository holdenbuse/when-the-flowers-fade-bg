import { HERO_ORDER } from "@/digital/content/cards";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";
import { MemoriesError } from "@/lib/memories/types";
import type { LobbySeat, LobbyState } from "@/lib/memories/types";

function clone<T>(value: T): T {
  return structuredClone(value);
}

function seatsFor(partySize: number): LobbySeat[] {
  return Array.from({ length: partySize }, (_, index) => ({
    id: `s${index + 1}`,
    characterId: null,
    profileId: null,
    ready: false,
    local: false,
  }));
}

export function createLobby(input: {
  id: string;
  code: string;
  hostProfileId: string;
  settings: DigitalSettings;
  partySize: number;
  hostCharacters: HeroId[];
  now: string;
}): LobbyState {
  if (input.partySize < 1 || input.partySize > 6) throw new MemoriesError("party", "An adventure has 1 to 6 characters.");
  const unique = [...new Set(input.hostCharacters)];
  if (unique.length > input.partySize) throw new MemoriesError("party", "The party is smaller than the heroes you chose.");
  if (unique.some((hero) => !HERO_ORDER.includes(hero))) throw new MemoriesError("heroes", "That hero is not in this castle.");
  const lobby: LobbyState = {
    id: input.id,
    code: input.code,
    hostProfileId: input.hostProfileId,
    settings: input.settings,
    partySize: input.partySize,
    seats: seatsFor(input.partySize),
    members: [{ profileId: input.hostProfileId, joinedAt: input.now, lastSeenAt: input.now }],
    status: "open",
    revision: 1,
    gameId: null,
    notice: null,
    createdAt: input.now,
  };
  unique.forEach((hero, index) => {
    const seat = lobby.seats[index]!;
    seat.characterId = hero;
    seat.profileId = input.hostProfileId;
    seat.local = index > 0;
    seat.ready = true;
  });
  return lobby;
}

function requireOpen(lobby: LobbyState): void {
  if (lobby.status !== "open") throw new MemoriesError("closed", "This lobby is not open.");
}

function requireMember(lobby: LobbyState, profileId: string): void {
  if (!lobby.members.some((member) => member.profileId === profileId)) throw new MemoriesError("lobby", "You are not in this lobby.", 403);
}

export function joinLobby(lobby: LobbyState, profileId: string, now: string): LobbyState {
  requireOpen(lobby);
  const next = clone(lobby);
  const member = next.members.find((entry) => entry.profileId === profileId);
  if (member) member.lastSeenAt = now;
  else next.members.push({ profileId, joinedAt: now, lastSeenAt: now });
  next.revision += 1;
  return next;
}

export function touchMember(lobby: LobbyState, profileId: string, now: string): LobbyState {
  const next = clone(lobby);
  const member = next.members.find((entry) => entry.profileId === profileId);
  if (member) member.lastSeenAt = now;
  return next;
}

export function selectCharacter(lobby: LobbyState, profileId: string, characterId: HeroId): LobbyState {
  requireOpen(lobby);
  requireMember(lobby, profileId);
  if (!HERO_ORDER.includes(characterId)) throw new MemoriesError("heroes", "That hero is not in this castle.");
  const held = lobby.seats.find((seat) => seat.profileId === profileId && !seat.local);
  if (held?.characterId === characterId) return lobby;
  const next = clone(lobby);
  const taken = next.seats.find((seat) => seat.characterId === characterId && seat.profileId !== profileId);
  if (taken) throw new MemoriesError("reserved", `${characterId} is already reserved.`, 409);
  const mine = next.seats.filter((seat) => seat.profileId === profileId && !seat.local);
  const localMine = next.seats.filter((seat) => seat.profileId === profileId && seat.local);
  if (localMine.some((seat) => seat.characterId === characterId)) throw new MemoriesError("reserved", "You are already playing that hero on this device.", 409);
  for (const seat of mine) {
    seat.characterId = null;
    seat.profileId = null;
    seat.ready = false;
  }
  const empty = next.seats.find((seat) => seat.profileId === null);
  const target = mine[0] && mine[0].profileId === null ? mine[0] : empty;
  if (!target) throw new MemoriesError("full", "Every character slot is taken.");
  target.characterId = characterId;
  target.profileId = profileId;
  target.ready = false;
  target.local = false;
  next.revision += 1;
  return next;
}

export function assignLocal(lobby: LobbyState, hostProfileId: string, characterId: HeroId): LobbyState {
  requireOpen(lobby);
  if (lobby.hostProfileId !== hostProfileId) throw new MemoriesError("host", "Only the host can assign a local hero.", 403);
  if (!HERO_ORDER.includes(characterId)) throw new MemoriesError("heroes", "That hero is not in this castle.");
  const next = clone(lobby);
  if (next.seats.some((seat) => seat.characterId === characterId)) throw new MemoriesError("reserved", "That hero is already reserved.", 409);
  const empty = next.seats.find((seat) => seat.profileId === null);
  if (!empty) throw new MemoriesError("full", "Every character slot is taken.");
  empty.characterId = characterId;
  empty.profileId = hostProfileId;
  empty.local = true;
  empty.ready = true;
  next.notice = null;
  next.revision += 1;
  return next;
}

export function releaseSeat(lobby: LobbyState, profileId: string, seatId: string): LobbyState {
  requireOpen(lobby);
  const next = clone(lobby);
  const seat = next.seats.find((entry) => entry.id === seatId);
  if (!seat || seat.profileId !== profileId && next.hostProfileId !== profileId) throw new MemoriesError("seat", "That seat is not yours.", 403);
  if (seat.profileId !== profileId && next.hostProfileId === profileId && seat.profileId && seat.profileId !== profileId) {
    throw new MemoriesError("seat", "The host cannot clear another player's confirmed hero.", 403);
  }
  seat.characterId = null;
  seat.profileId = null;
  seat.ready = false;
  seat.local = false;
  next.revision += 1;
  return next;
}

export function setReady(lobby: LobbyState, profileId: string, ready: boolean): LobbyState {
  requireOpen(lobby);
  requireMember(lobby, profileId);
  const next = clone(lobby);
  const seats = next.seats.filter((seat) => seat.profileId === profileId && !seat.local);
  if (seats.length === 0 || seats.some((seat) => !seat.characterId)) throw new MemoriesError("ready", "Choose a hero before readying.");
  for (const seat of seats) seat.ready = ready;
  next.revision += 1;
  return next;
}

export function updateLobbySettings(lobby: LobbyState, hostProfileId: string, settings: DigitalSettings, partySize: number): LobbyState {
  requireOpen(lobby);
  if (lobby.hostProfileId !== hostProfileId) throw new MemoriesError("host", "Only the host can change the adventure.", 403);
  if (partySize < 1 || partySize > 6) throw new MemoriesError("party", "An adventure has 1 to 6 characters.");
  const occupied = lobby.seats.filter((seat) => seat.profileId).length;
  if (partySize < occupied) throw new MemoriesError("party", "Release a hero before shrinking the party.");
  const next = clone(lobby);
  next.settings = settings;
  if (partySize > next.seats.length) {
    for (let index = next.seats.length; index < partySize; index += 1) {
      next.seats.push({ id: `s${index + 1}`, characterId: null, profileId: null, ready: false, local: false });
    }
  }
  if (partySize < next.seats.length) next.seats = next.seats.slice(0, partySize);
  next.partySize = partySize;
  for (const seat of next.seats) {
    if (seat.profileId && !seat.local) seat.ready = false;
  }
  next.notice = "The host changed the adventure. Confirm your hero again.";
  next.revision += 1;
  return next;
}

export function leaveLobby(lobby: LobbyState, profileId: string): LobbyState {
  requireOpen(lobby);
  if (profileId === lobby.hostProfileId) throw new MemoriesError("host", "The host closes the lobby instead of leaving.");
  const next = clone(lobby);
  next.members = next.members.filter((member) => member.profileId !== profileId);
  for (const seat of next.seats) {
    if (seat.profileId === profileId) {
      seat.profileId = null;
      seat.characterId = null;
      seat.ready = false;
      seat.local = false;
    }
  }
  next.revision += 1;
  return next;
}

export function closeLobby(lobby: LobbyState, hostProfileId: string): LobbyState {
  if (lobby.hostProfileId !== hostProfileId) throw new MemoriesError("host", "Only the host can close the lobby.", 403);
  const next = clone(lobby);
  next.status = "closed";
  next.revision += 1;
  return next;
}

export interface StartPlan {
  seats: { id: string; heroId: HeroId; controllerId: string; name?: string }[];
  playerCount: number;
  characterCount: number;
}

export function planStart(lobby: LobbyState, hostProfileId: string): StartPlan {
  requireOpen(lobby);
  if (lobby.hostProfileId !== hostProfileId) throw new MemoriesError("host", "Only the host can start.", 403);
  if (lobby.seats.some((seat) => !seat.characterId || !seat.profileId)) throw new MemoriesError("ready", "Every character slot needs a hero before the adventure starts.");
  const heroes = lobby.seats.map((seat) => seat.characterId);
  if (new Set(heroes).size !== heroes.length) throw new MemoriesError("reserved", "Two players cannot take the same hero.");
  for (const member of lobby.members) {
    if (member.profileId === hostProfileId) continue;
    const seats = lobby.seats.filter((seat) => seat.profileId === member.profileId && !seat.local);
    if (seats.length && seats.some((seat) => !seat.ready)) throw new MemoriesError("ready", "Everyone needs to ready before the host starts.");
  }
  const profiles = new Set(lobby.seats.map((seat) => seat.profileId));
  return {
    seats: lobby.seats.map((seat, index) => ({
      id: `p${index + 1}`,
      heroId: seat.characterId!,
      controllerId: seat.profileId!,
    })),
    playerCount: profiles.size,
    characterCount: lobby.seats.length,
  };
}

export function markStarting(lobby: LobbyState): LobbyState {
  const next = clone(lobby);
  next.status = "starting";
  next.revision += 1;
  return next;
}

export function markStarted(lobby: LobbyState, gameId: string): LobbyState {
  const next = clone(lobby);
  next.status = "started";
  next.gameId = gameId;
  next.revision += 1;
  return next;
}

export function reopenLobby(lobby: LobbyState, notice: string): LobbyState {
  const next = clone(lobby);
  next.status = "open";
  next.notice = notice;
  next.revision += 1;
  return next;
}

export function distinctPlayers(lobby: LobbyState): number {
  return new Set(lobby.seats.map((seat) => seat.profileId).filter(Boolean)).size;
}
