// The words on the map of the wide land: names of lands with their levels, of villages, kingdoms, mountains
// and rivers. They are not part of the painting, so that they can be read however far away one looks, and
// each finds the place where it covers least.
import { ORIGIN, HEART, clamp, mix } from './world.js';
import { sepia, realms } from './tables/sepia.js';
import { rgba, blend, sign } from './glyphs.js';
import { billow, ribbon, stature } from './parchment.js';

const { min, max, floor, hypot, atan2 } = Math;
// Room around a word: it is laid out for a map that is up to a tenth smaller or larger.
// How far the title hangs below the six regions: the arrow of a hero at their southern edge ends above it.
const DROP = 10;
// What brings danger speaks first, and in red.
const DANGER = { stronghold: 0, camp: 1, outpost: 2, haunt: 3 };
const wider = ([l, t, r, b], by) => [l - by, t - by * 0.5, r + by, b + by * 0.5];
const covers = (a, b) => max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0,
  min(a[3], b[3]) - max(a[1], b[1]));

export function lettering(made) {
  const { n: N, cell: CELL, sea, own, high, lands } = made,
    middle = (i) => [((i % N) + 0.5) * CELL + ORIGIN[0], (floor(i / N) + 0.5) * CELL + ORIGIN[1]],
    cellAt = (x, z) =>
      clamp(floor((z - ORIGIN[1]) / CELL), 0, N - 1) * N + clamp(floor((x - ORIGIN[0]) / CELL), 0, N - 1),
    inside = new Map();
  // Every third square of a land, without the islands off its shore, so that its name lies well inside of it.
  function cellsOf(id) {
    if (!inside.has(id)) {
      const [x, z] = lands[id].town;
      let start = lands[id].cell ?? cellAt(x, z);
      if (own[start] !== id || sea[start]) start = cellAt(x, z);
      const seen = new Set([start]);
      for (const i of seen) for (const e of [1, -1, N, -N]) if (!sea[i + e]
        && own[i + e] === id) seen.add(i + e);
      inside.set(id, [...seen].filter((i) => i % 4 === 0 && floor(i / N) % 3 === 0).map(middle));
    }
    return inside.get(id);
  }
  const plans = new Map();
  // Where every word lies, in points of a map with `k` of them to a metre whose corner is that of the world.
  // It is worked out once for each size and each state of knowledge, so that nothing jumps while the map is
  // pushed about.
  function layout(c, k, css, ken, marks, open, spots) {
    const key = [k.toFixed(4), css.toFixed(2), ken.stamp, !!open, ...marks, ...spots.map((s) => s.x | 0)].join('|');
    if (plans.has(key)) return plans.get(key);
    const X = (x) => x * k,
      Y = (z) => z * k,
      grow = clamp(Math.log2(k / 0.088) / 2.3, 0, 1), // from the whole continent to one land
      [cl, ct, cr, cb] = [X(HEART.left), Y(HEART.top), X(HEART.right), Y(HEART.bottom)],
      taken = [[cl - 12 * css, ct - 9 * css, cr + 12 * css, cb + 9 * css]],
      words = { lands: [], towns: [], realms: [], seas: [], lines: [], spots: [], title: null };
    let title = -1;
    // The title of the six regions stands below them, where there is always water.
    const big = css * mix(11, 17, grow);
    c.font = '700 ' + big + 'px Cinzel, Georgia';
    const long = c.measureText('EMBERVALE').width / 2 + 3 * css,
      // It steps aside for a sign that stands there, or for the hero.
      mid = [0, 0.7, -0.7, 1.1, -1.1].map((v) => (cl + cr) / 2 + v * long).find((v) =>
        !marks.some(([x, z, r, up]) => Math.abs(X(x) - v) < r + long && Y(z) + r - up > cb + (DROP - 2) * css
          && Y(z) - r - up < cb + (DROP + 3) * css + big)) ?? (cl + cr) / 2;
    if (k < 1) {
      words.title = { x: mid / k, z: (cb + DROP * css + big) / k, off: 0, px: big };
      title = taken.length;
      taken.push([mid - long - 6 * css, cb + 3 * css, mid + long + 6 * css, cb + (DROP + 3) * css + big]);
    }
    const shown = lands.filter((l) => ken.known.has(l.id) || ken.heard.has(l.id));
    for (const l of shown) {
      const s = stature(made, l) * mix(0.8, 1.5, grow) * 0.8,
        [x, y] = [X(l.town[0]), Y(l.town[1])];
      if (ken.known.has(l.id)) taken.push([x - s * 0.8, y - s * 1.3, x + s * 0.8, y + s * 0.35]);
    }
    for (const [l, t, r, b] of open?.kept ?? []) taken.push([X(l), Y(t), X(r), Y(b)]);
    const signs = taken.length;
    for (const [x, z, r, up] of marks) taken.push([X(x) - r, Y(z) - r - up, X(x) + r, Y(z) + r - up]);
    const hard = taken.length,
      shut = (i) => i >= hard || !i || i === title; // the heart, its title and other names
    for (const l of [...shown].sort((a, b) => ken.known.has(b.id) - ken.known.has(a.id) || a.km2 - b.km2
      || a.id - b.id)) {
      const known = ken.known.has(l.id),
        size = css * (known ? 1 : 0.94) * mix(10.6, 17, grow),
        name = l.name.toUpperCase(),
        parts = name.split(' ');
      let best = null;
      for (const rows of parts.length > 1 ? [[name], parts] : [[name]]) {
        c.font = '700 ' + size + 'px Cinzel, Georgia';
        const w = max(...rows.map((r) => c.measureText(r).width * 1.06), size * 5),
          h = rows.length * size * 1.08 + size * 1.15;
        for (const [x, z] of cellsOf(l.id)) {
          const [a, b] = [X(x), Y(z)],
            box = wider([a - w / 2, b - h / 2, a + w / 2, b + h / 2], size * 0.35);
          let cost = rows.length > 1 ? 14 : 0;
          for (const [s, t] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]]) {
            const i = cellAt(mix(box[0], box[2], s) / k, mix(box[1], box[3], t) / k);
            if (sea[i]) cost += 20;
            else if (own[i] !== l.id) cost += 40;
            else cost += min(16, high[i] / 50 / 12);
          }
          // A place that only touches one of those is worse than any that is free.
          taken.forEach((t, i) => {
            const by = covers(box, t);
            if (by > 0) cost += (by / (size * size)) * (i < hard ? 120 : 300) + (shut(i) ? 1000 : 0);
          });
          if (!best || cost < best.cost) best = { cost, box, rows, x, z };
        }
      }
      // Where there is no room at all the name waits until one looks closer.
      if (!best || taken.some((t, i) => shut(i) && covers(best.box, t) > 0)) continue;
      taken.push(best.box);
      words.lands.push({ l, known, size, ...best, h: best.rows.length * size * 1.08 + size * 1.15 });
    }
    // Villages he has been to or heard of, on the side where there is room.
    if (grow > 0.42)
      for (const l of shown) {
        const known = ken.known.has(l.id),
          size = css * mix(10, 13, grow),
          s = stature(made, l) * mix(0.8, 1.5, grow) * 0.8,
          [x, y] = [X(l.town[0]), Y(l.town[1])];
        if (!known) continue;
        c.font = 'italic 700 ' + size + 'px Georgia, serif';
        const w = c.measureText(l.hub).width + 11 * css,
          // Below, beside and above, and the same once more further out: a sign may stand on the village.
          far = max(0, ...marks.map(([a, , r]) => (Math.abs(X(a) - x) < w ? r : 0))) + 2 * css,
          [best] = [0, far]
            .flatMap((o) => [[x - w / 2, y + s * 0.45 + o], [x + s * 0.8 + o, y - size * 0.8],
              [x - s * 0.8 - w - o, y - size * 0.8], [x - w / 2, y - s * 1.5 - size - o]])
            .map(([a, b], i) => {
              const box = [a, b, a + w, b + size * 1.25];
              return { box, cost: i * 0.1 + taken.reduce((sum, t) => sum + covers(box,
                t) / (size * size), 0) };
            })
            .sort((a, b) => a.cost - b.cost);
        if (taken.some((t, i) => (i >= signs || !i) && covers(best.box, t) > size * size * 0.1)) continue;
        taken.push(best.box);
        words.towns.push({ l, size, x: (best.box[0] + best.box[2]) / 2 / k,
          z: (best.box[1] + size * 0.95) / k });
      }
    // Camps, farms and mills he has come upon: a small drawing, and its name where there is room for it.
    for (const s of [...spots].sort((a, b) => (DANGER[a.sort] ?? 4) - (DANGER[b.sort] ?? 4))) {
      const r = css * mix(5, 8, grow),
        size = css * mix(8.5, 11, grow),
        [x, y] = [X(s.x), Y(s.z)],
        box = [x - r, y - r * 1.2, x + r, y + r];
      if (taken.some((t, i) => (i >= signs || !i) && covers(box, t) > r * r * 0.5)) continue;
      c.font = 'italic 700 ' + size + 'px Georgia, serif';
      const w = c.measureText(s.name).width + 4 * css,
        [free] = [[x - w / 2, y + r * 1.15], [x + r * 1.3, y - size * 0.6], [x - r * 1.3 - w, y - size * 0.6],
          [x - w / 2, y - r * 1.4 - size * 1.2]]
          .map(([a, b]) => [a, b, a + w, b + size * 1.2])
          .filter((e) => !taken.some((t) => covers(e, t) > 0));
      taken.push(box);
      if (free) taken.push(free);
      words.spots.push({ s, r, size, x: free && (free[0] + free[2]) / 2 / k, z: free && (free[1] + size * 0.95) / k });
    }
    // The kingdoms, wide and pale, only while one sees all of them.
    if (grow < 0.3)
      for (const r of made.realms) {
        const mine = lands.filter((l) => l.realm === r.id && ken.known.has(l.id));
        if (!mine.length) continue;
        const size = css * 13,
          text = r.name.toUpperCase();
        c.font = '700 ' + size + 'px Cinzel, Georgia';
        const w = c.measureText(text).width + text.length * size * 0.3;
        let best = null;
        for (const l of lands.filter((e) => e.realm === r.id))
          for (const [x, z] of cellsOf(l.id)) {
            const [a, b] = [X(x), Y(z)],
              box = wider([a - w / 2, b - size * 0.6, a + w / 2, b + size * 0.6], size * 0.4);
            let cost = mine.includes(l) ? 0 : 6;
            for (const s of [0, 0.25, 0.5, 0.75, 1]) {
              const i = cellAt(mix(box[0], box[2], s) / k, z);
              if (sea[i]) cost += 14;
              else if (lands[own[i]].realm !== r.id) cost += 12;
            }
            for (const t of taken) cost += (covers(box, t) / (size * size)) * 60;
            if (!best || cost < best.cost) best = { cost, box, x, z };
          }
        if (!best || taken.some((t, i) => (i >= hard || i <= title) && covers(best.box, t) > 0)) continue;
        taken.push(best.box);
        words.realms.push({ text, size, x: best.x, z: best.z, box: best.box,
          colour: blend(realms[r.id], sepia.night, 0.3) });
      }
    // The seas, and the Sound south of the six regions, which has a name everybody knows.
    const sound = { name: 'Hearth Sound', x: (HEART.left + HEART.right) / 2,
      z: HEART.bottom + mix(900, 700, grow) };
    for (const { name, x, z } of [sound, ...(open?.seas ?? [])]) {
      const px = css * mix(11, 16, grow);
      c.font = 'italic ' + px + 'px Georgia, serif';
      const w = c.measureText(name).width + name.length * px * 0.16,
        box = [X(x) - w / 2, Y(z) - px, X(x) + w / 2, Y(z) + px * 0.5];
      if (taken.some((t) => covers(t, box))) continue;
      taken.push(box);
      words.seas.push({ name, x, z, px, wide: w });
    }
    if (grow > 0.42) words.lines = [...along(c, k, css, taken)];
    if (plans.size > 24) plans.clear();
    plans.set(key, words);
    return words;
  }
  // Names that follow a range of mountains or a river, letter by letter, where the letters find room.
  function* along(c, k, css, taken) {
    for (const { name, line } of made.ranges)
      yield* written(c, name.toUpperCase(), line.map(([x, z]) => [x * k, z * k]), k, css,
        { px: 11.5, font: '700 {}px Cinzel, Georgia', space: 0.22, colour: sepia.range, lift: 0 }, taken);
    for (const { name, cells } of made.courses)
      yield* written(c, name, [...cells].map((i) => middle(i).map((v) => v * k)), k, css,
        { px: 11.5, font: 'italic {}px Georgia, serif', space: 0.12, colour: sepia.flow, lift: -5 }, taken);
    for (const l of made.lakes) {
      const px = 11.5 * css;
      c.font = 'italic ' + px + 'px Georgia, serif';
      const w = c.measureText(l.name).width / 2 + 2 * css,
        box = [l.x * k - w, l.z * k - px * 0.7, l.x * k + w, l.z * k + px * 0.5];
      if (taken.some((t) => covers(t, box))) continue;
      taken.push(box);
      yield { x: l.x, z: l.z, whole: l.name, wide: w * 2, px, colour: sepia.mere, font: c.font };
    }
  }
  function* written(c, text, line, k, css, { px, font, space, colour, lift }, taken) {
    const size = px * css,
      r = size * 0.5;
    // Smooth the line first, then walk it from left to right.
    for (let e = 0; e < 14; e++)
      line = line.map((q, i) => (i && i < line.length - 1
        ? [(line[i - 1][0] + q[0] * 2 + line[i + 1][0]) / 4,
          (line[i - 1][1] + q[1] * 2 + line[i + 1][1]) / 4] : q));
    if (line[0][0] > line.at(-1)[0]) line = [...line].reverse();
    c.font = font.replace('{}', size);
    const wide = [...text].map((ch) => c.measureText(ch).width + space * size),
      steps = line.map((q, i) => (i ? hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) : 0)),
      free = steps.reduce((a, b) => a + b, 0) - wide.reduce((a, b) => a + b, 0),
      at = (d) => {
        let i = 1;
        while (i < line.length - 1 && d > steps[i]) d -= steps[i++];
        const t = min(1, d / (steps[i] || 1));
        return [mix(line[i - 1][0], line[i][0], t), mix(line[i - 1][1], line[i][1], t)];
      };
    for (let e = 0; e < 15 && free > 0; e++) {
      let d = free * (0.5 + (e % 2 ? 1 : -1) * ((e + 1) >> 1) * 0.07);
      const marks = [...text].map((ch, i) => {
        const a = at(d),
          b = at((d += wide[i]));
        return [ch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, atan2(b[1] - a[1], b[0] - a[0])];
      });
      if (marks.some((q, i) => i && Math.abs(q[3] - marks[i - 1][3]) > 0.3)) continue;
      if (marks.some(([, x, y]) => taken.some((t) => x > t[0] - r && x < t[2] + r && y > t[1] - r
        && y < t[3] + r)))
        continue;
      for (const [, x, y] of marks) taken.push([x - r * 0.8, y - r, x + r * 0.8, y + r * 0.8]);
      yield {
        marks: marks.map(([ch, x, y, turn]) => [ch, x / k, y / k, turn]), px: size, colour, lift: lift * css,
        font: c.font, wide: wide.reduce((a, b) => a + b, 0), x: marks[marks.length >> 1][1] / k,
          z: marks[marks.length >> 1][2] / k,
      };
      return;
    }
  }

  // ——— Writing ———
  let standing = []; // where the names of lands stood last: [land, left, top, right, bottom]
  return {
    cellsOf,
    // The land whose name is under a point. A name near a border may reach over it, and still means its own land.
    named: (x, y) => standing.find(([, l, t, r, b]) => x > l && x < r && y > t && y < b)?.[0] ?? null,
    draw(c, { x, z, k, w, h, css, ken, seen, marks, sea: open, spots, window: { left, wide: across } }) {
      // One plan for each quarter of a doubling: the words keep their places while one comes closer a little.
      const plan = layout(c, 2 ** (Math.round(Math.log2(k) * 4) / 4), css, ken, marks, open, spots);
      const X = (a) => (a - x) * k + w / 2,
        Y = (b) => (b - z) * k + h / 2,
        // How much of a word is seen: one that would be cut by the edge of the picture steps aside.
        whole = (a, b, wide, tall) => clamp(1 + min(X(a) - wide / 2 - left, left + across - X(a) - wide / 2,
          Y(b) - tall / 2, h - Y(b) - tall / 2) / (9 * css), 0, 1),
        // The paper behind a word is wiped a little paler.
        wipe = (a, b, wide, tall) => {
          c.save();
          c.translate(a, b);
          c.scale(1, tall / wide);
          const f = c.createRadialGradient(0, 0, wide * 0.3, 0, 0, wide);
          f.addColorStop(0, rgba(sepia.halo, 0.55));
          f.addColorStop(1, rgba(sepia.halo, 0));
          c.fillStyle = f;
          c.fillRect(-wide, -wide, wide * 2, wide * 2);
          c.restore();
        },
        halo = (text, a, b, colour, wide) => {
          c.lineWidth = wide;
          c.strokeStyle = rgba(sepia.halo, 0.9);
          c.strokeText(text, a, b);
          c.fillStyle = rgba(colour);
          c.fillText(text, a, b);
        };
      c.save();
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.lineJoin = 'round';
      for (const { text, size, x: a, z: b, colour, box } of plan.realms) {
        const there = whole(a, b, box[2] - box[0], size);
        if (!there) continue;
        c.font = '700 ' + size + 'px Cinzel, Georgia';
        c.letterSpacing = size * 0.3 + 'px';
        c.globalAlpha = 0.8 * there;
        halo(text, X(a) + size * 0.15, Y(b) + size * 0.35, colour, size * 0.3);
        c.globalAlpha = 1;
        c.letterSpacing = '0px';
      }
      for (const { name, x: a, z: b, px, wide } of plan.seas) {
        c.globalAlpha = whole(a, b, wide, px * 2);
        if (c.globalAlpha) billow(c, name, X(a), Y(b), px);
      }
      for (const word of plan.lines) {
        const there = seen(word.x, word.z) && whole(word.x, word.z, word.wide, word.px);
        if (!there) continue;
        c.globalAlpha = there;
        c.font = word.font;
        if (word.whole) {
          halo(word.whole, X(word.x), Y(word.z) + word.px * 0.3, word.colour, word.px * 0.22);
          continue;
        }
        for (const pass of [0, 1])
          for (const [ch, a, b, turn] of word.marks) {
            c.save();
            c.translate(X(a), Y(b));
            c.rotate(turn);
            if (pass) {
              c.fillStyle = rgba(word.colour);
              c.fillText(ch, 0, word.lift + word.px * 0.3);
            } else {
              c.strokeStyle = rgba(sepia.halo, 0.8);
              c.lineWidth = word.px * 0.28;
              c.strokeText(ch, 0, word.lift + word.px * 0.3);
            }
            c.restore();
          }
      }
      for (const { l, size, x: a, z: b } of plan.towns) {
        c.font = 'italic 700 ' + size + 'px Georgia, serif';
        c.globalAlpha = whole(a, b, c.measureText(l.hub).width, size);
        halo(l.hub, X(a), Y(b), sepia.ink, size * 0.3);
      }
      for (const { s, r, size, x: a, z: b } of plan.spots) {
        c.globalAlpha = whole(s.x, s.z, r * 2, r * 2);
        if (!c.globalAlpha) continue;
        sign(c, s.sort, X(s.x), Y(s.z), r);
        if (!a) continue;
        c.font = 'italic 700 ' + size + 'px Georgia, serif';
        // Its place was found for a map that is a little larger or smaller: the word stays at its drawing.
        c.globalAlpha = whole(a, b, c.measureText(s.name).width, size);
        halo(s.name, X(a), Y(b), s.sort in DANGER ? sepia.wine : sepia.ink, size * 0.3);
      }
      standing = [];
      for (const { l, known, size, x: a, z: b, rows, h: tall, box } of plan.lands) {
        c.globalAlpha = whole(a, b, box[2] - box[0], tall);
        if (!c.globalAlpha) continue;
        const top = Y(b) - tall / 2,
          half = (box[2] - box[0]) / 2;
        standing.push([l.id, X(a) - half, top, X(a) + half, top + tall]);
        if (known) wipe(X(a), Y(b), (box[2] - box[0]) * 0.62, tall * 0.85);
        c.font = '700 ' + size + 'px Cinzel, Georgia';
        c.letterSpacing = size * 0.06 + 'px';
        rows.forEach((r, i) =>
          halo(r, X(a) + size * 0.03, top + size * (0.92 + i * 1.08), known
            ? sepia.word : sepia.faint, size * 0.3));
        c.letterSpacing = '0px';
        ribbon(c, X(a), top + size * (rows.length * 1.08 + 0.52), max(8.5 * css, size * 0.72), l.low, !known);
      }
      c.globalAlpha = 1;
      if (plan.title) {
        const { px } = plan.title;
        c.font = '700 ' + px + 'px Cinzel, Georgia';
        // At the edge it moves over as far as it has to, and fades once half of it would be gone.
        const half = c.measureText('EMBERVALE').width / 2 + 4 * css,
          a = X(plan.title.x),
          b = clamp(a, left + half, left + across - half);
        c.globalAlpha = clamp(2 - (2 * Math.abs(a - b)) / half, 0, 1);
        halo('EMBERVALE', b, Y(HEART.bottom) + DROP * css + px, sepia.title, px * 0.32);
      }
      c.restore();
    },
  };
}
