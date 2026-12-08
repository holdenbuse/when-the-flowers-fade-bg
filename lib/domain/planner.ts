import { characterById } from "@/lib/domain/characters";
import { nextFloat, nextInt, type RngState } from "@/lib/domain/rng";
import type { ActionDef, ActionTag, BossDef, Catalogs, EnemyInstance, Intention, SessionState } from "@/lib/domain/types";

export interface PlanResult {
  intentions: Intention[];
  rng: RngState;
  lastActions: Record<string, string>;
}

interface Draft {
  enemy: EnemyInstance;
  action: ActionDef;
  text: string;
  targetLabel: string;
  targetPlayerIds: string[];
  targetEnemyId: string | null;
  dependencyNote: string | null;
}

const BASIC_IDS = new Set(["A01", "A02", "D01", "D02", "F01", "X01", "S01"]);

function characterName(state: SessionState, playerId: string): string {
  const player = state.players.find((entry) => entry.id === playerId);
  return characterById(player?.characterId)?.name ?? "A character";
}

function standing(state: SessionState) {
  return state.players.filter((player) => player.characterId && !player.downed);
}

function living(state: SessionState) {
  return state.enemies.filter((enemy) => !enemy.defeated);
}

function currentBossPhase(boss: BossDef, hp: number, maxHp: number) {
  const ratio = maxHp <= 0 ? 0 : hp / maxHp;
  const ordered = [...boss.phases].sort((a, b) => b.minRatioExclusive - a.minRatioExclusive);
  return ordered.find((phase) => ratio > phase.minRatioExclusive) ?? ordered[ordered.length - 1]!;
}

function actionList(enemy: EnemyInstance, catalogs: Catalogs): ActionDef[] {
  if (enemy.boss) {
    const phase = currentBossPhase(catalogs.boss, enemy.hp, enemy.maxHp);
    return phase.actions.flatMap((id) => {
      const action = catalogs.actions.find((entry) => entry.id === id);
      return action ? [action] : [];
    });
  }
  const definition = catalogs.enemies.find((entry) => entry.id === enemy.definitionId);
  if (!definition) return [];
  return definition.actions.flatMap((id) => {
    const action = catalogs.actions.find((entry) => entry.id === id);
    return action ? [action] : [];
  });
}

function legal(action: ActionDef, enemy: EnemyInstance, state: SessionState, catalogs: Catalogs, allowAlly: boolean): boolean {
  const difficulty = state.settings?.difficulty ?? 1;
  if (action.gate > difficulty) return false;
  if (action.needsAlly && !allowAlly) return false;
  if (action.tags.includes("copy")) return true;
  if (action.tags.includes("heal") && action.target === "self" && enemy.hp >= enemy.maxHp) return false;
  if (action.tags.includes("cleanse") && action.target === "self" && enemy.marks <= 0) return false;
  if (action.target === "retaliator") {
    const credited = state.damageCredits.some((credit) => credit.round === state.round && credit.enemyId === enemy.id);
    if (!credited) return false;
  }
  if (
    (action.target === "one-player" || action.target === "all-players" || action.target === "lowest-player" || action.target === "two-players" || action.target === "three-players") &&
    standing(state).length === 0
  ) {
    return false;
  }
  if (action.needsAlly && living(state).filter((other) => other.id !== enemy.id).length === 0) return false;
  if (action.tags.includes("heal") && action.target !== "self") {
    const wounded = living(state).some((other) => other.hp < other.maxHp && (action.target === "all-enemies" || other.id !== enemy.id));
    if (!wounded) return false;
  }
  if (action.tags.includes("cleanse") && action.target === "one-enemy") {
    const marked = living(state).some((other) => other.id !== enemy.id && other.marks > 0);
    if (!marked) return false;
  }
  const basic = catalogs.actions.find((entry) => entry.id === "A01");
  if (!basic) return true;
  return true;
}

function renderBasic(action: ActionDef, label: string): string {
  if (!label) return action.instruction;
  return `${action.instruction} Target: ${label}.`;
}

function chooseBasic(rng: RngState, catalogs: Catalogs, enemy: EnemyInstance): { action: ActionDef; rng: RngState } {
  const list = actionList(enemy, catalogs).filter((action) => action.gate === 1 && !action.tags.includes("copy") && !action.needsAlly);
  const pool = list.length > 0 ? list : catalogs.actions.filter((action) => BASIC_IDS.has(action.id) && !action.tags.includes("copy"));
  const pick = nextInt(rng, pool.length);
  return { action: pool[pick.n]!, rng: pick.state };
}

function pickTargets(
  rng: RngState,
  action: ActionDef,
  enemy: EnemyInstance,
  state: SessionState,
): { rng: RngState; label: string; playerIds: string[]; enemyId: string | null } | null {
  const people = standing(state);
  if (action.target === "self" || action.target === "none" || action.target === "summon") {
    return { rng, label: action.target === "self" ? "self" : "", playerIds: [], enemyId: null };
  }
  if (action.target === "all-players") {
    if (people.length === 0) return null;
    return { rng, label: "all standing characters", playerIds: people.map((player) => player.id), enemyId: null };
  }
  if (action.target === "one-player" || action.target === "retaliator") {
    let pool = people;
    if (action.target === "retaliator") {
      const ids = new Set(
        state.damageCredits.filter((credit) => credit.round === state.round && credit.enemyId === enemy.id).map((credit) => credit.playerId),
      );
      pool = people.filter((player) => ids.has(player.id));
    }
    if (pool.length === 0) return null;
    const pick = nextInt(rng, pool.length);
    const player = pool[pick.n]!;
    return { rng: pick.state, label: characterName(state, player.id), playerIds: [player.id], enemyId: null };
  }
  if (action.target === "lowest-player") {
    if (people.length === 0) return null;
    const sorted = [...people].sort((a, b) => a.hp - b.hp || a.id.localeCompare(b.id));
    const player = sorted[0]!;
    return { rng, label: characterName(state, player.id), playerIds: [player.id], enemyId: null };
  }
  if (action.target === "two-players" || action.target === "three-players") {
    const wanted = action.target === "two-players" ? 2 : 3;
    if (people.length === 0) return null;
    const pool = [...people];
    const chosen = [];
    let stateRng = rng;
    while (chosen.length < wanted && pool.length > 0) {
      const pick = nextInt(stateRng, pool.length);
      stateRng = pick.state;
      chosen.push(pool.splice(pick.n, 1)[0]!);
    }
    return {
      rng: stateRng,
      label: chosen.map((player) => characterName(state, player.id)).join(", "),
      playerIds: chosen.map((player) => player.id),
      enemyId: null,
    };
  }
  const allies = living(state).filter((other) => other.id !== enemy.id);
  if (action.target === "one-enemy" || action.target === "two-enemies") {
    let pool = allies;
    if (action.tags.includes("heal")) pool = pool.filter((other) => other.hp < other.maxHp);
    if (action.tags.includes("cleanse")) pool = pool.filter((other) => other.marks > 0);
    if (pool.length === 0) return null;
    const wanted = action.target === "two-enemies" ? Math.min(2, pool.length) : 1;
    const chosen = [];
    let stateRng = rng;
    const working = [...pool];
    while (chosen.length < wanted && working.length > 0) {
      const pick = nextInt(stateRng, working.length);
      stateRng = pick.state;
      chosen.push(working.splice(pick.n, 1)[0]!);
    }
    return {
      rng: stateRng,
      label: chosen.map((other) => other.name).join(", "),
      playerIds: [],
      enemyId: chosen[0]?.id ?? null,
    };
  }
  if (action.target === "all-enemies") {
    if (living(state).length === 0) return null;
    return { rng, label: "all active enemies", playerIds: [], enemyId: null };
  }
  return null;
}

function personalityOf(enemy: EnemyInstance, catalogs: Catalogs): ActionTag[] {
  if (enemy.boss) return catalogs.boss.personality;
  return catalogs.enemies.find((entry) => entry.id === enemy.definitionId)?.personality ?? [];
}

export function planRound(state: SessionState, catalogs: Catalogs, onlyEnemyIds?: ReadonlySet<string>): PlanResult {
  const difficulty = state.settings?.difficulty ?? 1;
  const chance = catalogs.config.coordinationChance[difficulty] ?? 0;
  const chainLimit = catalogs.config.maxChain[difficulty] ?? 1;
  const chanceRoll = nextFloat(state.rng);
  const allowAlly = chanceRoll.n < chance && chainLimit > 1;
  let rng = chanceRoll.state;
  const enemies = living(state)
    .filter((enemy) => !onlyEnemyIds || onlyEnemyIds.has(enemy.id))
    .sort((a, b) => a.id.localeCompare(b.id));
  const drafts: Draft[] = [];
  const lastActions: Record<string, string> = {};

  for (const enemy of enemies) {
    const personality = personalityOf(enemy, catalogs);
    let options = actionList(enemy, catalogs).filter((action) => legal(action, enemy, state, catalogs, allowAlly));
    if (options.length === 0) {
      options = actionList(enemy, catalogs).filter((action) => action.gate <= difficulty && !action.needsAlly && action.gate === 1);
    }
    if (options.length === 0) {
      const strike = catalogs.actions.find((action) => action.id === "A01");
      if (strike) options = [strike];
    }
    const weights = options.map((action) => {
      const bonus = action.tags.some((tag) => personality.includes(tag)) ? 3 : 0;
      const repeat = enemy.lastActionId === action.id ? -2 : 0;
      return Math.max(1, action.baseUtility + bonus + repeat);
    });
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const roll = nextFloat(rng);
    rng = roll.state;
    let cursor = roll.n * total;
    let index = 0;
    for (let item = 0; item < options.length; item += 1) {
      cursor -= weights[item]!;
      if (cursor <= 0) {
        index = item;
        break;
      }
    }
    let action = options[index] ?? options[0]!;
    if (action.tags.includes("copy")) {
      const basic = chooseBasic(rng, catalogs, enemy);
      rng = basic.rng;
      const targets = pickTargets(rng, basic.action, enemy, state);
      if (!targets) continue;
      rng = targets.rng;
      const text = action.id === "S06"
        ? `Imitation. ${renderBasic(basic.action, targets.label)} No further copy.`
        : `${action.instruction} ${targets.label ? `${targets.label}: ` : ""}${basic.action.instruction} No further copy.`;
      drafts.push({
        enemy,
        action,
        text,
        targetLabel: targets.label || basic.action.name,
        targetPlayerIds: targets.playerIds,
        targetEnemyId: targets.enemyId,
        dependencyNote: null,
      });
      lastActions[enemy.id] = action.id;
      continue;
    }
    const targets = pickTargets(rng, action, enemy, state);
    if (!targets) {
      const fallback = actionList(enemy, catalogs).find((entry) => entry.gate === 1 && !entry.needsAlly) ?? action;
      action = fallback;
      const fallbackTargets = pickTargets(rng, action, enemy, state);
      if (!fallbackTargets) continue;
      rng = fallbackTargets.rng;
      drafts.push({
        enemy,
        action,
        text: renderBasic(action, fallbackTargets.label),
        targetLabel: fallbackTargets.label,
        targetPlayerIds: fallbackTargets.playerIds,
        targetEnemyId: fallbackTargets.enemyId,
        dependencyNote: null,
      });
      lastActions[enemy.id] = action.id;
      continue;
    }
    rng = targets.rng;
    drafts.push({
      enemy,
      action,
      text: renderBasic(action, targets.label),
      targetLabel: targets.label,
      targetPlayerIds: targets.playerIds,
      targetEnemyId: targets.enemyId,
      dependencyNote: null,
    });
    lastActions[enemy.id] = action.id;
  }

  const damageDrafts = drafts.filter((draft) => draft.action.tags.includes("damage") && !draft.action.tags.includes("buffDamage"));
  let links = 0;
  for (const draft of drafts) {
    if (!draft.action.tags.includes("buffDamage")) continue;
    const chainLength = links + 2;
    const partner = damageDrafts.find((damage) => damage.enemy.id !== draft.enemy.id);
    if (!allowAlly || !partner || chainLength > chainLimit) {
      const solo = actionList(draft.enemy, catalogs).find((action) => action.gate === 1 && !action.needsAlly && action.tags.includes("damage"));
      if (solo) {
        const targets = pickTargets(rng, solo, draft.enemy, state);
        if (targets) {
          rng = targets.rng;
          draft.action = solo;
          draft.text = renderBasic(solo, targets.label);
          draft.targetLabel = targets.label;
          draft.targetPlayerIds = targets.playerIds;
          draft.targetEnemyId = targets.enemyId;
          draft.dependencyNote = null;
          lastActions[draft.enemy.id] = solo.id;
        }
      }
      continue;
    }
    links += 1;
    draft.targetLabel = partner.enemy.name;
    draft.targetEnemyId = partner.enemy.id;
    draft.text = `${draft.action.instruction} Target: ${partner.enemy.name}.`;
    draft.dependencyNote = `Depends on this support resolving before ${partner.enemy.name}'s damaging action. If this support does not resolve, ignore the bonus.`;
  }

  drafts.sort((a, b) => {
    const rank = (draft: Draft) => (draft.action.tags.some((tag) => ["heal", "protect", "cleanse", "buffDamage", "summon"].includes(tag)) ? 0 : 1);
    return rank(a) - rank(b) || a.enemy.id.localeCompare(b.enemy.id);
  });

  const intentions: Intention[] = drafts.map((draft, index) => ({
    id: `int-${state.round}-${draft.enemy.id}-${index + 1}`,
    round: state.round,
    order: index + 1,
    enemyInstanceId: draft.enemy.id,
    actionId: draft.action.id,
    text: draft.text,
    targetLabel: draft.targetLabel,
    fallbackText: draft.action.fallback,
    dependencyNote: draft.dependencyNote,
    resolution: "pending",
    confirmedBy: [],
    durationText: draft.action.durationText,
    targetPlayerIds: draft.targetPlayerIds,
    targetEnemyId: draft.targetEnemyId,
    fizzle: false,
  }));

  return { intentions, rng, lastActions };
}
