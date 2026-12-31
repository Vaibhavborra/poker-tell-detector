// Statistics for deciding whether a tell is real or just noise.

/** Small seeded generator, so the same data always gives the same p-value. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Two-sided permutation test on the difference of means: how often does randomly
 * relabelling the samples give a gap at least as big as the one observed?
 * Makes no assumption about the distribution, which suits small samples.
 */
export function permutationPValue(a, b, { iterations = 2000, rng = mulberry32(1) } = {}) {
  const pool  = [...a, ...b];
  const total = pool.reduce((s, x) => s + x, 0);
  const gap   = sumA => Math.abs(sumA / a.length - (total - sumA) / b.length);
  const observed = gap(a.reduce((s, x) => s + x, 0));

  let extreme = 0;
  for (let i = 0; i < iterations; i++) {
    let sum = 0;
    for (let j = 0; j < a.length; j++) {
      const k = j + Math.floor(rng() * (pool.length - j));
      [pool[j], pool[k]] = [pool[k], pool[j]];
      sum += pool[j];
    }
    if (gap(sum) >= observed - 1e-12) extreme++;
  }
  return (extreme + 1) / (iterations + 1); // +1 keeps p above zero
}

/** Benjamini-Hochberg adjusted p-values (q-values), in the input order. */
export function benjaminiHochberg(pValues) {
  const order = pValues.map((p, i) => [p, i]).sort((x, y) => x[0] - y[0]);
  const q = new Array(pValues.length);
  let running = 1;
  for (let rank = order.length; rank >= 1; rank--) {
    const [p, i] = order[rank - 1];
    running = Math.min(running, (p * order.length) / rank);
    q[i] = running;
  }
  return q;
}
