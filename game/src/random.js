// A small seeded generator so every seed builds the same island, and nothing uses Math.random for the world.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}

// Smooth one-dimensional noise: a handful of octaves of interpolated random heights.
export function makeNoise(random, octaves = 3) {
  const layers = [];
  for (let i = 0; i < octaves; i++) {
    const span = 6 << i;
    const points = Array.from({ length: span + 2 }, () => random.next() * 2 - 1);
    layers.push({ span, points });
  }
  return (x) => {
    let sum = 0;
    let weight = 0;
    let amp = 1;
    for (const layer of layers) {
      const t = ((x % layer.span) + layer.span) % layer.span;
      const a = layer.points[Math.floor(t)];
      const b = layer.points[Math.floor(t) + 1];
      const f = t - Math.floor(t);
      sum += (a + (b - a) * (f * f * (3 - 2 * f))) * amp;
      weight += amp;
      amp *= 0.5;
    }
    return sum / weight;
  };
}
