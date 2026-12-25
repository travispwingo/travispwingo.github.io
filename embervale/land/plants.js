// Where woods, moors, meadows and fields lie, and what colour the ground has there. Plants, the paint of the
// ground and the far woods all ask here, so they can never disagree. Every answer depends on its own place
// alone. `S` is the lay of the land, see lay.js.
import { DRESS, DRESS_OF } from '../tables/dress.js';
import { barren, borrowed, keyAt, snowAt } from './runout.js';
import { SALT } from './salts.js';
import { SEA } from './stamp.js';
import { SOILS } from '../tables/soils.js';
import { roomAt } from './lay.js';
import { floor, sqrt, abs, min, max, clamp, mix, smooth, hash, noise, saltOf } from './numbers.js';

// What a place has, by position.
export const Y = 0, // height of the ground
  EAST = 1, // metres of rise in a metre, to the east and to the south, over ten metres
  SOUTH = 2,
  STEEP = 3,
  RISE = 4, // metres that the place stands above its surroundings, 20 metres round
  GAP = 5, // metres to water
  ROAD = 6, // metres to the edge of a road
  ROOM = 7, // metres to the rim of a settlement
  WOOD = 8, // how close the trees stand, 0 to 1
  AGE = 9, // of the wood: 0 birches and bushes, 1 few and mighty trees
  HEATH = 10, // how much heather grows, 0 to 1
  DRIFT = 11, // where flowers gather
  TONE = 12, // the broad play of light and dark on the ground, about -1 to 1
  MOOD = 13, // which flowers this meadow has, about -1 to 1
  WET = 14, // wet meadow, shore and fen, 0 to 1
  SNOW = 15, // how much snow lies, 0 to 1
  FIELDS = 16;

const salted = new Map();
// The salts of one world, worked out once.
export function saltsOf(root) {
  if (!salted.has(root))
    salted.set(root, {
      glade: saltOf(root, SALT.glade),
      plant: saltOf(root, SALT.plant),
      stone: saltOf(root, SALT.stone),
    });
  return salted.get(root);
}

// The dress of a place. Where two lands meet, `dice` lets both grow side by side. Heather belongs to the
// heights of its own land, however high that land lies: a green country never turns into one single moor.
export function dressAt(S, x, z, dice) {
  const region = borrowed(S.land, x, z, dice),
    id = region < 0 ? S.whose(x, z, dice) : region,
    { kept } = S;
  if (!kept.has(dressAt)) kept.set(dressAt, []);
  const worn = kept.get(dressAt);
  if (!worn[id]) {
    const key = keyAt(S.land, id),
      dress = DRESS[DRESS_OF[key] ?? 'vale'],
      { heath } = dress,
      from = max(heath.from, S.below(id, heath.above));
    worn[id] = { ...dress, heath: { ...heath, from, to: from + heath.climb }, 
      // Under the trees of a region of the heart the land keeps a snow line of its own.
      line: region < 0 ? SOILS[key].snow : null };
  }
  return worn[id];
}

// Everything about places in a piece of land, once every five metres, and read between. The points lie on the
// grid of the world and are kept in blocks, because squares that lie side by side ask for the same ones. A
// block is only a memory: a point has the same answer whether it was kept or is worked out again. It takes 12 KB.
const MESH = 5,
  BLOCK = 12,
  MOST = 300,
  blockOf = (S, bi, bj) => {
    const key = bi * 65536 + bj,
      { mesh = new Map() } = S;
    S.mesh = mesh;
    let b = mesh.get(key);
    if (!b) {
      if (mesh.size >= MOST) for (const old of mesh.keys()) {
        mesh.delete(old);
        if (mesh.size < MOST * 0.8) break;
      }
      b = { raw: new Float32Array(BLOCK * BLOCK * 3), all: new Float32Array(BLOCK * BLOCK * FIELDS),
        done: new Uint8Array(BLOCK * BLOCK), dress: new Array(BLOCK * BLOCK) };
      mesh.set(key, b);
    }
    return b;
  };
let last = null,
  lastS = null,
  lastI = 0,
  lastJ = 0;
// The point (i, j): the block it lies in, and where in the block.
const point = { block: null, q: 0 };
function seek(S, i, j) {
  const bi = floor(i / BLOCK),
    bj = floor(j / BLOCK);
  if (lastS !== S || lastI !== bi || lastJ !== bj || !last) {
    last = blockOf(S, bi, bj);
    lastS = S;
    lastI = bi;
    lastJ = bj;
  }
  point.block = last;
  point.q = (j - bj * BLOCK) * BLOCK + i - bi * BLOCK;
  return point;
}
const o = { y: 0, gap: 0, road: 0 };
function look(S, i, j) {
  const { block, q } = seek(S, i, j);
  if (!block.done[q]) {
    const x = i * MESH,
      z = j * MESH;
    S.at(x, z, o);
    block.raw[q * 3] = o.y;
    block.raw[q * 3 + 1] = o.gap;
    block.raw[q * 3 + 2] = o.road;
    block.dress[q] = dressAt(S, x, z, 0.5 + 0.5 * noise(x / 23, z / 23, saltsOf(S.root).glade + 1));
    block.done[q] = 1;
  }
  return block.raw[q * 3];
}
// How much a place lies in what is seen from an overlook or on the way to a giant, 0 to 1: the wood opens
// there. The views are kept in squares, for every tree asks.
const VIEW = 200;
const none = [];
export function viewAt(S, x, z) {
  let nets = S.kept.get(viewAt);
  if (!nets) {
    S.kept.set(viewAt, (nets = new Map()));
    for (const v of S.views)
      for (let j = floor((v[1] - VIEW) / VIEW); j <= floor((v[1] + VIEW) / VIEW); j++)
        for (let i = floor((v[0] - VIEW) / VIEW); i <= floor((v[0] + VIEW) / VIEW); i++) {
          const key = i * 4096 + j;
          if (!nets.has(key)) nets.set(key, []);
          nets.get(key).push(v);
        }
  }
  let most = 0;
  for (const [vx, vz, dx, dz, long, wide = 14] of nets.get(floor(x / VIEW) * 4096 +
      floor(z / VIEW)) ?? none) {
    const a = x - vx,
      b = z - vz,
      ahead = a * dx + b * dz;
    if (ahead < -14 || ahead > long) continue;
    // An overlook opens wide. The way to a giant is a ride through the wood.
    const aside = abs(a * dz - b * dx) - (long > 78 || wide < 14 ? 0.14 : 0.4) * max(0, ahead);
    most = max(most, smooth(-14, -4, ahead) * smooth(long, long * 0.77, ahead) * smooth(wide, wide * 0.43,
        aside));
  }
  return most;
}
// How close the trees stand and how much heather grows at a place whose height and slope are known. `thick`
// is the forest of the map, natureAt().wood. The ground asks this too, for squares that are kilometres wide.
export function growthAt(S, { wood, heath }, x, z, y, slope, thick, room, out) {
  const salts = saltsOf(S.root),
    broadly = noise(x / 210, z / 210, salts.plant + 9),
    finely = noise(x / 61, z / 61, salts.plant + 8),
    // The moor has a ragged lower edge, and lies on open shoulders rather than on steep ground.
    moor = smooth(heath.from, heath.to, y + 13 * finely + 16 * broadly) *
      (1 - 0.6 * smooth(0.4, 0.75, slope));
  // The forest of the map, with small clearings of our own in it, and thin where the moor begins.
  let close = thick * mix(1, wood.moor, moor);
  if (close > 0) close *= 1 - smooth(wood.glade, wood.glade + 0.09, noise(x / 43, z / 43, salts.glade));
  if (close > 0) close *= smooth(2, 16, room) * (1 - viewAt(S, x, z));
  out.wood = close;
  out.heath = moor * (1 - 0.75 * close);
  return out;
}
const grown = { wood: 0, heath: 0 };
function make(S, i, j) {
  const y = look(S, i, j),
    { block, q } = seek(S, i, j),
    at = q * FIELDS,
    x = i * MESH,
    z = j * MESH,
    salts = saltsOf(S.root),
    { all } = block,
    e = look(S, i + 1, j),
    w = look(S, i - 1, j),
    s = look(S, i, j + 1),
    n = look(S, i, j - 1),
    gx = (e - w) / (2 * MESH),
    gz = (s - n) / (2 * MESH),
    slope = sqrt(gx * gx + gz * gz),
    gap = block.raw[q * 3 + 1],
    room = roomAt(S, x, z),
    { wood: thick, wet } = S.nature(x, z, slope, y);
  growthAt(S, block.dress[q], x, z, y, slope, thick, room, grown);
  all[at + Y] = y;
  all[at + EAST] = gx;
  all[at + SOUTH] = gz;
  all[at + STEEP] = slope;
  all[at + RISE] = y - (look(S, i + 4, j) + look(S, i - 4, j) + look(S, i, j + 4) + look(S, i, j - 4)) / 4;
  all[at + GAP] = gap;
  all[at + ROAD] = block.raw[q * 3 + 2];
  all[at + ROOM] = room;
  all[at + WOOD] = grown.wood;
  all[at + AGE] = clamp(0.5 + 0.85 * noise(x / 290, z / 290, salts.plant + 7), 0, 1);
  all[at + HEATH] = grown.heath;
  all[at + DRIFT] = noise(x / 31, z / 31, salts.plant + 1);
  all[at + TONE] = noise(x / 88, z / 88, salts.plant + 2);
  all[at + MOOD] = noise(x / 170, z / 170, salts.plant + 3);
  all[at + WET] = wet;
  // The same ragged line that the ground has.
  const line = block.dress[q].line ?? SOILS[keyAt(S.land, S.whose(x, z))].snow;
  all[at + SNOW] = smooth(line - 22, line + 26, y - SEA + 26 * noise(x / 75, z / 75, S.root + 46));
  all[at + SNOW] = snowAt(S.land, x, z, y - SEA, gz, all[at + SNOW]);
  if (S.land.snow) all[at + SNOW] = S.land.snow(x, z, all[at + SNOW]);
  block.done[q] = 2;
}
// Answers a function (x, z) -> the fields of a place, always the same list, so read it before you ask again.
export function fieldsOver(S) {
  const out = new Float64Array(FIELDS);
  let I = 1e9,
    J = 1e9;
  const four = new Float64Array(FIELDS * 4);
  const fields = (x, z) => {
    const u = x / MESH,
      v = z / MESH,
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j;
    // Whoever asks goes from place to place in small steps: most of the time it is the same four points.
    if (i !== I || j !== J) {
      I = i;
      J = j;
      for (let k = 0; k < 4; k++) {
        const pi = i + (k & 1),
          pj = j + (k >> 1);
        let { block, q } = seek(S, pi, pj);
        if (block.done[q] < 2) {
          make(S, pi, pj);
          ({ block, q } = seek(S, pi, pj));
        }
        for (let e = 0; e < FIELDS; e++) four[k * FIELDS + e] = block.all[q * FIELDS + e];
      }
    }
    const ka = (1 - a) * (1 - b),
      kb = a * (1 - b),
      kc = (1 - a) * b,
      kd = a * b;
    for (let k = 0; k < FIELDS; k++)
      out[k] = four[k] * ka + four[FIELDS + k] * kb + four[FIELDS * 2 + k] * kc + four[FIELDS * 3 + k] * kd;
    return out;
  };
  // The dress of the nearest point: for whole groups, which all wear the same.
  fields.dress = (x, z) => {
    const i = floor(x / MESH + 0.5),
      j = floor(z / MESH + 0.5);
    look(S, i, j);
    const { block, q } = seek(S, i, j);
    return block.dress[q];
  };
  return fields;
}

// ——— Fields round a village ———
// They follow the way the village lies: strips of 46 by 34 metres, more of them close by than far off, each
// with one crop. `use`: 1 barley, 2 hay with flowers, 3 Sunwheels, 4 grazed short.
export const LONG = 46,
  BROAD = 34;
export const toSite = (s, x, z) => [(x - s.x) * s.dx + (z - s.z) * s.dz, (z - s.z) * s.dx - (x - s.x) * s.dz];
export const fromSite = (s, u, v) => [s.x + u * s.dx - v * s.dz, s.z + u * s.dz + v * s.dx];
const corners = [[0, 0], [-0.46, -0.46], [0.46, -0.46], [-0.46, 0.46], [0.46, 0.46], [0, 0.46], [0, -0.46],
  [0.46, 0], [-0.46, 0]];
export function strip(S, site, i, j) {
  const u = (i + 0.5) * LONG,
    v = (j + 0.5) * BROAD,
    d = sqrt(u * u + v * v);
  if (d < site.r + 12 || d > site.fields) return 0;
  const { plant } = saltsOf(S.root),
    salt = hash(site.x * 4, site.z * 4, plant + 4),
    luck = hash(i, j, salt) / 4294967296,
    o = S.blank();
  if (luck > 1.3 - d / site.fields || barren(S.land, ...fromSite(site, u, v))) return 0;
  // Nobody ploughs a hillside, a brook, a road or the ground of another place.
  let low = 1e9,
    high = -1e9;
  for (const [a, b] of corners) {
    const [x, z] = fromSite(site, u + a * LONG, v + b * BROAD);
    S.at(x, z, o);
    low = min(low, o.y);
    high = -min(-high, -o.y);
    if (o.gap < 5 || o.road < 1.5 || roomAt(S, x, z) < 1) return 0;
  }
  if (high - low > 7.5) return 0;
  const deal = hash(j, i, salt + 1) / 4294967296;
  return deal < 0.42 ? 1 : deal < 0.66 ? 2 : deal < 0.8 ? 3 : 4;
}
// Answers the field a place lies in, { use, in: metres from its nearest side, site, u, v, i, j }, or null. It
// keeps what it has worked out.
export function fieldsOf(S) {
  if (S.kept.has(fieldsOf)) return S.kept.get(fieldsOf);
  const known = new Map(),
    useOf = (site, i, j) => {
      const key = i * 4096 + j;
      if (!known.has(site)) known.set(site, new Map());
      const mine = known.get(site);
      if (!mine.has(key)) mine.set(key, strip(S, site, i, j));
      return mine.get(key);
    };
  const at = (x, z) => {
    for (const site of S.sites) {
      if (!site.fields) continue;
      const [u, v] = toSite(site, x, z);
      if (abs(u) > site.fields + LONG || abs(v) > site.fields + LONG) continue;
      const i = floor(u / LONG),
        j = floor(v / BROAD),
        use = useOf(site, i, j);
      if (!use) continue;
      const a = u - i * LONG,
        b = v - j * BROAD;
      return { use, in: min(min(a, LONG - a), min(b, BROAD - b)), site, u, v, i, j };
    }
    return null;
  };
  at.use = useOf;
  S.kept.set(fieldsOf, at);
  return at;
}

// ——— Tracks of animals ———
// Metres to the nearest track that game has trodden through open country. Tracks run side by side from east to
// west, bend like rivers and are nowhere kept in a list: stage/strokes.js draws the bare line by the same sums.
export const TRACK = { apart: 46, long: 53 };
const bow = (t) => {
  const f = t - floor(t);
  return f < 0.5 ? 16 * f * (0.5 - f) : -16 * (f - 0.5) * (1 - f);
};
export function trackAt(x, z) {
  const u = (x * 0.83 + z * 0.56) / TRACK.long,
    v = z * 0.83 - x * 0.56 - 7 * bow(u) - 2.6 * bow(u * 2.7 + 0.3),
    lane = floor(v / TRACK.apart),
    luck = lane * 0.618034 - floor(lane * 0.618034);
  return luck < 0.3 ? 99 : abs(v - (lane + 0.2 + 0.6 * luck) * TRACK.apart);
}

// ——— Colour ———
const lay = (out, tone, t) => {
  for (let k = 0; k < 3; k++) out[k] = mix(out[k], tone[k], t);
};
// The colour the painted turf is multiplied with. `f` is what the fields have answered for the place, `field`
// the crop there. Grass, ferns and the ground itself all take it, so tufts grow out of ground of their own
// colour. Whoever paints the ground may put his own meadow at land.turf(x, z) -> three roots of light, 0 to
// 255.
export function dye(S, dress, x, z, f, field, out) {
  const { turf } = S.land;
  if (turf) {
    const own = turf(x, z);
    for (let k = 0; k < 3; k++) out[k] = (own[k] * own[k]) / 65025;
  } else {
    const { tint } = dress,
      tone = f[TONE] + 0.35 * noise(x / 13, z / 13, saltsOf(S.root).plant + 6);
    for (let k = 0; k < 3; k++) out[k] = tint.field[k];
    lay(out, tint.hollow, 0.85 * smooth(0.02, 0.42, tone));
    lay(out, tint.dry, 0.8 * smooth(-0.16, -0.5, tone));
  }
  return stain(S, dress, x, z, f, field, out);
}
// What grows there colours the meadow in its turn: damp banks, heather, the floor of a wood, ploughed fields.
export function stain(S, { tint }, x, z, f, field, out) {
  const fine = noise(x / 13, z / 13, saltsOf(S.root).plant + 6);
  lay(out, tint.hollow, 0.6 * smooth(9, 1, f[GAP]));
  lay(out, tint.heath, 0.86 * smooth(0.3, 0.62, f[HEATH] + 0.2 * fine));
  lay(out, tint.wood, 0.84 * smooth(0.12, 0.75, f[WOOD]));
  if (field && field.in > 0.6) {
    if (field.use === 1) lay(out, tint.crop, 0.9 * smooth(0.6, 1.6, field.in));
    else if (field.use === 3) lay(out, tint.dry, 0.6);
    else if (field.use === 4) lay(out, tint.field, 0.7);
  }
  return out;
}
// Three shares of light in one whole number of 24 bits, by their square roots, up to 2. stage/pool.js reads
// it.
const byte = (v) => floor(sqrt(clamp(v / 2, 0, 1)) * 255 + 0.5);
export const packTint = (r, g, b) => byte(r) * 65536 + byte(g) * 256 + byte(b);
// The fall of the ground under a plant, east and south, in one whole number of 24 bits.
const twelve = (g) => floor(((clamp(g, -1.5, 1.5) + 1.5) / 3) * 4095 + 0.5);
export const packLean = (gx, gz) => twelve(gx) * 4096 + twelve(gz);
