import { describe, expect, it } from 'vitest';
import { benjaminiHochberg, mulberry32, permutationPValue } from './stats.js';

describe('permutationPValue', () => {
  it('is tiny for clearly separated groups', () => {
    expect(permutationPValue([1, 2, 3, 4, 5, 6, 7, 8], [21, 22, 23, 24, 25, 26, 27, 28])).toBeLessThan(0.005);
  });
  it('is 1 when every value is the same', () => {
    expect(permutationPValue([3, 3, 3, 3, 3], [3, 3, 3, 3, 3])).toBe(1);
  });
  it('rejects about 5% of the time when there is no effect', () => {
    const rng = mulberry32(7);
    let rejected = 0;
    for (let i = 0; i < 1000; i++) {
      const draw = () => Array.from({ length: 10 }, rng);
      if (permutationPValue(draw(), draw(), { iterations: 400, rng }) <= 0.05) rejected++;
    }
    expect(rejected / 1000).toBeGreaterThan(0.03);
    expect(rejected / 1000).toBeLessThan(0.07);
  });
});

describe('benjaminiHochberg', () => {
  it('matches a hand-worked example and keeps input order', () => {
    const q = benjaminiHochberg([0.04, 0.01, 0.03, 0.02]);
    q.forEach(v => expect(v).toBeCloseTo(0.04));
    expect(benjaminiHochberg([0.5, 0.001])).toEqual([0.5, 0.002]);
  });
  it('handles no comparisons', () => expect(benjaminiHochberg([])).toEqual([]));
});
