import { shuffle } from "@/lib/domain/rng";
import type { GameState, RoomState } from "./types";

export function fightGoal(duration: number) {
  return ({ 4: 1, 6: 2, 10: 3, 15: 5, 20: 7 } as Record<number, number>)[duration] ?? 1;
}

export function link(a: RoomState, b: RoomState) {
  if (!a.links.includes(b.id)) a.links.push(b.id);
  if (!b.links.includes(a.id)) b.links.push(a.id);
}

/** Two paths per landing. The first doors remain stable for the tutorial and
 * the Library. Shuffle rooms within each wing without changing room IDs. */
export function branchCastle(state: GameState) {
  const rooms = state.rooms;
  const layers: RoomState[][] = [[rooms[0]!], [rooms[1]!, rooms[4]!], [rooms[2]!, rooms[3]!]];
  for (let i = 5; i < rooms.length - 1; i += 6) {
    const wing = shuffle(state.rng.map, rooms.slice(i, Math.min(i + 6, rooms.length - 1)));
    state.rng.map = wing.state;
    const fights = wing.items.filter((room) => room.threat !== "none");
    const quiet = wing.items.filter((room) => room.threat === "none");
    while (fights.length + quiet.length) {
      const pair = [fights.pop() ?? quiet.pop()!, quiet.pop() ?? fights.pop()!];
      layers.push(pair.filter(Boolean));
    }
  }
  layers.push([rooms[rooms.length - 1]!]);
  for (const [depth, layer] of layers.entries()) {
    for (const [lane, room] of layer.entries()) {
      room.position = { x: layer.length === 1 ? 1 : lane * 2, y: depth };
      if (depth === 0) continue;
      const prev = layers[depth - 1]!;
      link(prev[lane] ?? prev[0]!, room);
      if (layer.length === 1 && prev.length > 1) link(prev[1]!, room);
      // Diagonal paths alternate direction. At the first fork both rewards
      // can be reached from the Library, even before the first fight.
      if (prev.length === 2 && layer.length === 2 && lane === (depth + 1) % 2) link(prev[1-lane]!, room);
    }
    if (layer.length === 2 && (depth < 3 || depth % 3 === 0)) link(layer[0]!, layer[1]!);
  }
  state.fightGoal = fightGoal(state.settings.durationRooms);
}

/** A new passage is earned through restoration, never through a repeat visit. */
export function revealPassage(state: GameState, room: RoomState) {
  if (!room.position || !room.restored || room.kind === "final") return;
  const { x, y } = room.position;
  const beyond = state.rooms.find((other) => other.position?.y === y + 1 && other.position.x !== x && other.kind !== "final" && !room.links.includes(other.id));
  if (beyond) link(room, beyond);
}
