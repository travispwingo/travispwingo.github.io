// What stands and lies on one square of 60 metres. It is worked out from the number of the world and the
// place alone: whatever reaches over the rim (an old tree with its circle, a pile of stones) is found again
// by both sides, so no square asks its neighbour and the order of visiting does not matter.
//
// The big things come first and the small ones keep clear of them: places for a scene, old trees, stones,
// copses, then the common trees, then what grows under and between them.
import { IVIED, PLANT, STONE, TRUNK } from '../tables/plants.js';
import { FROSTED, STONY } from '../tables/coats.js';
import { scatter, squares } from './scatter.js';
import { floor, sqrt, abs, min, max, clamp, mix, smooth, hash, chance, noise, dirs } from './numbers.js';
import {
  AGE, BROAD, DRIFT, EAST, GAP, HEATH, LONG, MOOD, RISE, ROAD, ROOM, SNOW, SOUTH, STEEP, TONE, WOOD,
  dye, fieldsOf, fieldsOver, fromSite, packLean, packTint, saltsOf, toSite, trackAt, viewAt,
} from './plants.js';
import { layOf, roomAt } from './lay.js';
import { waterAt } from './tile.js';
import { frozen } from './marks.js';
import { REACH } from './stops.js';

export const SIDE = 60,
  WEST = -90,
  NORTH = -270;
const LATTICE = 1.5,
  P = PLANT,
  // These stand with their feet in the water.
  WADERS = [P.willow, P.fen, 109, 110, 115],
  far = (ax, az, bx, bz) => sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz));
// The hand-made heart has its own plants. A crown may reach over its rim, a trunk may not.
const inHeart = (x, z) => x > -94 && x < 454 && z > -274 && z < 94;
const WINDSWEPT = { leads: [P.boulder, P.ledge, P.ledge, P.boulder, P.fin], size: [0.6, 1.5] };
const pick = (list, t) => list[min(list.length - 1, floor(t * list.length))];
// One kind, or one out of several.
const kindOf = ({ kind }, t) => (kind.length ? pick(kind, t) : kind);
// One of [kind, share, ...] by its share, each share changed by `fit`.
function draw(list, t, fit = (row) => row[1]) {
  let all = 0;
  for (const row of list) all += fit(row);
  t *= all;
  for (const row of list) if ((t -= fit(row)) < 0) return row;
  return list[list.length - 1];
}

// ——— The big things, each found from any side ———
// The places of small scenes within a box (see stops.js).
export function spotsIn({ stops: { spots } }, [left, top, right, bottom]) {
  const out = [];
  for (let j = floor(top / 60); j * 60 < bottom; j++)
    for (let i = floor(left / 60); i * 60 < right; i++)
      for (const s of spots.get(i * 4096 + j) ?? [])
        if (s.x >= left && s.x < right && s.z >= top && s.z < bottom) out.push(s);
  return out;
}

// Everything that a piece of land holds, laid down in one list. `part` is 'tall' (trees, stones, hedges: what
// is seen from afar), 'low' (what grows below the knee) or 'trees' (only the crowns that the far cards need).
// `heights`, 41 by 41 from the north-west corner, may be handed in when the ground of this square is known.
export function cell(...order) {
  const work = grow(...order);
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}
// The same in steps of a few milliseconds, for a page that has no worker.
export function* grow(land, cx, cz, part = 'tall', heights = null) {
  const S = layOf(land),
    left = WEST + cx * SIDE,
    top = NORTH + cz * SIDE,
    right = left + SIDE,
    bottom = top + SIDE,
    box = [left, top, right, bottom],
    wider = (r) => [left - r, top - r, right + r, bottom + r],
    rows = [],
    solids = [];
  const fields = fieldsOver(S),
    salts = saltsOf(S.root),
    crops = fieldsOf(S),
    here = S.blank(),
    tone = [0, 0, 0],
    within = (x, z) => x >= left && x < right && z >= top && z < bottom,
    dice = (x, z, salt) => chance(floor(x * 16), floor(z * 16), salt);

  // The ground as it is drawn: flat triangles between corners one and a half metres apart.
  const n = SIDE / LATTICE + 9,
    drawn = new Float64Array(n * n).fill(NaN);
  if (heights) for (let j = 0; j <= 40; j++) for (let i = 0; i <= 40; i++)
    drawn[(j + 4) * n + i + 4] = heights[j * 41 + i];
  const corner = (i, j) => {
    const q = (j + 4) * n + i + 4;
    if (drawn[q] !== drawn[q]) drawn[q] = S.at(left + i * LATTICE, top + j * LATTICE, here).y;
    return drawn[q];
  };
  const ground = (x, z) => {
    const u = clamp((x - left) / LATTICE, -4, n - 5.001),
      v = clamp((z - top) / LATTICE, -4, n - 5.001),
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      p = corner(i + 1, j),
      q = corner(i, j + 1);
    if (a + b <= 1) return corner(i, j) * (1 - a - b) + p * a + q * b;
    return corner(i + 1, j + 1) * (a + b - 1) + q * (1 - a) + p * (1 - b);
  };
  const fall = (x, z, r) =>
    [(ground(x + r, z) - ground(x - r, z)) / (2 * r), (ground(x, z + r) - ground(x, z - r)) / (2 * r)];
  // How far a place is from water, road and houses, to the centimetre and not from the mesh.
  const clear = (x, z, water, road, low = false) => {
    S.edge(x, z, ground(x, z), here);
    return here.gap >= water && here.road >= road && roomAt(S, x, z, low) >= 1 && !inHeart(x, z);
  };
  const put = (kind, x, y, z, scale, yaw, tint, lean) => rows.push(kind, x, y, z, scale, yaw, tint, lean);
  const turfAt = (x, z, k = 1) => {
    const f = fields(x, z);
    dye(S, fields.dress(x, z), x, z, f, crops(x, z), tone);
    return packTint(tone[0] * k, tone[1] * k, tone[2] * k);
  };

  // A tree: a little lower where the ground falls, so that no root hangs in the air.
  function tree(kind, x, z, scale, d, yaw = d * 6.2832) {
    const { foot } = TRUNK[kind],
      r = foot[0] * scale;
    // Nothing tall stands in the first sixty metres before an overlook.
    if (!within(x, z) || (scale > 0.45 && viewAt(S, x, z) > 0.5)) return;
    if (!clear(x, z, WADERS.includes(kind) ? r * 0.7 : r + 0.5, r + 1.4)) return;
    const f = fields(x, z),
      gx = f[EAST],
      gz = f[SOUTH],
      steep = f[STEEP];
    // A fir beside a path would hang its boughs before the eye.
    if (steep > 0.75 || (TRUNK[kind].skirt && f[ROAD] < TRUNK[kind].crown * scale + 0.4)) return;
    const y = ground(x, z) - 0.05 * scale - 0.3 * r * max(0, steep - 0.35),
      light = 0.92 + 0.16 * dice(x, z, salts.plant + 11);
    // The tint of a crown is its light, a little warmer or cooler from tree to tree.
    const warm = 0.06 * (dice(x, z, salts.plant + 12) - 0.5);
    put(kind, x, y, z, scale, yaw, packTint(light + warm, light, light - warm), packLean(gx, gz));
    // In a cold land the wind lays snow against it.
    if (part === 'tall' && f[SNOW] > 0.5 && d < 0.6) stone(P.drift, x + r + 0.3, z + 0.4, 0.7 + 0.5 * r + d,
        0.45);
    solids.push(x, z, r, y - 1, y + foot[1] * scale);
  }
  // A stone. Flat ones lie with the slope, upright ones stand in it, and all are set as deep as their lowest
  // side.
  function stone(kind, x, z, scale, d) {
    const { foot, spread, lie } = STONE[kind],
      r = foot[0] * scale;
    if (!within(x, z) || !clear(x, z, r + 0.3, max(r, 0.5) + 0.8)) return;
    const [gx, gz] = fall(x, z, max(1, spread * scale * 0.7)),
      f = fields(x, z),
      y0 = ground(x, z);
    if (gx * gx + gz * gz > 1.4) return;
    let y = y0;
    for (let k = 0; k < 16; k += 2) {
      const ex = dirs[k * 2] * spread * scale * 0.72,
        ez = dirs[k * 2 + 1] * spread * scale * 0.72;
      y = min(y, ground(x + ex, z + ez) - lie * (gx * ex + gz * ez));
    }
    // A slab that lies on a crest would hold its end into the air.
    if (kind === P.ledge && f[SNOW] > 0.35) y -= 0.3 * scale;
    // Where even that would bury it, the place is not for a stone.
    if (y0 - y > (kind === P.pebbles ? 0.3 : 0.9) * scale + 0.25) return;
    const { tint: { rock, crystal }, growth } = fields.dress(x, z),
      own = kind === P.crystal ? crystal : kind === P.drift ? [1, 1.1, 1.3] : rock,
      coat = STONY[f[SNOW] > 0.35 ? 'snow' : growth]?.[kind],
      k = 0.94 + 0.12 * d;
    put(coat ?? kind, x, y, z, scale, d * 6.2832, packTint(own[0] * k, own[1] * k, own[2] * k),
      packLean(gx * lie, gz * lie));
    // Large stones are often overgrown: half a number above the stone is its coat of ivy.
    if (IVIED.includes(kind) && !coat && dice(z, x, salts.stone + 9) < scale * 0.42)
      put(kind + 0.5, x, y, z, scale, d * 6.2832, packTint(0.34, 0.34, 0.34), packLean(gx * lie, gz * lie));
    if (r > 0.3) solids.push(x, z, r, y - 1, y + foot[1] * scale);
  }

  const spots = spotsIn(S, wider(40)),
    // [x, z, how far others keep away].
    // One at a bank reaches further inland than out over the water.
    taken = spots.map((s) => (s.kind === 'bank' ? [s.x - 2.5 * s.dx, s.z - 2.5 * s.dz, REACH] : [s.x, s.z,
        REACH]));
  const free = (x, z, r = 0) => {
    for (const t of taken) if (far(x, z, t[0], t[1]) < t[2] + r) return false;
    return true;
  };

  yield;
  // Old trees: one in the middle of every group of a wood, and one alone on a hill or in a wide meadow.
  const elders = [];
  const first = fields.dress((left + right) / 2, (top + bottom) / 2);
  squares(wider(34), first.old.square, salts.plant + 20, (x, z, i, j) => {
    const f = fields(x, z),
      dress = fields.dress(x, z),
      d = chance(i, j, salts.plant + 21);
    let lead = null;
    if (f[WOOD] > 0.3) lead = d < dress.old.share * (0.55 + 0.6 * f[AGE])
      && f[STEEP] < 0.5 ? dress.old : null;
    else if (f[WOOD] < 0.05 && f[RISE] > 0.9 && f[STEEP] < 0.32) lead = d < dress.lone.share *
      smooth(0.9, 2.2, f[RISE]) ? dress.lone : null;
    if (!lead || f[HEATH] > (lead.moor ?? 0.6) || (f[SNOW] > 0.3 && !dress.cold)) return;
    const size = mix(lead.size[0], lead.size[1], chance(j, i, salts.plant + 22)),
      kind = kindOf(lead, chance(j, i, salts.plant + 24)),
      r = TRUNK[kind].room * size;
    if (f[GAP] < r + 2 || f[ROAD] < r + 2.5 || f[ROOM] < 5 || crops(x, z) || !free(x, z, r)) return;
    elders.push([x, z, size, kind, f[WOOD]]);
  });
  for (const e of elders) taken.push([e[0], e[1], TRUNK[e[3]].room * e[2]]);

  yield;
  // Stones: a pile where the ground breaks, blocks at the foot of a slope and beside the brook, tors on the
  // heights.
  const piles = [];
  const pile = (x, z, i, j, plan, salt, chanceOf) => {
    const f = fields(x, z),
      dress = fields.dress(x, z);
    if (chance(i, j, salt + 1) > chanceOf(f, dress) || f[STEEP] > 0.95) return;
    const kind = pick(plan(dress).leads, chance(j, i, salt + 2)),
      range = plan(dress).size ?? [0.85, 1.35],
      seen = viewAt(S, x, z) > 0.5,
      // What stands before an overlook is only as high as a wall one looks over.
      size = mix(range[0], range[1], chance(i, j, salt + 3)) * (1 + 0.35 * smooth(0.3, 0.7, f[STEEP]))
        * (seen ? 0.5 : 1),
      r = STONE[kind].spread * size;
    if ((seen && (kind === P.tor || kind === P.fin)) || f[GAP] < 0.8 || f[ROAD] < r * 0.6 + 1 || f[ROOM] < 4 || crops(x, z) || !free(x, z, r * 0.7)) return;
    piles.push([x, z, size, kind, i, j, salt]);
  };
  squares(wider(20), first.tors.square, salts.stone, (x, z, i, j) =>
    pile(x, z, i, j, (d) => d.tors, salts.stone,
      (f, d) => d.tors.share * (0.2 + 1.3 * smooth(-0.15, 0.3, f[MOOD])) *
        max(max(f[HEATH], smooth(2.2, 4.4, f[RISE])) * (1 - f[WOOD]), d.tors.wild)),
  );
  squares(wider(20), first.rocks.square, salts.stone + 5, (x, z, i, j) =>
    pile(x, z, i, j, (d) => d.rocks, salts.stone + 5, (f, { rocks }) =>
      rocks.share + rocks.steep * smooth(0.3, 0.62, f[STEEP]) + rocks.bank * smooth(7, 2, f[GAP]) + 0.25 *
        f[HEATH]),
  );
  // On open snow the wind has laid the rock bare, most of all on the heights.
  squares(wider(20), 21, salts.stone + 30, (x, z, i, j) =>
    pile(x, z, i, j, () => WINDSWEPT, salts.stone + 30, (f) => (f[SNOW] < 0.45 ? 0
      : (0.3 + 0.45 * smooth(0.3, 2, f[RISE])) * smooth(0.4, 0.1, f[WOOD]))));
  for (const p of piles) taken.push([p[0], p[1], STONE[p[3]].spread * p[2] * 0.8]);

  yield;
  // Copses: a few trees that keep together in open land, one of them larger than the rest.
  const copses = [],
    asked = [];
  squares(wider(21), first.copse.square, salts.plant + 25, (x, z, i, j) => {
    const f = fields(x, z),
      { copse, cold } = fields.dress(x, z),
      d = chance(i, j, salts.plant + 26);
    if (f[SNOW] > 0.3 && !cold) return;
    if (f[WOOD] > 0.05 || d > copse.share * (1 - copse.moor * f[HEATH]) || f[STEEP] > 0.5 || f[GAP] < 6 ||
      f[ROAD] < 6 || f[ROOM] < 8 || crops(x, z)) return;
    copses.push([x, z, i, j, pick(copse.leads, d / copse.share), copse.many]);
  });
  for (const [x, z, i, j, kind, many] of copses) {
    const { trees, edge } = fields.dress(x, z),
      count = many[0] + floor(chance(j, i, salts.plant + 27) * (many[1] - many[0] + 1)),
      row = trees.find((t) => t[0] === kind) ?? [kind, 1, 0.5, 0.8, 1.15];
    for (let k = 0; k < count; k++) {
      const h = hash(i * 16 + k, j, salts.plant + 28),
        turn = ((k * 6 + ((h >>> 4) & 3)) & 15) * 2,
        r = k ? 4.6 + ((h >>> 8) & 255) / 60 + k * 0.7 : 0,
        px = x + dirs[turn] * r,
        pz = z + dirs[turn + 1] * r,
        d = (h >>> 16) / 65536,
        f = fields(px, pz);
      // Not into the wood, the trees of the brook or a field: those have trees of their own.
      if (f[WOOD] > 0.02 || f[GAP] < 9 || crops(px, pz) || !free(px, pz, 1)) continue;
      asked.push([px, pz, k > 2 && d > 0.6 ? edge[0][0] : kind, mix(row[3], row[4], k ? d * 0.7 : 1), d, h]);
    }
  }
  // Where two copses reach into each other, the tree with the higher number has the place. Each asks what was
  // wanted, not what was granted, so the answer is the same from every square.
  const groups = asked.filter((a) =>
    !asked.some((b) => b[5] > a[5] && far(a[0], a[1], b[0], b[1]) < 3.6));

  // Some kinds keep to groves of their own, a few hundred metres apart: there one meets them, and nowhere
  // else.
  const grove = (f, from) => {
    if (from === undefined) return 1;
    return from < 0 ? smooth(-from - 0.08, 0.12 - from, -f[MOOD]) : smooth(from - 0.08, from + 0.12, f[MOOD]);
  };
  // Kinds keep together: every tree takes after the nearest head of a family, and few go their own way. One
  // looks at groves then and not at a sample of everything that grows here.
  const nature = (x, z) => {
    const size = 36,
      i0 = floor(x / size),
      j0 = floor(z / size);
    let best = 1e9,
      head = 0;
    for (let j = j0 - 1; j <= j0 + 1; j++)
      for (let i = i0 - 1; i <= i0 + 1; i++) {
        const h = hash(i, j, salts.plant + 14),
          d = far(x, z, (i + (h & 65535) / 65536) * size, (j + (h >>> 16) / 65536) * size);
        if (d < best) {
          best = d;
          head = chance(j, i, salts.plant + 15);
        }
      }
    return dice(x, z, salts.plant + 16) < 0.9 ? head : dice(z, x, salts.plant + 16);
  };
  const inWood = (kind, x, z, f) =>
    draw(kind, nature(x, z), (row) => row[1] * (1.05 - abs(row[2] - f[AGE])) * grove(f, row[5]));

  const trees = part !== 'low';
  yield;
  // The common trees of a wood stand 6 metres apart and more, in groups with open floor between them: large
  // ones in the middle of a group, small ones round it. At the rim they grow thin.
  const groupAt = (x, z) => smooth(-0.34, 0.24, noise(x / 15.5, z / 15.5, salts.plant + 34));
  const stand = scatter(wider(3), first.wood.gap, salts.plant + 30, (x, z, d) => {
    const f = fields(x, z);
    return f[WOOD] > 0.03 && d < (0.2 + 0.68 * f[WOOD]) * mix(0.16, 1.15, groupAt(x, z)) &&
      f[STEEP] < 0.62 && (f[SNOW] < 0.3 || d < 0.34 || fields.dress(x, z).cold) && f[GAP] > 1.4 &&
      f[ROAD] > 2 && free(x, z, 1.5);
  });
  yield;
  // Trees that love water line the brook, with gaps where one looks through.
  const shore = scatter(wider(3), first.water.gap, salts.plant + 35, (x, z, d) => {
    const f = fields(x, z),
      { water, cold } = fields.dress(x, z);
    if (f[SNOW] > 0.3 && !cold) return false;
    if (f[GAP] < 1 || f[GAP] > 7 || f[ROAD] < 3 || f[STEEP] > 0.6 || !free(x, z, 2)) return false;
    return d < water.share * smooth(-0.35, 0.25, f[MOOD] + f[DRIFT] * 0.6);
  }).filter(([x, z]) => stand.every((s) => far(s[0], s[1], x, z) > 4.5));
  const planted = [...stand, ...groups, ...shore],
    alone = (x, z, r) => planted.every((t) => far(t[0], t[1], x, z) > r);
  if (trees) {
    for (const [x, z, size, kind] of elders) tree(kind, x, z, size, dice(x, z, salts.plant + 23));
    for (const [x, z] of stand) {
      const f = fields(x, z),
        dress = fields.dress(x, z),
        d = dice(x, z, salts.plant + 31);
      if (f[SNOW] > 0.3 && !dress.cold) {
        // Up in the snow only the dark ones last, and they stay small.
        tree(pick(dress.snow, dice(z, x, salts.plant + 32)), x, z, 0.62 + 0.4 * d, d);
      } else if (f[WOOD] < 0.32) {
        const row = draw(dress.edge, nature(x, z), (e) => e[1] * grove(f, e[4]));
        tree(row[0], x, z, mix(row[2], row[3], d), d);
      } else {
        const row = inWood(dress.trees, x, z, f);
        // Younger towards the rim, taller in the shelter of the middle and in the heart of their group.
        tree(row[0], x, z, mix(row[3], row[4], 0.45 * d + 0.55 * groupAt(x, z)) *
          mix(0.8, 1, smooth(0.3, 0.8, f[WOOD])), dice(z, x, salts.plant + 33));
      }
    }
    for (const [x, z, kind, size, d] of groups) tree(kind, x, z, size, d);
    for (const [x, z] of shore) {
      const d = dice(x, z, salts.plant + 36);
      tree(fields.dress(x, z).water.tree, x, z, 0.78 + 0.42 * d, d);
    }
  }

  yield;
  // Field sides: hedges with gates, and now and then a great oak standing in one.
  const hedged = (visit) => {
    for (const site of S.sites) {
      if (!site.fields || far(site.x, site.z, left + SIDE / 2, top + SIDE / 2) > site.fields + 90) continue;
      const seen = [[left, top], [right, top], [left, bottom],
        [right, bottom]].map(([x, z]) => toSite(site, x, z)),
        lowest = (k, size) => floor(min(min(seen[0][k], seen[1][k]), min(seen[2][k], seen[3][k])) / size),
        highest = (k, size) => floor(max(max(seen[0][k], seen[1][k]), max(seen[2][k], seen[3][k])) / size);
      for (let i = lowest(0, LONG); i <= highest(0, LONG); i++)
        for (let j = lowest(1, BROAD); j <= highest(1, BROAD); j++) visit(site, i, j);
    }
  };
  if (trees)
    hedged((site, i, j) => {
      const use = crops.use(site, i, j);
      for (const side of [0, 1]) {
        const other = side ? crops.use(site, i, j - 1) : crops.use(site, i - 1, j);
        if ((!use && !other) || chance(i * 2 + side, j, salts.plant + 40) > 0.62) continue;
        const long = side ? LONG : BROAD,
          step = 2.7,
          gate = 0.3 + 0.4 * chance(j, i * 2 + side, salts.plant + 41),
          count = floor(long / step),
          // One oak at most, away from both ends. The corner, where four hedges meet, belongs to one of them.
          luck = chance(i * 2 + side, j, salts.plant + 44),
          oak = luck < 0.6 ? 3 + floor((luck / 0.6) * (count - 6)) : -1,
          corner = !side && chance(j, i, salts.plant + 44) < 0.6;
        for (let k = 0; k < count; k++) {
          const t = (k + 0.5) * step;
          if (abs(t - gate * long) < 2.6) continue;
          const off = 0.5 * noise(t / 7 + i * 3, j * 5 + side, salts.plant + 42),
            [x, z] = side ? fromSite(site, i * LONG + t, j * BROAD + off) :
              fromSite(site, i * LONG + off, j * BROAD + t);
          if (!within(x, z) || !clear(x, z, 1.4, 1.5) || !free(x, z, 0.5) || fields(x, z)[SNOW] > 0.3)
            continue;
          const d = dice(x, z, salts.plant + 43);
          if (part !== 'trees') {
            const [gx, gz] = fall(x, z, 1.5),
              c = side ? site.dx : -site.dz,
              s = side ? site.dz : site.dx,
              light = 0.94 + 0.12 * d;
            put(P.hedge, x, ground(x, z) - 0.04, z, 0.92 + 0.2 * d, turnOf(c, s),
              packTint(light, light, light), packLean(gx, gz));
            solids.push(x, z, 1, ground(x, z) - 1, ground(x, z) + 1.7);
          }
          if ((k === oak || (corner && k === 0)) && alone(x, z, 4))
            tree(d > 0.88 ? P.hawthorn : P.hedgeOak, x, z, 0.8 + 0.3 * d, dice(z, x, salts.plant + 43));
        }
      }
    });

  yield;
  // Piles of stone, with smaller ones that have rolled downhill from the first.
  if (part === 'tall')
    for (const [x, z, size, kind, i, j, salt] of piles) {
      const f = fields(x, z),
        gx = f[EAST],
        gz = f[SOUTH],
        steep = f[STEEP] + 1e-6;
      stone(kind, x, z, size, chance(i, j, salt + 4));
      const count = 2 + (hash(j, i, salt + 4) & 3);
      for (let k = 0; k < count; k++) {
        const h = hash(i * 16 + k, j, salt + 4),
          turn = ((h >>> 3) & 15) * 2,
          pull = smooth(0.1, 0.4, steep) * 1.3,
          wx = dirs[turn] - (gx / steep) * pull,
          wz = dirs[turn + 1] - (gz / steep) * pull,
          len = sqrt(wx * wx + wz * wz) + 1e-6,
          r = STONE[kind].spread * size * 0.9 + 0.7 + ((h >>> 8) & 255) / 110 + k * 0.5,
          d = (h >>> 16) / 65536;
        stone(k > 1 ? P.pebbles : P.boulder, x + (wx / len) * r, z + (wz / len) * r,
          (k > 1 ? 0.9 : 0.34) + d * 0.36 * size, d);
      }
    }

  // Open snow: young firs stand together half buried, and here and there somebody has piled stones on a height.
  if (part === 'tall') {
    squares(wider(8), 23, salts.stone + 37, (x, z, i, j) => {
      const h = hash(i, j, salts.stone + 38),
        f = fields(x, z);
      if (f[SNOW] < 0.5 || f[WOOD] > 0.3 || f[STEEP] > 0.55 || f[GAP] < 2 || f[ROAD] < 1.5 || f[ROOM] < 4 ||
        !free(x, z, 0.5)) return;
      if ((h & 255) < 90)
        for (let k = 0; k < 2 + ((h >>> 8) & 3); k++) {
          const d = hash(i * 8 + k, j, salts.stone + 38) / 4294967296,
            a = ((h >>> 12) + k * 5 & 15) * 2,
            px = x + dirs[a] * (1 + k * 0.9),
            pz = z + dirs[a + 1] * (1 + k * 0.9);
          tree(120, px, pz, 0.2 + 0.24 * d, d);
        }
      else if ((h & 255) > 225 && f[RISE] > 0.5 && within(x, z) && clear(x, z, 2, 2)) {
        const own = fields.dress(x, z).tint.rock,
          tint = packTint(...own),
          // On a slope the pile stands deeper, so that no light falls under its lowest stone.
          foot = ground(x, z) - 0.6 * f[STEEP];
        for (const [k, size, up] of [[0, 0.62, -0.1], [1, 0.46, 0.8], [2, 0.31, 1.5], [3, 0.2, 1.95]])
          put(STONY.snow[P.boulder], x + 0.06 * k, foot + up, z, size, k * 2.1 + (h & 7), tint, packLean(0, 0));
        solids.push(x, z, 0.9, foot - 1, foot + 2.4);
      }
    });
  }

  yield;
  // What a cliff has lost lies at its foot: great blocks right under the wall, lesser ones farther out. A place
  // that lies lower than the land around it asks for a wall in eight directions.
  if (part === 'tall')
    for (const [x, z] of scatter(box, 4.6, salts.stone + 20, (x, z, d) => {
      const f = fields(x, z);
      if (f[RISE] > -1.2 || f[STEEP] > 0.8 || !within(x, z)) return false;
      let wall = 0;
      const y = ground(x, z);
      for (let k = 0; k < 32; k += 4)
        wall = max(wall, ground(x + dirs[k] * 11, z + dirs[k + 1] * 11) - y);
      return d < smooth(5, 11, wall) * (0.4 + 0.5 * smooth(-0.2, 0.3, f[DRIFT]));
    })) {
      const d = dice(x, z, salts.stone + 21),
        big = 0.6 + 1.7 * d * d;
      stone(P.boulder, x, z, big, dice(z, x, salts.stone + 21));
      stone(P.pebbles, x + 1.6 * big + 0.8, z + 0.7, 0.9 + 0.5 * d, dice(z, x, salts.stone + 22));
    }

  yield;
  const bush = (x, z, d) => {
    // Where snow has come over another land, few bushes look out of it, and those are white.
    const white = fields(x, z)[SNOW] > 0.3,
      { shrubs, cold } = fields.dress(x, z);
    if ((white && !cold && d > 0.45) || crops(x, z) || !clear(x, z, 1.1, 1.3)) return;
    const [gx, gz] = fall(x, z, 1),
      light = 0.92 + 0.16 * d;
    // Most of a thicket is of one kind, from a sapling to a dome one cannot look over.
    const luck = d * 8 - floor(d * 8) < 0.7 ? dice(floor(x / 9), floor(z / 9), salts.plant + 47) : dice(z, x, salts.plant + 47);
    put(white ? FROSTED : draw(shrubs, luck)[0], x, ground(x, z) - 0.06, z, 0.52 + 0.95 * d * d + 0.12 * d, d * 6.2832, packTint(light, light, light), packLean(gx, gz));
  };
  // Bushes: thick along the rim of a wood, a few inside, single ones by old trees and stones and on the
  // moor's edge.
  if (part === 'tall')
    for (const [x, z] of scatter(box, 3.7, salts.plant + 45, (x, z, d) => {
      const f = fields(x, z),
        rim = smooth(0.02, 0.2, f[WOOD]) * smooth(0.75, 0.3, f[WOOD]);
      // They stand in thickets with open grass between, and hardly ever alone.
      const thick = smooth(-0.12, 0.3, noise(x / 14, z / 14, salts.plant + 48));
      return d < thick * (0.95 * rim + 0.2 * f[WOOD] + 0.1 * smooth(8, 3, f[GAP]) + 0.012) &&
        f[STEEP] < 0.7 && f[HEATH] < 0.7 && f[GAP] > 1.2 && f[ROAD] > 1.8 && free(x, z, 0.6);
    })) {
      if (alone(x, z, 1.8)) bush(x, z, dice(x, z, salts.plant + 46));
    }
  // In the open now and then a stone that the ice has left there, or two bushes that keep each other company. Snow
  // that lies bare for a hundred metres looks like a sheet of paper, so they stand there as well.
  if (part === 'tall')
    squares(wider(3), 18, salts.stone + 26, (x, z, i, j) => {
      const f = fields(x, z),
        luck = chance(i, j, salts.stone + 27),
        d = chance(j, i, salts.stone + 28);
      if (luck > 0.5 || f[WOOD] > 0.06 || f[STEEP] > 0.5 || f[GAP] < 3 || f[ROAD] < 3 || crops(x, z) ||
        !free(x, z, 1.5) || !alone(x, z, 3)) return;
      if (luck < 0.26) {
        stone(d < 0.7 ? P.boulder : P.ledge, x, z, 0.26 + 0.42 * d * d, d);
        stone(P.pebbles, x + 0.9, z + 0.7, 0.7 + 0.6 * d, luck * 3);
        if (d > 0.4) stone(P.pebbles, x - 1.3, z + 0.3, 0.6 + 0.4 * d, luck * 2);
      } else {
        if (within(x, z)) bush(x, z, 0.5 + 0.5 * d);
        const a = ((luck * 64) & 15) * 2;
        if (d > 0.3 && within(x + dirs[a] * 1.7, z + dirs[a + 1] * 1.7))
          bush(x + dirs[a] * 1.7, z + dirs[a + 1] * 1.7, d * 0.5);
      }
    });
  // Two or three at the foot of a tree or a stone, on one side of it.
  if (part === 'tall')
    for (const [x, z, r, share] of [
      ...stand.map(([x, z]) => [x, z, 1.9, 0.3]), ...groups.map(([x, z]) => [x, z, 1.9, 0.4]),
      ...elders.map(([x, z, size, kind]) => [x, z, TRUNK[kind].foot[0] * size + 1.4, 0.7]),
      ...piles.map(([x, z, size, kind]) => [x, z, STONE[kind].spread * size * 0.8 + 0.8, 0.45])]) {
      const h = hash(floor(x * 16), floor(z * 16), salts.plant + 80);
      if ((h & 255) / 256 > share) continue;
      const count = 2 + ((h >>> 8) & 1);
      for (let k = 0; k < count; k++) {
        const turn = (((h >>> 10) & 15) + k * 2) & 15,
          px = x + dirs[turn * 2] * (r + 0.4 * k),
          pz = z + dirs[turn * 2 + 1] * (r + 0.4 * k);
        if (within(px, pz) && alone(px, pz, 1.6) && fields(px, pz)[STEEP] < 0.6)
          bush(px, pz, ((h >>> (12 + k * 4)) & 255) / 256);
      }
    }

  if (part !== 'low') return done(rows, solids, spots.filter((s) => within(s.x, s.z)));

  // ——— Below the knee ———
  const small = (kind, x, z, scale, d, light = 1, r = 0.8) => {
    if (!within(x, z) || fields(x, z)[SNOW] > 0.35) return;
    const [gx, gz] = fall(x, z, r);
    if (gx * gx + gz * gz > 0.8 || !clear(x, z, 0.1, 0.3, true)) return;
    put(kind, x, ground(x, z) - 0.02, z, scale, d * 6.2832, turfAt(x, z, light), packLean(gx, gz));
  };
  const onLand = (x, z, water = 0.5, road = 0.5) => clear(x, z, water, road, true);

  yield;
  // The turf: patches four metres wide, laid a little closer than that, so that no gap and no rim is seen.
  const step = 3.35;
  for (let j = floor(top / step); j * step < bottom; j++)
    for (let i = floor(left / step); i * step < right; i++) {
      const h = hash(i, j, salts.plant + 50),
        x = (i + 0.2 + (0.6 * (h & 255)) / 256) * step,
        z = (j + 0.2 + (0.6 * ((h >>> 8) & 255)) / 256) * step,
        d = (h >>> 16) / 65536;
      if (!within(x, z)) continue;
      const f = fields(x, z),
        { meadow, heath, cold } = fields.dress(x, z),
        crop = crops(x, z);
      // Out of deep snow only the longest blades look, pale with frost, in patches.
      if (f[SNOW] > 0.35) {
        if (d < (cold ? 0.6 : 0.4) * smooth(0.05, 0.4, noise(x / 11, z / 11, salts.plant + 48)) && f[STEEP] < 0.6 &&
          clear(x, z, 0.5, 0.5, true))
          put(P.lawn, x, ground(x, z) - 0.02, z, 0.6 + 0.4 * d, d * 6.2832, packTint(1.5, 1.5, 2),
            packLean(...fall(x, z, 1.5)));
        continue;
      }
      if ((crop && crop.use < 4 && crop.use !== 2 && crop.in > 1) || f[STEEP] > 0.72 ||
        !clear(x, z, 0.7, 1.1, true)) continue;
      // Open grass is no carpet: tall islands stand in it, some places are grazed short, and along the tracks of
      // the game it is trodden down.
      const isle = noise(x / 10, z / 10, salts.plant + 49),
        track = trackAt(x, z);
      let kind = meadow.grass,
        scale = 0.9 + 0.3 * d - 0.3 * smooth(-0.15, -0.5, isle);
      if (f[WOOD] > 0.42) {
        if (d < 0.14) continue;
        kind = meadow.floor;
      } else if (f[HEATH] > 0.45) {
        if (d < 0.35) continue;
        kind = heath.grass;
      } else if (crop?.use === 2 || (!crop && f[TONE] < -0.22 && f[DRIFT] < 0.1)) kind = meadow.tall;
      else if (crop?.use === 4) scale *= 0.72;
      else if (!crop && isle > 0.2 && track > 2.2) {
        kind = meadow.tall;
        scale *= 0.85 + 0.5 * smooth(0.2, 0.5, isle);
      }
      if (f[WOOD] < 0.42 && track < 1.9) scale *= 0.42;
      small(kind, x, z, scale, d, 1.1, 1.5);
    }

  yield;
  // Flowers in drifts. Each meadow has two kinds that belong to it, and most of the grass has none.
  // A drift is made of patches a few steps wide, dense in the middle, with clean grass between them.
  for (const [x, z] of scatter(box, 1.75, salts.plant + 52, (x, z, d) => {
    const f = fields(x, z),
      { meadow } = fields.dress(x, z);
    return d < 1.1 * smooth(0.02, 0.3, noise(x / 8.5, z / 8.5, salts.plant + 54)) *
      smooth(meadow.drift - 0.14, meadow.drift + 0.1, abs(f[DRIFT]) + 0.1 * abs(f[MOOD])) &&
      f[STEEP] < 0.55 && f[GAP] > 1;
  })) {
    const f = fields(x, z),
      { meadow } = fields.dress(x, z),
      crop = crops(x, z),
      d = dice(x, z, salts.plant + 53);
    if ((crop && crop.use !== 2) || f[HEATH] > 0.5 || trackAt(x, z) < 1.1 || !free(x, z, -0.5) || !onLand(x, z, 0.8, 0.7)) continue;
    const list = f[WOOD] > 0.2 ? meadow.wood : meadow.drifts,
      n = list.length,
      at = floor(((f[MOOD] + 1) / 2) * n * 1.6 + (f[DRIFT] > 0 ? 0 : 1) + n) % n;
    small(list[at], x, z, 0.75 + 0.5 * d, d);
  }

  yield;
  // The moor: heather in cushions that touch, with lighter ling along its rim.
  for (const [x, z] of scatter(box, 1.75, salts.plant + 55, (x, z, d) => {
    const f = fields(x, z);
    return d < 1.05 * smooth(0.16, 0.6, f[HEATH] + 0.35 * f[DRIFT]) && f[STEEP] < 0.72;
  })) {
    const f = fields(x, z),
      d = dice(x, z, salts.plant + 56);
    if (!free(x, z, -0.4) || crops(x, z) || !onLand(x, z, 0.8, 0.7)) continue;
    const { plants } = fields.dress(x, z).heath;
    // Where the moor lies in a hollow it is wet, and white with cotton.
    if (f[RISE] < -0.9 && f[DRIFT] > 0.05) {
      if (d < 0.6) small(P.cotton, x, z, 0.85 + 0.6 * d, d);
      continue;
    }
    small(f[HEATH] < 0.42 ? plants[2] : pick(plants, clamp(0.5 + f[TONE] * 0.9 + 0.3 * (d - 0.5), 0, 0.999)),
      x, z, 0.8 + 0.55 * d, d);
  }

  yield;
  // Ferns, and what else likes shade and damp: in the woods, below old trees, behind stones.
  for (const [x, z] of scatter(box, 2.6, salts.plant + 58, (x, z, d) => {
    const f = fields(x, z),
      { fern } = fields.dress(x, z);
    return d < fern * f[WOOD] * smooth(-0.15, 0.3, f[TONE] + 0.7 * f[DRIFT] + 0.3 * f[AGE]) + 0.03 *
      f[WOOD] && f[STEEP] < 0.7;
  })) {
    const d = dice(x, z, salts.plant + 59);
    if (free(x, z, -1) && onLand(x, z)) small(P.fern, x, z, 0.8 + 0.7 * d, d, 1.1, 0.5);
  }
  for (const [x, z, size, kind, wood] of elders) {
    // Three signs of a great tree: ferns in its roots, mushrooms on one side, dead wood below it.
    const r = TRUNK[kind].foot[0] * size;
    for (let k = 0; k < 13; k++) {
      const h = hash(floor(x * 8) + k, floor(z * 8), salts.plant + 60),
        turn = ((k * 5 + ((h >>> 2) & 3)) & 15) * 2,
        d = (h >>> 16) / 65536,
        s = r * 1.15 + 0.3 + d * 2.4,
        px = x + dirs[turn] * s,
        pz = z + dirs[turn + 1] * s;
      if (k < 7 && (wood > 0.2 || k < 3)) small(P.fern, px, pz, 0.8 + 0.7 * d, d, 1.05, 0.5);
      else if (k < 10 && within(px, pz)) small(P.toadstools, px, pz, 0.8 + 0.8 * d, d, 1, 0.4);
    }
  }

  for (const [x, z, size, kind, i, j] of piles)
      for (let k = 0; k < 4; k++) {
        const h = hash(i * 8 + k, j, salts.plant + 62),
          turn = (h & 15) * 2,
          d = (h >>> 16) / 65536,
          s = STONE[kind].spread * size * 0.85 + 0.2 + d * 0.7,
          px = x + dirs[turn] * s,
          pz = z + dirs[turn + 1] * s,
          f = fields(px, pz);
        if (!onLand(px, pz)) continue;
        if (f[HEATH] > 0.4) small(P.ling, px, pz, 0.7 + 0.4 * d, d, 1, 0.6);
        else if (k < 2) small(P.fern, px, pz, 0.7 + 0.5 * d, d, 1.05, 0.5);
      }

  yield;
  // Dead wood on the floor of the forest, with mushrooms beside it.
  squares(box, first.dead.square, salts.plant + 64, (x, z, i, j) => {
    const f = fields(x, z),
      { dead } = fields.dress(x, z),
      d = chance(i, j, salts.plant + 65);
    // Storms throw many trees in one place and leave the next hill standing.
    const storm = 0.12 + 1.5 * smooth(0.05, 0.4, -f[MOOD]);
    if (d > dead.share * storm * smooth(0.25, 0.6, f[WOOD]) || !free(x, z, 1) || !alone(x, z, 2.4)) return;
    const kind = pick(dead.kinds, chance(j, i, salts.plant + 66));
    stone(kind, x, z, 0.8 + 0.5 * d, chance(j, i, salts.plant + 67));
    small(P.toadstools, x + 1.1, z + 0.9, 0.9, d, 1, 0.4);
  });

  yield;
  // Rings of toadstools, in the shade as well as on the meadow. The old people do not step inside.
  squares(wider(4), 84, salts.plant + 200, (x, z, i, j) => {
    const f = fields(x, z),
      size = 1.7 + 1.1 * chance(j, i, salts.plant + 201);
    if (chance(i, j, salts.plant + 202) > 0.55 || f[STEEP] > 0.35 || f[HEATH] > 0.5 || crops(x, z)) return;
    if (!free(x, z, size) || !alone(x, z, size + 0.8)) return;
    for (let k = 0; k < 16; k++) {
      const h = hash(i * 16 + k, j, salts.plant + 203),
        d = (h >>> 16) / 65536,
        px = x + dirs[k * 2] * size * (0.95 + 0.1 * d),
        pz = z + dirs[k * 2 + 1] * size * (0.95 + 0.1 * d);
      if ((h & 7) && within(px, pz) && onLand(px, pz))
        small(P.toadstools, px, pz, 0.7 + 0.6 * d, d, 1.05, 0.4);
    }
  });

  yield;
  // The edge of the water, in clumps: reeds with their feet almost in it, yellow flags behind.
  let shoreline = false;
  for (let j = 0; j <= 12 && !shoreline; j++)
    for (let i = 0; i <= 12; i++) if (fields(left + i * 5, top + j * 5)[GAP] < 8) shoreline = true;
  const banks = !shoreline ? [] : scatter(box, 1.5, salts.plant + 68, (x, z, d) => {
    const f = fields(x, z);
    return f[GAP] < 4 && d < 1.1 * smooth(-0.05, 0.3, f[DRIFT] + 0.5 * f[MOOD]) && f[STEEP] < 0.7;
  });
  for (const [n, [x, z]] of banks.entries()) {
    if (n % 40 === 0) yield;
    S.edge(x, z, ground(x, z), here);
    const { herbs } = fields.dress(x, z),
      d = dice(x, z, salts.plant + 69);
    if (here.gap < 0.1 || here.gap > 2.4 || here.road < 0.8 || inHeart(x, z)) continue;
    const reed = here.gap < 1.3;
    if (d < (reed ? herbs.reed : herbs.flag))
      small(reed ? P.reed : P.flag, x, z, 0.75 + 0.5 * d, dice(z, x, salts.plant + 70), 1, 0.5);
  }
  // Lilies lie on still water in rafts, not far from the bank.
  if (shoreline)
    squares(box, 3.4, salts.plant + 82, (x, z, i, j) => {
      const f = fields(x, z);
      if (f[GAP] > -1.5 || f[GAP] < -26 || noise(x / 19, z / 19, salts.plant + 83) < 0.08 || inHeart(x, z) ||
        fields.dress(x, z).herbs.reed < 0.2) return;
      const w = waterAt(land, x, z, 0, ground(x, z)),
        d = chance(i, j, salts.plant + 82);
      if (w?.kind !== 'lake' || w.depth < 0.25 || w.depth > 2.6 || frozen(land, w, x, z, ground(x, z))) return;
      put(P.lilies, x, w.level + 0.02, z, 0.8 + 0.5 * d, d * 6.2832, packTint(1, 1, 1), packLean(0, 0));
    });
  yield;
  // Herbs worth a second look, in small families: foxgloves where a wood opens, honeybells in damp light.
  for (const [kind, share, size, fit] of [
    [P.foxglove, 'foxglove', 37, (f) => smooth(0.06, 0.2, f[WOOD]) * smooth(0.7, 0.4, f[WOOD])],
    [P.honeybell, 'honeybell', 43,
      (f) => max(smooth(12, 6, f[GAP]), smooth(0.1, 0.25, f[WOOD]) * smooth(0.6, 0.35, f[WOOD]))],
  ])
    squares(wider(3), size, salts.plant + 72 + kind, (x, z, i, j) => {
      const f = fields(x, z);
      if (chance(i, j, salts.plant + 73 + kind) > fields.dress(x, z).herbs[share] * fit(f) || crops(x, z))
        return;
      const count = 3 + (hash(j, i, salts.plant + 74) & 3);
      for (let k = 0; k < count; k++) {
        const h = hash(i * 8 + k, j, salts.plant + 75 + kind),
          turn = ((k * 7) & 15) * 2,
          s = 0.5 + k * 0.42,
          px = x + dirs[turn] * s,
          pz = z + dirs[turn + 1] * s,
          d = (h >>> 16) / 65536;
        if (within(px, pz) && free(px, pz, -0.5) && onLand(px, pz, 0.6, 0.6))
          small(kind, px, pz, 0.8 + 0.45 * d, d, 1, 0.4);
      }
    });

  yield;
  // What people sow: barley in close rows, Sunwheels a good step apart.
  hedged((site, i, j) => {
    const use = crops.use(site, i, j);
    if (use !== 1 && use !== 3) return;
    const gapU = use === 1 ? 2.05 : 1.7,
      gapV = use === 1 ? 1.75 : 1.5;
    for (let a = 0; a < floor((LONG - 2.6) / gapU); a++)
      for (let b = 0; b < floor((BROAD - 2.6) / gapV); b++) {
        const h = hash(i * 512 + a, j * 512 + b, salts.plant + 78),
          d = (h >>> 16) / 65536,
          [x, z] = fromSite(site, i * LONG + 1.6 + (a + 0.5 + 0.12 * (((h & 255) / 128) - 1)) * gapU,
            j * BROAD + 1.6 + (b + 0.5 + 0.12 * ((((h >>> 8) & 255) / 128) - 1)) * gapV);
        if (!within(x, z) || !free(x, z, 0.2)) continue;
        // Here and there the wind or a boar has laid the corn flat.
        if (noise(x / 9, z / 9, salts.plant + 79) > 0.62) continue;
        // All the ears lean the way the wind blows, and all Sunwheels look to the noon sun, east by south.
        small(use === 1 ? P.barley : P.sunwheel, x, z, 0.9 + 0.2 * d, use === 1 ? 0.03 * d : 0.19 + 0.045 * d,
          1, 0.8);
      }
  });
  return done(rows, solids, []);
}
const done = (rows, solids, spots) =>
  ({ plants: new Float32Array(rows), solids: new Float32Array(solids), places: spots });

// The turn of the direction (c, s) about the upright axis, close enough for a hedge. No arctangent: it is not
// the same on every machine. A bush looks the same from behind, so half a circle is enough.
export function turnOf(c, s) {
  if (c < 0) [c, s] = [-c, -s];
  const a = abs(s),
    t = a <= c ? a / (c + 1e-9) : c / a,
    q = t * (0.9992 - t * t * (0.3211 - 0.1070 * t * t)),
    angle = a <= c ? q : 1.5707963 - q;
  return s < 0 ? angle : -angle;
}
