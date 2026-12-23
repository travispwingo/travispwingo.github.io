// The small map and the large one: where everything is, over the painted chart of atlas.js.
import { zones, sites, dungeons, clamp, dist } from './realm.js';
import { dungeonAt } from './dungeons.js';
import { atlas, plan, veil, compass } from './atlas.js';
import { seen, found } from './discovery.js';
import { stories } from './haunts.js';
import { options } from './settings.js';
import { inks } from './tables/inks.js';

export function* cartography(g) {
  const world = yield* atlas(g),
    plans = new Map();
  let hidden, drawnFor;
  function layer() {
    const d = dungeonAt(g.p.x);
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
    const wide = l.canvas.width / l.k,
      tall = l.canvas.height / l.k,
      scale = Math.min(w / wide, h / tall);
    return { l, scale, x: (w - wide * scale) / 2, y: (h - tall * scale) / 2 };
  }
  // The plain version has no labels or marks, for charts that add their own.
  function draw(canvas, full = false, plain = false) {
    const { p } = g,
      { width: w, height: h } = canvas,
      ctx = canvas.getContext('2d');
    const { l, scale, x: ox, y: oy } = view(canvas, full);
    const at = (e) => [ox + (e.x - l.x0) * scale, oy + (e.z - l.z0) * scale];
    // On a phone the chart is small, so the main names grow and the minor ones step aside.
    const small = full && canvas.clientWidth < 520;
    const size = full ? (w / 1080) * (small ? 1.4 : 1) : w / 260;
    // Past the edge of the drawn world lies unbroken forest.
    ctx.fillStyle = l === world ? '#24351f' : '#0b0a20';
    ctx.fillRect(0, 0, w, h);
    const spread = [ox, oy, (l.canvas.width / l.k) * scale, (l.canvas.height / l.k) * scale];
    ctx.drawImage(l.canvas, ...spread);
    // The large map shows only what the hero has seen. The small one is what lies before his eyes anyway.
    const fog = full && l === world && !plain;
    const known = (e) => !fog || seen(p.chart, e.x, e.z);
    if (fog) {
      if (drawnFor !== p.chart) {
        hidden = veil(p.chart);
        drawnFor = p.chart;
      }
      ctx.drawImage(hidden, ...spread);
    }
    const shade = ctx.createRadialGradient(
      w / 2,
      h / 2,
      w * (full ? 0.36 : 0.3),
      w / 2,
      h / 2,
      w * (full ? 0.62 : 0.5),
    );
    shade.addColorStop(0, '#0c062200');
    shade.addColorStop(1, full ? '#0c0622b0' : '#0c062278');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    if (plain) return;
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    function dot([x, y], r, color) {
      ctx.fillStyle = color;
      ctx.strokeStyle = '#140a18';
      ctx.lineWidth = 1.8 * size;
      ctx.beginPath();
      ctx.arc(x, y, r * size, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
    function text(str, [x, y], color, height, family = 'Georgia') {
      ctx.font = 'bold ' + Math.round(height * size) + 'px ' + family;
      ctx.fillStyle = color;
      ctx.strokeStyle = '#120a1ee0';
      ctx.lineWidth = height * 0.2 * size;
      if (full) {
        const half = ctx.measureText(str).width / 2 + 10 * size;
        x = clamp(x, half, w - half);
      }
      ctx.strokeText(str, x, y);
      ctx.fillText(str, x, y);
    }
    const lift = ([x, y], d) => [x, y - d * size];
    if (full && l === world) {
      // The country each unfinished quest speaks of glows softly.
      for (const q of g.active) {
        if (!g.tracked(q)) continue;
        const goal = g.whereto(q),
          [x, y] = at(goal),
          r = (q === g.followed ? 26 : 19) * scale,
          glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
        const ready = g.progress(q) >= q.need;
        glow.addColorStop(0, ready ? '#7dff7a66' : '#5fb4ff70');
        glow.addColorStop(0.85, ready ? '#7dff7a40' : '#5fb4ff48');
        glow.addColorStop(1, '#5fb4ff00');
        ctx.fillStyle = glow;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.save();
      ctx.scale(w / world.canvas.width, w / world.canvas.width);
      compass(ctx);
      ctx.restore();
      for (const z of zones) {
        const gap = z.level - p.level;
        text(z.name, at({ x: z.x, z: z.z - 66 }), '#ffe7a4', small ? 25 : 34, 'Cinzel, Georgia');
        text(
          'Level ' + z.level + '–' + z.high,
          at({ x: z.x, z: z.z - (small ? 49 : 53) }),
          gap > 4 ? '#ff7a5c' : gap > 1 ? '#ffb45a' : '#c8f090',
          19,
        );
        if (known(z)) text(z.town, at({ x: z.x, z: z.z + 29 }), '#ffffff', 21);
      }
      for (const s of sites) {
        const spot = at(s);
        if (!known(s)) continue;
        if (s.kind === 'portal') {
          const d = dungeons.find((x) => x.zone === s.zone);
          dot(spot, 11, '#3a1c70');
          text('◈', spot, '#d8a8ff', 20);
          if (!small) text(d.name, lift(spot, -25), '#e4c4ff', 17);
        } else if (!small && (s.zone < 5 || s.kind !== 'lair'))
          text(
            s.kind === 'camp' ? 'Camp' : s.kind === 'den' ? 'Den' : 'Lair',
            lift(spot, s.kind === 'camp' ? -30 : 0),
            s.kind === 'lair' ? '#ff9a86' : '#ffd9b0',
            15,
          );
      }
    }
    if (full && l === world)
      stories.forEach((s, n) => {
        if (!found(p.chart, n)) return;
        const spot = at({ x: zones[s.zone].x + s.x, z: zones[s.zone].z + s.z });
        dot(spot, 5, '#ffe9b0');
        if (!small) text(s.name, lift(spot, -17), '#ffe9b0', 14);
      });
    // Keep the glyph above its actual location as the player closes in.
    // Its leader and anchor still indicate the correct spot on both maps.
    const pins = [],
      inside = dungeonAt(p.x),
      reach = full ? 1e4 : w / view(canvas).scale / 2 + 3,
      tracked = (kind) => full || options.track.includes(kind);
    for (const e of g.entities) {
      if (Math.abs(e.x - p.x) > reach || Math.abs(e.z - p.z) > reach || !g.live(e)) continue;
      if (dungeonAt(e.x) !== inside) continue;
      const spot = at(e);
      if (full && l !== world && !['portal', 'enemy'].includes(e.kind)) continue;
      if (e.companion || !known(e)) continue;
      if (e.kind === 'npc') {
        const mark = g.questMark(e);
        if (mark) pins.push([spot, mark, '#ffe03a']);
        else if (e.role === 'Flight trainer') pins.push([spot, '✦', '#67e6ff']);
        else if (!full && tracked('people')) dot(spot, 4, '#82ff67');
      } else if (e.kind === 'enemy') {
        if (e.rank === 'boss' || e.rank === 'world') {
          if (full) {
            dot(spot, 13, '#7a1420');
            text('☠', spot, '#ffe3b0', 19);
            if (!small) text(e.name, lift(spot, -25), '#ffb09a', 16);
          } else dot(spot, 7, '#ff5a2a');
        } else if (!full && (tracked('enemy') || g.wants(e)))
          dot(
            spot,
            e.rank === 'normal' || e.rank === 'guard' ? 3.6 : 5.5,
            g.wants(e) ? '#ffd23a' : e.rank === 'rare' ? '#cfe4ff' : '#f24c35',
          );
      } else if (e.kind === 'beacon') dot(spot, 5, '#fff068');
      else if (e.kind === 'portal') {
        if (!full || l !== world) pins.push([spot, '◈', '#d8a8ff']);
      } else if (e.kind === 'wild') {
        if (!full || e.pet < 2) dot(spot, 5, '#91f6ff');
      } else if (
        !full &&
        (e.kind === 'shrine' || (['herb', 'ore', 'player', 'chest'].includes(e.kind) && tracked(e.kind)))
      )
        dot(
          spot,
          e.kind === 'herb' || e.kind === 'ore' ? 3.4 : 4,
          { herb: '#ffe25c', ore: '#ffa95c', chest: '#ffcc45', shrine: '#8df0ff', player: '#ffffff' }[e.kind],
        );
    }
    const goal = p.corpse || g.routeTarget || g.lead;
    if (goal) {
      const a = at(p),
        b = at(goal);
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.strokeStyle = '#1a0c24b0';
      ctx.lineWidth = 5 * size;
      ctx.stroke();
      ctx.strokeStyle = '#ffeba7';
      ctx.lineWidth = 2.6 * size;
      ctx.setLineDash([7 * size, 6 * size]);
      ctx.stroke();
      ctx.setLineDash([]);
      const d = dist(p, goal),
        edge = reach * 0.8;
      const seen = full || d < edge;
      const end = seen ? b : at({ x: p.x + ((goal.x - p.x) * edge) / d, z: p.z + ((goal.z - p.z) * edge) / d });
      if (p.corpse || g.routeTarget) text(p.corpse && seen ? '☠' : '◆', end, '#fff6d0', seen ? 24 : 20);
      else if (!full) {
        // On the large map the number of the quest stands there already.
        const q = g.followed;
        dot(end, 10, inks.way);
        ctx.font = 'bold ' + Math.round(16 * size) + 'px Georgia';
        ctx.fillStyle = inks.line;
        ctx.fillText(g.progress(q) >= q.need ? '?' : String(g.journal.indexOf(q) + 1), ...end);
      }
    }
    for (const [spot, mark, tint] of pins) {
      const rise = !full && spot[1] < h * 0.2 ? -18 : 20;
      ctx.beginPath();
      ctx.moveTo(...spot);
      ctx.lineTo(...lift(spot, rise * 0.55));
      ctx.lineWidth = 2 * size;
      ctx.strokeStyle = '#1c0f14';
      ctx.stroke();
      dot(spot, 3, tint);
      text(mark, lift(spot, rise), tint, 26);
    }
    if (full) numbers(ctx, at, { small, size, layered: l !== world });
    for (const m of [...g.party, ...(p.pet >= 0 && !p.corpse ? [g.pet] : [])])
      dot(at(m), 4.4, m === g.pet ? '#ffb45a' : '#58b0ff');
    ctx.save();
    ctx.translate(...at(p));
    // The arrow is the way the body faces, not the way the eye looks.
    ctx.rotate(Math.PI - g.playerYaw);
    ctx.scale(size, size);
    const pointer = new Path2D('M0 -16L11 12L0 7L-11 12Z');
    ctx.strokeStyle = '#1a0c14';
    ctx.lineWidth = 4;
    ctx.stroke(pointer);
    ctx.fillStyle = '#fff6cf';
    ctx.fill(pointer);
    ctx.fillStyle = '#e8962e';
    ctx.fill(new Path2D('M0 -14L10 11L0 6Z'));
    ctx.restore();
  }
  // The numbers of the quests, where each of them leads. Those that would cover each other move apart.
  let marks = [];
  function numbers(ctx, at, { small, size, layered }) {
    const r = (small ? 19 : 15) * size;
    marks = [];
    for (const [n, q] of g.journal.entries()) {
      const led = q === g.followed;
      if (!g.tracked(q) || g.p.corpse) continue;
      const goal = g.whereto(q);
      // Inside a dungeon the way out belongs to the one he follows.
      if (layered && goal.kind === 'portal' && !led) continue;
      const done = g.progress(q) >= q.need,
        [x, y] = at(goal);
      marks.push({ q, led, x, y: done ? y - 20 * size : y, r: led ? r * 1.2 : r, sign: done ? '?' : String(n + 1) });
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
  // The world position under a point on the page, for clicks on the large map.
  draw.place = (canvas, clientX, clientY) => {
    const r = canvas.getBoundingClientRect(),
      { l, scale, x, y } = view(canvas, true);
    return {
      x: l.x0 + (((clientX - r.left) / r.width) * canvas.width - x) / scale,
      z: l.z0 + (((clientY - r.top) / r.height) * canvas.height - y) / scale,
    };
  };
  // The other way round: where a place is on the large map, as shares of its width and height.
  draw.spot = (canvas, e) => {
    const { l, scale, x, y } = view(canvas, true);
    return { x: (x + (e.x - l.x0) * scale) / canvas.width, y: (y + (e.z - l.z0) * scale) / canvas.height };
  };
  return draw;
}
