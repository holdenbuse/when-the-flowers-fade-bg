/** Run against a disposable, migrated PostgreSQL database on localhost.
 * The test creates throwaway profiles and games. Do not point it at live data.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { commandDigital, createDigital, joinDigital, listDigital, readDigital, resetDigital } from "@/digital/server/sessions";
import { runSeed } from "@/digital/sim/policy";
import { createDevice } from "@/lib/memories/service";
import { memoriesRepository } from "@/lib/memories/runtime";
import { sqlClient } from "@/lib/server/db";

async function check() {
  const url = process.env.FLOWERS_TEST_DATABASE_URL;
  if (!url || !["localhost","127.0.0.1"].includes(new URL(url).hostname)) {
    throw new Error("Set FLOWERS_TEST_DATABASE_URL to a disposable, migrated local database.");
  }
  process.env.DATABASE_URL = url;
  const settings = { difficulty: 1, complexity: 1, durationRooms: 4 } as const;
  const sql = sqlClient();
  try {
    const { id } = await createDigital({ seed: "audit", controllerId: "a", heroes: ["orin"], open: 5, settings });
    const joins = await Promise.all(["b","c","d","e","f"].map(controller => joinDigital(id, controller)));
    assert.ok(joins.every(join => join.ok));
    assert.ok((await listDigital("f")).some(game => game.id === id));
    const replies = await Promise.all(Array.from({ length: 10 }, () =>
      commandDigital(id, "a", { id: "move", type: "move", roomId: "room-4" }, "p1")));
    assert.ok(replies.every(r => r.ok && r.view.commandCount === 1));
    assert.equal((await readDigital(id, "a"))?.commandCount, 1);
    await resetDigital(id, "a");
    assert.equal((await readDigital(id, "a"))?.generation, 1);

    const { profile } = await createDevice(memoriesRepository(), randomUUID(), "Local test", new Date().toISOString());
    const seed = "matrix-0";
    const session = await createDigital({ controllerId: profile.id, hostProfileId: profile.id, seed, settings, heroes: ["orin"] });
    const result = runSeed({ seed, settings, seats: [{ id: "p1", heroId: "orin", controllerId: profile.id }] });
    assert.equal(result.outcome?.kind, "victory");
    for (const { seatId, command } of result.script) {
      const response = await commandDigital(session.id, profile.id, command, seatId);
      assert.ok(response.ok, response.message);
    }
    const last = result.script.at(-1)!;
    assert.ok((await commandDigital(session.id, profile.id, last.command, last.seatId)).ok);
    const journals = await sql`select outcome from memories.adventures where profile_id = ${profile.id}`;
    assert.equal(journals.length, 1);
    assert.equal(journals[0]!.outcome, "victory");
    const awards = await sql`select award_id from memories.awards where profile_id = ${profile.id}`;
    assert.ok(awards.length > 0);
    console.log("Six seats, duplicate moves, reset and one recorded victory passed.");
  } finally {
    await sql.end();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
