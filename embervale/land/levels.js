// Danger grows along the roads: seven levels for each land one has to cross, counted from the four gates of
// the heart. Within a land it rises from the way in to the farthest corner. It never follows the hero.
import { FIRST, GATES } from './stamp.js';
import { N, ALL, cellAt } from './grid.js';
import { min, max, floor } from './numbers.js';
import { FINEST } from '../tables/climb.js';

const STEP = 7; // levels for each land crossed
export const SPAN = 7; // from the easiest to the hardest place of one land
export const TOP = FINEST; // the hardest place of the hardest land, two levels above the last hero

// Gives every land its lowest level, `low`, and the neighbour one comes from on the easiest way, `from`.
export function levels(list, ways) {
  const links = ways.filter((w) => w.a >= 0).map((w) => [w.a, w.b]),
    first = [];
  for (const g of GATES) if (g.main) first[g.land] = g.low;
  const low = list.map((l) => (l.id < FIRST ? first[l.id] : 1e9)),
    from = list.map(() => -1),
    hops = first.map((_, k) => list.map((l) => (l.id === k ? 0 : 1e9)));
  for (let more = true; more; ) {
    more = false;
    for (const [a, b] of links)
      for (const [p, q] of [[a, b], [b, a]]) {
        if (q >= FIRST && low[p] + STEP < low[q]) {
          low[q] = low[p] + STEP;
          from[q] = p;
          more = true;
        }
        for (const h of hops)
          if (h[p] + 1 < h[q]) {
            h[q] = h[p] + 1;
            more = true;
          }
      }
  }
  // Nobody steps from a hard land into one that is far too easy.
  for (const l of list) {
    if (l.id >= FIRST)
      for (let k = 0; k < FIRST; k++) low[l.id] = max(low[l.id], first[k] - 8 * hops[k][l.id]);
    l.low = min(low[l.id], TOP - SPAN);
    l.from = from[l.id];
  }
}

// How far into its land every cell lies, 0 at the way in to 7 at the far end.
export function depths(map, own, list, ways) {
  const out = new Uint8Array(ALL),
    far = new Uint16Array(ALL).fill(65535),
    queue = new Int32Array(ALL),
    most = new Uint16Array(256).fill(1);
  let tail = 0;
  const start = (i) => {
    if (far[i] !== 65535) return;
    far[i] = 0;
    queue[tail++] = i;
  };
  for (const g of GATES) if (g.main) start(cellAt(g.x + g.way[0] * 60, g.z + g.way[1] * 60));
  for (const { a, b, cells } of ways) {
    if (a < 0) continue;
    for (const [p, q] of [[a, b], [b, a]]) {
      if (list[q].from !== p) continue;
      // The first cell of the harder land on the way from the easier one.
      const line = p === a ? cells : [...cells].reverse(),
        at = line.find((i) => own[i] === q);
      if (at !== undefined) start(at);
    }
  }
  for (const l of list) if (l.id >= FIRST && l.from < 0 && l.cell >= 0) start(l.cell);
  for (let q = 0; q < tail; q++) {
    const i = queue[q],
      d = far[i] + 1;
    for (const e of [1, -1, N, -N]) {
      const j = i + e;
      if (map.sea[j] || far[j] !== 65535 || own[j] !== own[i]) continue;
      far[j] = d;
      if (d > most[own[i]]) most[own[i]] = d;
      queue[tail++] = j;
    }
  }
  for (let i = 0; i < ALL; i++) out[i] = far[i] === 65535 ? SPAN : floor((SPAN * far[i]) / most[own[i]]);
  return out;
}
