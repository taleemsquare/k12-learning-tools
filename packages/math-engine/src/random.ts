/**
 * Small deterministic random number generator (mulberry32, public domain
 * algorithm). The same seed always produces the same sequence, so a worksheet
 * or assessment can be recreated exactly from its seed.
 */
export interface Random {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [min, max], both inclusive. */
  int(min: number, max: number): number;
  /** Non-zero integer in [min, max]. */
  nonZero(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
  chance(probability: number): boolean;
  readonly seed: number;
}

export function createRandom(seed: number): Random {
  if (!Number.isFinite(seed)) throw new RangeError("seed must be a finite number");
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number): number => {
    if (max < min) throw new RangeError(`empty range ${min}..${max}`);
    return min + Math.floor(next() * (max - min + 1));
  };
  return {
    seed: seed >>> 0,
    next,
    int,
    nonZero(min, max) {
      if (min === 0 && max === 0) throw new RangeError("range contains only zero");
      for (;;) {
        const v = int(min, max);
        if (v !== 0) return v;
      }
    },
    pick(items) {
      if (items.length === 0) throw new RangeError("cannot pick from an empty list");
      return items[int(0, items.length - 1)] as (typeof items)[number];
    },
    shuffle(items) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = int(0, i);
        [copy[i], copy[j]] = [copy[j] as (typeof copy)[number], copy[i] as (typeof copy)[number]];
      }
      return copy;
    },
    chance(probability) {
      return next() < probability;
    },
  };
}

/** Turns any text (for example a date or a worksheet ID) into a 32-bit seed (FNV-1a). */
export function seedFromString(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Derives an independent seed for item `index` of a set, so items do not share sequences. */
export function deriveSeed(seed: number, index: number): number {
  return seedFromString(`${seed >>> 0}:${index}`);
}
