import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(new URL("../../supabase/migrations/0001_session_authority.sql", import.meta.url), "utf8");

describe("session authority migration", () => {
  it("keeps writes on the server and publishes only the snapshot", () => {
    for (const table of [
      "sessions",
      "memberships",
      "players",
      "rooms",
      "edges",
      "enemy_instances",
      "intentions",
      "treasures",
      "action_log",
      "applied_commands",
      "session_public_snapshots",
      "session_backups",
    ]) {
      expect(sql).toContain(`public.${table}`);
    }
    expect(sql).toContain("enable row level security");
    expect(sql).toContain("revoke all on all tables in schema public from anon, authenticated");
    expect(sql).toContain("revoke all on function private.save_bucket(jsonb) from public, anon, authenticated");
    expect(sql).toContain("players_one_character");
    expect(sql).toContain("command_id_reused");
    expect(sql).toContain("revision_conflict");
    expect(sql).toContain("grant select on public.session_public_snapshots to authenticated");
  });
});
