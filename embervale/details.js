import { hue, ramp } from './sculpt.js';
import { pelt } from './pelt.js';

// Finishing touches shared by many animals.
export const ivory = [0x8d6b45, 0xf3e2b8, 0xfffbe6];
export function fangs(s, list, bone) {
  for (const [x, y, z, len, w = len * 0.42] of list)
    s.spike([x, y, z], [x * 1.04, y + (bone === 'jaw' ? len : -len), z + 0.01], w, ivory, {
      bone,
      pair: true,
      sides: 4,
      layer: pelt.plain,
    });
}
export const near = (r0, r1, ...d) => 1 - ramp(r0, r1, Math.hypot(...d));
export const dyes = (table) => Object.fromEntries(Object.entries(table).map(([k, v]) => [k, hue(v)]));
