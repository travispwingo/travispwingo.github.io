// How the peaceful move. A herd has one mind: it grazes, wanders on together, lifts its heads and runs as
// one, and each of its members keeps a place of its own within it. Hares run in hooks, finches burst out of
// the hedge and come down again further on, geese take to the water. Whoever draws an animal reads
// `e.herd`: alert, look, graze, flies, swims, sleeps, and `rise`, metres above the ground.
import { beasts } from '../tables/beasts.js';
import { species } from '../tables/foes.js';

const { sin, cos, atan2, hypot, abs, min, max, sign, PI } = Math;
const clamp = (n, a, b) => max(a, min(b, n)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t);
const around = (a) => atan2(sin(a), cos(a));
// A number from 0 to 1 that belongs to somebody and to something he does.
const roll = (e, n) => {
  const s = sin((e.phase ?? 0) * 127.1 + (e.nth ?? 0) * 311.7 + n * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
// What the rules call prey has its manners in foes.js, everybody else in beasts.js.
const big = { way: 'run', shy: 15, run: 9.6, walk: 0.8, rest: 9 };
export const manners = (e) => beasts[e.beast] ?? { ...big, long: species[e.species]?.long ?? 1.5 };

const minds = new WeakMap(); // a journey -> its herds by name
function mind(game, e) {
  if (!minds.has(game)) minds.set(game, new Map());
  const herds = minds.get(game),
    { id = e.id, x = e.home.x, z = e.home.z, r = 8 } = e.band ?? {};
  let S = herds.get(id);
  if (!S || S.seen < game.time - 40 || S.seen > game.time + 1) {
    if (herds.size > 200) herds.clear();
    S = { home: { x, z }, r, x, z, mood: 'graze', until: game.time + 5 + 20 * roll(e, 1), seen: game.time,
      near: 1e9,
      next: 1e9, at: -1, count: 0, alarms: 0 };
    herds.set(id, S);
  }
  return S;
}

// Room to stand: dry, or wet for those who swim, not steep and between the trunks.
function free(game, x, z, room, wet = 0.12) {
  const { world } = game;
  if (!world.inside(x, z) || world.depth(x, z) > wet || world.slope(x, z) > 0.85) return false;
  for (const s of game.solids.near(x, z)) if (hypot(s.x - x, s.z - z) < (s.r ?? 0.8) + room) return false;
  return true;
}
// One step ahead, or to whichever side is free. Whoever is shut in turns round on the spot.
function step(game, e, yaw, speed, dt, m, turn = 7) {
  const reach = min(1.1 + m.long * 0.5, 0.5 + speed * 0.5),
    wet = m.way === 'wade' ? 3 : e.beast === 'goose' ? 9 : 0.12;
  for (const bend of [0, 0.6, -0.6, 1.2, -1.2, 2.1, -2.1]) {
    const to = yaw + bend;
    if (!free(game, e.x + sin(to) * reach, e.z + cos(to) * reach, 0.1 + 0.3 * m.long, wet)) continue;
    e.yaw += clamp(around(to - e.yaw), -turn * dt, turn * dt);
    // Nobody walks sideways: the sharper the turn, the shorter the step.
    const on = speed * dt * max(0.25, cos(around(to - e.yaw)));
    e.x += sin(e.yaw) * on;
    e.z += cos(e.yaw) * on;
    e.moving = true;
    return true;
  }
  e.yaw += 2.5 * dt;
  return false;
}
// A place some way off in a wanted direction where a herd can come down, or null.
function haven(game, S, yaw, far, m) {
  for (const bend of [0, 0.5, -0.5, 1, -1, 1.7, -1.7])
    for (const share of [1, 0.7]) {
      const x = S.x + sin(yaw + bend) * far * share,
        z = S.z + cos(yaw + bend) * far * share;
      if (free(game, x, z, 1 + m.long, 0.12)) return { x, z };
    }
  return null;
}
// The middle of the water next to a herd of geese.
function pond(game, S) {
  if (S.pond !== undefined) return S.pond;
  S.pond = null;
  let best = 0.4;
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4,
      r = 4 + i * 0.75,
      x = S.home.x + sin(a) * r,
      z = S.home.z + cos(a) * r,
      deep = min(1.6, game.world.depth(x, z));
    if (deep > best) [best, S.pond] = [deep, { x, z }];
  }
  return S.pond;
}

// ——— The mind of a herd, once a moment ———
function think(game, S, m, dt) {
  const t = game.time,
    { p } = game;
  S.at = S.seen = t;
  S.near = S.next;
  S.next = 1e9;
  const away = atan2(S.x - p.x, S.z - p.z),
    threat = p.corpse || game.flight ? 1e9 : S.near;
  if (S.mood === 'flee') {
    // On and on until there is air between them, then they gather and calm down.
    if (t > S.until && threat > m.shy * 1.7) Object.assign(S, { mood: 'watch', until: t + 3 });
    else if (hypot(S.goal.x - S.x, S.goal.z - S.z) < 3) {
      const on = haven(game, S, away, m.way === 'hook' ? 16 : 26, m);
      if (on) S.goal = on;
    }
    const d = hypot(S.goal.x - S.x, S.goal.z - S.z) || 1,
      go = min(d, m.run * 0.92 * dt);
    S.x += ((S.goal.x - S.x) / d) * go;
    S.z += ((S.goal.z - S.z) / d) * go;
    return;
  }
  // A flock that is just leaving is not told again to leave.
  if (threat < m.shy && m.way !== 'keep' && !(t < S.burst + 2.5)) return alarm(game, S, m);
  if (threat < m.shy * 2.3) {
    if (S.mood !== 'watch') Object.assign(S, { mood: 'watch', since: t });
    S.until = t + 2.5;
    return;
  }
  // Birds come back to their hedge when all is quiet again.
  if (m.way === 'wing' && threat > m.shy + 26 && !S.swim && hypot(S.x - S.home.x, S.z - S.home.z) > 12)
    return Object.assign(S, { ...S.home, mood: 'graze', burst: t, side: 1, until: t + 30 });
  if (t < S.until) return;
  if (S.mood === 'walk' || S.mood === 'watch') {
    Object.assign(S, { mood: 'graze', until: t + 22 + 26 * roll({ phase: t }, 3) });
    return;
  }
  // Time to move on: around the place they come from, never far from it.
  const a = roll({ phase: t }, 5) * PI * 2,
    r = S.r * (0.3 + 0.6 * roll({ phase: t }, 6)),
    to = { x: S.home.x + sin(a) * r, z: S.home.z + cos(a) * r },
    water = m === beasts.goose && !S.swim && pond(game, S);
  S.swim = !!water;
  S.until = t + 24;
  if (water) Object.assign(S, { mood: 'walk', x: water.x, z: water.z });
  else if (free(game, to.x, to.z, 1)) Object.assign(S, { mood: 'walk', ...to });
}
// Everybody off at once. `how` is told to whoever makes the sounds.
export function alarm(game, S, m) {
  const t = game.time,
    { p } = game;
  let away = atan2(S.x - p.x, S.z - p.z);
  // Small birds go on ahead of whoever walks there, from hedge to hedge along his way, and not behind his back.
  if (m.way === 'wing' && m.long < 0.4 && game.yaw !== undefined)
    away += 0.6 * around(PI - game.yaw - away);
  S.alarms++;
  const water = m === beasts.goose && pond(game, S),
    far = m.way === 'wing' ? 30 + 12 * roll({ phase: t },
      1) : m.way === 'hook' ? 18 : m.way === 'wade' ? 6 : 34;
  S.goal = (water && hypot(water.x - p.x, water.z - p.z) > 12 ? water : null) ?? haven(game, S, away, far, m)
    ?? { x: S.x + sin(away) * 12, z: S.z + cos(away) * 12 };
  if (m.way !== 'wing') return Object.assign(S, { mood: 'flee', until: t + (m.way === 'wade' ? 1 : 2.6),
    since: t });
  Object.assign(S, { mood: 'watch', until: t + 6, since: t, burst: t, swim: S.goal === water,
    x: S.goal.x, z: S.goal.z, side: roll({ phase: t }, 2) < 0.5 ? -1 : 1 });
  game.sound?.('flutter', false, { at: { x: p.x, z: p.z } });
}

// What a crow sits on: the chest or the vein that he has found.
const tops = { chest: 0.78, ore: 1.05 };
function seat(game, S) {
  if (S.seat === undefined || (!S.seat && game.time > S.asked + 4)) {
    const found = game.around.find((o) => tops[o.kind] && hypot(o.x - S.home.x, o.z - S.home.z) < 7 &&
      (!game.live || game.live(o)));
    S.asked = game.time;
    S.seat = found ? { x: found.x, z: found.z, h: tops[found.kind] } : null;
  }
  return S.seat && hypot(S.x - S.home.x, S.z - S.home.z) < 1 ? S.seat : null;
}

// ——— One of them ———
// Where he belongs in the herd right now. The place changes a little every now and then.
function place(e, S, m, t) {
  const n = Math.floor((t + 40 * roll(e, 2)) / (13 + 9 * roll(e, 3))),
    a = (e.nth ?? 0) * 2.4 + 0.9 * roll(e, 10 + n),
    r = (e.nth ? m.rest * (0.35 + 0.75 * Math.sqrt((e.nth % 9) / 9)) : 0.8) * (0.8 + 0.4 * roll(e, 40 + n));
  return { x: S.x + sin(a) * r, z: S.z + cos(a) * r };
}
function fly(game, e, h, dt, m) {
  const { wing } = h,
    u = clamp((game.time - wing.t) / wing.long, 0, 1);
  if (u <= 0) return;
  // Up steeply, over in a bow, and down with the wings spread.
  const s = mix(ease(u), u, 0.55),
    bow = sin(PI * s) * wing.side * (3 + 4 * roll(e, 4)),
    dx = wing.to.x - wing.from.x,
    dz = wing.to.z - wing.from.z,
    d = hypot(dx, dz) || 1,
    x = mix(wing.from.x, wing.to.x, s) + (dz / d) * bow,
    z = mix(wing.from.z, wing.to.z, s) - (dx / d) * bow;
  if (hypot(x - e.x, z - e.z) > 0.001) e.yaw += clamp(around(atan2(x - e.x, z - e.z) - e.yaw), -9 * dt,
    9 * dt);
  Object.assign(e, { x, z, moving: true });
  h.flies = u < 0.985;
  h.rise = wing.high * sin(PI * min(1, u ** 0.72)) ** 0.8;
  if (u >= 1) Object.assign(h, { wing: null, flies: false, rise: 0 });
}
// A squirrel runs for its tree and up the far side of the trunk.
function climb(game, e, h, dt, m) {
  const { p } = game,
    { tree } = e,
    side = atan2(tree.x - p.x, tree.z - p.z),
    foot = { x: tree.x + sin(side) * tree.r, z: tree.z + cos(side) * tree.r },
    to = atan2(foot.x - e.x, foot.z - e.z);
  h.alert = false;
  e.moving = true;
  if (h.climbs || hypot(foot.x - e.x, foot.z - e.z) < 0.45) {
    h.climbs = true;
    const by = 1 - Math.exp(-dt * 8);
    Object.assign(e, { x: mix(e.x, foot.x, by), z: mix(e.z, foot.z, by), yaw: side + PI });
    h.rise = min(5.5, h.rise + 3.4 * dt);
    return;
  }
  e.yaw += clamp(around(to - e.yaw), -12 * dt, 12 * dt);
  e.x += sin(e.yaw) * m.run * dt;
  e.z += cos(e.yaw) * m.run * dt;
}
export function tend(game, e, dt) {
  const t = game.time,
    { p } = game,
    m = manners(e),
    S = mind(game, e),
    h = (e.herd ??= { alert: false, look: 0, graze: undefined, flies: false, swims: false, sleeps: 0,
      rise: 0 });
  // Whoever comes first in a moment thinks for all.
  if (S.at !== t) think(game, S, m, min(0.1, t - S.at > 1 ? dt : t - S.at));
  const far = hypot(p.x - e.x, p.z - e.z),
    away = atan2(e.x - p.x, e.z - p.z),
    eager = 0.4 + (e.nth ?? 0) * 0.12 + 0.5 * roll(e, 7);
  S.next = min(S.next, far);
  e.moving = false;
  h.speed = 0;
  const deep = e.beast === 'goose' ? game.world.depth(e.x, e.z) : 0;
  h.swims = deep > 0.34 && !h.wing;
  h.deep = h.swims ? deep : 0;
  if (h.wing) return fly(game, e, h, dt, m);
  const top = e.beast === 'crow' && !e.nth && S.mood !== 'flee' ? seat(game, S) : null;
  if (top && h.rise !== top.h && !(S.burst && S.burst !== h.burst)) Object.assign(e, { x: top.x, z: top.z });
  if (!h.climbs) h.rise = top && hypot(top.x - e.x, top.z - e.z) < 0.1 ? top.h : 0;
  // The whole flock is off within the third part of a second.
  if (S.burst && S.burst !== h.burst && t > S.burst + 0.32 * roll(e, 8) * (m.long > 0.6 ? 2 : 1)) {
    const first = h.burst === undefined && t - S.burst > 7;
    h.burst = S.burst;
    if (!first) {
      const to = (e.beast === 'crow' && !e.nth && seat(game, S)) || place(e, S, m, t),
        dry = h.swims || S.swim || free(game, to.x, to.z, 0.3),
        end = dry ? to : { x: S.x, z: S.z },
        d = hypot(end.x - e.x, end.z - e.z);
      h.wing = { t, from: { x: e.x, z: e.z }, to: end, side: S.side,
        long: max(1.4, d / (m.run * (0.92 + 0.16 * roll(e, 9)))),
        high: (m.long > 0.6 ? 3.4 : 4.2) + 1.6 * roll(e, 5) };
      h.alert = false;
      return fly(game, e, h, dt, m);
    }
  }
  if (S.mood === 'flee') {
    if (e.tree) return climb(game, e, h, dt, m);
    if (t < S.since + (m.way === 'hook' ? 0.1 : 0.22) * eager) return;
    h.alert = false;
    h.graze = 0;
    const own = place(e, S, m, 0),
      home = atan2(own.x - S.x + S.goal.x - e.x, own.z - S.z + S.goal.z - e.z);
    let yaw = home;
    if (m.way === 'hook') {
      // Three bounds one way, three the other, each hook sharper than any dog can turn.
      const beat = Math.floor((t - S.since) / (0.42 + 0.12 * roll(e, 11)));
      yaw = away + (beat % 2 ? 1 : -1) * (0.75 + 0.35 * roll(e, 12 + beat));
    } else if (far < m.shy * 1.2) yaw = away + 0.35 * around(home - away);
    const left = hypot(S.goal.x + own.x - S.x - e.x, S.goal.z + own.z - S.z - e.z);
    h.speed = m.run * (0.9 + 0.2 * roll(e, 13)) * clamp((t - S.since) * 3, 0.35, 1) * clamp(left / 5, 0.3, 1);
    step(game, e, yaw, h.speed, dt, m, m.way === 'hook' ? 13 : 5);
    return;
  }
  // The first of the herd looks up at once, the others when they see him look.
  const wary = S.mood === 'watch' && t > S.since + (e.nth ? eager : 0) &&
    !(m.way === 'keep' && far > m.shy * 2.3 + (e.nth ? 0 : 5));
  h.alert = wary;
  if (wary) {
    const to = around(away + PI - e.yaw);
    h.look = clamp(to, -1.3, 1.3) / 1.1;
    h.graze = 0;
    if (abs(to) > 1.5) e.yaw += sign(to) * dt * 1.6;
  } else h.graze = undefined;
  // Sheep make room, no more.
  if (m.way === 'keep' && far < m.shy) {
    h.speed = m.walk * 2.2;
    step(game, e, away + 0.6 * sin(e.nth * 2), h.speed, dt, m, 4);
    return;
  }
  const night = game.dark && (m === beasts.sheep || m === beasts.goose || m.way === 'run' ||
    !beasts[e.beast]),
    rest = night && S.mood === 'graze' && !wary && roll(e, 14) < 0.86 && !(e.nth === 0);
  h.sleeps = clamp((h.sleeps ?? 0) + (rest && !e.moving ? dt * 0.6 : -dt * 1.6), 0, 1);
  if (wary || h.rise || h.sleeps > 0.02) return;
  // A stroll from one place in the herd to the next.
  const own = place(e, S, m, t),
    dx = own.x - e.x,
    dz = own.z - e.z,
    d = hypot(dx, dz);
  h.walks = d > (h.walks ? 0.35 : 1 + m.long);
  if (!h.walks || t < (h.pause ?? 0)) return;
  h.speed = m.walk * (S.mood === 'walk' && d > 4 ? 1.9 : 1) * (d > 16 ? 2 : 1) * clamp(d / 0.8, 0.45, 1);
  if (!step(game, e, atan2(dx, dz), h.speed, dt, m, 2.6)) h.pause = t + 3 + 4 * roll(e, t);
}
// Somebody of the herd was hit, or a shot went over their heads.
export const startle = (game, e) => alarm(game, mind(game, e), manners(e));
export const herding = { tend, startle, manners };
