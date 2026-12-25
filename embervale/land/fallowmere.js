// The first village a hero sees, on top of what the rule gives to every village: gates over the road that bid
// him welcome, a table laid before the inn, flowers along the walls, hives, a
// swing and cherry trees. Everything finds its place on the same site (land/plot.js), so nothing stands in
// anything else.
import { max, min } from './numbers.js';
import { span, yawOf } from './plot.js';

export function adorn({ site, plan, set, by, homes, middle }) {
  /* A gate where each road comes in, its two posts beside the wheel tracks */

  const posts = (p, wide) => [-1, 1].map((k) => ({ x: p.x + p.c * k * wide, z: p.z - p.s * k * wide, s: p.s,
    c: p.c }));
  const gates = [];
  for (const far of [38, 40, 36, 42, 34, 44, 32, 30]) for (const [ax, az, bx, bz, wide] of site.roads) {
    const long = span(ax, az, bx, bz),
      half = wide + 0.75;
    let best = null;
    for (let t = 0; t <= 1; t += 1 / 16) {
      const x = ax + (bx - ax) * t,
        z = az + (bz - az) * t,
        miss = span(x, z, middle.x, middle.z) - far;
      if (miss * miss < (best?.miss ?? 0.9)) best = { x, z, miss: miss * miss, s: (bx - ax) / long,
        c: (bz - az) / long };
    }
    // One for each way out, and never two on the same one.
    if (!best || gates.some((g) => span(g.x, g.z, best.x, best.z) < 45) || gates.length > 2) continue;
    const feet = posts(best, half);
    if (feet.some((p) => !site.free(p, [[0, 0, 0.4]], 0.5, 0.15) || !site.dry(p.x, p.z, 0.6))) continue;
    // It is read by whoever comes in.
    if ((middle.x - best.x) * best.s + (middle.z - best.z) * best.c > 0) [best.s, best.c] = [-best.s,
      -best.c];
    const heights = feet.map((p) => site.height(p.x, p.z));
    for (const p of feet) site.take(p, [[0, 0, 0.4, 4.6]], 'gate');
    gates.push(best);
    plan.things.push(['welcome', best.x, best.z, yawOf(best.s, best.c), { half, name: plan.name,
      feet: heights.map((h) => h - min(...heights)) }, min(...heights)]);
    // Two cherry trees stand guard outside.
    for (const k of [-1, 1]) {
      const [x, z] = [best.x + best.c * k * (half + 4.6) + best.s * 4.5, best.z - best.s * k * (half + 4.6)
        + best.c * 4.5],
        p = { x, z, s: 0, c: 1 };
      if (!site.free(p, [[0, 0, 1.6]], 0.3, 0.6) || !site.dry(x, z, 1.5)) continue;
      site.take(p, [[0, 0, 1.6]], 'tree');
      plan.trees.push(['cherry', x, z, 0.92, 2.1 * k, site.height(x, z)]);
    }
  }

  /* What stands before the doors */

  const { inn } = plan;
  if (inn) {
    const front = inn.d / 2;
    set('feast', by(inn, [[-4.3, front + 2], [4.3, front + 2], [-5, front + 3], [5, front + 3]]),
      { gap: 0.15 });
    set('catnap', by(inn, [[2.75, front + 0.85], [-2.75, front + 0.85], [3.4, front + 1.2]]), { gap: 0 });
  }
  const list = homes.filter((h) => h.trade !== 'stable');
  for (const h of list) for (const k of [-1, 1])
    set('border', by(h, [[k * 2.75, 4.35], [k * 2.9, 4.6], [k * 4.75, 1, k > 0 ? 1 : 3]]), { gap: -0.1,
      verge: 0.15, steep: 0.8 }, h.n * 2 + max(k, 0));
  const last = list.filter((h) => h.trade === 'home').sort((p, q) => span(q.x, q.z, middle.x, middle.z)
    - span(p.x, p.z, middle.x, middle.z));
  const yard = (name, how) => {
    for (const h of last) if (set(name, by(h, [[7, 0.5], [-7, 0.5], [0, -7, 2], [5.6, 4.4], [-5.6, 4.4],
      [8.5, -2], [-8.5, -2]]), how)) return;
  };
  yard('hives', { gap: 0.3 });
  yard('swing', { gap: 0.5 });
}
