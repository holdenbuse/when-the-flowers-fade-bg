import { ENEMIES } from "@/content/enemies/catalog";
import { CARD_BY_ID } from "@/digital/content/cards";
import type { Command, GameEvent, GameState, HeroId, PlayerState } from "@/digital/engine/types";
import { categoriesForCard } from "@/lib/memories/collection";
import { DIFFICULTY_MULTIPLIERS, MASTERY_XP_PERCENT, PLAYTIME_CAP_MS, XP_REWARDS } from "@/lib/memories/config";
import type { AwardCharacter, SessionLedger, StoredAward } from "@/lib/memories/types";
import { HERO_IDS } from "@/lib/memories/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isProfileId(id: string | null | undefined): id is string {
  return Boolean(id && UUID.test(id));
}

function xpAmount(kind: keyof typeof XP_REWARDS, difficulty: number): bigint {
  const base = XP_REWARDS[kind];
  const points = DIFFICULTY_MULTIPLIERS[difficulty] ?? 100;
  return BigInt(Math.floor((base * points) / 100));
}

function masteryShare(account: bigint): bigint {
  return (account * BigInt(MASTERY_XP_PERCENT)) / BigInt(100);
}

function cloneLedger(ledger: SessionLedger): SessionLedger {
  return structuredClone(ledger);
}

function player(state: GameState, id: string | undefined): PlayerState | undefined {
  return state.players.find((entry) => entry.id === id);
}

function heroOf(seat: PlayerState | undefined): HeroId | null {
  if (!seat || !HERO_IDS.includes(seat.heroId)) return null;
  return seat.heroId;
}

interface Participant {
  profileId: string;
  characterId: HeroId;
  seatId: string;
}

function participants(state: GameState, seats: PlayerState[]): Participant[] {
  const list: Participant[] = [];
  for (const seat of seats) {
    const characterId = heroOf(seat);
    if (!characterId || !isProfileId(seat.controllerId)) continue;
    if (list.some((entry) => entry.profileId === seat.controllerId && entry.characterId === characterId)) continue;
    list.push({ profileId: seat.controllerId, characterId, seatId: seat.id });
  }
  return list;
}

function controllers(state: GameState): Participant[] {
  return participants(state, state.players);
}

function awardFor(sessionKey: string, id: string, kind: string, label: string, amount: bigint, group: Participant[], extra: Partial<StoredAward>, now: string): StoredAward[] {
  const byProfile = new Map<string, Participant[]>();
  for (const entry of group) {
    const list = byProfile.get(entry.profileId) ?? [];
    list.push(entry);
    byProfile.set(entry.profileId, list);
  }
  const awards: StoredAward[] = [];
  for (const [profileId, members] of byProfile) {
    const characters: AwardCharacter[] = members.map((member) => ({
      characterId: member.characterId,
      xp: masteryShare(amount).toString(),
    }));
    awards.push({
      id: `${sessionKey}:${id}`,
      profileId,
      sessionKey,
      kind,
      label,
      accountXp: amount.toString(),
      characters,
      createdAt: now,
      ...extra,
    });
  }
  return awards;
}

function remember(ledger: SessionLedger, awards: StoredAward[]): StoredAward[] {
  const fresh: StoredAward[] = [];
  for (const award of awards) {
    const key = `${award.profileId}|${award.id}`;
    if (ledger.awarded.includes(key) || ledger.pending.some((entry) => entry.profileId === award.profileId && entry.id === award.id)) continue;
    ledger.awarded.push(key);
    ledger.pending.push(award);
    fresh.push(award);
  }
  return fresh;
}

function encounterKind(enemy: GameState["enemies"][number], state: GameState): keyof typeof XP_REWARDS {
  if (enemy.minor) return "minor-encounter";
  if (enemy.boss && enemy.defId === state.bossId) return "final-boss";
  if (enemy.boss) return "mini-boss";
  const def = ENEMIES.find((entry) => entry.id === enemy.defId);
  if (def?.rarity === "elite") return "elite-encounter";
  return "standard-encounter";
}

function cardSteps(defId: string | undefined) {
  return defId ? CARD_BY_ID.get(defId)?.steps ?? [] : [];
}

function hasStep(defId: string | undefined, op: string, kind?: string): boolean {
  return cardSteps(defId).some((step) => step.op === op && (!kind || ("kind" in step && step.kind === kind) || ("from" in step && (step.from === kind || step.to === kind))));
}

export function emptyLedger(sessionId: string, run: number, storyId: string, now: string, seats: { id: string; heroId: HeroId; controllerId: string }[]): SessionLedger {
  return {
    sessionId,
    run,
    startedAt: now,
    storyId,
    processedCommands: [],
    awarded: [],
    pending: [],
    journaled: false,
    lastCommandAt: null,
    assignments: seats.filter((seat) => isProfileId(seat.controllerId)).map((seat) => ({
      profileId: seat.controllerId,
      characterId: seat.heroId,
      seatId: seat.id,
      startedAt: now,
      endedAt: null,
    })),
    flags: {},
    predictionRounds: {},
    inspectRound: {},
    wardThisRound: {},
    restores: {},
    fateRounds: {},
  rescuedBy: {},
  echoes: {},
  converted: {},
  visitedRooms: {},
  };
}

export function sessionKeyOf(ledger: SessionLedger): string {
  return `${ledger.sessionId}:${ledger.run}`;
}

export function observe(input: {
  ledger: SessionLedger;
  before: GameState | null;
  after: GameState;
  events: GameEvent[];
  command: Command | null;
  seatId: string | null;
  now: string;
}): SessionLedger {
  const ledger = cloneLedger(input.ledger);
  const state = input.after;
  const before = input.before;
  const sessionKey = sessionKeyOf(ledger);
  const now = input.now;
  const difficulty = state.settings.difficulty;

  const freshEnemies = state.enemies.filter((enemy) => enemy.defeated && !before?.enemies.find((previous) => previous.id === enemy.id && previous.defeated));
  for (const enemy of freshEnemies) {
    const kind = encounterKind(enemy, state);
    const roomMates = state.players.filter((seat) => seat.roomId === enemy.roomId);
    const strikers = state.players.filter((seat) => enemy.damagedBy.includes(seat.id));
    const group = participants(state, [...roomMates, ...strikers]);
    const amount = xpAmount(kind, difficulty);
    const bosses = kind === "final-boss" || kind === "mini-boss" ? 1 : 0;
    remember(ledger, awardFor(sessionKey, `enemy:${enemy.id}`, kind, enemy.name, amount, group, { enemiesDefeated: 1, bossesDefeated: bosses, discoveries: [{ category: enemy.boss ? "bosses" : "enemies", entryId: enemy.defId }] }, now));
    const standing = state.players.filter((seat) => !seat.downed && seat.hp > 0);
    if (standing.length === 1 && standing[0]!.hp === 1 && isProfileId(standing[0]!.controllerId)) {
      remember(ledger, awardFor(sessionKey, `last-hope:${enemy.id}`, "last-hope", "Last hope", BigInt(0), participants(state, [standing[0]!]), { flags: ["last-hope"] }, now));
    }
  }

  const freshRooms = state.rooms.filter((room) => room.restored && room.eligible && !before?.rooms.find((previous) => previous.id === room.id && previous.restored));
  for (const room of freshRooms) {
    const present = participants(state, state.players.filter((seat) => seat.roomId === room.id));
    const amount = xpAmount("room-restored", difficulty);
    remember(ledger, awardFor(sessionKey, `room:${room.id}`, "room-restored", room.name, amount, present.length ? present : controllers(state), { roomsRestored: 1 }, now));
    for (const member of present.length ? present : controllers(state)) {
      if (member.characterId !== "orin") continue;
      ledger.restores[member.profileId] = (ledger.restores[member.profileId] ?? 0) + 1;
      if (ledger.restores[member.profileId]! >= 3) {
        remember(ledger, awardFor(sessionKey, `orin-spring:${member.profileId}`, "flag", "Eternal Spring", BigInt(0), [member], { flags: ["orin-eternal-spring"] }, now));
      }
    }
  }

  const outcomeStarted = state.outcome && !before?.outcome;
  if (outcomeStarted && state.outcome?.kind === "victory") {
    const amount = xpAmount("victory", difficulty);
    remember(ledger, awardFor(sessionKey, "victory", "victory", "Adventure victory", amount, controllers(state), {}, now));
    const standing = state.players.every((seat) => !seat.downed && seat.hp > 0);
    if (standing && Object.keys(ledger.rescuedBy).length > 0) {
      remember(ledger, awardFor(sessionKey, "all-standing", "flag", "No one left behind", BigInt(0), controllers(state), { flags: ["revivals-all-standing"] }, now));
    }
  }

  for (const member of controllers(state)) {
    const discoveries = [
      { category: "characters", entryId: member.characterId },
      { category: "stories", entryId: ledger.storyId },
    ];
    const seat = player(state, member.seatId);
    if (seat) {
      const seen = new Set(ledger.visitedRooms[member.profileId] ?? []);
      seen.add(seat.roomId);
      ledger.visitedRooms[member.profileId] = [...seen];
      const room = state.rooms.find((entry) => entry.id === seat.roomId);
      if (room) discoveries.push({ category: "rooms", entryId: room.kind });
      if (input.command?.type === "claim" && seat.id === input.seatId) discoveries.push({ category: "treasures", entryId: input.command.optionId });
      const zones = [...seat.hand, ...seat.deck, ...seat.discard, ...seat.equipped, ...seat.exhausted, ...seat.retired];
      for (const iid of zones) {
        const defId = state.cards[iid]?.defId;
        if (!defId) continue;
        for (const category of categoriesForCard(defId)) discoveries.push({ category, entryId: defId });
      }
      for (const enemy of state.enemies) {
        if (seat.roomId === enemy.roomId) discoveries.push({ category: enemy.boss ? "bosses" : "enemies", entryId: enemy.defId });
      }
    }
    for (const discovery of discoveries) {
      remember(ledger, awardFor(sessionKey, `discover:${member.profileId}:${discovery.category}:${discovery.entryId}`, "discovery", discovery.entryId, BigInt(0), [member], { discoveries: [discovery] }, now));
    }
  }

  if (input.command && input.seatId && !ledger.processedCommands.includes(input.command.id)) {
    ledger.processedCommands.push(input.command.id);
    const actor = player(state, input.seatId);
    const previous = before ? player(before, input.seatId) : undefined;
    const hero = heroOf(actor);
    if (actor && previous && hero && isProfileId(actor.controllerId)) {
      const member: Participant = { profileId: actor.controllerId, characterId: hero, seatId: actor.id };
      const specific: Record<string, number> = {};
      let cardsPlayed = 0;
      let damageDealt = 0;
      let healingPerformed = 0;
      let damagePrevented = 0;
      let passiveActivations = 0;
      const played = input.command.type === "play" || input.command.type === "trigger" || input.command.type === "react" ? state.cards[input.command.cardIid]?.defId : undefined;
      if (input.command.type === "play" || input.command.type === "strike" || input.command.type === "trigger" || input.command.type === "react") cardsPlayed = 1;
      for (const event of input.events) {
        const hitsEnemy = event.type === "damage" && event.sourceId === actor.id && state.enemies.some((enemy) => enemy.id === event.targetId);
        if (hitsEnemy) damageDealt += event.amount ?? 0;
        if (event.type === "heal" && event.sourceId === actor.id) healingPerformed += event.amount ?? 0;
        if (event.type === "prevent" && event.sourceId === actor.id) damagePrevented += event.amount ?? 1;
        if (event.type === "damage" && state.players.some((seat) => seat.id === event.targetId) && input.events.some((entry) => entry.type === "ward" && entry.sourceId === actor.id)) damagePrevented += event.absorbed ?? 0;
        if (event.type === "passive") passiveActivations += 1;
        if (event.type === "rescue" && hero === "mira") specific.companionsRevived = (specific.companionsRevived ?? 0) + 1;
        if (event.type === "rescue") {
          const list = ledger.rescuedBy[member.profileId] ?? [];
          if (event.targetId) list.push(event.targetId);
          ledger.rescuedBy[member.profileId] = list;
        }
      }
      if (hero === "orin") {
        const growthMarks = input.events.filter((event) => event.type === "mark" && hasStep(played, "mark", "growth")).reduce((sum, event) => sum + (event.amount ?? 0), 0);
        const growthConsumed = input.events.filter((event) => event.type === "consume" && hasStep(played, "consume", "growth")).reduce((sum, event) => sum + (event.amount ?? 0), 0);
        if (growthMarks) specific.growthApplied = growthMarks;
        if (growthConsumed) specific.growthConsumed = growthConsumed;
        const petals = actor.petal - previous.petal;
        if (petals > 0) specific.petalsGenerated = petals;
        if (petals < 0) specific.petalsSpent = -petals;
        if (growthConsumed > 0) specific.botanicalCombinations = 1;
        if (growthConsumed >= 2) remember(ledger, awardFor(sessionKey, `flag:orin-overgrown:${input.command.id}`, "flag", "Overgrown", BigInt(0), [member], { flags: ["orin-overgrown"] }, now));
      }
      if (hero === "rowan") {
        const converted = input.events.filter((event) => event.type === "convert").reduce((sum, event) => sum + (event.amount ?? 0), 0);
        if (converted) {
          specific.marksConverted = converted;
          specific.resonanceInteractions = converted;
          ledger.converted[member.profileId] = (ledger.converted[member.profileId] ?? 0) + converted;
        }
        if (actor.mana > previous.mana && input.events.some((event) => event.type === "passive" && event.targetId === actor.id)) specific.manaFromMechanics = actor.mana - previous.mana;
        if (converted >= 2 && hasStep(played, "convert", "resonance")) {
          specific.crystalCombinations = 1;
          remember(ledger, awardFor(sessionKey, `flag:rowan-resonance:${input.command.id}`, "flag", "Perfect Resonance", BigInt(0), [member], { flags: ["rowan-perfect-resonance"] }, now));
        }
      }
      if (hero === "mira") {
        const healed = input.events.filter((event) => event.type === "heal" && event.sourceId === actor.id).reduce((sum, event) => sum + (event.amount ?? 0), 0);
        const warded = input.events.filter((event) => event.type === "ward" && event.sourceId === actor.id).reduce((sum, event) => sum + (event.amount ?? 0), 0);
        if (healed) specific.hpRestored = healed;
        if (warded) specific.wardGranted = warded;
        if (damagePrevented) specific.damagePrevented = damagePrevented;
        const ward = ledger.wardThisRound[member.profileId];
        const amount = (ward && ward.round === state.round ? ward.amount : 0) + warded;
        ledger.wardThisRound[member.profileId] = { round: state.round, amount };
        if (amount >= 6) remember(ledger, awardFor(sessionKey, `flag:mira-sanctuary:${state.round}`, "flag", "Unbreakable Sanctuary", BigInt(0), [member], { flags: ["mira-sanctuary"] }, now));
      }
      if (hero === "tilly") {
        if (input.events.some((event) => event.type === "passive" && /familiar/i.test(event.text))) specific.familiarActivations = 1;
        const applied = input.events.filter((event) => event.type === "mark" && hasStep(played, "mark", "radiance")).reduce((sum, event) => sum + (event.amount ?? 0), 0);
        const consumed = input.events.filter((event) => event.type === "consume" && hasStep(played, "consume", "radiance")).reduce((sum, event) => sum + (event.amount ?? 0), 0);
        if (applied) specific.radianceApplied = applied;
        if (consumed) specific.radianceConsumed = consumed;
        const harmony = input.events.filter((event) => event.type === "harmony" && (event.amount ?? 0) > 0).reduce((sum, event) => sum + (event.amount ?? 0), 0);
        if (harmony) specific.harmonyGenerated = harmony;
        if (applied && harmony) {
          specific.tillyCombinations = 1;
          remember(ledger, awardFor(sessionKey, `flag:tilly-chaos:${input.command.id}`, "flag", "Beautiful Chaos", BigInt(0), [member], { flags: ["tilly-chaos"] }, now));
        }
        if (input.events.some((event) => event.type === "passive" && /familiar/i.test(event.text) && event.targetId && event.targetId !== actor.id)) {
          remember(ledger, awardFor(sessionKey, `flag:tilly-friends:${input.command.id}`, "flag", "Best Friends Forever", BigInt(0), [member], { flags: ["tilly-friends"] }, now));
        }
      }
      if (hero === "white-prince") {
        const momentum = actor.momentum - previous.momentum;
        if (momentum > 0) specific.momentumGenerated = momentum;
        if (momentum < 0) specific.momentumSpent = -momentum;
        if (damageDealt > 0 && momentum > 0) {
          specific.offensiveSequences = 1;
          remember(ledger, awardFor(sessionKey, `flag:prince-momentum:${input.command.id}`, "flag", "Royal Momentum", BigInt(0), [member], { flags: ["prince-momentum"] }, now));
        }
        if (momentum < 0 && input.events.some((event) => event.type === "ward")) specific.finishers = 1;
      }
      if (hero === "arthur") {
        if (input.events.some((event) => event.type === "passive" && /records/i.test(event.text))) specific.memoriesRecorded = 1;
        const echoed = hasStep(played, "echo");
        const fallback = input.events.some((event) => event.type === "fallback");
        if (echoed) specific.echoInteractions = 1;
        if (echoed && !fallback && previous.recorded) {
          specific.effectsReproduced = 1;
          ledger.echoes[member.profileId] = (ledger.echoes[member.profileId] ?? 0) + 1;
          remember(ledger, awardFor(sessionKey, `flag:arthur-remember:${input.command.id}`, "flag", "I Remember Everything", BigInt(0), [member], { flags: ["arthur-remember"] }, now));
          if ((damageDealt || healingPerformed || input.events.some((event) => event.type === "ward")) && ledger.echoes[member.profileId]! >= 1) specific.advancedSequences = 1;
          if (ledger.echoes[member.profileId]! >= 3) remember(ledger, awardFor(sessionKey, "flag:arthur-echoes", "flag", "Echoes of Eternity", BigInt(0), [member], { flags: ["arthur-echoes"] }, now));
        }
      }
      if (hero === "old-stranger") {
        if (input.command.type === "inspect") {
          specific.intentionsInspected = 1;
          ledger.inspectRound[member.profileId] = state.round;
        }
        const fate = actor.fate - previous.fate;
        if (fate > 0) specific.fateGenerated = fate;
        if (fate < 0) {
          specific.fateSpent = -fate;
          const rounds = new Set(ledger.fateRounds[member.profileId] ?? []);
          rounds.add(state.round);
          ledger.fateRounds[member.profileId] = [...rounds];
          if (ledger.inspectRound[member.profileId] === state.round) {
            specific.successfulPredictions = 1;
            remember(ledger, awardFor(sessionKey, `flag:stranger-saw:${state.round}`, "flag", "I Saw This Coming", BigInt(0), [member], { flags: ["stranger-foresight"] }, now));
          }
          if (rounds.size >= 3) remember(ledger, awardFor(sessionKey, "flag:stranger-checkmate", "flag", "Checkmate Against Fate", BigInt(0), [member], { flags: ["stranger-checkmate"] }, now));
        }
        if (input.events.some((event) => event.type === "redirect" || event.type === "fizzle")) specific.intentionsManipulated = 1;
      }
      let playtimeMs = 0;
      if (!state.paused && input.command.type !== "pause" && ledger.lastCommandAt) {
        const delta = new Date(now).getTime() - new Date(ledger.lastCommandAt).getTime();
        if (delta > 0) playtimeMs = Math.min(delta, PLAYTIME_CAP_MS);
      }
      ledger.lastCommandAt = now;
      remember(ledger, awardFor(sessionKey, `cmd:${input.command.id}`, "command", "Action", BigInt(0), [member], {
        characters: undefined,
        playtimeMs,
      }, now).map((award) => ({
        ...award,
        characters: [{ characterId: hero, xp: "0", specific, cardsPlayed, damageDealt, healingPerformed, damagePrevented, passiveActivations, playtimeMs }],
      })));
    } else if (!state.paused && input.command.type !== "pause") {
      ledger.lastCommandAt = now;
    }
  }

  return ledger;
}

export function crystalArchitectFlag(ledger: SessionLedger, state: GameState, now: string): SessionLedger {
  if (state.outcome?.kind !== "victory") return ledger;
  const next = cloneLedger(ledger);
  for (const [profileId, amount] of Object.entries(next.converted)) {
    if (amount < 8) continue;
    const rowan = controllers(state).find((entry) => entry.profileId === profileId && entry.characterId === "rowan");
    if (!rowan) continue;
    remember(next, awardFor(sessionKeyOf(next), "flag:rowan-architect", "flag", "Crystal Architect", BigInt(0), [rowan], { flags: ["rowan-crystal-architect"] }, now));
  }
  return next;
}
