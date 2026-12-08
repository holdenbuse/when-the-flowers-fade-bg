export interface RngState {
  s: number;
}

export function hashSeed(input: string): number {
  let hash = 2166136261;
  for (const char of input) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}

export function makeRng(seed: string): RngState {
  return { s: hashSeed(seed) };
}

export function nextUint(state: RngState): { value: number; state: RngState } {
  let t = (state.s + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = (t ^ (t >>> 14)) >>> 0;
  return { value, state: { s: value || 1 } };
}

export function nextInt(state: RngState, maxExclusive: number): { n: number; state: RngState } {
  if (maxExclusive <= 0) return { n: 0, state };
  const rolled = nextUint(state);
  return { n: rolled.value % maxExclusive, state: rolled.state };
}

export function nextFloat(state: RngState): { n: number; state: RngState } {
  const rolled = nextUint(state);
  return { n: rolled.value / 4294967296, state: rolled.state };
}

export function shuffle<T>(state: RngState, items: readonly T[]): { items: T[]; state: RngState } {
  const copy = [...items];
  let rng = state;
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const pick = nextInt(rng, index + 1);
    rng = pick.state;
    const swap = copy[index]!;
    copy[index] = copy[pick.n]!;
    copy[pick.n] = swap;
  }
  return { items: copy, state: rng };
}
