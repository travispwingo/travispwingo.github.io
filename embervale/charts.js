// The map of the wide land: which sheets of parchment there are, how much of each a hero may see, and the
// place one looks at. From far away it is the whole continent, closer one land, and closest the painted chart
// of the six regions, all in one picture that can be pushed and drawn closer. map.js puts the marks on it.
import { HEART, ORIGIN, KINDS, smooth, clamp } from './world.js';
import { parchment, strands, leaf } from './parchment.js';
import { lettering } from './lettering.js';
import { beheld, kenOf, fieldOf, sightsIn } from './discovery.js';
import { parchment as vellum } from './trim.js';
import { sepia } from './tables/sepia.js';
import { rgba, INK } from './glyphs.js';
import { atLeisure } from './steps.js';

const { min, max, floor, hypot, PI } = Math;
const MOST = 1.05; // points of the map for a metre out in the land; only the six regions can be seen closer
const HORIZON = 260; // metres beside the way that the map of the continent shows as well
const heartAt = { x: (HEART.left + HEART.right) / 2, z: (HEART.top + HEART.bottom) / 2 },
  heartWide = HEART.right - HEART.left;
const small = () => matchMedia('(max-width: 840px), (max-height: 540px)').matches;

export function charts(g) {
  const { p } = g;
  let made = null,
    names = null,
    whole = null, // the box of the whole sheet
    look = null, // { x, z, k }: the middle of the picture, and the points of a metre
    goal = null, // where it is gliding to
    asked = null, // the land he asked for, until he moves the picture: a neighbour may lie in its middle
    spare = null;
  const sheets = new Map(), // 'world' or the number of a land -> { box, w, h, work, sheet, page, stamp, ... }
    boxes = new Map();

  function join(world) {
    ({ made } = world);
    const tall = made.n * made.cell,
      wide = tall * 1.5;
    whole = { x: ORIGIN[0] + tall / 2 - wide / 2, z: ORIGIN[1], wide, tall };
    names = lettering(made);
    sheets.clear();
    boxes.clear();
  }
  // What is seen when one land fills the picture.
  function boxOf(id) {
    if (!boxes.has(id)) {
      let [x0, z0, x1, z1] = [1e9, 1e9, -1e9, -1e9];
      for (const [x, z] of names.cellsOf(id))
        [x0, z0, x1, z1] = [min(x0, x), min(z0, z), max(x1, x), max(z1, z)];
      const wide = clamp(max(x1 - x0 + 260, (z1 - z0 + 260) * 1.5), 2100, 4300);
      boxes.set(id, { x: (x0 + x1 - wide) / 2, z: (z0 + z1 - wide / 1.5) / 2, wide, tall: wide / 1.5 });
    }
    return boxes.get(id);
  }

  // ——— Sheets, painted once and uncovered as he walks ———
  function sheetOf(id) {
    if (!sheets.has(id)) {
      const box = id === 'world' ? whole : boxOf(id),
        w = id !== 'world' ? 1500 : small() ? 1230 : 1620,
        h = Math.round(w / 1.5),
        k = w / box.wide,
        u = id === 'world' ? (0.8 * w) / 1620 : (1.5 * w) / 1500,
        s = { id, box, w, h, k, sheet: null, page: null, stamp: '', seen: -1, chart: '', busy: false };
      s.work = parchment(made, { x: box.x, z: box.z, w, h, k, u, sea: id === 'world' });
      sheets.set(id, s);
      // Two lands are kept, the last ones he looked at.
      const lands = [...sheets.keys()].filter((key) => key !== 'world');
      if (lands.length > (small() ? 1 : 2)) sheets.delete(lands[0]);
    }
    return sheets.get(id);
  }
  // Everything this sheet still lacks, in small steps: the painting itself, then what the hero has seen
  // since.
  function* finish(s) {
    if (s.busy) return;
    s.busy = true;
    if (!s.sheet) {
      s.sheet = yield* s.work;
      s.work = null;
      s.page = s.sheet.blank;
      s.sheet.blank = null;
      yield;
    }
    const ken = kenOf(p, g.world);
    if (s.seen !== ken.changes || s.chart !== p.chart || s.stamp !== ken.stamp) yield* uncover(s, ken);
    s.busy = false;
  }
  const lacks = (s) =>
    !s.sheet || s.seen !== fieldOf(p).changes || s.chart !== p.chart || s.stamp !== kenOf(p, g.world).stamp;
  const extra = (w, h) => {
    spare ??= leaf(w, h);
    if (spare.width !== w || spare.height !== h) [spare.width, spare.height] = [w, h];
    const c = spare.getContext('2d');
    c.globalCompositeOperation = 'source-over';
    c.setLineDash([]);
    c.clearRect(0, 0, w, h);
    c.imageSmoothingQuality = 'high';
    return c;
  };
  function* uncover(s, ken) {
    const { box, w, h, k, page } = s,
      out = page.getContext('2d'),
      mask = maskOf(box);
    yield;
    // A land he knows is tinted as a whole, and roads he has heard of are there as thin strokes. Both stand
    // where the land itself is not drawn yet.
    if (s.stamp !== ken.stamp) {
      const c = extra(w, h),
        n = made.n,
        [cells, m] = [leaf(n, n)].map((e) => [e, e.getContext('2d')])[0],
        dots = m.createImageData(n, n),
        done = new Set(s.stamp.split('|')[0].split(',').filter(Boolean).map(Number));
      for (let i = 0; i < n * n; i++) {
        if (made.sea[i] || !ken.known.has(made.own[i]) || done.has(made.own[i])) continue;
        const { ground } = KINDS[made.lands[made.own[i]].kind];
        dots.data.set([ground >> 16, (ground >> 8) & 255, ground & 255, 150], i * 4);
      }
      m.putImageData(dots, 0, 0);
      const X = (x) => (x - box.x) * k,
        Y = (z) => (z - box.z) * k,
        side = n * made.cell * k;
      c.drawImage(cells, X(ORIGIN[0]), Y(ORIGIN[1]), side, side);
      const u = s.sheet.u;
      c.strokeStyle = rgba(sepia.road, 0.72);
      c.lineWidth = 2.6 * u;
      c.lineCap = 'round';
      c.setLineDash([3 * u, 6.5 * u]);
      for (const way of made.ways) {
        const [a, b] = [way.a, way.b].map((e) => e < 0 || ken.known.has(e));
        if (!a && !b) continue;
        c.beginPath();
        for (const [x, z] of trackOf(way)) c.lineTo(X(x), Y(z));
        c.stroke();
      }
      c.setLineDash([]);
      c.globalCompositeOperation = 'destination-out';
      c.drawImage(mask, 0, 0, w, h);
      out.globalCompositeOperation = 'multiply';
      out.drawImage(spare, 0, 0);
      out.globalCompositeOperation = 'source-over';
      s.stamp = ken.stamp;
      yield;
    }
    const c = extra(w, h);
    c.drawImage(mask, 0, 0, w, h);
    c.globalCompositeOperation = 'source-in';
    c.drawImage(s.sheet.drawn, 0, 0);
    yield;
    out.drawImage(spare, 0, 0);
    s.seen = ken.changes;
    s.chart = p.chart;
  }
  // The squares he has seen, small and soft. On the map of the continent a road would be a thread, so there
  // it shows what lies further off to both sides as well: the hills and woods he saw on the horizon.
  function maskOf({ x, z, wide, tall }) {
    const side = 18,
      n = Math.ceil(wide / side),
      m = Math.ceil(tall / side),
      cells = leaf(n, m),
      c = cells.getContext('2d'),
      dots = c.createImageData(n, m);
    for (let b = 0, o = 3; b < m; b++)
      for (let a = 0; a < n; a++, o += 4)
        if (beheld(p, x + ((a + 0.5) * wide) / n, z + ((b + 0.5) * tall) / m)) dots.data[o] = 255;
    c.putImageData(dots, 0, 0);
    const far = n > 500 ? 1 : 0,
      soft = leaf(n >> far, m >> far),
      s = soft.getContext('2d');
    s.imageSmoothingQuality = 'high';
    for (const [r, count] of far ? [[HORIZON / side / 2, 16], [HORIZON / side / 4, 8],
      [0, 1]] : [[1.6, 8], [0, 1]])
      for (let i = 0; i < count; i++)
        s.drawImage(cells, Math.cos((i / count) * 2 * PI) * r, Math.sin((i / count) * 2 * PI) * r,
          soft.width, soft.height);
    return soft;
  }
  const tracks = new Map();
  // A road between two lands as one has it from hearsay: roughly.
  function trackOf(way) {
    if (!tracks.has(way)) {
      let line = [...way.cells].map((i) =>
        [((i % made.n) + 0.5) * made.cell + ORIGIN[0], (floor(i / made.n) + 0.5) * made.cell + ORIGIN[1]]);
      line = line.filter((_, i) => i % 5 === 0 || i === line.length - 1);
      for (let r = 0; r < 2; r++)
        line = line.map((q, i) => (i && i < line.length - 1
          ? [0, 1].map((e) => (line[i - 1][e] + q[e] * 2 + line[i + 1][e]) / 4) : q));
      tracks.set(way, line);
    }
    return tracks.get(way);
  }

  // A sheet that ends within the picture melts into that of the continent, in rings from its edge inwards.
  function soften(c, { page, box, w, h, k: fine }, near, X, Y, k) {
    const rings = 12,
      step = 9,
      part = (x, y, wide, tall) => c.drawImage(page, x, y, wide, tall,
        X(box.x + x / fine), Y(box.z + y / fine), (wide / fine) * k, (tall / fine) * k);
    for (let i = 0; i < rings; i++) {
      const a = i * step,
        side = h - 2 * a - 2 * step;
      c.globalAlpha = near * smooth(0, 1, (i + 0.5) / rings);
      part(a, a, w - 2 * a, step);
      part(a, h - a - step, w - 2 * a, step);
      part(a, a + step, step, side);
      part(w - a - step, a + step, step, side);
    }
    const a = rings * step;
    c.globalAlpha = near;
    part(a, a, w - 2 * a, h - 2 * a);
  }

  // ——— Where one looks ———
  // The part of the canvas that can be seen: on a phone held upright it is wider than the page. In its own
  // points.
  function windowOf(canvas) {
    const box = canvas.parentElement,
      k = canvas.width / (canvas.clientWidth || canvas.width),
      left = (box?.scrollLeft ?? 0) * k,
      wide = min(canvas.width - left, (box?.clientWidth || canvas.width) * k);
    return { left, wide, tall: canvas.height, k };
  }
  const least = (canvas) => canvas.height / whole.tall,
    closest = (canvas) => canvas.width / heartWide;
  // As near to where it should be as the edges of the sheets allow.
  function bounded(canvas, to) {
    const { left, wide, tall } = windowOf(canvas),
      deep = within(to.x, to.z, 40),
      k = clamp(to.k, least(canvas), deep ? closest(canvas) * 1.7 : max(MOST, min(to.k, MOST))),
      off = (left + wide / 2 - canvas.width / 2) / k, // from the middle of the canvas to that of the window
      [hx, hz] = [wide / 2 / k, tall / 2 / k],
      hold = (v, low, high) => (low > high ? (low + high) / 2 : clamp(v, low, high));
    if (k >= closest(canvas) * 0.999 && k <= closest(canvas) * 1.001 && !to.free) return { ...heartAt, k };
    return {
      x: hold(to.x + off, whole.x + hx, whole.x + whole.wide - hx) - off,
      z: hold(to.z, whole.z + hz, whole.z + whole.tall - hz),
      k,
    };
  }
  const within = (x, z, gap = 0) =>
    x > HEART.left - gap && x < HEART.right + gap && z > HEART.top - gap && z < HEART.bottom + gap;
  const fit = (canvas, box) => {
    const { left, wide, tall } = windowOf(canvas),
      k = min(wide / box.wide, tall / box.tall, MOST);
    return { x: box.x + box.wide / 2 - (left + wide / 2 - canvas.width / 2) / k, z: box.z + box.tall / 2, k };
  };

  const it = {
    get open() {
      return !!g.world?.open && !g.dungeon;
    },
    // One step in front of the picture: 'world', 'land' or 'heart'.
    get step() {
      const { x, z, k } = goal ?? look;
      return k < 0.17 ? 'world' : k > 1.2 && within(x, z, 60) ? 'heart' : 'land';
    },
    // The land in the middle of the picture, or null over the heart and the sea.
    get land() {
      const { x, z } = goal ?? look;
      return asked ?? it.landAt(x, z);
    },
    landAt(x, z) {
      if (within(x, z)) return null;
      if (made !== g.world.made) join(g.world);
      const i = floor((z - ORIGIN[1]) / made.cell) * made.n + floor((x - ORIGIN[0]) / made.cell);
      return made.sea[i] === 0 ? made.own[i] : null;
    },
    // The land whose name is under a point of the page.
    named(canvas, clientX, clientY) {
      const box = canvas.getBoundingClientRect(),
        s = canvas.width / box.width;
      return names?.named((clientX - box.left) * s, (clientY - box.top) * s) ?? null;
    },
    get ken() {
      return kenOf(p, g.world);
    },
    // The first look of a map that has just been opened: the chart of the six regions, or the land he is in.
    begin(canvas) {
      if (!it.open) return;
      if (made !== g.world.made) join(g.world);
      goal = null;
      it.jump(canvas, within(p.x, p.z) ? 'heart' : 'land', it.landAt(p.x, p.z));
      look = goal ?? look;
      goal = null;
    },
    jump(canvas, step, land) {
      const { left, wide } = windowOf(canvas);
      asked = step === 'land' ? (land ?? null) : null;
      if (step === 'heart') goal = { ...heartAt, k: closest(canvas) };
      // Any part of the land, given as a box in metres.
      else if (step === 'frame') goal = bounded(canvas, { ...fit(canvas, land), free: true });
      else if (step === 'world') goal = bounded(canvas,
        fit(canvas, { ...whole, x: ORIGIN[0], wide: whole.tall }));
      else if (land !== null && land !== undefined) goal = bounded(canvas, fit(canvas, boxOf(land)));
      else goal = bounded(canvas, { x: p.x - (left + wide / 2 - canvas.width / 2) / 0.45, z: p.z, k: 0.45 });
      want(it.step === 'world' ? 'world' : it.land);
    },
    // The part of the canvas that is seen, in its own points: [left, top, right, foot].
    frame(canvas) {
      const { left, wide, tall } = windowOf(canvas);
      return [left, 0, left + wide, tall];
    },
    // Closer or further away, around a point of the canvas.
    zoom(canvas, by, x = null, y = null) {
      const from = goal ?? look,
        { left, wide } = windowOf(canvas),
        [cx, cy] = [(x ?? left + wide / 2) - canvas.width / 2, (y ?? canvas.height / 2) - canvas.height / 2],
        [a, b] = [from.x + cx / from.k, from.z + cy / from.k],
        k = clamp(from.k * by, least(canvas), within(a, b, 40)
          ? closest(canvas) * 1.7 : max(MOST, min(from.k, MOST)));
      look = bounded(canvas, { x: a - cx / k, z: b - cy / k, k, free: true });
      goal = asked = null;
      want(it.step === 'world' ? 'world' : it.land);
    },
    pan(canvas, dx, dy) {
      look = bounded(canvas, { ...look, x: look.x - dx / look.k, z: look.z - dy / look.k, free: true });
      goal = asked = null;
      want(it.step === 'world' ? 'world' : it.land);
    },
    // Glides on. Says whether it has further to go.
    glide(dt) {
      if (!goal) return false;
      const t = 1 - Math.exp(-dt * 11),
        k = look.k * (goal.k / look.k) ** t,
        // The place glides as seen from the eye, so that near and far feel alike.
        s = Math.abs(goal.k - look.k) < 1e-6 ? t : (1 / look.k - 1 / k) / (1 / look.k - 1 / goal.k);
      look = { x: look.x + (goal.x - look.x) * s, z: look.z + (goal.z - look.z) * s, k };
      if (Math.abs(goal.k / look.k - 1) < 0.004 && hypot(goal.x - look.x, goal.z - look.z) * look.k < 0.6)
        [look, goal] = [goal, null];
      return true;
    },
    // Metres to points of the canvas, the way view() of map.js wants it.
    place: (canvas, l) => ({
      l, scale: look.k,
      x: canvas.width / 2 - (look.x - l.x0) * look.k,
      y: canvas.height / 2 - (look.z - l.z0) * look.k,
    }),
    // Everything under the marks. `heart` draws the chart of the six regions into its rectangle.
    under(c, canvas, heart) {
      const { width: w, height: h } = canvas,
        { x, z, k } = look,
        X = (a) => (a - x) * k + w / 2,
        Y = (b) => (b - z) * k + h / 2,
        lay = (s) => c.drawImage(s.page, X(s.box.x), Y(s.box.z), s.box.wide * k, s.box.tall * k),
        covers = ({ box: b }) => X(b.x) <= 0 && Y(b.z) <= 0 && X(b.x + b.wide) >= w && Y(b.z + b.tall) >= h;
      c.imageSmoothingQuality = 'high';
      const world = sheetOf('world');
      if (world.page) lay(world);
      else {
        c.fillStyle = c.createPattern(vellum(), 'repeat');
        c.fillRect(0, 0, w, h);
      }
      const near = smooth(0.15, 0.22, k);
      if (near > 0)
        for (const [id, s] of sheets) {
          if (id === 'world' || !s.page || s.stamp === '') continue;
          c.globalAlpha = near;
          if (covers(s)) lay(s);
          else soften(c, s, near, X, Y, k);
        }
      c.globalAlpha = 1;
      picture(c, X, Y, k, windowOf(canvas).k, heart);
    },
    // `marks` are places with a sign on them, { x, z, r, up }, which no word may cover.
    names(c, canvas, marks) {
      const seen = windowOf(canvas),
        { k } = seen,
        signs = marks.filter((e) => !within(e.x, e.z));
      names.draw(c, {
        marks: signs.map(({ x, z, r, up = 0 }) => [Math.round(x), Math.round(z), r, up]),
        x: look.x, z: look.z, k: look.k, w: canvas.width, h: canvas.height, css: k, ken: it.ken,
        window: seen, sea: sheets.get('world')?.sheet, seen: (a, b) => beheld(p, a, b), spots: spotsOf(canvas, seen),
      });
    },
    // Whether something is still being drawn.
    get busy() {
      return [...sheets.values()].some((s) => s.wanted && lacks(s));
    },
    // Goes on with what is wanted for as many milliseconds as there are. Says whether anything has changed.
    work(ms) {
      const until = performance.now() + ms;
      let any = false;
      while (performance.now() < until) {
        const s = [...sheets.values()].find((e) => e.wanted && (e.run || lacks(e)));
        if (!s) break;
        any = true;
        s.run ??= finish(s);
        if (s.run.next().done) s.run = null;
      }
      return any;
    },
    // Before anybody asks for the map: the continent, and the land he is in, in the gaps between the frames.
    async prepare(wanted = () => true) {
      if (!it.open) return;
      if (made !== g.world.made) join(g.world);
      const land = it.landAt(p.x, p.z);
      for (const id of ['world', ...(land === null ? [] : [land])]) {
        const s = sheetOf(id);
        s.wanted = true;
        if (s.run || !lacks(s)) continue;
        s.run = finish(s);
        await atLeisure((function* () {
          while (s.run && !s.run.next().done) yield;
          s.run = null;
        })(), wanted);
      }
    },
  };
  // The camps, farms and mills he has seen in the lands before him, once one looks at them from near.
  function spotsOf(canvas, { left, wide, tall }) {
    if (look.k < 0.2) return [];
    const x = look.x + (left + wide / 2 - canvas.width / 2) / look.k,
      lands = new Set();
    for (const a of [-0.5, 0, 0.5])
      for (const b of [-0.5, 0, 0.5]) lands.add(it.landAt(x + (a * wide) / look.k, look.z + (b * tall) / look.k));
    lands.delete(null);
    return [...lands].filter((id) => it.ken.known.has(id)).flatMap((id) => sightsIn(p, g.world, id));
  }
  function want(id) {
    sheetOf('world').wanted = true;
    if (id !== null && id !== 'world') sheetOf(id).wanted = true;
  }
  // The six regions: a painted picture in a golden frame, that shines a little on the old paper.
  function picture(c, X, Y, k, css, heart) {
    const l = X(HEART.left),
      t = Y(HEART.top),
      w = heartWide * k,
      h = (HEART.bottom - HEART.top) * k,
      far = smooth(1.6, 0.3, k);
    if (far > 0) {
      const [cx, cy, r] = [l + w / 2, t + h / 2, w * 0.9 + 20 * css],
        glow = c.createRadialGradient(cx, cy, w * 0.3, cx, cy, r);
      glow.addColorStop(0, rgba(sepia.glow, 0.85 * far));
      glow.addColorStop(1, rgba(sepia.glow, 0));
      c.fillStyle = glow;
      c.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    heart([l, t, w, h]);
    const frame = smooth(3, 2.2, k) * min(css * 1.5, 1.2 + w * 0.02);
    if (frame <= 0.05) return;
    for (const [grow, wide, colour] of [[2, 5, INK], [2, 3, rgba(sepia.brass)], [2, 1, rgba(sepia.star[0])],
      [6, 1.1, INK]]) {
      c.strokeStyle = colour;
      c.lineWidth = wide * frame;
      c.strokeRect(l - grow * frame, t - grow * frame, w + grow * 2 * frame, h + grow * 2 * frame);
    }
    for (const [x, y, a, b] of [[l, t, -1, -1], [l + w, t, 1, -1], [l, t + h, -1, 1], [l + w, t + h, 1, 1]]) {
      c.save();
      c.translate(x + a * 4 * frame, y + b * 4 * frame);
      c.rotate(PI / 4);
      c.fillStyle = rgba(sepia.brass);
      c.strokeStyle = INK;
      c.lineWidth = frame;
      c.beginPath();
      c.rect(-3.4 * frame, -3.4 * frame, 6.8 * frame, 6.8 * frame);
      c.fill();
      c.stroke();
      c.restore();
    }
  }
  return it;
}
