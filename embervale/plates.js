import { Vector3 } from './lib/three.module.min.js';
import { impactProgress } from './effects.js';
import { species } from './bestiary.js';
import { options } from './settings.js';
import { dist } from './realm.js';
import { $ } from './ui.js';
import { margins } from './margins.js';

// Words that float in the world: names and health over heads, and the numbers of a fight.
const spot = new Vector3();
// Where numbers may spring off to, in pixels from the middle, and how much higher than usual they may begin.
// Each takes the first way that stays clear of everything else in the air.
const lanes = [0, 52, -52, 96, -96, 28, -28, 140, -140];
const lifts = [0, 26, 52, -22, 78];
const drops = [0, -26, -52, -78]; // the same for those that rise from below a name
const spread = 0.7; // how much of that way they are thrown at once
const flight = 104; // how far up a number gets, with its own height
const life = { plain: 1.15, crit: 1.5, words: 1.5 };
// Five levels above the hero and more: a red skull before the number, in the colour of the word around it. A dark
// edge keeps it clear of snow and sky.
export const skull =
  '<svg class="skull" viewBox="0 0 20 20" width="1.35em" height="1.35em" style="vertical-align:-.3em;margin-right:.15em" ' +
  'aria-label="Far too strong for you"><path fill="currentColor" stroke="black" stroke-width="1.6" paint-order="stroke" ' +
  'fill-rule="evenodd" d="M10 1.6c4.9 0 8 3.1 8 7.4 0 2.4-1 4.2-2.6 5.3v2.3c0 1-.7 1.8-1.7 1.8H6.3c-1 0-1.7-.8-1.7-1.8v-2.3' +
  'C3 13.2 2 11.4 2 9c0-4.3 3.1-7.4 8-7.4ZM6.6 7.4c-1.4 0-2.3 1-2.2 2.3.1 1.3 1.1 2.1 2.4 1.9 1.3-.2 2.2-1.1 2.1-2.4' +
  '-.1-1.2-1.1-1.8-2.3-1.8Zm6.8 0c-1.2 0-2.2.6-2.3 1.8-.1 1.3.8 2.2 2.1 2.4 1.3.2 2.3-.6 2.4-1.9.1-1.3-.8-2.3-2.2-2.3Z' +
  'M10 11.4l-1.2 2.3h2.4ZM7.6 15.6v2h1v-2Zm1.9 0v2h1v-2Zm1.9 0v2h1v-2Z"/></svg>';

export function plates(game, camera) {
  const p = game.p,
    tags = $('#tags'),
    labels = new Map(),
    numbers = new Set(),
    seen = new WeakSet();
  let used = new Set(),
    placed = [],
    now = 0,
    dt = 0,
    roof = 0,
    looked = -1;

  // Names and numbers of a fight stay below the portraits, and below a line of news if that is up there too.
  function measure() {
    if (Math.abs(now - looked) < 0.4) return;
    looked = now;
    const [unit, target, boss, news] = ['#unit', '#target', '#boss', '#notice'].map((id) =>
      $(id).getBoundingClientRect(),
    );
    roof = 8 + Math.max(unit.bottom, target.bottom, boss.bottom);
    if (news.top < innerHeight / 3) roof = Math.max(roof, news.top + 38);
  }
  // Where a point in the world falls on the screen, or null when it is out of the picture. With the ground
  // under somebody tall given as `low`, he counts as long as any part of him is in the picture.
  function onScreen(x, y, z, low) {
    spot.set(x, y, z).project(camera);
    if (low !== undefined && (spot.y > 1 || Math.abs(spot.z) > 1)) {
      spot.set(x, low, z).project(camera);
      if (spot.y < 1) spot.y = 1;
    }
    if (spot.z > 1 || spot.z < -1 || Math.abs(spot.x) > 1.05 || Math.abs(spot.y) > 1.12) return null;
    return [Math.round((1 + spot.x) * innerWidth * 0.5), Math.round((1 - spot.y) * innerHeight * 0.5)];
  }
  const element = () => {
    const el = document.createElement('div');
    tags.append(el);
    return el;
  };
  function label(id, x, y, z, words, style, low) {
    const at = onScreen(x, y, z, low);
    if (!at) return;
    used.add(id);
    let l = labels.get(id);
    if (!l) labels.set(id, (l = { el: element(), words: '', style: '', shift: 0 }));
    if (l.words !== words || l.style !== style) {
      if (l.words !== words) l.el.innerHTML = l.words = words;
      if (l.style !== style) l.el.className = l.style = style;
      l.el.hidden = false; // or it would measure nothing
      [l.wide, l.high] = [l.el.offsetWidth, l.el.offsetHeight];
    }
    // Nothing is cut off by the edge of the page.
    const most = innerWidth - l.wide / 2 - 4;
    [l.left, l.bottom] = [Math.round(Math.max(l.wide / 2 + 4, Math.min(at[0], most))), at[1]];
    if (low !== undefined) l.bottom = Math.max(l.bottom, roof + l.high);
    l.id = id;
    placed.push(l);
    return l.el;
  }
  // Names never run into each other: whoever stands further back is lifted above, and a passer-by keeps quiet
  // behind somebody with something to say.
  function arrange() {
    const passing = (l) => l.id.kind === 'player' && !l.id.companion,
      rank = (l) => (l.id === game.focus ? 0 : passing(l) ? 4 : { npc: 1, enemy: 2 }[l.id.kind] ?? 3);
    // Friends keep their order, or their names would change places at every step.
    placed.sort((a, b) => rank(a) - rank(b) || (a.id.companion && b.id.companion ? 0 : b.bottom - a.bottom));
    // They rise above a line of news and above the sign that leads the way. Under a frame or a list they are not shown.
    const { fixed, passing: told, sign } = margins(),
      card = (r) => ({ left: (r.left + r.right) / 2, wide: r.width, top: r.top, high: r.height }),
      done = told.map(card),
      under = (l) =>
        fixed.some((r) => Math.min(l.left + l.wide / 2, r.right) - Math.max(l.left - l.wide / 2, r.left) > 1
          && Math.min(l.top + l.high, r.bottom) - Math.max(l.top, r.top) > 1);
    if (sign) done.push(sign);
    for (const l of placed) {
      const clash = (up, others = done) =>
        others.find(
          (o) =>
            Math.abs(o.left - l.left) < (o.wide + l.wide) / 2 + 4 &&
            l.bottom - up > o.top &&
            l.bottom - up - l.high < o.top + o.high,
        );
      let up = 0;
      // Friends have a portrait as well: rather than build a tower of names, the last of them is left out.
      let blocked = clash(0);
      for (let tries = passing(l) ? 0 : l.id.companion ? 2 : 5; blocked && tries--; blocked = clash(up))
        up = l.bottom - blocked.top + 1;
      l.shift = l.fresh ? l.shift + (up - l.shift) * (1 - Math.exp(-dt * 12)) : up;
      l.el.hidden = !!blocked && l.id.kind === 'player';
      l.fresh = !l.el.hidden;
      if (!l.fresh) continue;
      l.top = l.bottom - l.shift - l.high;
      let hidden = under(l);
      // Whom he fights keeps his name: without room above the news it stands below them.
      if (hidden && l.id === game.focus) {
        const others = [...done, ...fixed.map(card)];
        let down = 0,
          above;
        for (let tries = 5; tries-- && (above = clash(-down, others)); )
          down = above.top + above.high - l.bottom + l.high + 1;
        if (!above && down < innerHeight / 3) [l.shift, l.top, hidden] = [-down, l.bottom + down - l.high, false];
      }
      l.el.style.visibility = hidden ? 'hidden' : '';
      if (l.el.style.visibility) continue;
      done.push(l);
      l.el.style.transform =
        'translate(' + l.left + 'px,' + Math.round(l.bottom - l.shift) + 'px) translate(-50%,-100%)';
    }
  }

  // What stands over the head of somebody `d` metres away, `top` metres above the ground at `y`.
  function name(e, mesh, y, d) {
    let words = e.name,
      style = e.kind,
      top = mesh.userData.height ?? 2.5;
    if (e.kind === 'npc') {
      const mark = game.questMark(e) || (e.role === 'Flight trainer' ? '✦' : '');
      if (!options.names && !mark) return;
      words = (mark ? '<strong>' + mark + '</strong>' : '') + e.name + '<small>' + e.role + '</small>';
      if (e.speaking > now && d < 14 && !mark) words = '<b>' + e.speech + '</b>' + words;
      if (d > 17 && !mark) return;
    } else if (e.kind === 'player') {
      if (!options.names) return;
      if (e.companion) style += ' companion';
      else if (d > 15 || d < 1.8 || game.around.some((n) => n.kind === 'npc' && dist(e, n) < 2.8)) return;
      words = (e.speaking > now ? '<b>' + e.speech + '</b>' : '') + words;
    } else if (e.kind === 'enemy') {
      if (!options.plates && e !== game.focus) return;
      if (d > (e.engaged ? 32 : 14) && e !== game.focus) return;
      top = (mesh.userData.height ?? 2.2) * (species[e.species].scale || 1);
      // Colour by difficulty, as every adventurer learns to read at a glance.
      const gap = e.level - p.level;
      const hue = gap > 4 ? 'deadly' : gap > 2 ? 'hard' : gap > -3 ? 'even' : gap > -7 ? 'easy' : 'trivial';
      // The name itself tells whether it would begin a fight.
      style += species[e.species].meek && !e.engaged ? ' neutral' : ' hostile';
      if (e.rank !== 'normal') style += ' ' + e.rank;
      words = '<span><span class="' + hue + '">' + (gap > 4 ? skull : '') + e.level + '</span> ' + words + (e.leads ? ' ❖' : '') + '</span>';
      if (e.engaged || e.hp < e.max) words += '<span class="plate"><i></i></span>';
      if (e.casting) words += '<span class="cast"><i></i><em>' + e.casting.name + '</em></span>';
    } else if (e.kind === 'wild') {
      words = e.name + ' ✦';
      top = e.name === 'Spirit stag' ? 3.44 : 2.3;
    } else {
      if (d > (e.kind === 'portal' ? 32 : 12) && e.kind !== 'beacon') return;
      top = { herb: 1.15, chest: 1.15, ore: 1.6, portal: 5.6 }[e.kind] || 3.4;
    }
    if (e === game.focus) style += ' focused';
    const el = label(e, e.x, y + top, e.z, words, style, e.kind === 'enemy' ? y : undefined);
    if (!el || e.kind !== 'enemy') return;
    // Move the bars without rebuilding their markup.
    el.querySelector('.plate i')?.style.setProperty('width', (100 * e.hp) / e.max + '%');
    const c = e.casting;
    if (c) el.querySelector('.cast i')?.style.setProperty('width', (100 * (now - c.start)) / (c.end - c.start) + '%');
  }

  // ——— Numbers ———
  // Only what the hero and the pet do, and what is done to the hero. Companions keep their own count.
  function mine(f) {
    if (f.kind === 'hit') return f.by !== 'ally';
    if (f.kind === 'wound') return f.me;
    return f.kind !== 'heal' || f.by === 'me' || dist(f, p) < 0.6;
  }
  // Where a number is after this part of its life, seen from its anchor, and how large. It is thrown up and
  // outwards, slower and slower. A critical blow bursts open and stays put.
  function way(n, age) {
    const out = 1 - (1 - age) ** 2.4,
      size = n.crit
        ? 1.15 + 1.1 * Math.exp(-age * 16) - 0.5 * Math.exp(-age * 60)
        : 1 + 0.35 * Math.sin(Math.min(1, age * 7) * Math.PI),
      up = n.over + (n.fall ? 26 - 70 * out : n.crit ? 30 + 26 * out : 14 + 74 * out - 20 * age * age);
    // Whatever flies over a head comes to rest below the portraits.
    const most = n.aloft ? n.at[1] - roof - (n.high * (1 + size)) / 2 : up;
    return [n.side + n.lane * (spread + 0.5 * out), Math.min(up, most), size];
  }
  // Where the way of a number begins. What flies over a head stays with the name there, and like the name it
  // never ends up behind the portraits, however the picture turns.
  function anchor(n) {
    const { x, z } = n.whose ?? n.f,
      ground = game.height(x, z),
      at = onScreen(x, ground + n.height, z, n.foe ? ground : undefined);
    if (at && n.aloft) at[1] = Math.max(Math.max(at[1], roof + n.tag) + n.drop, roof + flight);
    return at;
  }
  // How much of a new number would be lost on its way: to other numbers, to names, past the edge of the screen.
  function covered(n) {
    let sum = 0;
    for (let t = 0; t < n.last * 0.85; t += 0.12) {
      const [x, y, size] = way(n, t / n.last),
        [left, foot, wide, high] = [n.at[0] + x, n.at[1] - y, n.wide * size, n.high * size * 0.78];
      const meet = (l, b, w, h) =>
        Math.max(0, (wide + w) / 2 - Math.abs(left - l)) *
        Math.max(0, Math.min(foot, b) - Math.max(foot - high, b - h));
      for (const o of numbers) {
        const age = (now + t - o.born) / o.last;
        if (age > 0.85) continue;
        const [ox, oy, as] = way(o, age);
        sum += meet(o.at[0] + ox, o.at[1] - oy, o.wide * as, o.high * as * 0.78);
      }
      sum += (Math.max(0, wide / 2 - left) + Math.max(0, left + wide / 2 - innerWidth)) * high;
      // Over a name is still better than on top of another number.
      for (const l of placed) if (!l.el.hidden) sum += 0.03 * meet(l.left, l.top + l.high, l.wide, l.high);
    }
    return sum;
  }
  function strike(f, height) {
    seen.add(f);
    if (!options.numbers || !mine(f)) return;
    // What happens to the hero himself keeps to his sides, apart from what he does to the enemy in front of
    // him: wounds drop down on the left, healing rises on the right. What he learns rises at his feet.
    const word = !/\d/.test(f.text),
      xp = f.kind === 'xp',
      self = !word && !xp && (f.me || (f.kind === 'heal' && dist(f, p) < 0.6)),
      fall = self && f.kind !== 'heal',
      // Whoever moves on takes the numbers along.
      whose = f.me || xp ? p : (f.id !== undefined && game.byId(f.id)) || null;
    // The same word twice over one head says nothing new.
    const said = (n) => n.whose === whose && n.f.text === f.text && now - n.born < 1;
    if (word && [...numbers].some(said)) return;
    const el = element();
    el.className = 'damage ' + (f.kind || '') + (f.crit ? ' crit' : '') + (f.tick ? ' tick' : '');
    el.textContent = f.text;
    el.style.color = '#' + f.color.toString(16).padStart(6, '0');
    const n = {
      f,
      el,
      whose,
      foe: whose?.kind === 'enemy',
      aloft: !self && !xp,
      wide: el.offsetWidth,
      high: el.offsetHeight,
      height: xp ? 0 : self ? 1.5 : height + 0.1,
      tag: 0,
      drop: 0,
      side: self ? (fall ? -76 : 76) : 0,
      fall,
      born: now,
      last: word ? life.words : f.crit ? life.crit : life.plain,
      crit: f.crit,
    };
    // Over a head they begin above the name. Where there is no room for that they rise below it.
    const name = n.aloft && labels.get(whose),
      room = !n.aloft || !name || name.top - flight > roof;
    if (name) [n.tag, n.drop] = [name.high, room ? 10 - name.high - name.shift : flight];
    n.at = anchor(n);
    let least = Infinity,
      best;
    const base = xp ? -44 : word ? 22 : 0,
      sides = xp ? [0] : self ? [0, fall ? -50 : 50, fall ? -96 : 96] : lanes,
      ways = (room ? lifts : drops).flatMap((lift) => sides.map((lane) => [lane, base + lift]));
    if (n.at)
      for (const [lane, over] of ways) {
        const cost = covered(Object.assign(n, { lane, over }));
        if (cost < least) [least, best] = [cost, { lane, over }];
        if (!cost) break;
      }
    // A word that finds no room is left out: the numbers matter more.
    if (!best || (word && least > 0.25 * n.wide * n.high)) return el.remove();
    numbers.add(Object.assign(n, best));
  }
  function count(models) {
    for (const f of game.effects) {
      if (seen.has(f) || !f.text) continue;
      const age = impactProgress(f, now, p.job);
      if (age < 0) continue;
      const e = f.id === undefined ? null : game.byId(f.id),
        tall = models.get(e)?.userData.height;
      strike(f, tall ? tall * (species[e.species]?.scale || 1) : 2.2);
    }
    for (const n of numbers) {
      const age = (now - n.born) / n.last,
        at = age < 1 && anchor(n);
      if (!at) {
        if (age < 1) n.el.style.opacity = 0;
        else {
          n.el.remove();
          numbers.delete(n);
        }
        continue;
      }
      n.at = at;
      const [x, up, size] = way(n, age);
      n.el.style.opacity = Math.min(1, (1 - age) * 3.4);
      n.el.style.transform =
        'translate(' + (at[0] + x).toFixed(1) + 'px,' + (at[1] - up).toFixed(1) + 'px) ' +
        'translate(-50%,-100%) scale(' + size.toFixed(3) + ')';
    }
  }

  return {
    begin(t) {
      dt = Math.min(0.1, Math.max(0, t - now));
      now = t;
      used = new Set();
      placed = [];
      measure();
    },
    label,
    name,
    finish(models) {
      for (const [id, { el }] of labels)
        if (!used.has(id)) {
          el.remove();
          labels.delete(id);
        }
      arrange();
      count(models);
    },
    // The name under this point of the page.
    under(x, y) {
      for (const [e, { el }] of labels) {
        if (typeof e !== 'object' || !e.kind || el.hidden) continue;
        const r = el.getBoundingClientRect();
        if (x > r.left - 6 && x < r.right + 6 && y > r.top - 5 && y < r.bottom + 6) return e;
      }
      return null;
    },
    dispose() {
      tags.replaceChildren();
    },
  };
}
