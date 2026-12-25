// What stands on the land comes and goes in squares of 60 metres: near by everything down to the grass,
// farther out all that is taller than a man, and far off only the trees, which are pictures there. The worker
// works a square out, the queue brings it on the page, and whatever falls behind is taken down again.
import { HEART } from '../world.js';

const SIDE = 60;
// How near each part is wanted, in metres to the rim of the square. Trees begin where the tall things end.
export const RINGS = { low: 105, tall: 330, trees: 840 };
// Whoever stands on a rim must not make a square come and go, so what is here may stay a little longer.
const STAY = 30;

// `rooted(i, j, solids, places)` hears what stops a walker in a square that has come, and `uprooted(i, j)`
// that it has gone.
export function makeCells({ hand, queue, flora, spots, rooted, uprooted, rings = RINGS, hands = 3 }) {
  const held = new Map(), // key -> { part, i, j, state }
    solids = new Map();
  let list = [],
    open = 0,
    seen = 0,
    aimed = null,
    bare = []; // [x, z, r] where somebody has put something up, so that no tree stands there
  const away = (i, j, x, z) => {
    const dx = Math.max(HEART.left + i * SIDE - x, x - HEART.left - (i + 1) * SIDE, 0),
      dz = Math.max(HEART.top + j * SIDE - z, z - HEART.top - (j + 1) * SIDE, 0);
    return Math.sqrt(dx * dx + dz * dz);
  };
  const nameOf = (part, i, j) => `${part} ${i} ${j}`,
    otherOf = ({ part, i, j }) => (part === 'low' ? '' : nameOf(part === 'tall' ? 'trees' : 'tall', i, j));
  // The hand-made heart has its own plants.
  const outside = (i, j) => i < 0 || i > 8 || j < 0 || j > 5;
  function aim(x, z) {
    if (aimed && Math.hypot(x - aimed[0], z - aimed[1]) < 12) return;
    aimed = [x, z];
    seen++;
    list = [];
    const n = Math.ceil(rings.trees / SIDE) + 1,
      ci = Math.floor((x - HEART.left) / SIDE),
      cj = Math.floor((z - HEART.top) / SIDE),
      want = (part, i, j, d) => {
        const key = nameOf(part, i, j),
          c = held.get(key);
        if (c) c.seen = seen;
        else list.push({ key, part, i, j, d: part === 'low' ? d * 0.6 : d });
      };
    for (let i = ci - n; i <= ci + n; i++)
      for (let j = cj - n; j <= cj + n; j++) {
        if (!outside(i, j)) continue;
        const d = away(i, j, x, z),
          stay = (part) => (held.has(nameOf(part, i, j)) ? STAY : 0);
        if (d <= rings.low + stay('low')) want('low', i, j, d);
        // A square shows its trees as bodies or as pictures, never both.
        if (d <= rings.tall + (stay('tall') || -stay('trees'))) want('tall', i, j, d);
        else if (d <= rings.trees + stay('trees')) want('trees', i, j, d);
      }
    list.sort((a, b) => a.d - b.d);
    const coming = new Set(list.map((c) => c.key));
    for (const [key, c] of held) {
      if (c.seen === seen) continue;
      // What changes from pictures to bodies, or back, keeps the old ones until the new ones stand.
      const other = otherOf(c);
      if (!other || !(coming.has(other) || held.get(other)?.state === 'asked')) drop(key);
    }
  }
  function drop(key) {
    const c = held.get(key);
    held.delete(key);
    solids.delete(key);
    queue.cancel(key);
    if (c.state !== 'here') return;
    if (c.part === 'tall') uprooted?.(c.i, c.j);
    flora.drop(key);
    spots?.drop(key);
  }
  // Low growth comes nearer than a tree: it may stand round a hut, but not in it.
  const spare = (rows, size, x, z, part) => {
    if (!bare.length) return rows;
    const near = part === 'low' ? 0.55 : 1,
      keeps = [];
    for (let i = 0; i < rows.length; i += size)
      if (!bare.some((c) => Math.hypot(rows[i + x] - c[0], rows[i + z] - c[1]) < c[2] * near)) keeps.push(i);
    if (keeps.length * size === rows.length) return rows;
    return Float32Array.from({ length: keeps.length * size }, (_, k) =>
      rows[keeps[Math.floor(k / size)] + (k % size)]);
  };
  // What is already here is made again where a new clearing lies. An old one grows over when nobody looks.
  function clear(circles) {
    const known = new Set(bare.map(String)),
      fresh = circles.filter((c) => !known.has(String(c)));
    bare = circles;
    for (const [key, c] of held)
      if (c.state === 'here' && fresh.some(([x, z, r]) => away(c.i, c.j, x, z) < r)) ask(key, c);
  }
  function* bring(key, c, made) {
    if (held.get(key) !== c) return;
    if (c.state === 'here') flora.drop(key);
    made.solids = spare(made.solids, 5, 0, 1);
    flora.add(key, spare(made.plants, 8, 1, 3, c.part));
    solids.delete(key);
    if (made.solids.length) solids.set(key, made.solids);
    if (c.part === 'tall') {
      rooted?.(c.i, c.j, made.solids, made.places);
      if (made.places.length && c.state !== 'here') spots?.add(key, made.places);
    }
    c.state = 'here';
    // Both stand for one frame at most, and none is missing in between.
    const other = otherOf(c);
    if (held.has(other)) drop(other);
  }
  // What is nearer than `reach` metres is asked for all at once, the rest only a few at a time.
  function step(reach = 0) {
    while (list.length && (open < hands || list[0].d < reach)) {
      const { key, part, i, j } = list.shift();
      if (held.has(key)) continue;
      const c = { part, i, j, seen, state: 'asked' };
      held.set(key, c);
      ask(key, c);
    }
  }
  function ask(key, c) {
    open++;
    hand.ask({ what: 'cell', rank: 3, cx: c.i, cz: c.j, part: c.part }).then(
      (made) => {
        open--;
        if (held.get(key) === c) queue.push(2, key, bring(key, c, made));
      },
      (error) => {
        open--;
        if (held.get(key) === c && c.state === 'asked') held.delete(key);
        console.error(error);
      },
    );
  }
  // How closed the roof of crowns is over a place, 0 to 1: what is tall and stands within 24 m. A thick trunk
  // carries a wide crown.
  function roof(x, z) {
    let many = 0;
    for (const list of solids.values())
      for (let i = 0; i < list.length; i += 5) {
        const d = (list[i] - x) * (list[i] - x) + (list[i + 1] - z) * (list[i + 1] - z);
        if (d < 576 && list[i + 4] - list[i + 3] > 5) many += (1 - d / 900) * Math.min(3, 0.5 + list[i + 2] * 1.6);
      }
    return Math.min(1, Math.max(0, (many - 3) / 8));
  }
  return {
    aim,
    step,
    clear,
    solids,
    roof,
    get missing() { return list.length + open + queue.length; },
    // Whether everything nearer than so many metres stands.
    stands(x, z, reach) {
      const late = ({ i, j }) => away(i, j, x, z) < reach;
      if (list.some(late)) return false;
      for (const c of held.values()) if (c.state === 'asked' && late(c)) return false;
      return true;
    },
    get held() { return held.size; },
    again() { aimed = null; },
  };
}
