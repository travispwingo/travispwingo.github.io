// Who stands where. The land hands over all its places (land/stops.js), and each gets a scene from the pack
// of its land: shuffled once, dealt from the top, so that a traveller sees everything a land has before
// anything comes again, and nothing twice within an hour's walk. A second scene of one kind is never the
// first again either: it has other trees, other weather on its stones and other things left lying.
import { DRESS, DRESS_OF } from '../tables/dress.js';
import { number } from './aims.js';
import { scenes } from './scenes.js';

const { sin, cos, hypot, PI } = Math;
// Metres within which no plan is dealt twice, and those that every land needs often.
export const APART = 1200,
  OFTEN = 620;
export function fits(name, { kind, slope, wide = 0 }, land) {
  const s = scenes[name];
  return s.near.includes(kind) && slope <= s.slope && wide <= (s.wide ?? 1e9) && !!s.wet === (kind === 'bank')
    && (!s.lands || s.lands.includes(land));
}
// `places` as land/stops.js lists them, `kindOf(number of a land)` the key of its kind. Answers a map from
// the
// id of a place to { plan, variant }. A place for which nothing is left stays empty.
export function deal(places, kindOf) {
  const dealt = new Map(),
    names = Object.keys(scenes),
    packs = new Map(),
    set = [], // [plan, variant, x, z, land]
    rank = { bank: 0, town: 1, fork: 2, hilltop: 3, wood: 4, road: 5, quiet: 6, verge: 7 };
  const pack = (land) => {
    if (!packs.has(land))
      packs.set(land, new Map(names.map((name, i) => [name, number(land * 64 + 7, i) / 4294967296])));
    return packs.get(land);
  };
  // First those places that few scenes fit; else they would come away empty.
  const order = places.map((p, i) => [rank[p.kind] + (p.wild ? 10 : 0), i]).sort((a, b) => a[0] - b[0] ||
      a[1] - b[1]);
  for (const [, i] of order) {
    const p = places[i],
      land = p.kin ?? kindOf(p.land),
      order_ = pack(p.land);
    let best = null,
      least = 1e9;
    for (const name of names) {
      if (!fits(name, p, land)) continue;
      const s = scenes[name],
        reach = s.common ? OFTEN : APART;
      let here = 0,
        near = false;
      for (const [plan, , x, z, l] of set) {
        if (plan !== name) continue;
        if (l === p.land) here++;
        if (hypot(x - p.x, z - p.z) < reach) {
          near = true;
          break;
        }
      }
      if (near || (s.once && here)) continue;
      // What only this kind of land has comes before what all have, and what has not been dealt before that.
      const worth = here * 2 + order_.get(name) - (s.lands ? 0.25 : 0) + (s.common ? 0.3 : 0) +
        0.06 * s.near.length;
      if (worth < least) {
        least = worth;
        best = name;
      }
    }
    if (!best) continue;
    // The variant differs from that of the nearest one of its kind.
    let variant = number(p.number, 5) % 4,
      close = 1e9,
      other = -1;
    for (const [plan, v, x, z] of set)
      if (plan === best && hypot(x - p.x, z - p.z) < close) {
        close = hypot(x - p.x, z - p.z);
        other = v;
      }
    if (variant === other) variant = (variant + 1 + (p.number & 1)) % 4;
    set.push([best, variant, p.x, p.z, p.land]);
    dealt.set(p.id, { plan: best, variant });
  }
  return dealt;
}

// ——— Variants ———
// Small trees and bushes that keep company with a scene, as the land wears them, and the great one that leans
// over some.
function company(land) {
  const { edge, shrubs, old } = DRESS[DRESS_OF[land] ?? 'vale'],
    small = edge.map(([kind, , from, to]) => [kind, (from + to) / 2]);
  return { great: old.kind.length ? old.kind[0] : old.kind,
    small: [...small, ...shrubs.slice(0, 2).map(([kind]) => [kind, 1])] };
}
// Four moods: a place in flower, an old one that moss has taken, one where people work, one where they rest.
const moods = [
  (k) => [['flowers', 0, 0, 0, { list: [[0, 0, 0.5], [0.5, 0.3, 0.42, 'petal'], [-0.4, 0.35, 0.46, 'petal'],
    [0.2, -0.45, 0.4], [-0.6, -0.2, 0.36]] }], ['basket', 0, 0, k, {}], ['flowers', 0, 0, 0, { list: [[0, 0,
        0.6, 'petal'],
    [0.5, -0.3, 0.5, 'petal'], [-0.5, 0.2, 0.44]] }], ['toadstools', 0, 0, 0, { list: [[0, 0, 0.6], [0.4,
        0.2, 0.4],
    [-0.3, 0.3, 0.3]] }]],
  (k) => [['stones', 0, 0, 0, { list: [[0, 0, 1.2], [0.9, 0.3, 0.6], [-0.6, 0.6, 0.45]] }], ['logSeat', 0, 0,
      k, { long: 2.2 }],
    ['toadstools', 0, 0, 0, { list: [[0, 0, 0.7], [0.45, 0.25, 0.44], [-0.35, 0.3, 0.36], [0.1, -0.4,
        0.3]] }],
    ['crow', 0, 0, k, { pose: 'peck', seed: 5 }]],
  (k) => [['cask', 0, 0, k, {}], ['sack', 0, 0, k, { size: 0.8 }], ['chest', 0, 0, k, {}], ['ladder', 0, 0,
      k, { long: 2.2 },
    { pitch: 1.45, up: 0.12 }], ['pail', 0, 0, k, {}]],
  (k) => [['banner', 0, 0, 0.3 * sin(k), { high: 4.2, long: 1.9, family: 'roof' }], ['stool', 0, 0, k, {}],
    ['jug', 0, 0, k, {}], ['campfire', 0, 0, k, { kettle: false }], ['lampPost', 0, 0, k, { high: 2.8 }]],
];
// What a variant adds to the plan: things on a ring round it, never on the side from which one comes, and the
// trees behind. Answers { more, trees }.
export function garnish(name, variant, { number: seed = 1, land }) {
  const plan = scenes[name],
    ring = plan.garnish ?? plan.r * 0.72,
    pool = moods[variant](seed % 7),
    { great, small } = company(land),
    kept = plan.leans ? plan.trees.slice(0, 1).map(([, ...where]) => [great, ...where]) : [],
    more = [],
    trees = [...kept],
    clear = (x, z, r) => plan.solids.every(([a, b, q]) => hypot(a - x, b - z) > q + r)
      && (plan.worn ?? []).every(([a, b, q]) => hypot(a - x, b - z) > q * 0.7 + r * 0.5);
  if (!plan.wet) for (let k = 0; k < 3; k++) {
    const n = number(seed, k + 11),
      // Three corners: left, right and behind.
      a = [1.75, -1.75, PI][k] + (((n & 255) / 255) - 0.5) * 0.9,
      r = ring * (0.9 + 0.25 * ((n >>> 8) & 255) / 255),
      [x, z] = [r * sin(a), r * cos(a)],
      [thing, , , turn, told, how] = pool[(n >>> 16) % pool.length];
    if (clear(x, z, 0.5)) more.push([thing, x, z, turn, told, how]);
  }
  const spots = plan.trees?.slice(kept.length) ?? [];
  for (let k = 0; k < 2; k++) {
    const n = number(seed, k + 31),
      from = spots[k],
      a = PI + (k ? 0.9 : -0.9) + ((n & 255) / 255 - 0.5) * 0.5,
      r = plan.r * 0.88;
    if (!from && (k + variant) % 2) continue;
    const [kind, size] = small[(n >>> 8) % small.length];
    trees.push([kind, from ? from[1] : r * sin(a), from ? from[2] : r * cos(a),
      size * (0.85 + 0.35 * ((n >>> 16) & 255) / 255), (n & 63) / 10]);
  }
  return { more, trees };
}
