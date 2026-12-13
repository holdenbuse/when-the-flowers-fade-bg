import { randomUUID } from "node:crypto";
import type { DigitalSettings, HeroId } from "@/digital/engine/types";
import { evaluateAchievements } from "@/lib/memories/achievements";
import { DISPLAY_NAME_MAX, RATE_WINDOW_MS, RECOVERY_ATTEMPT_LIMIT, RECOVERY_LOCK_MS, TRANSFER_ATTEMPT_LIMIT, TRANSFER_TTL_MS } from "@/lib/memories/config";
import { isEquippable, cosmeticById } from "@/lib/memories/definitions";
import { FAMILIAR_UNLOCK, familiarById } from "@/lib/presentation/wardrobe";
import { assignLocal, closeLobby, createLobby, joinLobby, leaveLobby, releaseSeat, selectCharacter, setReady, updateLobbySettings } from "@/lib/memories/lobby";
import { createProfile } from "@/lib/memories/profile";
import type { MemoriesRepository, MemoriesTx } from "@/lib/memories/repository";
import { forgetDeviceLink, recallDeviceLink, rememberDeviceLink } from "@/lib/memories/device-link";
import { deviceHash, dummyVerify, generateCode, groupCode, hashSecret, lookupHash, normalizeCode, verifySecret } from "@/lib/memories/security";
import type { DeviceRecord, LobbyState, ProfileRecord } from "@/lib/memories/types";
import { HERO_IDS } from "@/lib/memories/types";
import { MemoriesError, RevisionConflict } from "@/lib/memories/types";

const DURATIONS = new Set([4, 6, 10, 15, 20]);

export function readSettings(input: unknown): DigitalSettings {
  const value = input as Partial<DigitalSettings> | null;
  const difficulty = value?.difficulty;
  const complexity = value?.complexity;
  const durationRooms = value?.durationRooms;
  if (difficulty !== 1 && difficulty !== 2 && difficulty !== 3 && difficulty !== 4 && difficulty !== 5) throw new MemoriesError("settings", "Choose a difficulty.");
  if (complexity !== 1 && complexity !== 2 && complexity !== 3 && complexity !== 4 && complexity !== 5) throw new MemoriesError("settings", "Choose a collection depth.");
  if (typeof durationRooms !== "number" || !DURATIONS.has(durationRooms)) throw new MemoriesError("settings", "Choose an adventure length.");
  return { difficulty, complexity, durationRooms: durationRooms as DigitalSettings["durationRooms"] };
}

export function readName(input: string): string {
  const name = input.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > DISPLAY_NAME_MAX) throw new MemoriesError("name", `Use 1 to ${DISPLAY_NAME_MAX} characters.`);
  if (!/^[\p{L}\p{N} '.-]+$/u.test(name)) throw new MemoriesError("name", "Use letters, numbers, spaces, apostrophes, or hyphens.");
  return name;
}

async function freshProfile(tx: MemoriesTx, now: string): Promise<ProfileRecord> {
  let code = generateCode(8);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (!(await tx.publicCodeTaken(code))) break;
    code = generateCode(8);
  }
  const profile = createProfile(randomUUID(), code, now);
  evaluateAchievements(profile, now);
  await tx.saveProfile(profile);
  return profile;
}

async function retry<T>(fn: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      if (!(error instanceof RevisionConflict)) throw error;
      last = error;
    }
  }
  throw last;
}

async function reviveDevice(tx: MemoriesTx, token: string, now: string): Promise<DeviceRecord | null> {
  const link = await recallDeviceLink(deviceHash(token));
  if (!link?.profileIds.length) return null;
  const device: DeviceRecord = { id: randomUUID(), secretHash: deviceHash(token), label: "This browser", createdAt: now, lastSeenAt: now, revokedAt: null };
  await tx.saveDevice(device);
  for (const profileId of link.profileIds) {
    let profile = await tx.getProfile(profileId);
    if (!profile) {
      let code = generateCode(8);
      for (let attempt = 0; attempt < 6; attempt += 1) {
        if (!(await tx.publicCodeTaken(code))) break;
        code = generateCode(8);
      }
      profile = createProfile(profileId, code, now);
      evaluateAchievements(profile, now);
      await tx.saveProfile(profile);
    }
    await tx.link(device.id, profile.id, now);
  }
  return device;
}

export async function openSession(repo: MemoriesRepository, token: string, activeProfileId: string | null, now: string): Promise<{ missing: true } | { revoked: true } | { device: DeviceRecord; profile: ProfileRecord; profiles: ProfileRecord[]; created: boolean }> {
  return repo.transaction(async (tx) => {
    let device = await tx.getDeviceByHash(deviceHash(token));
    if (device?.revokedAt) return { revoked: true };
    if (!device && !repo.durable) device = await reviveDevice(tx, token, now);
    if (!device) return { missing: true };
    device.lastSeenAt = now;
    await tx.saveDevice(device);
    let profiles = await tx.profilesForDevice(device.id);
    let created = false;
    if (profiles.length === 0) {
      const profile = await freshProfile(tx, now);
      await tx.link(device.id, profile.id, now);
      profiles = [profile];
      created = true;
    }
    const profile = profiles.find((entry) => entry.id === activeProfileId) ?? profiles[0]!;
    return { device, profile, profiles, created };
  });
}

export async function createDevice(repo: MemoriesRepository, token: string, label: string, now: string): Promise<{ device: DeviceRecord; profile: ProfileRecord }> {
  const created = await repo.transaction(async (tx) => {
    const device: DeviceRecord = { id: randomUUID(), secretHash: deviceHash(token), label, createdAt: now, lastSeenAt: now, revokedAt: null };
    await tx.saveDevice(device);
    const profile = await freshProfile(tx, now);
    await tx.link(device.id, profile.id, now);
    return { device, profile };
  });
  await rememberDeviceLink(deviceHash(token), created.profile.id);
  return created;
}

export async function createAnotherProfile(repo: MemoriesRepository, token: string, now: string): Promise<ProfileRecord> {
  const profile = await repo.transaction(async (tx) => {
    const device = await requireDevice(tx, token);
    const profile = await freshProfile(tx, now);
    await tx.link(device.id, profile.id, now);
    return profile;
  });
  await rememberDeviceLink(deviceHash(token), profile.id);
  return profile;
}

async function requireDevice(tx: MemoriesTx, token: string): Promise<DeviceRecord> {
  const device = await tx.getDeviceByHash(deviceHash(token));
  if (!device || device.revokedAt) throw new MemoriesError("device", "This browser is not linked to a profile.", 401);
  return device;
}

async function requireOwned(tx: MemoriesTx, token: string, profileId: string): Promise<{ device: DeviceRecord; profile: ProfileRecord }> {
  const device = await requireDevice(tx, token);
  if (!(await tx.linked(device.id, profileId))) throw new MemoriesError("profile", "That profile is not on this device.", 403);
  const profile = await tx.getProfile(profileId);
  if (!profile) throw new MemoriesError("profile", "That profile is not on this device.", 403);
  return { device, profile };
}

export async function updateProfile(repo: MemoriesRepository, token: string, profileId: string, patch: { displayName?: string; portraitId?: string; preferences?: Partial<ProfileRecord["preferences"]>; equipped?: Partial<ProfileRecord["equipped"]> }, now: string): Promise<ProfileRecord> {
  return repo.transaction(async (tx) => {
    const { profile } = await requireOwned(tx, token, profileId);
    if (patch.displayName !== undefined) profile.displayName = readName(patch.displayName);
    if (patch.preferences) profile.preferences = { ...profile.preferences, ...patch.preferences };
    if (patch.portraitId) {
      if (!profile.cosmetics[patch.portraitId] || cosmeticById(patch.portraitId)?.category !== "portrait") throw new MemoriesError("portrait", "That portrait is not available.");
      profile.equipped.portraitId = patch.portraitId;
    }
    if (patch.equipped) {
      const next = { ...profile.equipped, ...patch.equipped };
      if (next.titleId && !canWear(profile, next.titleId, "title")) throw new MemoriesError("equip", "That title is not available.");
      if (next.backgroundId && !canWear(profile, next.backgroundId, "background")) throw new MemoriesError("equip", "That background is not available.");
      if (next.borderId && !canWear(profile, next.borderId, "border")) throw new MemoriesError("equip", "That border is not available.");
      if (next.cardBackId && !canWear(profile, next.cardBackId, "card-back")) throw new MemoriesError("equip", "That card back is not available.");
      if (next.themeId && !canWear(profile, next.themeId, "theme")) throw new MemoriesError("equip", "That theme is not available.");
      if (next.cursorId && !canWear(profile, next.cursorId, "cursor")) throw new MemoriesError("equip", "That cursor is not available.");
      if (next.badgeIds) {
        if (next.badgeIds.length > 3) throw new MemoriesError("equip", "Feature up to 3 badges.");
        for (const id of next.badgeIds) if (!canWear(profile, id, "badge")) throw new MemoriesError("equip", "That badge is not available.");
      }
      if (patch.equipped.outfits) {
        const outfits = { ...(profile.equipped.outfits ?? {}) };
        for (const [hero, id] of Object.entries(patch.equipped.outfits)) {
          if (!HERO_IDS.includes(hero as HeroId)) throw new MemoriesError("equip", "That hero is not in this adventure.");
          if (!id) {
            delete outfits[hero as HeroId];
            continue;
          }
          if (!canWear(profile, id, "outfit")) throw new MemoriesError("equip", "That outfit is not available.");
          if (cosmeticById(id)?.characterId !== hero) throw new MemoriesError("equip", "That outfit belongs to another hero.");
          outfits[hero as HeroId] = id;
        }
        next.outfits = outfits;
      }
      if (patch.equipped.familiarId) {
        if (!familiarById(patch.equipped.familiarId)) throw new MemoriesError("equip", "That familiar is not in the wardrobe.");
        if (!profile.cosmetics[FAMILIAR_UNLOCK]) throw new MemoriesError("equip", "Tilly's familiar wardrobe opens with Best Friends Forever.");
      }
      profile.equipped = next;
    }
    profile.equipped.badgeIds = profile.equipped.badgeIds.slice(0, 3);
    await tx.saveProfile(profile);
    void now;
    return profile;
  });
}

function canWear(profile: ProfileRecord, id: string, category: string): boolean {
  const def = cosmeticById(id);
  return Boolean(def && def.category === category && profile.cosmetics[id] && isEquippable(def));
}

export async function removeProfile(repo: MemoriesRepository, token: string, profileId: string, confirmation: string): Promise<void> {
  if (confirmation !== "DELETE") throw new MemoriesError("confirm", "Type DELETE to remove this profile.");
  await repo.transaction(async (tx) => {
    await requireOwned(tx, token, profileId);
    await tx.deleteProfile(profileId);
  });
}

export async function issueRecovery(repo: MemoriesRepository, token: string, profileId: string, now: string): Promise<string> {
  const secret = generateCode(20);
  await repo.transaction(async (tx) => {
    await requireOwned(tx, token, profileId);
    await tx.revokeRecovery(profileId, now);
    await tx.saveRecovery({
      id: randomUUID(),
      profileId,
      lookupHash: lookupHash(secret),
      secretHash: hashSecret(secret),
      createdAt: now,
      revokedAt: null,
      failedAttempts: 0,
      lockedUntil: null,
    });
  });
  return groupCode(secret, 4);
}

export async function recoverProfile(repo: MemoriesRepository, token: string, credential: string, ip: string, now: string): Promise<ProfileRecord> {
  const secret = normalizeCode(credential);
  const profile = await repo.transaction(async (tx) => {
    const device = await requireDevice(tx, token);
    const allowed = await tx.rateLimit(`recover:${device.id}`, RECOVERY_ATTEMPT_LIMIT, RATE_WINDOW_MS, Date.parse(now));
    const allowedIp = await tx.rateLimit(`recover-ip:${ip}`, RECOVERY_ATTEMPT_LIMIT, RATE_WINDOW_MS, Date.parse(now));
    if (!allowed || !allowedIp) throw new MemoriesError("rate", "Too many recovery attempts. Wait and try again.", 429);
    const row = await tx.recoveryByLookup(lookupHash(secret));
    if (!row) {
      dummyVerify();
      throw new MemoriesError("recovery", "That recovery credential was not accepted.", 403);
    }
    if (row.lockedUntil && Date.parse(row.lockedUntil) > Date.parse(now)) throw new MemoriesError("recovery", "Recovery is paused after too many attempts.", 429);
    if (!verifySecret(secret, row.secretHash)) {
      row.failedAttempts += 1;
      if (row.failedAttempts >= 5) row.lockedUntil = new Date(Date.parse(now) + RECOVERY_LOCK_MS).toISOString();
      await tx.saveRecovery(row);
      throw new MemoriesError("recovery", "That recovery credential was not accepted.", 403);
    }
    const profile = await tx.getProfile(row.profileId);
    if (!profile) throw new MemoriesError("recovery", "That recovery credential was not accepted.", 403);
    row.failedAttempts = 0;
    row.lockedUntil = null;
    await tx.saveRecovery(row);
    await tx.link(device.id, profile.id, now);
    return profile;
  });
  await rememberDeviceLink(deviceHash(token), profile.id);
  return profile;
}

export async function issueTransfer(repo: MemoriesRepository, token: string, profileId: string, now: string): Promise<{ code: string; expiresAt: string }> {
  const secret = generateCode(10);
  const expiresAt = new Date(Date.parse(now) + TRANSFER_TTL_MS).toISOString();
  await repo.transaction(async (tx) => {
    const { device } = await requireOwned(tx, token, profileId);
    await tx.saveTransfer({
      id: randomUUID(),
      profileId,
      lookupHash: lookupHash(`transfer:${secret}`),
      secretHash: hashSecret(secret),
      createdAt: now,
      expiresAt,
      usedAt: null,
      createdByDevice: device.id,
    });
  });
  return { code: groupCode(secret, 5), expiresAt };
}

export async function redeemTransfer(repo: MemoriesRepository, token: string, code: string, ip: string, now: string): Promise<ProfileRecord> {
  const secret = normalizeCode(code);
  const linked = await repo.transaction(async (tx) => {
    const device = await requireDevice(tx, token);
    const allowed = await tx.rateLimit(`transfer:${device.id}`, TRANSFER_ATTEMPT_LIMIT, RATE_WINDOW_MS, Date.parse(now));
    const allowedIp = await tx.rateLimit(`transfer-ip:${ip}`, TRANSFER_ATTEMPT_LIMIT, RATE_WINDOW_MS, Date.parse(now));
    if (!allowed || !allowedIp) throw new MemoriesError("rate", "Too many link attempts. Wait and try again.", 429);
    const row = await tx.transferByLookup(lookupHash(`transfer:${secret}`));
    if (!row || row.usedAt || Date.parse(row.expiresAt) <= Date.parse(now) || !verifySecret(secret, row.secretHash)) {
      throw new MemoriesError("transfer", "That transfer code is expired or already used.", 403);
    }
    row.usedAt = now;
    await tx.saveTransfer(row);
    const profile = await tx.getProfile(row.profileId);
    if (!profile) throw new MemoriesError("transfer", "That transfer code is expired or already used.", 403);
    await tx.link(device.id, profile.id, now);
    return profile;
  });
  await rememberDeviceLink(deviceHash(token), linked.id);
  return linked;
}

export async function revokeDevice(repo: MemoriesRepository, token: string, profileId: string, deviceId: string, now: string): Promise<void> {
  const hash = await repo.transaction(async (tx) => {
    const { device } = await requireOwned(tx, token, profileId);
    const target = (await tx.devicesForProfile(profileId)).find((entry) => entry.id === deviceId);
    if (!target) throw new MemoriesError("device", "That device is not linked.", 404);
    target.revokedAt = now;
    await tx.saveDevice(target);
    await tx.unlink(target.id, profileId);
    void device;
    return target.secretHash;
  });
  await forgetDeviceLink(hash);
}

export async function openLobby(repo: MemoriesRepository, profileId: string, settings: DigitalSettings, partySize: number, hostCharacters: HeroId[], now: string): Promise<LobbyState> {
  return repo.transaction(async (tx) => {
    let code = generateCode(6);
    for (let attempt = 0; attempt < 6; attempt += 1) {
      if (!(await tx.lobbyCodeTaken(code))) break;
      code = generateCode(6);
    }
    const lobby = createLobby({ id: randomUUID(), code, hostProfileId: profileId, settings, partySize, hostCharacters, now });
    await tx.insertLobby(lobby);
    return lobby;
  });
}

async function mutateLobby(repo: MemoriesRepository, code: string, mutate: (lobby: LobbyState) => LobbyState): Promise<LobbyState> {
  return retry(() => repo.transaction(async (tx) => {
    const lobby = await tx.getLobbyByCode(code.toUpperCase());
    if (!lobby) throw new MemoriesError("lobby", "That join code did not open a lobby.", 404);
    const next = mutate(lobby);
    if (next === lobby) return lobby;
    await tx.saveLobby(next, lobby.revision);
    return next;
  }));
}

export function lobbyCode(code: string): string {
  return normalizeCode(code);
}

export async function enterLobby(repo: MemoriesRepository, code: string, profileId: string, now: string): Promise<LobbyState> {
  return retry(() => repo.transaction(async (tx) => {
    const lobby = await tx.getLobbyByCode(lobbyCode(code));
    if (!lobby) throw new MemoriesError("lobby", "That join code did not open a lobby.", 404);
    if (lobby.status !== "open") {
      if (!lobby.members.some((member) => member.profileId === profileId)) throw new MemoriesError("closed", "This lobby is not open.", 403);
      return lobby;
    }
    const next = joinLobby(lobby, profileId, now);
    await tx.saveLobby(next, lobby.revision);
    return next;
  }));
}

export async function chooseHero(repo: MemoriesRepository, code: string, profileId: string, hero: HeroId): Promise<LobbyState> {
  return mutateLobby(repo, lobbyCode(code), (lobby) => selectCharacter(lobby, profileId, hero));
}

export async function addLocalHero(repo: MemoriesRepository, code: string, profileId: string, hero: HeroId): Promise<LobbyState> {
  return mutateLobby(repo, lobbyCode(code), (lobby) => assignLocal(lobby, profileId, hero));
}

export async function clearSeat(repo: MemoriesRepository, code: string, profileId: string, seatId: string): Promise<LobbyState> {
  return mutateLobby(repo, lobbyCode(code), (lobby) => releaseSeat(lobby, profileId, seatId));
}

export async function readyHero(repo: MemoriesRepository, code: string, profileId: string, ready: boolean): Promise<LobbyState> {
  return mutateLobby(repo, lobbyCode(code), (lobby) => setReady(lobby, profileId, ready));
}

export async function configureLobby(repo: MemoriesRepository, code: string, profileId: string, settings: DigitalSettings, partySize: number): Promise<LobbyState> {
  return mutateLobby(repo, lobbyCode(code), (lobby) => updateLobbySettings(lobby, profileId, settings, partySize));
}

export async function exitLobby(repo: MemoriesRepository, code: string, profileId: string): Promise<LobbyState> {
  return mutateLobby(repo, lobbyCode(code), (lobby) => leaveLobby(lobby, profileId));
}

export async function shutLobby(repo: MemoriesRepository, code: string, profileId: string): Promise<LobbyState> {
  return mutateLobby(repo, lobbyCode(code), (lobby) => closeLobby(lobby, profileId));
}

export async function loadLobby(repo: MemoriesRepository, code: string, profileId: string, now: string): Promise<LobbyState | null> {
  return repo.transaction(async (tx) => {
    const lobby = await tx.getLobbyByCode(lobbyCode(code));
    if (!lobby || !lobby.members.some((member) => member.profileId === profileId)) return null;
    if (lobby.status !== "open") return lobby;
    const next = touchLobby(lobby, profileId, now);
    await tx.saveLobby(next, lobby.revision);
    return next;
  });
}

function touchLobby(lobby: LobbyState, profileId: string, now: string): LobbyState {
  const next = structuredClone(lobby);
  const member = next.members.find((entry) => entry.profileId === profileId);
  if (member) member.lastSeenAt = now;
  return next;
}

export async function latestJournal(repo: MemoriesRepository, profileId: string, sessionId: string) {
  return repo.transaction(async (tx) => {
    const adventures = await tx.listAdventures(profileId);
    return adventures.find((journal) => journal.sessionId === sessionId) ?? null;
  });
}

export async function activateProfile(repo: MemoriesRepository, token: string, profileId: string): Promise<ProfileRecord> {
  return repo.transaction(async (tx) => {
    const { profile } = await requireOwned(tx, token, profileId);
    return profile;
  });
}
