import { evaluateAchievements } from "@/lib/memories/achievements";
import { applyAwardNumbers, creditJournal, syncRewards } from "@/lib/memories/profile";
import type {
  AdventureJournal,
  DeviceRecord,
  LobbyState,
  ProfileRecord,
  RateBucket,
  RecoveryRecord,
  SessionLedger,
  StoredAward,
  TransferRecord,
} from "@/lib/memories/types";
import { RevisionConflict } from "@/lib/memories/types";

export interface MemoriesData {
  profiles: Record<string, ProfileRecord>;
  devices: Record<string, DeviceRecord>;
  links: { deviceId: string; profileId: string; linkedAt: string }[];
  recovery: RecoveryRecord[];
  transfers: TransferRecord[];
  awards: Record<string, StoredAward>;
  adventures: Record<string, AdventureJournal>;
  lobbies: Record<string, LobbyState>;
  ledgers: Record<string, SessionLedger>;
  rates: Record<string, RateBucket>;
}

export function emptyData(): MemoriesData {
  return { profiles: {}, devices: {}, links: [], recovery: [], transfers: [], awards: {}, adventures: {}, lobbies: {}, ledgers: {}, rates: {} };
}

function awardKey(profileId: string, awardId: string): string {
  return `${profileId}|${awardId}`;
}

function adventureKey(profileId: string, sessionKey: string): string {
  return `${profileId}|${sessionKey}`;
}

export interface MemoriesTx {
  getProfile(id: string): Promise<ProfileRecord | null>;
  profilesForDevice(deviceId: string): Promise<ProfileRecord[]>;
  saveProfile(profile: ProfileRecord): Promise<void>;
  deleteProfile(id: string): Promise<void>;
  getDeviceByHash(hash: string): Promise<DeviceRecord | null>;
  saveDevice(device: DeviceRecord): Promise<void>;
  link(deviceId: string, profileId: string, at: string): Promise<void>;
  unlink(deviceId: string, profileId: string): Promise<void>;
  devicesForProfile(profileId: string): Promise<DeviceRecord[]>;
  linked(deviceId: string, profileId: string): Promise<boolean>;
  saveRecovery(row: RecoveryRecord): Promise<void>;
  revokeRecovery(profileId: string, at: string): Promise<void>;
  recoveryByLookup(hash: string): Promise<RecoveryRecord | null>;
  saveTransfer(row: TransferRecord): Promise<void>;
  transferByLookup(hash: string): Promise<TransferRecord | null>;
  hasAward(profileId: string, awardId: string): Promise<boolean>;
  insertAward(award: StoredAward): Promise<void>;
  awardsFor(profileId: string, sessionKey: string): Promise<StoredAward[]>;
  getAdventure(profileId: string, sessionKey: string): Promise<AdventureJournal | null>;
  saveAdventure(journal: AdventureJournal): Promise<void>;
  listAdventures(profileId: string): Promise<AdventureJournal[]>;
  getLobby(id: string): Promise<LobbyState | null>;
  getLobbyByCode(code: string): Promise<LobbyState | null>;
  insertLobby(lobby: LobbyState): Promise<void>;
  saveLobby(lobby: LobbyState, expectedRevision: number): Promise<void>;
  getLedger(sessionId: string): Promise<SessionLedger | null>;
  saveLedger(ledger: SessionLedger): Promise<void>;
  rateLimit(bucket: string, limit: number, windowMs: number, now: number): Promise<boolean>;
  publicCodeTaken(code: string): Promise<boolean>;
  lobbyCodeTaken(code: string): Promise<boolean>;
}

export interface MemoriesRepository {
  readonly kind: "postgres" | "file" | "memory";
  readonly durable: boolean;
  transaction<T>(fn: (tx: MemoriesTx) => Promise<T>): Promise<T>;
}

export class MemoryRepository implements MemoriesRepository {
  readonly kind = "memory" as const;
  data: MemoriesData;
  private queue: Promise<unknown> = Promise.resolve();
  constructor(readonly durable = false, preload?: MemoriesData, private persist?: (data: MemoriesData) => Promise<void>) {
    this.data = preload ?? emptyData();
  }

  transaction<T>(fn: (tx: MemoriesTx) => Promise<T>): Promise<T> {
    const run = this.queue.then(async () => {
      const snapshot = structuredClone(this.data);
      try {
        const result = await fn(new MemoryTx(this.data));
        if (this.persist) await this.persist(this.data);
        return result;
      } catch (error) {
        this.data = snapshot;
        throw error;
      }
    });
    this.queue = run.then(() => undefined, () => undefined);
    return run;
  }
}

class MemoryTx implements MemoriesTx {
  constructor(private data: MemoriesData) {}

  async getProfile(id: string): Promise<ProfileRecord | null> {
    const profile = this.data.profiles[id];
    return profile && !profile.deletedAt ? structuredClone(profile) : null;
  }

  async profilesForDevice(deviceId: string): Promise<ProfileRecord[]> {
    return this.data.links
      .filter((link) => link.deviceId === deviceId)
      .map((link) => this.data.profiles[link.profileId])
      .filter((profile): profile is ProfileRecord => Boolean(profile && !profile.deletedAt))
      .map((profile) => structuredClone(profile));
  }

  async saveProfile(profile: ProfileRecord): Promise<void> {
    this.data.profiles[profile.id] = structuredClone(profile);
  }

  async deleteProfile(id: string): Promise<void> {
    delete this.data.profiles[id];
    this.data.links = this.data.links.filter((link) => link.profileId !== id);
    this.data.recovery = this.data.recovery.filter((row) => row.profileId !== id);
    this.data.transfers = this.data.transfers.filter((row) => row.profileId !== id);
  }

  async getDeviceByHash(hash: string): Promise<DeviceRecord | null> {
    return structuredClone(Object.values(this.data.devices).find((device) => device.secretHash === hash) ?? null);
  }

  async saveDevice(device: DeviceRecord): Promise<void> {
    this.data.devices[device.id] = structuredClone(device);
  }

  async link(deviceId: string, profileId: string, at: string): Promise<void> {
    if (!this.data.links.some((link) => link.deviceId === deviceId && link.profileId === profileId)) {
      this.data.links.push({ deviceId, profileId, linkedAt: at });
    }
  }

  async unlink(deviceId: string, profileId: string): Promise<void> {
    this.data.links = this.data.links.filter((link) => !(link.deviceId === deviceId && link.profileId === profileId));
  }

  async devicesForProfile(profileId: string): Promise<DeviceRecord[]> {
    const ids = new Set(this.data.links.filter((link) => link.profileId === profileId).map((link) => link.deviceId));
    return Object.values(this.data.devices).filter((device) => ids.has(device.id)).map((device) => structuredClone(device));
  }

  async linked(deviceId: string, profileId: string): Promise<boolean> {
    return this.data.links.some((link) => link.deviceId === deviceId && link.profileId === profileId);
  }

  async saveRecovery(row: RecoveryRecord): Promise<void> {
    const index = this.data.recovery.findIndex((entry) => entry.id === row.id);
    if (index >= 0) this.data.recovery[index] = structuredClone(row);
    else this.data.recovery.push(structuredClone(row));
  }

  async revokeRecovery(profileId: string, at: string): Promise<void> {
    for (const row of this.data.recovery) {
      if (row.profileId === profileId && !row.revokedAt) row.revokedAt = at;
    }
  }

  async recoveryByLookup(hash: string): Promise<RecoveryRecord | null> {
    return structuredClone(this.data.recovery.find((row) => row.lookupHash === hash && !row.revokedAt) ?? null);
  }

  async saveTransfer(row: TransferRecord): Promise<void> {
    const index = this.data.transfers.findIndex((entry) => entry.id === row.id);
    if (index >= 0) this.data.transfers[index] = structuredClone(row);
    else this.data.transfers.push(structuredClone(row));
  }

  async transferByLookup(hash: string): Promise<TransferRecord | null> {
    return structuredClone(this.data.transfers.find((row) => row.lookupHash === hash) ?? null);
  }

  async hasAward(profileId: string, awardId: string): Promise<boolean> {
    return Boolean(this.data.awards[awardKey(profileId, awardId)]);
  }

  async insertAward(award: StoredAward): Promise<void> {
    this.data.awards[awardKey(award.profileId, award.id)] = structuredClone(award);
  }

  async awardsFor(profileId: string, sessionKey: string): Promise<StoredAward[]> {
    return Object.values(this.data.awards).filter((award) => award.profileId === profileId && award.sessionKey === sessionKey).map((award) => structuredClone(award));
  }

  async getAdventure(profileId: string, sessionKey: string): Promise<AdventureJournal | null> {
    return structuredClone(this.data.adventures[adventureKey(profileId, sessionKey)] ?? null);
  }

  async saveAdventure(journal: AdventureJournal): Promise<void> {
    this.data.adventures[adventureKey(journal.profileId, journal.sessionKey)] = structuredClone(journal);
  }

  async listAdventures(profileId: string): Promise<AdventureJournal[]> {
    return Object.values(this.data.adventures)
      .filter((journal) => journal.profileId === profileId)
      .sort((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt))
      .map((journal) => structuredClone(journal));
  }

  async getLobby(id: string): Promise<LobbyState | null> {
    return structuredClone(this.data.lobbies[id] ?? null);
  }

  async getLobbyByCode(code: string): Promise<LobbyState | null> {
    return structuredClone(Object.values(this.data.lobbies).find((lobby) => lobby.code === code) ?? null);
  }

  async insertLobby(lobby: LobbyState): Promise<void> {
    this.data.lobbies[lobby.id] = structuredClone(lobby);
  }

  async saveLobby(lobby: LobbyState, expectedRevision: number): Promise<void> {
    const current = this.data.lobbies[lobby.id];
    if (!current || current.revision !== expectedRevision) throw new RevisionConflict();
    this.data.lobbies[lobby.id] = structuredClone(lobby);
  }

  async getLedger(sessionId: string): Promise<SessionLedger | null> {
    return structuredClone(this.data.ledgers[sessionId] ?? null);
  }

  async saveLedger(ledger: SessionLedger): Promise<void> {
    this.data.ledgers[ledger.sessionId] = structuredClone(ledger);
  }

  async rateLimit(bucket: string, limit: number, windowMs: number, now: number): Promise<boolean> {
    const current = this.data.rates[bucket];
    if (!current || current.resetAt <= now) {
      this.data.rates[bucket] = { count: 1, resetAt: now + windowMs };
      return true;
    }
    if (current.count >= limit) return false;
    current.count += 1;
    return true;
  }

  async publicCodeTaken(code: string): Promise<boolean> {
    return Object.values(this.data.profiles).some((profile) => profile.publicCode === code);
  }

  async lobbyCodeTaken(code: string): Promise<boolean> {
    return Object.values(this.data.lobbies).some((lobby) => lobby.code === code);
  }
}

export async function commitAwards(tx: MemoriesTx, profileId: string, awards: StoredAward[], now: string): Promise<StoredAward[]> {
  const profile = await tx.getProfile(profileId);
  if (!profile) return [];
  const fresh: StoredAward[] = [];
  for (const award of awards) {
    if (await tx.hasAward(profileId, award.id)) continue;
    applyAwardNumbers(profile, award, now);
    await tx.insertAward(award);
    fresh.push(award);
  }
  if (fresh.length) {
    syncRewards(profile, now);
    evaluateAchievements(profile, now);
    await tx.saveProfile(profile);
  }
  return fresh;
}

export async function commitJournal(tx: MemoriesTx, journal: AdventureJournal, now: string): Promise<AdventureJournal> {
  const existing = await tx.getAdventure(journal.profileId, journal.sessionKey);
  if (existing) return existing;
  const profile = await tx.getProfile(journal.profileId);
  if (!profile) return journal;
  const levelBefore = journal.levelBefore;
  creditJournal(profile, journal);
  syncRewards(profile, now);
  const completed = evaluateAchievements(profile, now);
  journal.achievements = [...new Set([...journal.achievements, ...completed])];
  journal.levelBefore = levelBefore;
  journal.levelAfter = profile.peakLevel;
  await tx.saveProfile(profile);
  await tx.saveAdventure(journal);
  return journal;
}
