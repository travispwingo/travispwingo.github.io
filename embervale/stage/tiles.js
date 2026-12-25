// Which squares of ground are drawn around the eye. The land is a tree of squares: the smallest is 60 m wide,
// each level above it twice as wide, and all of them have the same number of corners. A square is cut into
// its four children once the eye comes nearer than 2.4 times their width (twice for the smallest, whose
// corners are the finest and the dearest), and before that happens the corners of the children have glided
// into the shape of the parent. So no step is seen, and no crack can open. Plain numbers only: this file also
// runs in node, where its promises are tested.
export const LEAF = 60,
  REACH = 2.4,
  FINEST = 2,
  CORNER = [-90, -270];
export const sizeOf = (level) => LEAF * 2 ** level;
export const rangeOf = (level) => (level ? REACH : FINEST) * sizeOf(level);

const ROW = 4096,
  HALF = 2048;
export const keyOf = (level, i, j) => (level * ROW + i + HALF) * ROW + j + HALF;

// How far a corner has glided towards the next coarser level, 0 to 1. The shader in ground.js does the same.
// `d` is measured along the longer axis: with the round distance two neighbours would disagree.
export function glide(level, d, top) {
  if (level === top) return 0;
  const end = rangeOf(level),
    start = level ? (REACH / 2 + 1) * sizeOf(level) : end * 0.6;
  return Math.min(1, Math.max(0, (d - start) / (end - start)));
}

// Seconds in which a square that came late grows out of the shape of its parent.
const GROWING = 0.7;
const sides = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function makeQuilt(levels) {
  const top = levels - 1,
    nodes = new Map(),
    drawn = [];
  let turn = 0;
  function node(level, i, j) {
    const key = keyOf(level, i, j);
    let t = nodes.get(key);
    if (!t) {
      const size = sizeOf(level);
      t = { key, level, i, j, size, x: CORNER[0] + i * size, z: CORNER[1] + j * size };
      Object.assign(t, { slot: -1, tile: null, cut: false, live: false, shown: 0, since: -9, fresh: 0 });
      Object.assign(t, { rank: 0, seen: 0, parted: 0, ties: [0, 0, 0, 0] });
      nodes.set(key, t);
    }
    return t;
  }
  const away = (t, x, z) => Math.max(t.x - x, x - t.x - t.size, t.z - z, z - t.z - t.size, 0);
  const parentOf = (t) => (t.level === top ? null : nodes.get(keyOf(t.level + 1, t.i >> 1, t.j >> 1)));
  const childOf = (t, k) => nodes.get(keyOf(t.level - 1, t.i * 2 + (k & 1), t.j * 2 + (k >> 1)));
  // Every square on the widest level that comes near enough, as [i, j].
  function* roots(x, z) {
    const size = sizeOf(top),
      far = rangeOf(top),
      n = Math.ceil(REACH) + 1,
      ci = Math.floor((x - CORNER[0]) / size),
      cj = Math.floor((z - CORNER[1]) / size);
    for (let i = ci - n; i <= ci + n; i++)
      for (let j = cj - n; j <= cj + n; j++) {
        const X = CORNER[0] + i * size,
          Z = CORNER[1] + j * size,
          dx = Math.max(X - x, x - X - size, 0),
          dz = Math.max(Z - z, z - Z - size, 0);
        if (dx * dx + dz * dz < far * far) yield [i, j];
      }
  }
  // All squares that should be on the card for an eye at (x, z), each parent before its children. A parent
  // stays, for its children take their far look from it and it stands in for them when they are late. Low
  // ranks come first.
  function want(x, z, list) {
    const visit = (t) => {
      const d = away(t, x, z),
        rank = d / t.size + (top - t.level) * 0.01;
      if (t.seen !== turn) {
        t.seen = turn;
        t.rank = rank;
        list.push(t);
      } else t.rank = Math.min(t.rank, rank);
      if (t.level && d < rangeOf(t.level - 1))
        for (let k = 0; k < 4; k++) visit(node(t.level - 1, t.i * 2 + (k & 1), t.j * 2 + (k >> 1)));
    };
    for (const [i, j] of roots(x, z)) visit(node(top, i, j));
  }
  // `places`: where the eye is, and where it will be in a moment.
  function wanted(places) {
    turn++;
    const list = [];
    for (const [x, z] of places) want(x, z, list);
    return list;
  }

  // The squares to draw now, out of those that are held. Neighbours never differ by more than one level, and
  // each square knows about its four sides: 1 the neighbour is coarser, so take its shape; -1 it is finer, so
  // keep your own; otherwise both glide together.
  function choose(x, z, now) {
    let row = [];
    for (const t of nodes.values()) t.live = t.cut = false;
    for (const [i, j] of roots(x, z)) {
      const t = nodes.get(keyOf(top, i, j));
      if (!t || t.slot < 0) continue;
      t.live = true;
      row.push(t);
    }
    drawn.length = 0;
    for (let level = top; level >= 0; level--) {
      const next = [];
      for (const t of row) {
        if (level && away(t, x, z) < rangeOf(level - 1) && whole(t) && level_(t) && grown(t)) {
          t.cut = true;
          t.parted = frame + 1;
          for (let k = 0; k < 4; k++) {
            const c = childOf(t, k);
            c.live = true;
            next.push(c);
          }
        } else drawn.push(t);
      }
      row = next;
    }
    for (const t of drawn) {
      // It takes the place of its parent: grow out of it. The other way round nothing has to grow.
      if (t.shown !== frame) {
        const p = parentOf(t);
        t.since = p && p.shown === frame ? now : -9;
      }
      t.fresh = 1 - Math.min(1, (now - t.since) / GROWING);
      t.fresh *= t.fresh * (3 - 2 * t.fresh);
    }
    frame++;
    for (const t of drawn) {
      t.shown = frame;
      for (let k = 0; k < 4; k++) {
        const n = nodes.get(keyOf(t.level, t.i + sides[k][0], t.j + sides[k][1]));
        t.ties[k] = !n?.live ? 1 : n.cut ? -1 : Math.max(t.fresh, n.fresh);
      }
    }
    return drawn;
  }
  let frame = 1;
  const whole = (t) => {
    for (let k = 0; k < 4; k++) if (!(childOf(t, k)?.slot >= 0)) return false;
    return true;
  };
  // A square may only be cut when all four neighbours are at least as fine as itself.
  const level_ = (t) =>
    t.level === top ||
    sides.every(([a, b]) => nodes.get(keyOf(t.level + 1, (t.i + a) >> 1, (t.j + b) >> 1))?.cut !== false);

  // When many squares arrive late at the same time, the land must not jump down several levels at once: a
  // square that has just taken the place of a wider one is shown itself, until it has grown.
  function grown(t) {
    if (t.parted === frame) return true;
    if (t.shown === frame) return t.fresh < 0.01;
    for (let p = parentOf(t); p; p = parentOf(p)) if (p.shown === frame) return false;
    return true;
  }

  // Which squares are not there yet, though the ground within `reach` metres of a place cannot be drawn at its
  // finest without them. A square is only cut when its neighbours are, so some of them lie far outside.
  function lacking(x, z, reach) {
    const met = new Set(),
      list = [];
    function cut(t) {
      if (met.has(t) || away(t, x, z) >= rangeOf(t.level - 1)) return;
      met.add(t);
      for (let k = 0; k < 4; k++) {
        const c = node(t.level - 1, t.i * 2 + (k & 1), t.j * 2 + (k >> 1));
        if (c.slot < 0) list.push(c);
      }
      if (t.level === top) return t.slot < 0 && list.push(t);
      cut(node(t.level + 1, t.i >> 1, t.j >> 1));
      for (const [a, b] of sides) cut(node(t.level + 1, (t.i + a) >> 1, (t.j + b) >> 1));
    }
    const at = (v, k) => Math.floor((v - CORNER[k]) / sizeOf(1));
    for (let i = at(x - reach, 0); i <= at(x + reach, 0); i++)
      for (let j = at(z - reach, 1); j <= at(z + reach, 1); j++) cut(node(1, i, j));
    return list;
  }
  // The finest square held at a place, or null.
  function finest(x, z) {
    for (let level = 0; level < levels; level++) {
      const size = sizeOf(level),
        t = nodes.get(
          keyOf(level, Math.floor((x - CORNER[0]) / size), Math.floor((z - CORNER[1]) / size)),
        );
      if (t && t.slot >= 0) return t;
    }
    return null;
  }
  // Squares that are neither held nor wanted are forgotten.
  function tidy() {
    for (const t of nodes.values()) if (t.slot < 0 && t.seen !== turn) nodes.delete(t.key);
  }
  return { nodes, drawn, wanted, choose, lacking, finest, tidy, parentOf, top, get turn() { return turn; } };
}
