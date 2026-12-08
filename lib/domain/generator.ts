import type { AdventureSettings } from "@/lib/domain/public";
import { nextFloat, nextInt, shuffle, type RngState } from "@/lib/domain/rng";
import type { Catalogs, EnemyDef, RoomState, TreasureDef } from "@/lib/domain/types";

export interface GeneratedCastle {
  rooms: RoomState[];
  edges: { a: string; b: string }[];
  rng: RngState;
  fallback: boolean;
}

interface Cell {
  x: number;
  y: number;
}

const DIRECTIONS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function key(cell: Cell): string {
  return `${cell.x},${cell.y}`;
}

function inBounds(cell: Cell, width: number, height: number): boolean {
  return cell.x >= 0 && cell.y >= 0 && cell.x < width && cell.y < height;
}

function grow(rng: RngState, count: number): { cells: Cell[]; edges: [number, number][]; rng: RngState } | null {
  const width = Math.ceil(Math.sqrt(count)) + 2;
  const height = width;
  const start = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
  const cells = [start];
  const edges: [number, number][] = [];
  const occupied = new Set([key(start)]);
  let guard = 0;
  let state = rng;
  while (cells.length < count && guard < 2000) {
    guard += 1;
    const candidates: { index: number; cell: Cell }[] = [];
    cells.forEach((cell, index) => {
      for (const direction of DIRECTIONS) {
        const next = { x: cell.x + direction.x, y: cell.y + direction.y };
        if (inBounds(next, width, height) && !occupied.has(key(next))) {
          candidates.push({ index, cell: next });
        }
      }
    });
    if (candidates.length === 0) return null;
    const pick = nextInt(state, candidates.length);
    state = pick.state;
    const chosen = candidates[pick.n]!;
    cells.push(chosen.cell);
    occupied.add(key(chosen.cell));
    edges.push([chosen.index, cells.length - 1]);
  }
  if (cells.length < count) return null;
  for (let left = 0; left < cells.length; left += 1) {
    for (let right = left + 1; right < cells.length; right += 1) {
      const a = cells[left]!;
      const b = cells[right]!;
      const orthogonal = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
      const linked = edges.some(([from, to]) => (from === left && to === right) || (from === right && to === left));
      if (!orthogonal || linked) continue;
      const roll = nextFloat(state);
      state = roll.state;
      if (roll.n < 0.25) edges.push([left, right]);
    }
  }
  return { cells, edges, rng: state };
}

export function fallbackLayout(count: number, templates: Catalogs["rooms"]): { cells: Cell[]; edges: [number, number][] } {
  const width = Math.max(2, Math.ceil(Math.sqrt(count)));
  const cells: Cell[] = [];
  for (let index = 0; index < count; index += 1) {
    const row = Math.floor(index / width);
    const column = row % 2 === 0 ? index % width : width - 1 - (index % width);
    cells.push({ x: column, y: row });
  }
  const edges: [number, number][] = [];
  for (let index = 1; index < cells.length; index += 1) edges.push([index - 1, index]);
  if (templates.length < count) {
    throw new Error("Not enough room templates for the fallback layout.");
  }
  return { cells, edges };
}

function distances(count: number, edges: [number, number][]): number[] {
  const adjacent = Array.from({ length: count }, () => new Set<number>());
  for (const [a, b] of edges) {
    adjacent[a]!.add(b);
    adjacent[b]!.add(a);
  }
  const distance = Array(count).fill(Number.POSITIVE_INFINITY);
  distance[0] = 0;
  const queue = [0];
  while (queue.length) {
    const current = queue.shift()!;
    for (const next of adjacent[current]!) {
      if (distance[next] !== Number.POSITIVE_INFINITY) continue;
      distance[next] = distance[current]! + 1;
      queue.push(next);
    }
  }
  return distance;
}

function eligibleTreasure(catalogs: Catalogs, complexity: number): TreasureDef[] {
  const tiers = new Set<TreasureDef["tier"]>();
  if (complexity >= 3) tiers.add("common");
  if (complexity >= 4) tiers.add("rare");
  if (complexity >= 5) {
    tiers.add("epic");
    tiers.add("legendary");
  }
  return catalogs.treasures.filter((treasure) => tiers.has(treasure.tier) && treasure.complexityMin <= complexity);
}

function pickEnemies(
  rng: RngState,
  catalogs: Catalogs,
  theme: RoomState["theme"],
  budget: number,
): { ids: string[]; rng: RngState } {
  const pool = catalogs.enemies.filter((enemy) => enemy.family === theme);
  const source = pool.length > 0 ? pool : catalogs.enemies;
  const chosen: EnemyDef[] = [];
  let remaining = budget;
  let state = rng;
  const available = [...source];
  while (chosen.length < catalogs.config.maxEnemiesPerRoom && available.length > 0) {
    const affordable = available.filter((enemy) => enemy.budget <= remaining);
    if (affordable.length === 0) break;
    const weights = affordable.map((enemy) => Math.max(1, catalogs.config.rarityWeights[enemy.rarity] ?? 1));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const roll = nextFloat(state);
    state = roll.state;
    let cursor = roll.n * total;
    let index = 0;
    for (let item = 0; item < affordable.length; item += 1) {
      cursor -= weights[item]!;
      if (cursor <= 0) {
        index = item;
        break;
      }
    }
    const enemy = affordable[index]!;
    chosen.push(enemy);
    remaining -= enemy.budget;
    const removeAt = available.findIndex((entry) => entry.id === enemy.id);
    if (removeAt >= 0) available.splice(removeAt, 1);
  }
  return { ids: chosen.map((enemy) => enemy.id), rng: state };
}

function assemble(
  cells: Cell[],
  rawEdges: [number, number][],
  rng: RngState,
  catalogs: Catalogs,
  settings: AdventureSettings,
  fallback: boolean,
): GeneratedCastle {
  const distance = distances(cells.length, rawEdges);
  let library = 1;
  let bestLibrary = Number.POSITIVE_INFINITY;
  for (let index = 1; index < cells.length; index += 1) {
    if (distance[index]! < bestLibrary) {
      bestLibrary = distance[index]!;
      library = index;
    }
  }
  let finalIndex = 1;
  let bestFinal = -1;
  for (let index = 1; index < cells.length; index += 1) {
    if (index === library) continue;
    if (distance[index]! > bestFinal) {
      bestFinal = distance[index]!;
      finalIndex = index;
    }
  }
  if (finalIndex === library) {
    finalIndex = cells.length - 1 === 0 ? 1 : cells.length - 1;
  }
  const maxDistance = Math.max(...distance.filter((value) => Number.isFinite(value)));
  const shuffled = shuffle(rng, catalogs.rooms);
  let state = shuffled.state;
  const templates = shuffled.items;
  const rooms: RoomState[] = cells.map((cell, index) => {
    const template = templates[index % templates.length]!;
    const depthScale = 0.4 + 0.6 * ((distance[index] ?? 0) / Math.max(1, maxDistance));
    const partyScale = 0.55 + settings.playerCount * 0.15;
    const base = catalogs.config.encounterBudget[settings.difficulty] ?? 6;
    const isFinal = index === finalIndex;
    const isEntrance = index === 0;
    const roomBudget = isFinal || isEntrance ? 0 : Math.max(0, Math.round(base * partyScale * depthScale));
    const picked = isFinal || isEntrance ? { ids: [] as string[], rng: state } : pickEnemies(state, catalogs, template.theme, roomBudget);
    state = picked.rng;
    let treasure: RoomState["hidden"]["treasure"] = null;
    const treasurePool = eligibleTreasure(catalogs, settings.complexity);
    if (!isFinal && !isEntrance && treasurePool.length > 0) {
      const roll = nextFloat(state);
      state = roll.state;
      if (roll.n < catalogs.config.treasureChance) {
        const choice = nextInt(state, treasurePool.length);
        state = choice.state;
        const reward = treasurePool[choice.n]!;
        treasure = { id: `tr-room-${index + 1}`, name: reward.name, tier: reward.tier, instruction: reward.instruction };
      }
    }
    return {
      id: `room-${index + 1}`,
      templateId: isEntrance ? "grand-hall" : template.id,
      templateName: isEntrance ? "Grand Hall" : template.name,
      theme: isEntrance ? "royal" : template.theme,
      x: cell.x,
      y: cell.y,
      discovery: "undiscovered",
      restoreStatus: "unrestored",
      isEntrance,
      isLibrary: index === library,
      isFinal,
      hidden: { spawned: false, enemyDefIds: picked.ids, boss: isFinal, treasure },
    };
  });
  const edges = rawEdges.map(([from, to]) => ({ a: `room-${from + 1}`, b: `room-${to + 1}` }));
  return { rooms, edges, rng: state, fallback };
}

export function generateCastle(seedRng: RngState, catalogs: Catalogs, settings: AdventureSettings): GeneratedCastle {
  let state = seedRng;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const grown = grow(state, settings.durationRooms);
    if (!grown) {
      const salt = nextUintSafe(state);
      state = salt;
      continue;
    }
    state = grown.rng;
    const castle = assemble(grown.cells, grown.edges, state, catalogs, settings, false);
    state = castle.rng;
    if (castleValid(castle, settings, catalogs)) return castle;
  }
  const fallback = fallbackLayout(settings.durationRooms, catalogs.rooms);
  return assemble(fallback.cells, fallback.edges, state, catalogs, settings, true);
}

function nextUintSafe(state: RngState): RngState {
  return nextInt(state, 2).state;
}

export function castleValid(castle: GeneratedCastle, settings: AdventureSettings, catalogs: Catalogs): boolean {
  if (castle.rooms.length !== settings.durationRooms) return false;
  const ids = new Set(castle.rooms.map((room) => room.id));
  if (ids.size !== castle.rooms.length) return false;
  const coords = new Set(castle.rooms.map((room) => `${room.x},${room.y}`));
  if (coords.size !== castle.rooms.length) return false;
  const templates = new Set(castle.rooms.map((room) => room.templateId));
  if (templates.size !== castle.rooms.length) return false;
  if (castle.rooms.filter((room) => room.isEntrance).length !== 1) return false;
  if (castle.rooms.filter((room) => room.isLibrary).length !== 1) return false;
  if (castle.rooms.filter((room) => room.isFinal).length !== 1) return false;
  const byId = new Map(castle.rooms.map((room) => [room.id, room]));
  for (const edge of castle.edges) {
    const a = byId.get(edge.a);
    const b = byId.get(edge.b);
    if (!a || !b) return false;
    if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) return false;
  }
  const entrance = castle.rooms.find((room) => room.isEntrance)!;
  const seen = new Set<string>();
  const queue = [entrance.id];
  while (queue.length) {
    const current = queue.shift()!;
    if (seen.has(current)) continue;
    seen.add(current);
    for (const edge of castle.edges) {
      const next = edge.a === current ? edge.b : edge.b === current ? edge.a : null;
      if (next && !seen.has(next)) queue.push(next);
    }
  }
  if (seen.size !== castle.rooms.length) return false;
  const goal = catalogs.config.restoreGoals[`${settings.difficulty}:${settings.durationRooms}`] ?? 1;
  const eligible = castle.rooms.filter((room) => {
    if (room.isFinal) return false;
    if (room.isEntrance && !catalogs.config.entranceCountsAsEligible) return false;
    if (room.isLibrary && !catalogs.config.libraryCountsAsEligible) return false;
    return true;
  }).length;
  return eligible >= goal;
}
