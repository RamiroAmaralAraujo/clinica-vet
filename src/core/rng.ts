export type Rng = () => number;
export const defaultRng: Rng = Math.random;

export function pick<T>(list: T[], rng: Rng): T {
  return list[Math.floor(rng() * list.length)];
}

export function randInt(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Sorteio repetível a partir de uma semente (mulberry32): mesma semente, mesma sequência. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
