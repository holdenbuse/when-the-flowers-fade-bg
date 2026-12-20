import { AsyncLocalStorage } from "node:async_hooks";
import type { TransactionSql } from "postgres";
import { sqlClient } from "@/lib/server/db";
import type { MemoriesRepository, MemoriesTx } from "@/lib/memories/repository";
import type {
  AdventureJournal,
  DeviceRecord,
  LobbyState,
  ProfileRecord,
  RecoveryRecord,
  SessionLedger,
  StoredAward,
  TransferRecord,
} from "@/lib/memories/types";
import { RevisionConflict } from "@/lib/memories/types";

const transaction = new AsyncLocalStorage<TransactionSql>();

export function inGameTransaction<T>(tx: TransactionSql, fn: () => Promise<T>): Promise<T> {
  return transaction.run(tx, fn);
}

export function adventureSql() {
  return transaction.getStore() ?? sqlClient();
}

interface Query {
  <T extends Record<string, unknown>[]>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T & { count: number }>;
  json(value: unknown): unknown;
}

function as<T>(value: unknown): T {
  return value as T;
}

export class PostgresRepository implements MemoriesRepository {
  readonly kind = "postgres" as const;
  readonly durable = true;

  async transaction<T>(fn: (tx: MemoriesTx) => Promise<T>): Promise<T> {
    const outer = transaction.getStore();
    if (outer) return outer.savepoint(async (tx) => fn(new PostgresTx(tx as unknown as Query)));
    const sql = sqlClient();
    return sql.begin(async (tx) => fn(new PostgresTx(tx as unknown as Query)));
  }
}

class PostgresTx implements MemoriesTx {
  constructor(private tx: Query) {}

  async getProfile(id: string): Promise<ProfileRecord | null> {
    const rows = await this.tx<{ document: ProfileRecord }[]>`
      select document from memories.profiles where id = ${id} and deleted_at is null
    `;
    return rows[0] ? as<ProfileRecord>(rows[0].document) : null;
  }

  async profilesForDevice(deviceId: string): Promise<ProfileRecord[]> {
    const rows = await this.tx<{ document: ProfileRecord }[]>`
      select profile.document
      from memories.device_profiles link
      join memories.profiles profile on profile.id = link.profile_id
      where link.device_id = ${deviceId} and profile.deleted_at is null
      order by link.linked_at
    `;
    return rows.map((row) => as<ProfileRecord>(row.document));
  }

  async saveProfile(profile: ProfileRecord): Promise<void> {
    await this.tx`
      insert into memories.profiles (id, public_code, display_name, created_at, deleted_at, account_xp, peak_level, preferences, equipped, lifetime, document)
      values (
        ${profile.id}, ${profile.publicCode}, ${profile.displayName}, ${profile.createdAt}, ${profile.deletedAt},
        ${profile.accountXp}, ${profile.peakLevel}, ${this.tx.json(profile.preferences)}, ${this.tx.json(profile.equipped)},
        ${this.tx.json(profile.lifetime)}, ${this.tx.json(profile)}
      )
      on conflict (id) do update set
        display_name = excluded.display_name,
        deleted_at = excluded.deleted_at,
        account_xp = excluded.account_xp,
        peak_level = excluded.peak_level,
        preferences = excluded.preferences,
        equipped = excluded.equipped,
        lifetime = excluded.lifetime,
        document = excluded.document
    `;
    await this.tx`delete from memories.mastery where profile_id = ${profile.id}`;
    for (const [characterId, mastery] of Object.entries(profile.mastery)) {
      await this.tx`
        insert into memories.mastery (profile_id, character_id, xp, peak_level, stats)
        values (${profile.id}, ${characterId}, ${mastery.xp}, ${mastery.peakLevel}, ${this.tx.json(mastery)})
      `;
    }
    await this.tx`delete from memories.achievements where profile_id = ${profile.id}`;
    for (const [achievementId, state] of Object.entries(profile.achievements)) {
      await this.tx`
        insert into memories.achievements (profile_id, achievement_id, progress, completed_at, ruleset_version)
        values (${profile.id}, ${achievementId}, ${this.tx.json(state)}, ${state.completedAt}, ${state.rulesetVersion})
      `;
    }
    await this.tx`delete from memories.cosmetics where profile_id = ${profile.id}`;
    for (const [cosmeticId, owned] of Object.entries(profile.cosmetics)) {
      await this.tx`
        insert into memories.cosmetics (profile_id, cosmetic_id, unlocked_at, source)
        values (${profile.id}, ${cosmeticId}, ${owned.unlockedAt}, ${owned.source})
      `;
    }
    await this.tx`delete from memories.discoveries where profile_id = ${profile.id}`;
    for (const discovery of Object.values(profile.discoveries)) {
      await this.tx`
        insert into memories.discoveries (profile_id, category, entry_id, discovered_at, ruleset_version)
        values (${profile.id}, ${discovery.category}, ${discovery.entryId}, ${discovery.at}, ${discovery.rulesetVersion})
      `;
    }
  }

  async deleteProfile(id: string): Promise<void> {
    await this.tx`delete from memories.profiles where id = ${id}`;
  }

  async getDeviceByHash(hash: string): Promise<DeviceRecord | null> {
    const rows = await this.tx<{ document: DeviceRecord }[]>`select document from memories.devices where secret_hash = ${hash}`;
    return rows[0] ? as<DeviceRecord>(rows[0].document) : null;
  }

  async saveDevice(device: DeviceRecord): Promise<void> {
    await this.tx`
      insert into memories.devices (id, secret_hash, label, created_at, last_seen_at, revoked_at, document)
      values (${device.id}, ${device.secretHash}, ${device.label}, ${device.createdAt}, ${device.lastSeenAt}, ${device.revokedAt}, ${this.tx.json(device)})
      on conflict (id) do update set
        label = excluded.label,
        last_seen_at = excluded.last_seen_at,
        revoked_at = excluded.revoked_at,
        document = excluded.document
    `;
  }

  async link(deviceId: string, profileId: string, at: string): Promise<void> {
    await this.tx`
      insert into memories.device_profiles (device_id, profile_id, linked_at)
      values (${deviceId}, ${profileId}, ${at})
      on conflict (device_id, profile_id) do nothing
    `;
  }

  async unlink(deviceId: string, profileId: string): Promise<void> {
    await this.tx`delete from memories.device_profiles where device_id = ${deviceId} and profile_id = ${profileId}`;
  }

  async devicesForProfile(profileId: string): Promise<DeviceRecord[]> {
    const rows = await this.tx<{ document: DeviceRecord }[]>`
      select device.document
      from memories.device_profiles link
      join memories.devices device on device.id = link.device_id
      where link.profile_id = ${profileId}
    `;
    return rows.map((row) => as<DeviceRecord>(row.document));
  }

  async linked(deviceId: string, profileId: string): Promise<boolean> {
    const rows = await this.tx<{ ok: number }[]>`
      select 1 as ok from memories.device_profiles where device_id = ${deviceId} and profile_id = ${profileId}
    `;
    return rows.length > 0;
  }

  async saveRecovery(row: RecoveryRecord): Promise<void> {
    await this.tx`
      insert into memories.recovery_credentials (id, profile_id, lookup_hash, secret_hash, created_at, revoked_at, failed_attempts, locked_until, document)
      values (${row.id}, ${row.profileId}, ${row.lookupHash}, ${row.secretHash}, ${row.createdAt}, ${row.revokedAt}, ${row.failedAttempts}, ${row.lockedUntil}, ${this.tx.json(row)})
      on conflict (id) do update set
        revoked_at = excluded.revoked_at,
        failed_attempts = excluded.failed_attempts,
        locked_until = excluded.locked_until,
        document = excluded.document
    `;
  }

  async revokeRecovery(profileId: string, at: string): Promise<void> {
    await this.tx`
      update memories.recovery_credentials
      set revoked_at = ${at},
          document = jsonb_set(document, '{revokedAt}', to_jsonb(${at}::text))
      where profile_id = ${profileId} and revoked_at is null
    `;
  }

  async recoveryByLookup(hash: string): Promise<RecoveryRecord | null> {
    const rows = await this.tx<{ document: RecoveryRecord }[]>`
      select document from memories.recovery_credentials where lookup_hash = ${hash} and revoked_at is null
    `;
    return rows[0] ? as<RecoveryRecord>(rows[0].document) : null;
  }

  async saveTransfer(row: TransferRecord): Promise<void> {
    await this.tx`
      insert into memories.transfer_codes (id, profile_id, lookup_hash, secret_hash, created_at, expires_at, used_at, created_by_device, document)
      values (${row.id}, ${row.profileId}, ${row.lookupHash}, ${row.secretHash}, ${row.createdAt}, ${row.expiresAt}, ${row.usedAt}, ${row.createdByDevice}, ${this.tx.json(row)})
      on conflict (id) do update set used_at = excluded.used_at, document = excluded.document
    `;
  }

  async transferByLookup(hash: string): Promise<TransferRecord | null> {
    const rows = await this.tx<{ document: TransferRecord }[]>`
      select document from memories.transfer_codes where lookup_hash = ${hash}
    `;
    return rows[0] ? as<TransferRecord>(rows[0].document) : null;
  }

  async hasAward(profileId: string, awardId: string): Promise<boolean> {
    const rows = await this.tx<{ ok: number }[]>`
      select 1 as ok from memories.awards where profile_id = ${profileId} and award_id = ${awardId}
    `;
    return rows.length > 0;
  }

  async insertAward(award: StoredAward): Promise<void> {
    await this.tx`
      insert into memories.awards (profile_id, award_id, session_key, kind, account_xp, document, created_at)
      values (${award.profileId}, ${award.id}, ${award.sessionKey}, ${award.kind}, ${award.accountXp}, ${this.tx.json(award)}, ${award.createdAt})
      on conflict (profile_id, award_id) do nothing
    `;
  }

  async awardsFor(profileId: string, sessionKey: string): Promise<StoredAward[]> {
    const rows = await this.tx<{ document: StoredAward }[]>`
      select document from memories.awards where profile_id = ${profileId} and session_key = ${sessionKey}
    `;
    return rows.map((row) => as<StoredAward>(row.document));
  }

  async getAdventure(profileId: string, sessionKey: string): Promise<AdventureJournal | null> {
    const rows = await this.tx<{ document: AdventureJournal }[]>`
      select document from memories.adventures where profile_id = ${profileId} and session_key = ${sessionKey}
    `;
    return rows[0] ? as<AdventureJournal>(rows[0].document) : null;
  }

  async saveAdventure(journal: AdventureJournal): Promise<void> {
    await this.tx`
      insert into memories.adventures (profile_id, session_key, session_id, outcome, started_at, completed_at, ruleset_version, document)
      values (${journal.profileId}, ${journal.sessionKey}, ${journal.sessionId}, ${journal.outcome}, ${journal.startedAt}, ${journal.completedAt}, ${journal.rulesetVersion}, ${this.tx.json(journal)})
      on conflict (profile_id, session_key) do update set document = excluded.document, outcome = excluded.outcome, completed_at = excluded.completed_at
    `;
  }

  async listAdventures(profileId: string): Promise<AdventureJournal[]> {
    const rows = await this.tx<{ document: AdventureJournal }[]>`
      select document from memories.adventures where profile_id = ${profileId} order by completed_at desc nulls last limit 80
    `;
    return rows.map((row) => as<AdventureJournal>(row.document));
  }

  async getLobby(id: string): Promise<LobbyState | null> {
    const rows = await this.tx<{ document: LobbyState }[]>`select document from memories.lobbies where id = ${id}`;
    return rows[0] ? as<LobbyState>(rows[0].document) : null;
  }

  async getLobbyByCode(code: string): Promise<LobbyState | null> {
    const rows = await this.tx<{ document: LobbyState }[]>`select document from memories.lobbies where code = ${code}`;
    return rows[0] ? as<LobbyState>(rows[0].document) : null;
  }

  async insertLobby(lobby: LobbyState): Promise<void> {
    await this.tx`
      insert into memories.lobbies (id, code, host_profile_id, status, revision, game_id, document)
      values (${lobby.id}, ${lobby.code}, ${lobby.hostProfileId}, ${lobby.status}, ${lobby.revision}, ${lobby.gameId}, ${this.tx.json(lobby)})
    `;
  }

  async saveLobby(lobby: LobbyState, expectedRevision: number): Promise<void> {
    const rows = await this.tx`
      update memories.lobbies
      set status = ${lobby.status}, revision = ${lobby.revision}, game_id = ${lobby.gameId}, document = ${this.tx.json(lobby)}
      where id = ${lobby.id} and revision = ${expectedRevision}
    `;
    if (rows.count === 0) throw new RevisionConflict();
  }

  async getLedger(sessionId: string): Promise<SessionLedger | null> {
    const rows = await this.tx<{ document: SessionLedger }[]>`select document from memories.ledgers where session_id = ${sessionId}`;
    return rows[0] ? as<SessionLedger>(rows[0].document) : null;
  }

  async saveLedger(ledger: SessionLedger): Promise<void> {
    await this.tx`
      insert into memories.ledgers (session_id, document)
      values (${ledger.sessionId}, ${this.tx.json(ledger)})
      on conflict (session_id) do update set document = excluded.document
    `;
    await this.tx`delete from memories.assignments where session_id = ${ledger.sessionId}`;
    for (const assignment of ledger.assignments) {
      await this.tx`
        insert into memories.assignments (id, session_id, profile_id, character_id, seat_id, started_at, ended_at)
        values (gen_random_uuid(), ${ledger.sessionId}, ${assignment.profileId}, ${assignment.characterId}, ${assignment.seatId}, ${assignment.startedAt}, ${assignment.endedAt})
      `;
    }
  }

  async rateLimit(bucket: string, limit: number, windowMs: number, now: number): Promise<boolean> {
    const reset = new Date(now + windowMs).toISOString();
    const rows = await this.tx<{ hit_count: number; reset_at: string }[]>`
      select hit_count, reset_at from memories.rate_limits where bucket = ${bucket} for update
    `;
    const current = rows[0];
    if (!current || Date.parse(current.reset_at) <= now) {
      await this.tx`
        insert into memories.rate_limits (bucket, hit_count, reset_at)
        values (${bucket}, 1, ${reset})
        on conflict (bucket) do update set hit_count = 1, reset_at = excluded.reset_at
      `;
      return true;
    }
    if (current.hit_count >= limit) return false;
    await this.tx`update memories.rate_limits set hit_count = hit_count + 1 where bucket = ${bucket}`;
    return true;
  }

  async publicCodeTaken(code: string): Promise<boolean> {
    const rows = await this.tx<{ ok: number }[]>`select 1 as ok from memories.profiles where public_code = ${code}`;
    return rows.length > 0;
  }

  async lobbyCodeTaken(code: string): Promise<boolean> {
    const rows = await this.tx<{ ok: number }[]>`select 1 as ok from memories.lobbies where code = ${code}`;
    return rows.length > 0;
  }
}
