// The small map and the large one: where everything is, over the painted chart of atlas.js, the parchment of
// charts.js and the ground of closeup.js.
import { zones, sites, dungeons, clamp, dist } from './realm.js';
import { atlas, veil, plan, compass, closings } from './atlas.js';
import { found, beheld } from './discovery.js';
import { charts } from './charts.js';
import { closeup } from './closeup.js';
import { farther } from './roadbook.js';
import { stories } from './haunts.js';
import { options } from './settings.js';
import { inks } from './tables/inks.js';
import { sepia } from './tables/sepia.js';
import { mapmarks as ink } from './tables/mapmarks.js';
import { rgba } from './glyphs.js';

const regions = zones.slice(0, 6),
  RAISED = 20, // how far the question mark of a finished quest stands above the one who waits for it
  // How large the number of a quest is, on a small screen and for the quest that leads the way.
  pinOf = (small, led) => (small ? 19 : 15) * (led ? 1.2 : 1);

export function* cartography(g) {
  const world = yield* atlas(g),
    plans = new Map(),
    wide = charts(g),
    near = closeup(g);
  let hidden, drawnFor, feathered;
  function layer() {
    const d = g.dungeon;
    if (!d) return world;
    if (!plans.has(d.id)) plans.set(d.id, plan(d));
    return plans.get(d.id);
  }
  // Where the world sits on a canvas: metres to pixels, and the pixel of the layer's corner.
  function view(canvas, full) {
    const l = layer(),
      { width: w, height: h } = canvas,
      { p } = g;
    if (!full) {
      const scale = w / (l === world ? options.span : Math.min(options.span, 92) * 0.67);
      return { l, scale, x: w / 2 - (p.x - l.x0) * scale, y: h / 2 - (p.z - l.z0) * scale };
    }
    if (full !== 'plain' && l === world && wide.open) return wide.place(canvas, l);
    const across = l.canvas.width / l.k,
      tall = l.canvas.height / l.k,
      scale = Math.min(w / across, h / tall);
    return { l, scale, x: (w - across * scale) / 2, y: (h - tall * scale) / 2 };
  }
  // The plain version has no labels or marks, for charts that add their own.
  function draw(canvas, full = false, plain = false) {
    const { p } = g,
      { width: w, height: h } = canvas,
      ctx = canvas.getContext('2d');
    const { l, scale, x: ox, y: oy } = view(canvas, full && plain ? 'plain' : full);
    const at = (e) => [ox + (e.x - l.x0) * scale, oy + (e.z - l.z0) * scale];
    // On a phone the chart is small, so the main names grow and the minor ones step aside.
    const small = full && canvas.clientWidth < 540;
    const size = full ? (w / 1080) * (small ? 1.4 : 1) : w / 260;
    // Past the edge of the drawn world lies unbroken forest.
    ctx.fillStyle = l === world ? ink.forest : ink.rock;
    ctx.fillRect(0, 0, w, h);
    const spread = [ox, oy, (l.canvas.width / l.k) * scale, (l.canvas.height / l.k) * scale];
    // The large map shows only what the hero has seen. The small one is what lies before his eyes anyway.
    const fog = full && l === world && !plain,
      far = fog && wide.open, // the wide land lies around the six regions
      parchment = far && scale < 1.2, // and one looks at a map of it, not at the painted chart
      known = (e) => !fog || beheld(p, e.x, e.z);
    const chart = (box) => {
      ctx.drawImage(l.canvas, ...box);
      if (!fog) return;
      if (drawnFor !== p.chart) {
        hidden = veil(p.chart);
        drawnFor = p.chart;
      }
      ctx.drawImage(hidden, ...box);
    };
    if (far) wide.under(ctx, canvas, chart);
    else {
      const rim = !full && l === world && near.under(ctx, canvas, p, scale);
      if (rim) ctx.drawImage((feathered ??= soften(l.canvas)), ...spread);
      else chart(spread);
      if (l === world && !g.world?.open) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale / l.k, scale / l.k);
        closings(ctx);
        ctx.restore();
      }
    }
    const shade = ctx.createRadialGradient(
      w / 2,
      h / 2,
      w * (full ? 0.36 : 0.3),
      w / 2,
      h / 2,
      w * (full ? 0.62 : 0.5),
    );
    shade.addColorStop(0, ink.clear);
    shade.addColorStop(1, full ? (parchment ? ink.scorch : ink.shade) : ink.rim);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    if (plain) return;
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const on = ([x, y]) => x > -40 && y > -40 && x < w + 40 && y < h + 40;
    function dot([x, y], r, color) {
      ctx.fillStyle = color;
      ctx.strokeStyle = ink.ring;
      ctx.lineWidth = 1.8 * size;
      ctx.beginPath();
      ctx.arc(x, y, r * size, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
    function text(str, [x, y], color, height, family = 'Georgia') {
      if (far && !on([x, y])) return;
      ctx.font = 'bold ' + Math.round(height * size) + 'px ' + family;
      ctx.fillStyle = color;
      ctx.strokeStyle = ink.halo;
      ctx.lineWidth = height * 0.2 * size;
      if (full && !far) {
        const half = ctx.measureText(str).width / 2 + 10 * size;
        x = clamp(x, half, w - half);
      }
      ctx.strokeText(str, x, y);
      ctx.fillText(str, x, y);
    }
    const lift = ([x, y], d) => [x, y - d * size];
    // The words of the painted chart shrink with it, and make room before they could not be read.
    const near1 = far ? clamp(scale / (w / 540), 0, 1) : 1,
      words = near1 > 0.55;
    // The way he goes, or is led, lies under all words and marks.
    const goal = p.corpse || g.routeTarget || g.lead,
      road = goal && g.roadTo(goal, g.routeTarget ? 'run' : 'lead'),
      line = !goal ? [] : road
        ? [at(p), at(road), ...road.points.slice(road.i + 1).map(([x, z]) => at({ x, z }))]
        : [at(p), at(goal)];
    if (goal) trace(ctx, line, size, parchment);
    if (parchment) {
      const signs = p.corpse ? [] : g.journal.filter((q) => g.tracked(q)).map((q) => {
        const { x, z } = g.whereto(q);
        return {
          x, z, r: pinOf(small, q === g.followed) * size, up: g.progress(q) >= q.need ? RAISED * size : 0,
        };
      });
      // Words make room for the hero as well, by steps, or they would jump about while he runs.
      const [x, z] = [p.x, p.z].map((v) => Math.round(v / 90) * 90);
      wide.names(ctx, canvas, [...signs, { x: g.homeInn.x, z: g.homeInn.z, r: 14 * size },
        { x, z, r: 17 * size }]);
    }
    if (full && l === world) {
      // The country each unfinished quest speaks of glows softly.
      for (const q of g.active) {
        if (!g.tracked(q)) continue;
        const goal = g.whereto(q),
          [x, y] = at(goal),
          r = Math.max((q === g.followed ? 26 : 19) * scale, 15 * size),
          ready = g.progress(q) >= q.need;
        if (!on([x, y])) continue;
        const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
        glow.addColorStop(0, ready ? ink.ready : ink.sought);
        glow.addColorStop(0.85, ready ? ink.readyRim : ink.soughtRim);
        glow.addColorStop(1, ink.gone);
        ctx.fillStyle = glow;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      if (!far) {
        ctx.save();
        ctx.scale(w / world.canvas.width, w / world.canvas.width);
        compass(ctx);
        ctx.restore();
      }
      if (words)
        for (const z of regions) {
          const gap = z.level - p.level;
          text(z.name, at({ x: z.x, z: z.z - 66 }), ink.region, (small ? 25 : 34) * near1, 'Cinzel, Georgia');
          text(
            'Level ' + z.level + '–' + z.high,
            at({ x: z.x, z: z.z - (small ? 49 : 53) }),
            gap > 4 ? ink.deadly : gap > 1 ? ink.hard : ink.even,
            19 * near1,
          );
          if (known(z)) text(z.town, at({ x: z.x, z: z.z + 29 }), ink.white, 21 * near1);
        }
      if (words)
        for (const s of sites) {
          const spot = at(s);
          if (!known(s)) continue;
          if (s.kind === 'portal') {
            const d = dungeons.find((x) => x.zone === s.zone);
            dot(spot, 11, ink.gate);
            text('◈', spot, ink.portal, 20);
            if (!small) text(d.name, lift(spot, -25), ink.hall, 17 * near1);
          } else if (!small && (s.zone < 5 || s.kind !== 'lair'))
            text(
              s.kind === 'camp' ? 'Camp' : s.kind === 'den' ? 'Den' : 'Lair',
              lift(spot, s.kind === 'camp' ? -30 : 0),
              s.kind === 'lair' ? ink.lair : ink.camp,
              15 * near1,
            );
        }
      if (words)
        stories.forEach((s, n) => {
          if (!found(p.chart, n)) return;
          const spot = at({ x: zones[s.zone].x + s.x, z: zones[s.zone].z + s.z });
          dot(spot, 5, ink.tale);
          if (!small) text(s.name, lift(spot, -17), ink.tale, 14 * near1);
        });
      // Wherever he has found the post of the gryphons, one can come back by air.
      if (parchment && scale > 0.17)
        for (const id of p.known ?? []) {
          const post = id.startsWith('g:') && g.world.village(id)?.post;
          if (post && on(at(post))) text('✦', lift(at(post), -13), ink.flight, 17);
        }
    }
    // Keep the glyph above its actual location as the player closes in.
    // Its leader and anchor still indicate the correct spot on both maps.
    const pins = [],
      reach = full ? 1e5 : w / scale / 2 + 3,
      tracked = (kind) => full || options.track.includes(kind);
    // From far away the villages speak for themselves.
    for (const e of far && scale < 0.8 ? [] : full ? g.entities : g.around) {
      if (Math.abs(e.x - p.x) > reach || Math.abs(e.z - p.z) > reach || !g.live(e)) continue;
      const spot = at(e);
      if (!on(spot)) continue;
      if (full && l !== world && !['portal', 'enemy'].includes(e.kind)) continue;
      if (e.companion || !known(e)) continue;
      if (e.kind === 'npc') {
        const mark = g.questMark(e);
        if (mark) pins.push([spot, mark, ink.quest]);
        else if (e.role === 'Flight trainer') pins.push([spot, '✦', ink.flight]);
        else if (!full && tracked('people')) dot(spot, 4, ink.folk);
      } else if (e.kind === 'enemy') {
        if (e.rank === 'boss' || e.rank === 'world') {
          if (full) {
            dot(spot, 13, ink.blood);
            text('☠', spot, ink.skull, 19);
            if (!small) text(e.name, lift(spot, -25), ink.chief, 16);
          } else dot(spot, 7, ink.threat);
        } else if (!full && (tracked('enemy') || g.wants(e)))
          dot(
            spot,
            e.rank === 'normal' || e.rank === 'guard' ? 3.6 : 5.5,
            g.wants(e) ? ink.wanted : e.rank === 'rare' ? ink.rare : ink.foe,
          );
      } else if (e.kind === 'beacon') dot(spot, 5, ink.beacon);
      else if (e.kind === 'portal') {
        if (!full || l !== world) pins.push([spot, '◈', ink.portal]);
      } else if (e.kind === 'wild') {
        if (!full || e.pet < 2) dot(spot, 5, ink.spirit);
      } else if (
        !full &&
        (e.kind === 'shrine' || (['herb', 'ore', 'player', 'chest'].includes(e.kind) && tracked(e.kind)))
      )
        dot(
          spot,
          e.kind === 'herb' || e.kind === 'ore' ? 3.4 : 4,
          e.kind === 'player' ? ink.white : ink[e.kind],
        );
    }
    if (goal) {
      const seen = full || dist(p, goal) < reach * 0.8,
        // Where the way leaves the small map, or the direction of the goal.
        end = seen ? at(goal) : rimOf(line, at(p), reach * 0.8 * scale);
      if (p.corpse || g.routeTarget) text(p.corpse && seen ? '☠' : '◆', end, ink.goal, seen ? 24 : 20);
      else if (g.homeward) hearth(ctx, end, size * (full ? 1.25 : 1), true);
      else if (!full) {
        // On the large map the number of the quest stands there already.
        const q = g.followed;
        dot(end, 10, inks.way);
        ctx.font = 'bold ' + Math.round(16 * size) + 'px Georgia';
        ctx.fillStyle = inks.line;
        ctx.fillText(g.progress(q) >= q.need ? '?' : String(g.journal.indexOf(q) + 1), ...end);
      }
    }
    if (l === world && !g.homeward) {
      // Home is a small house: at its place, or at the rim of the small map on the side where it lies.
      const { homeInn: home } = g,
        away = dist(p, home);
      if (full ? wide.open : wide.open && away > reach * 0.8 && away > 160)
        hearth(ctx, full ? at(home) : rimOf([at(p), at(home)], at(p), w * 0.44), size * (full ? 1.1 : 0.9),
          false);
    }
    for (const [spot, mark, tint] of pins) {
      const rise = !full && spot[1] < h * 0.2 ? -18 : 20;
      ctx.beginPath();
      ctx.moveTo(...spot);
      ctx.lineTo(...lift(spot, rise * 0.55));
      ctx.lineWidth = 2 * size;
      ctx.strokeStyle = ink.ring;
      ctx.stroke();
      dot(spot, 3, tint);
      text(mark, lift(spot, rise), tint, 26);
    }
    if (full) numbers(ctx, at, { small, size, layered: l !== world, on, line, rim: parchment && wide.frame(canvas) });
    for (const m of [...g.party, ...(p.pet >= 0 && !p.corpse ? [g.pet] : [])])
      dot(at(m), 4.4, m === g.pet ? ink.hard : ink.friend);
    ctx.save();
    ctx.translate(...at(p));
    // The arrow is the way the body faces, not the way the eye looks.
    ctx.rotate(Math.PI - g.playerYaw);
    ctx.scale(size, size);
    const pointer = new Path2D('M0 -16L11 12L0 7L-11 12Z');
    ctx.strokeStyle = ink.ring;
    ctx.lineWidth = 4;
    ctx.stroke(pointer);
    ctx.fillStyle = ink.goal;
    ctx.fill(pointer);
    ctx.fillStyle = ink.arrow;
    ctx.fill(new Path2D('M0 -14L10 11L0 6Z'));
    ctx.restore();
  }
  // A line on the map: light with a dark rim on the painted chart, red ink on parchment.
  function trace(ctx, line, size, parchment) {
    const path = new Path2D();
    let last = line[0];
    path.moveTo(...last);
    line.forEach((q, i) => {
      if (i < line.length - 1 && Math.hypot(q[0] - last[0], q[1] - last[1]) < 3) return;
      path.lineTo(...q);
      last = q;
    });
    ctx.lineCap = 'round';
    ctx.strokeStyle = parchment ? rgba(sepia.halo, 0.9) : ink.under;
    ctx.lineWidth = 5 * size;
    ctx.stroke(path);
    ctx.strokeStyle = parchment ? rgba(sepia.route) : ink.line;
    ctx.lineWidth = 2.6 * size;
    ctx.setLineDash([7 * size, 6 * size]);
    ctx.stroke(path);
    ctx.setLineDash([]);
    ctx.lineCap = 'butt';
  }
  // Where a line leaves a circle around its start.
  function rimOf(line, [cx, cy], r) {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        [bx, by] = line[i];
      if (Math.hypot(bx - cx, by - cy) < r) continue;
      let low = 0,
        high = 1;
      for (let n = 0; n < 12; n++) {
        const t = (low + high) / 2;
        if (Math.hypot(ax + (bx - ax) * t - cx, ay + (by - ay) * t - cy) < r) low = t;
        else high = t;
      }
      return [ax + (bx - ax) * low, ay + (by - ay) * low];
    }
    return line.at(-1);
  }
  // The sign of the inn whose lantern burns for him. It shines when the way leads there.
  function hearth(ctx, [x, y], size, led) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, 7);
    ctx.fillStyle = led ? inks.way : inks.velvet;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = inks.line;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = led ? inks.glint : inks.brass;
    ctx.stroke();
    ctx.fillStyle = led ? inks.line : inks.way;
    ctx.fill(new Path2D('M0 -6.6L7 -0.6H4.8V5.4H1.5V1.4H-1.5V5.4H-4.8V-0.6H-7Z'));
    ctx.restore();
  }
  // The painted chart with soft edges, for the small map: there it runs into the ground of the wide land.
  function soften(chart) {
    const canvas = document.createElement('canvas'),
      { width: w, height: h } = Object.assign(canvas, { width: chart.width, height: chart.height }),
      c = canvas.getContext('2d'),
      edge = 12 * world.k;
    c.drawImage(chart, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    for (const [x, y, dx, dy] of [[0, 0, 1, 0], [w, 0, -1, 0], [0, 0, 0, 1], [0, h, 0, -1]]) {
      const fade = c.createLinearGradient(x, y, x + dx * edge, y + dy * edge);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, '#0000');
      c.fillStyle = fade;
      c.fillRect(0, 0, w, h);
    }
    return canvas;
  }
  // Where the way to a place outside the picture leaves it, or the straight line if the way does not touch it.
  function edgeOf(line, [x, y], [left, top, right, foot], gap) {
    const [l, t, r, b] = [left + gap, top + gap, right - gap, foot - gap],
      within = ([a, c]) => a > l && a < r && c > t && c < b,
      from = line.findLastIndex(within),
      a = from < 0 ? [(l + r) / 2, (t + b) / 2] : line[from],
      to = from < 0 ? [x, y] : line[from + 1] ?? [x, y],
      share = (v, w, low, high) => (w > v ? (high - v) / (w - v) : w < v ? (low - v) / (w - v) : 1),
      part = clamp(Math.min(share(a[0], to[0], l, r), share(a[1], to[1], t, b)), 0, 1);
    return [a[0] + (to[0] - a[0]) * part, a[1] + (to[1] - a[1]) * part, Math.atan2(to[1] - a[1], to[0] - a[0])];
  }
  // The numbers of the quests, where each of them leads. Those that would cover each other move apart. The one he
  // follows stands at the edge while its place lies beyond, and points there.
  let marks = [];
  function numbers(ctx, at, { small, size, layered, on, line, rim }) {
    marks = [];
    for (const [n, q] of g.journal.entries()) {
      const led = q === g.followed;
      if (!g.tracked(q) || g.p.corpse) continue;
      const goal = g.whereto(q);
      // Inside a dungeon the way out belongs to the one he follows.
      if (layered && goal.kind === 'portal' && !led) continue;
      const done = g.progress(q) >= q.need,
        spot = at(goal),
        [left, top, right, foot] = rim || [],
        beyond = rim && led && !(spot[0] > left && spot[0] < right && spot[1] > top && spot[1] < foot);
      if (beyond) {
        const r = pinOf(small, led) * size,
          [x, y, turn] = edgeOf(line, spot, rim, r * 2.2);
        marks.push({ q, led, x, y, r, turn, goal, sign: done ? '?' : String(n + 1) });
        continue;
      }
      const [x, y] = spot;
      if (!on(spot)) continue;
      marks.push({
        q, led, x, y: done ? y - RAISED * size : y, r: pinOf(small, led) * size,
        sign: done ? '?' : String(n + 1),
      });
    }
    for (let round = 0; round < 12; round++)
      for (const a of marks)
        for (const b of marks) {
          const long = Math.hypot(b.x - a.x, b.y - a.y) || 0.01,
            lack = a.r + b.r + 3 - long;
          if (a === b || lack <= 0) continue;
          const [ux, uy] = long < 0.1 ? [1, 0] : [(b.x - a.x) / long, (b.y - a.y) / long];
          for (const [m, way] of [[a, -0.5], [b, 0.5]]) {
            m.x += ux * lack * way;
            m.y += uy * lack * way;
          }
        }
    for (const m of [...marks].sort((a, b) => a.led - b.led)) {
      if (m.goal) {
        // The point of the sign that leads the way, on the side where the place lies.
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.turn);
        ctx.scale(m.r, m.r);
        ctx.beginPath();
        ctx.moveTo(1.95, 0);
        ctx.lineTo(0.9, -0.72);
        ctx.lineTo(0.9, 0.72);
        ctx.closePath();
        ctx.restore();
        ctx.lineWidth = 3.4 * size;
        ctx.strokeStyle = inks.line;
        ctx.stroke();
        ctx.fillStyle = inks.way;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, 7);
      ctx.fillStyle = m.led ? inks.way : inks.velvet;
      ctx.fill();
      ctx.lineWidth = 5 * size;
      ctx.strokeStyle = inks.line;
      ctx.stroke();
      ctx.lineWidth = 2.4 * size;
      ctx.strokeStyle = m.led ? inks.glint : inks.brass;
      ctx.stroke();
      ctx.font = 'bold ' + Math.round(m.r * 1.35) + 'px Georgia';
      ctx.fillStyle = m.led ? inks.line : inks.way;
      ctx.fillText(m.sign, m.x, m.y + m.r * 0.06);
    }
  }
  // The quest whose number is under a point of the page.
  draw.quest = (canvas, clientX, clientY) => {
    const box = canvas.getBoundingClientRect(),
      k = canvas.width / box.width,
      far = (m) => Math.hypot((clientX - box.left) * k - m.x, (clientY - box.top) * k - m.y),
      [best] = [...marks].sort((a, b) => far(a) - far(b));
    return best && far(best) < Math.max(best.r, 17 * k) ? best.q : null;
  };
  // The place a number at the edge points to, or null for one that stands where its quest leads.
  draw.beyond = (q) => marks.find((m) => m.q === q)?.goal ?? null;
  // The world position under a point on the page, for clicks on the large map.
  draw.place = (canvas, clientX, clientY) => {
    const r = canvas.getBoundingClientRect(),
      { l, scale, x, y } = view(canvas, true);
    return {
      x: l.x0 + (((clientX - r.left) / r.width) * canvas.width - x) / scale,
      z: l.z0 + (((clientY - r.top) / r.height) * canvas.height - y) / scale,
    };
  };
  // The other way round: where a place is on the large map, or on the plain one, in shares of its size.
  draw.spot = (canvas, e, plain = false) => {
    const { l, scale, x, y } = view(canvas, plain ? 'plain' : true);
    return { x: (x + (e.x - l.x0) * scale) / canvas.width, y: (y + (e.z - l.z0) * scale) / canvas.height };
  };
  // The part of the map that can be pushed and drawn closer (charts.js), for the window that holds it.
  draw.wide = wide;
  draw.farther = farther;
  return draw;
}
