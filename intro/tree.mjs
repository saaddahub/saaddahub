// The portfolio's cherry tree (personal-portfolio/src/blossom.js), same seed, placed by hand for the profile.
const UP = -Math.PI / 2;

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SEED = 43;
const SHOOTS = 0.4; // chance of a side shoot at each joint along a mid-level limb

const BLOOM = [0, 0, 1, 1, 2, 2, 3, 4], BLOOM_DEEP = [3, 4, 4, 5, 5]; // indexes into the season's leaf colours

export function generateTree({ baseX, baseY, size, density = 1, seed = SEED }) {
  const r = rng(seed), rb = rng(seed ^ 0x9e3779b9);
  const trunk = 0.3, fan = 0.22, narrow = 1;
  const segments = [], glows = [], dots = [];

  const cluster = (x, y, dist, scale) => {
    const rad = size * (0.026 + rb() * 0.03) * scale;
    const deep = rb() < 0.35; // part of the crown sits behind the rest
    glows.push({ x, y, rad: rad * 2.2, dist, alpha: deep ? 0.04 : 0.085 });
    const n = Math.round((11 + rb() * 15) * scale * density);
    const palette = deep ? BLOOM_DEEP : BLOOM;
    for (let i = 0; i < n; i++) {
      const a = rb() * Math.PI * 2, s = Math.sqrt(rb()) * rad;
      dots.push({
        x: x + Math.cos(a) * s,
        y: y + Math.sin(a) * s * 0.78 - rad * 0.15,
        r: size * (0.0015 + rb() * 0.0029) * (deep ? 0.85 : 1),
        c: palette[Math.floor(rb() * palette.length)],
        alpha: deep ? 0.6 : 0.9,
        dist: dist + rb() * size * 0.12,
      });
    }
  };

  const branch = (x, y, angle, len, w, depth, dist) => {
    const steps = depth < 2 ? 6 : depth < 4 ? 4 : 3, wEnd = w * (depth < 1 ? 0.7 : 0.72);
    // Each limb bends one way along its length instead of zigzagging,
    // and outer limbs arch down under their own weight.
    const bend = (r() - 0.5) * (depth < 2 ? 0.05 : 0.18);
    const sag = depth >= 3 ? 0.028 * (depth - 2) : 0;
    let a = angle, px = x, py = y, d = dist;
    for (let i = 0; i < steps; i++) {
      a += bend + (r() - 0.5) * (depth < 2 ? 0.08 : 0.2) + sag * Math.cos(a);
      const l = len / steps, nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l;
      const w1 = w + (wEnd - w) * ((i + 1) / steps);
      segments.push({ x1: px, y1: py, x2: nx, y2: ny, w0: w + (wEnd - w) * (i / steps), w1, d0: d, d1: d + l, depth, seed: r() });
      px = nx; py = ny; d += l;
      // Side shoots along the limb fill the crown the way a real cherry does, not only forks at the ends.
      if (depth >= 2 && depth <= 6 && i < steps - 1 && r() < SHOOTS) {
        const side = r() < 0.5 ? -1 : 1;
        branch(px, py, a + side * (0.55 + r() * 0.5), len * (0.36 + r() * 0.22), w1 * 0.5, depth + 2, d);
      }
      if (depth >= 3 && i < steps - 1 && r() < 0.18) cluster(px, py, d, 0.4);
    }
    if (depth >= 8 || len < size * 0.02) return cluster(px, py, d, 0.42);
    const kids = depth < 1 ? 2 : r() < 0.3 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const side = kids === 3 ? k - 1 : k === 0 ? -1 : 1;
      // Push deeper branches away from vertical so the canopy spreads like an umbrella.
      // The first fork always opens wide enough that the two main limbs never cross.
      const open = depth === 0 ? 0.42 + r() * 0.22 : 0.28 + r() * 0.36;
      const spread = a + side * open * narrow + (a - UP) * (depth >= 2 ? fan : 0.05);
      branch(px, py, Math.max(UP - 1.5, Math.min(UP + 1.5, spread)), len * (0.7 + r() * 0.12), wEnd * (kids === 3 ? 0.78 : 0.86), depth + 1, d);
    }
  };

  branch(baseX, baseY, UP - 0.12, size * trunk, size * 0.068, 0, 0);
  segments.sort((p, q) => p.d0 - q.d0);
  glows.sort((p, q) => p.dist - q.dist);
  dots.sort((p, q) => p.dist - q.dist);
  const maxDist = Math.max(dots.at(-1)?.dist ?? 0, ...segments.map(s => s.d1));
  return { segments, glows, dots, maxDist };
}
