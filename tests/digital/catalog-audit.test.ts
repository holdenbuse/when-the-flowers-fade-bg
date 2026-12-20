import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { BOSSES } from "@/content/bosses/catalog";
import { ENEMIES } from "@/content/enemies/catalog";
import { CARDS, CARD_BY_ID } from "@/digital/content/cards";
import { BOSS_TACTICS } from "@/digital/content/boss-tactics";
import { applyCommand, createGame, zonesOf } from "@/digital/engine/game";
import { applyCorruption } from "@/digital/engine/ops";
import type { CardDef, Command } from "@/digital/engine/types";
import { enemyIllustration } from "@/lib/presentation/enemies";

function exercise(def: CardDef, prepared: boolean) {
  const s = createGame({
    seed: "catalog", settings: { difficulty: 3, complexity: 5, durationRooms: 4 },
    seats: [{ id: "p1", heroId: def.owner ?? "orin", controllerId: "audit" }],
    fixture: { enemies: [{ defId: "N01", hp: 60 }] },
  });
  const p = s.players[0]!;
  const foe = s.enemies[0]!;
  const cardIid = p.hand[0]!;
  s.cards[cardIid]!.defId = def.id;
  p.hp = 5;
  p.essence = 10;
  p.ap = 5;
  p.mana = 5;
  s.harmony = prepared ? 6 : 3;
  if (prepared) {
    p.recorded = "Damage";
    p.ward = p.fate = p.momentum = p.petal = 2;
    foe.marks = { growth: 2, radiance: 2, resonance: 2 };
  }
  foe.intention = { actionId: "A01", text: "Strike", targetIds: [p.id], global: false };
  let cmd: Command = { id: "cast", type: "play", cardIid, enemyId: foe.id, allyId: p.id, choiceId: p.hand[1] };
  if (def.timing === "reaction") {
    s.phase = "enemy";
    s.enemyQueue = [foe.id];
    s.pending = { kind: "reaction", prompt: "React", seatIds: [p.id], passed: [], cursor: 0, enemyId: foe.id, actionId: "A01", targetIds: [p.id] };
    cmd = { id: "react", type: "react", cardIid };
  }
  if (def.kind === "corruption") {
    applyCorruption(s, p, def);
    expect(s.log.some(e => e.type === "corruption" && e.sourceId === def.id)).toBe(true);
    return "on draw";
  }
  const result = applyCommand(s, cmd, p.id);
  expect(result.ok, def.id + " " + result.message).toBe(true);
  const { state, events } = result;
  expect(events.some(e => e.type === "pay" && e.sourceId === def.id), def.id).toBe(true);
  expect(zonesOf(state), def.id).toBe(Object.keys(state.cards).length);
  const h = state.players[0]!;
  for (const n of [h.hp,h.ward,h.ap,h.mana,h.essence,state.harmony,state.enemies[0]!.hp]) {
    expect(Number.isInteger(n) && n >= 0, def.id).toBe(true);
  }
  if (def.kind === "equipment") {
    expect(h.equipped).toContain(cardIid);
    const trigger = { id: "use", type: "trigger", cardIid, enemyId: foe.id, allyId: p.id } as const;
    expect(applyCommand(state, trigger, p.id).ok).toBe(false);
    if (!def.auto && def.id !== "ARTI-14") {
      state.cards[cardIid]!.usedThisRound = false;
      if (def.id === "ARTI-17") {
        expect(applyCommand(state, trigger, p.id).ok).toBe(false);
        state.cards[cardIid]!.echo = true;
      }
      const use = applyCommand(state, trigger, p.id);
      expect(use.ok, def.id + " " + use.message).toBe(true);
      expect(applyCommand(use.state, { ...trigger, id: "again" }, p.id).ok).toBe(false);
    }
  }
  if (def.kind === "enchant") expect(state.cards[cardIid]!.attachedTo).toBe(p.hand[1]);
  return [...new Set(events.map(e => e.type).filter(t => t !== "pay")), ...(state.pending ? [state.pending.kind] : [])].join(" ");
}

it("checks each spell, reaction, equipment item, enchantment and corruption", () => {
  expect(CARD_BY_ID.size).toBe(CARDS.length);
  const rows = CARDS.map(def => {
    for (const n of [def.ap, def.mana, def.essence, def.price]) expect(Number.isInteger(n) && n >= 0, def.id).toBe(true);
    if (def.replaces) expect(CARD_BY_ID.get(def.replaces)?.owner).toBe(def.owner);
    return { ...def, plain: exercise(def, false), prepared: exercise(def, true) };
  });
  if (process.env.FLOWERS_CATALOG) {
    mkdirSync(".data", { recursive: true });
    writeFileSync(".data/catalog.json", JSON.stringify(rows));
  }
});

it("pairs every boss with distinct phase tactics and supplies illustrations for the full bestiary", () => {
  expect(Object.keys(BOSS_TACTICS).sort()).toEqual(BOSSES.filter(b => b.id !== "hollow-king").map(b => b.id).sort());
  expect(new Set(Object.values(BOSS_TACTICS).map(pair => pair.join("/"))).size).toBe(BOSSES.length - 1);
  for (const e of [...BOSSES, ...ENEMIES]) {
    const path = enemyIllustration({ artKey: "artKey" in e ? e.artKey : "", defId: e.id, boss: !("artKey" in e) });
    expect(existsSync("public" + path), e.id).toBe(true);
  }
});
