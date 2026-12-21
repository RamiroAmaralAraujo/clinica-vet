export type Rng = () => number;
export const defaultRng: Rng = Math.random;

export function pick<T>(list: T[], rng: Rng): T {
  return list[Math.floor(rng() * list.length)];
}

export function randInt(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1));
}
