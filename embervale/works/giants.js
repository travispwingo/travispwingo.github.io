// The giants of all lands by name: what stage/giants.js is handed to build from.
import { bell, bellShape } from './bell.js';
import { candle, candleShape, footing as candleFooting } from './candle.js';
import { elder, elderShape, footing as elderFooting } from './elder.js';
import { treeLeaf } from './herbal.js';
import { king, kingShape } from './king.js';
import { ribs, ribsShape } from './ribs.js';
import { ring, ringShape } from './ring.js';
import { span, spanShape } from './span.js';
import { spire, spireShape } from './spire.js';
import { footing as sweepFooting, sweep, sweepShape } from './sweep.js';
import { viaduct, viaductShape } from './viaduct.js';
import { wave, waveShape } from './wave.js';

// `leafy` makes the paint of the leaves, for those that wear any.
const leafy = treeLeaf;
export const giants = {
  sweep: { ...sweepShape, draw: sweep, leafy, footing: sweepFooting },
  candle: { ...candleShape, draw: candle, footing: candleFooting },
  wave: { ...waveShape, draw: wave },
  bell: { ...bellShape, draw: bell },
  elder: { ...elderShape, draw: elder, leafy, footing: elderFooting },
  king: { ...kingShape, draw: king, leafy },
  ring: { ...ringShape, draw: ring },
  span: { ...spanShape, draw: span },
  ribs: { ...ribsShape, draw: ribs },
  viaduct: { ...viaductShape, draw: viaduct, leafy },
  spire: { ...spireShape, draw: spire },
};
// What stops a walker, in the frame of the world: x, z, r, low, high. `place` is that of a card, y its foot.
export function solidsOf({ plan, x, z, yaw = 0, scale = 1 }, y) {
  const [c, s] = [Math.cos(yaw) * scale, Math.sin(yaw) * scale];
  return giants[plan].solids.map(([a, b, r, low, high]) => [
    x + a * c + b * s, z - a * s + b * c, r * scale, y + low * scale, y + high * scale,
  ]);
}
// How high a foot at (x, y, z) stands on the stairs and floors of a giant, or null beside them.
export function footingOf({ plan, x, z, yaw = 0, scale = 1 }, ground, at) {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)],
    [a, b] = [(at[0] - x) / scale, (at[2] - z) / scale],
    h = giants[plan].footing?.(a * c - b * s, (at[1] - ground) / scale, a * s + b * c);
  return h === null || h === undefined ? null : ground + h * scale;
}
