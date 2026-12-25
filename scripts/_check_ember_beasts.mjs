// Run with Node. Every creature of the bestiary: its body, its poses, how it falls and what the rules know of it.
import assert from 'node:assert/strict';
import { animal } from '../embervale/creatures.js';
import { animate } from '../embervale/models.js';
import { species, residents } from '../embervale/bestiary.js';
import { faunaOf } from '../embervale/fauna.js';
import { zones } from '../embervale/realm.js';
import { Vector3 } from '../embervale/lib/three.module.min.js';

const report = process.argv.includes('--list');
const beasts = Object.entries(species).filter(([, s]) => s.model !== 'person');
// The dragon and the two kings in plate fight alone, and may be richer than those who come in packs.
const most = { Dragon: 32000, 'Barrow king': 26500, 'Unthawed king': 26500 };

// Play a pose for a second first, because moods, falls and wings are eased.
function play(mesh, t, { moving = false, since = 9, casting = false, fall, temper } = {}) {
  const u = mesh.userData;
  for (let k = 60; k >= 0; k--) {
    const back = k / 60;
    if (fall !== undefined) u.fall = Math.max(0, Math.min(1, fall - back));
    // Whoever sets a mood sets all four.
    if (temper) u.temper = { daze: 0, fear: 0, sleep: 0, sting: 0, ...temper };
    animate(mesh, t - back, moving, false, since - back < 0 ? 9 : since - back, casting);
  }
  mesh.updateMatrixWorld(true);
}
// Every corner of the body as it is drawn in this pose, in metres.
function corners(mesh, use) {
  const v = new Vector3();
  mesh.traverse((o) => {
    if (!o.isMesh || o.material.isShaderMaterial) return;
    const seen = new Set(o.geometry.index.array);
    for (const i of seen) use(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld));
  });
}
function box(mesh, name) {
  const low = new Vector3(Infinity, Infinity, Infinity),
    high = low.clone().negate();
  corners(mesh, (v) => {
    assert(Number.isFinite(v.x + v.y + v.z), name + ' falls apart');
    low.min(v);
    high.max(v);
  });
  return { low, high };
}
const weigh = (mesh) => {
  let triangles = 0,
    draws = 0;
  mesh.traverse((o) => {
    if (!o.isMesh) return;
    draws++;
    triangles += o.geometry.index.count / 3;
  });
  return { triangles, draws };
};

const states = {
  walking: { moving: true },
  striking: { since: 0.3 },
  casting: { casting: true, since: 0.2 },
  dazed: { temper: { daze: 1 } },
  afraid: { temper: { fear: 1 }, moving: true },
  asleep: { temper: { sleep: 1 } },
};
const moods = {
  daze: { temper: { daze: 1 } },
  fear: { temper: { fear: 1 } },
  sleep: { temper: { sleep: 1 } },
  sting: { temper: { sting: 1 } },
  'a blow': { flinch: 0.16 },
};
// Where the body is after a second in this mood, or, if it is `over`, two seconds after that mood has gone.
function pattern(name, s, { temper, flinch, over }) {
  const mesh = animal(s.model, s.tint),
    list = [];
  const quiet = { daze: 0, fear: 0, sleep: 0, sting: 0 };
  // Two bodies wink at different times, and that must not count as a mood.
  mesh.userData.wink = 1;
  for (let k = 180; k >= 0; k--) {
    mesh.userData.temper = { ...quiet, ...(over && k < 120 ? {} : temper) };
    if (flinch) mesh.userData.flinch = flinch < k / 60 ? 9 : flinch - k / 60;
    animate(mesh, 5 - k / 60, false, false, 9, false);
  }
  mesh.updateMatrixWorld(true);
  corners(mesh, (v) => list.push(v.x, v.y, v.z));
  assert(list.every(Number.isFinite), name + ' falls apart in a mood');
  return list;
}
const apart = (a, b) => a.reduce((most, n, i) => Math.max(most, Math.abs(n - b[i])), 0);
const faults = [];
const demand = (ok, words) => ok || faults.push(words);
for (const [key, s] of beasts) {
  const name = key + ' (' + s.model + ')';
  const mesh = animal(s.model, s.tint);
  mesh.scale.multiplyScalar(s.scale ?? 1);
  const { triangles, draws } = weigh(mesh);
  demand(triangles <= (most[s.model] ?? 11000), name + ' has ' + triangles + ' triangles');
  demand(draws <= 2, name + ' takes ' + draws + ' draws');
  play(mesh, 1.3);
  const alive = box(mesh, name),
    tall = alive.high.y - Math.max(0, alive.low.y);
  // The rules measure from the middle to the snout.
  const reach = alive.high.z;
  demand(s.long > 0.2 && s.long < reach * 1.15 + 0.1, name + ' says ' + s.long + ' m, drawn ' + reach.toFixed(2));
  for (const [state, how] of Object.entries(states)) {
    const body = animal(s.model, s.tint);
    body.scale.multiplyScalar(s.scale ?? 1);
    play(body, 2.1, how);
    const { low, high } = box(body, name + ' ' + state);
    demand(low.y > -0.3 * Math.max(1, tall), name + ' sinks to ' + low.y.toFixed(2) + ' when ' + state);
    demand(high.y < tall * 2.2 + 2, name + ' stretches to ' + high.y.toFixed(2) + ' when ' + state);
  }
  // Everybody shows every mood and every blow, and stands as before once it is over.
  const calm = pattern(name, s, {});
  for (const [mood, how] of Object.entries(moods)) {
    const moved = apart(calm, pattern(name, s, how));
    demand(moved > 0.04, name + ' does not show ' + mood);
  }
  // Fear quickens a wing beat, so a bird is at another point of it afterwards. Nothing else may differ.
  const again = pattern(name, s, { temper: { daze: 1, fear: 1, sleep: 1, sting: 1 }, over: true });
  const birds = ['Hawk', 'Owl', 'Vulture'].includes(s.model);
  demand(birds || apart(calm, again) < 0.02, name + ' stays bent by ' + apart(calm, again).toFixed(2) + ' m');
  // The dead lie on the ground. They do not hang above it, and most of the body can still be seen.
  play(mesh, 3, { fall: 1.5 });
  const dead = box(mesh, name + ' dead');
  let all = 0,
    under = 0;
  corners(mesh, (v) => {
    all++;
    if (v.y < -0.12) under++;
  });
  const buried = Math.round((100 * under) / all);
  if (report)
    console.log(
      [name.padEnd(34), triangles + ' triangles', draws + ' draws', 'long ' + s.long, 'drawn ' + reach.toFixed(2)].join('  '),
      '  tall ' + tall.toFixed(2) + '  dead ' + dead.high.y.toFixed(2) + ', ' + buried + '% under ground',
    );
  demand(dead.low.y < 0.1, name + ' hangs ' + dead.low.y.toFixed(2) + ' m above the ground when dead');
  demand(buried < 45, name + ' has ' + buried + '% of its body in the ground when dead');
  demand(dead.high.y < tall + 0.8, name + ' still stands ' + dead.high.y.toFixed(2) + ' of ' + tall.toFixed(2));
}
// No two lands share their wildlife, and none of them repeats the same three.
const met = new Map();
residents.slice(0, zones.length).forEach((folk, id) => {
  demand(new Set(folk.wild).size >= 4, zones[id].name + ' has only ' + folk.wild.join());
  for (const key of new Set(folk.wild)) {
    demand(!met.has(key), key + ' lives in ' + met.get(key) + ' and in ' + zones[id].name);
    met.set(key, zones[id].name);
  }
});
// The harmless ones cost next to nothing.
for (const { name, id } of zones) {
  const guests = faunaOf(id);
  demand(guests.length >= 2, name + ' has no small life');
  for (const make of guests) {
    const mesh = make(),
      { triangles, draws } = weigh(mesh);
    demand(triangles <= 7000 && draws === 1, name + ' small life: ' + triangles + ' triangles, ' + draws + ' draws');
    for (const user of [{}, { alert: true }, { flies: true }, { climbs: true }])
      for (const moving of [false, true]) {
        Object.assign(mesh.userData, { alert: false, flies: false, climbs: false }, user);
        play(mesh, 2, { moving });
        box(mesh, name + ' small life');
      }
  }
}
assert.deepEqual(faults, []);
console.log('Checked', beasts.length, 'creatures of the bestiary and the small life of', zones.length, 'lands');
