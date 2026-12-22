// Run with Node. Exercise the same procedural model factories as the live game.
import assert from 'node:assert/strict';
import { animal } from '../embervale/creatures.js';
import { animate, person, pickup } from '../embervale/models.js';
import { buildOf } from '../embervale/builds.js';
import { races, classes, petKinds, mounts, zones, bounds } from '../embervale/realm.js';
import { impactProgress } from '../embervale/effects.js';
import { Realm } from '../embervale/simulation.js';
import { newHero } from '../embervale/save.js';
import { bones, joints, parents } from '../embervale/attire.js';
import { contact, flinchTime, paces, strikeTime, windUp } from '../embervale/motion.js';
import { blows } from '../embervale/moves.js';
import { Group, Ray, Vector3 } from '../embervale/lib/three.module.min.js';
import { regionWeight, skyBlendRadius } from '../embervale/atmosphere.js';

// Mist and soil must have a full palette even at the map edges and
// wherever four zones meet. Each town retains its own unmixed colors.
for (const radius of [16, skyBlendRadius]) {
  for (const zone of zones) assert.equal(regionWeight(zone, zone.x, zone.z, radius), 1);
  for (let x = bounds.left; x <= bounds.right; x += 2)
    for (let z = bounds.top; z <= bounds.bottom; z += 2) {
      const total = zones.reduce((sum, zone) => sum + regionWeight(zone, x, z, radius), 0);
      assert(Math.abs(total - 1) < 1e-8, 'Incomplete region blend at ' + x + ',' + z);
    }
}

const checked = new Set();
let models = 0;
function check(root, name) {
  let triangles = 0;
  root.traverse((node) => {
    // A portal's veil carries no paint.
    if (!node.isMesh || node.material.isShaderMaterial) return;
    const g = node.geometry;
    const count = g.attributes.position.count;
    assert.equal(g.index.count % 3, 0, name);
    triangles += g.index.count / 3;
    if (checked.has(g)) return;
    checked.add(g);
    // People carry a second dye and a painted shadow for every vertex.
    const extra = root.userData.arms ? ['second'] : [];
    for (const attribute of ['position', 'normal', 'color', 'paintUV', ...extra]) {
      const a = g.attributes[attribute];
      assert.equal(a.count, count, name + ' ' + attribute);
      assert(a.array.every(Number.isFinite), name + ' has non-finite ' + attribute);
    }
    for (const target of g.morphAttributes.position || []) {
      assert.equal(target.count, count);
      assert(target.array.every(Number.isFinite), name + ' has an invalid morph');
    }
    assert(
      g.index.array.every((i) => i < count),
      name + ' has an out-of-range index',
    );
    g.computeBoundingSphere();
    assert(Number.isFinite(g.boundingSphere.radius) && g.boundingSphere.radius > 0, name);
  });
  for (const [time, moving, riding] of [
    [0, false, false],
    [1.25, true, false],
    [1.8, false, true],
  ]) {
    animate(root, time, moving, riding, 0.16);
    root.updateMatrixWorld(true);
    root.traverse((node) => {
      assert(node.matrixWorld.elements.every(Number.isFinite), name + ' has an invalid pose');
      if (node.morphTargetInfluences) assert(node.morphTargetInfluences.every(Number.isFinite), name);
    });
  }
  assert(triangles > 0, name);
  models++;
  return triangles;
}
let peak = 0;
for (const [race] of races.entries())
  for (const [job] of classes.entries()) {
    for (const worn of [[], [0, 1, 2, 3]])
      for (const ghost of [false, true]) {
        const hero = person(race, job, worn, ghost);
        peak = Math.max(peak, check(hero, races[race][0] + ' ' + classes[job][0]));
        const twin = person(race, job, worn, ghost);
        assert.equal(twin.userData.body.geometry, hero.userData.body.geometry);
        assert.notEqual(twin.userData.body.skeleton, hero.userData.body.skeleton);
      }
  }
for (const look of ['bandit', 'warlord', 'cultist', 'raider', 'frost', 'Herbalist', 'Innkeeper', 'Captain'])
  for (const [race] of races.entries())
    for (const [job] of classes.entries())
      peak = Math.max(peak, check(person(race, job, [1, 1, null, null], false, look), look + race + job));
assert(peak <= 14000, 'A person has ' + peak + ' triangles');
// Every person shares one skeleton. Weights must add up, soles must meet the ground and the dead must lie
// on it.
const everyBone = Object.values(bones).flat();
assert.deepEqual(
  everyBone.sort((a, b) => a - b),
  parents.map((_, i) => i),
  'Bones and parents disagree',
);
assert(strikeTime > 0 && flinchTime > 0 && contact.length === classes.length && paces.length === races.length);
const at = new Vector3();
for (const [race] of races.entries())
  for (const [index] of [...classes, ...classes].entries()) {
    const job = index % classes.length,
      woman = index >= classes.length;
    const hero = person(race, job, undefined, false, '', woman),
      { rig, body } = hero.userData,
      name = races[race][0] + (woman ? ' woman, ' : ' man, ') + classes[job][0],
      rest = joints(race, woman);
    assert.equal(hero.userData.woman, woman, name);
    assert(buildOf(race, woman).crown > rest[bones.head][1], name + ' has a head above the crown');
    const { skinIndex, skinWeight, position } = body.geometry.attributes;
    assert(rest.length <= rig.length, name);
    for (let i = 0; i < position.count; i++) {
      let total = 0;
      for (let k = 0; k < 4; k++) {
        total += skinWeight.getComponent(i, k);
        // A cloak hangs from bones of its own, after those of the body.
        assert(skinIndex.getComponent(i, k) < body.skeleton.bones.length, name + ' is pinned to a missing bone');
      }
      assert(Math.abs(total - 1) < 1e-4, name + ' has weights that do not add up');
    }
    const lowest = (mood) => {
      Object.assign(hero.userData, { alert: false, flinch: 9, fall: 0 }, mood);
      for (let t = 0; t < 2; t += 0.05) animate(hero, t, false);
      hero.updateMatrixWorld(true);
      return Math.min(...bones.foot.map((i) => rig[i].getWorldPosition(at).y));
    };
    const ankle = rest[bones.foot[0]][1];
    for (const mood of [{}, { alert: true }, { alert: true, flinch: 0.1 }])
      assert(Math.abs(lowest(mood) - ankle) < 0.03, name + ' does not stand on the ground');
    lowest({ fall: 1 });
    for (const [i, high] of [
      [bones.hips, 0.6],
      [bones.chest, 0.6],
      [bones.head, 0.45],
    ]) {
      const { y } = rig[i].getWorldPosition(at);
      assert(y > 0.05 && y < high, name + ' does not lie on the ground');
    }
  }
// The finest outfits are the heaviest. Both sexes wear them within the budget.
for (const [race] of races.entries())
  for (const [job] of classes.entries())
    for (const woman of [false, true]) {
      const finest = Array.from({ length: 10 }, (_, slot) => ({ s: slot, l: 21, q: 4 })),
        { index } = person(race, job, finest, false, '', woman).userData.body.geometry;
      assert(index.count / 3 <= 14000, races[race][0] + ' ' + classes[job][0] + ' is too heavy in fine gear');
    }
// Robes and tabards hang from bones of their own. Whatever the legs do beneath a robe, no knee or heel comes
// through it, it never spreads wider than the stride needs, and a tabard always keeps its width.
for (const [race] of races.entries())
  for (const [index] of [...classes, ...classes].entries()) {
    const job = index % classes.length,
      woman = index >= classes.length;
    const hero = person(race, job, undefined, false, '', woman),
      { rig, body } = hero.userData,
      plan = body.geometry.userData.cloth,
      name = races[race][0] + (woman ? ' woman, ' : ' man, ') + classes[job][0];
    assert(plan, name + ' wears nothing below the belt');
    assert.equal(!!plan.skirt, job > 1, name + (plan.skirt ? ' wears a robe' : ' has no robe'));
    assert.equal(rig.length, joints(race, woman).length + (plan.skirt ? 48 : 8), name + ' has loose bones');
    const { position, skinIndex, skinWeight } = body.geometry.attributes;
    const pinned = (i, set) =>
      [0, 1, 2, 3].some((k) => skinWeight.array[i * 4 + k] > 0.5 && set.includes(skinIndex.array[i * 4 + k]));
    const [flaps, calves] = [bones.flap, bones.shin].map((set) =>
      Array.from({ length: position.count }, (_, i) => i).filter((i) => pinned(i, set)),
    );
    // Reports how far out the faces that pass `test` reach from a point along a level way, or nothing at all.
    const surface = (test) => {
      const { array } = body.geometry.index,
        faces = [];
      for (let i = 0; i < array.length; i += 3) {
        const face = [array[i], array[i + 1], array[i + 2]];
        if (test(face)) faces.push(face);
      }
      return () => {
        const sheet = faces.map((face) => face.map((v) => new Vector3(...place(v)))),
          hit = new Vector3();
        return (from, way) => {
          const ray = new Ray(from, way);
          let far = null;
          for (const face of sheet)
            if (ray.intersectTriangle(...face, false, hit)) far = Math.max(far ?? 0, hit.distanceTo(from));
          return far;
        };
      };
    };
    const at = new Vector3(),
      place = (i) => {
        // Seen from the hips, so that a turn of the whole body does not count.
        body.getVertexPosition(i, at.fromBufferAttribute(position, i));
        return rig[bones.hips].worldToLocal(body.localToWorld(at)).toArray();
      };
    // The two corners of the hem.
    const front = flaps
      .filter((i) => position.getZ(i) > 0)
      .sort((a, b) => position.getX(a) - position.getX(b));
    const width = () => Math.hypot(...place(front[0]).map((v, k) => v - place(front.at(-1))[k]));
    const settle = (from, mood, ...how) => {
      Object.assign(hero.userData, { alert: false, fall: 0 }, mood);
      for (let t = from; t < from + 1.6; t += 0.02) animate(hero, t, ...how);
      hero.updateMatrixWorld(true);
      const cloth = [...bones.flap, ...bones.skirt].filter((i) => rig[i]);
      assert(
        cloth.every((i) => rig[i].matrix.elements.every(Number.isFinite)),
        name + ' has torn cloth',
      );
    };
    settle(0, {}, false);
    const calm = width();
    // Neither belly nor thigh shows through a tabard. The buckle lies over the top of it.
    if (!plan.skirt) {
      const flap = (v) => flaps.includes(v),
        [tabard, flesh] = [(face) => face.every(flap), (face) => !face.some(flap)].map((t) => surface(t)()),
        brow = Math.max(...front.map((i) => place(i)[1]));
      for (let y = brow - 0.12; y > brow - 0.4; y -= 0.015)
        for (const x of [-0.06, -0.03, 0, 0.03, 0.06]) {
          const [over, under] = [tabard, flesh].map((f) => f(new Vector3(x, y, 0), new Vector3(0, 0, 1)));
          assert(over === null || under === null || under < over, name + ' shows through the tabard');
        }
    }
    let from = 2;
    for (const [mood, ...how] of [
      [{ alert: true }, false],
      [{ alert: true }, false, false, 9, true],
      [{ speed: 6 }, true],
      [{}, false, true],
      [{ fall: 1 }, false],
    ]) {
      settle(from, mood, ...how);
      from += 1.6;
      assert(Math.abs(width() / calm - 1) < 0.1, name + ' has a tabard that stretches');
      if (!plan.skirt || how[1] || mood.fall) continue;
      // The legs stay inside the ring of cloth around them, wherever the stride has got to.
      const ring = surface((face) => face.every((v) => pinned(v, bones.skirt)));
      for (let step = 0; step < (how[0] ? 12 : 1); step++) {
        animate(hero, from + step * 0.06, ...how);
        hero.updateMatrixWorld(true);
        const robe = ring();
        for (const [x, y, z] of calves.map(place)) {
          const cloth = robe(new Vector3(0, y, 0), new Vector3(x, 0, z).normalize());
          assert(cloth === null || Math.hypot(x, z) < cloth + 0.06, name + ' has a leg through the robe');
        }
      }
      from += 1.6;
    }
  }
// Weapons hang on the back until a fight, come to the fist in time, and go back up for a ride.
for (const [race] of races.entries())
  for (const [job] of classes.entries()) {
    const hero = person(race, job),
      { rig } = hero.userData,
      name = races[race][0] + ' ' + classes[job][0],
      rest = joints(race, false),
      held = Math.hypot(...rest[bones.grip[0]].map((v, k) => v - rest[bones.hand[0]][k]));
    let t = 0;
    const apart = (mood, riding = false, seconds = 2) => {
      Object.assign(hero.userData, mood);
      for (const end = t + seconds; t < end; t += 0.02) animate(hero, t, false, riding);
      hero.updateMatrixWorld(true);
      const [grip, hand, chest] = [bones.grip[0], bones.hand[0], bones.chest].map((i) =>
        rig[i].getWorldPosition(new Vector3()),
      );
      assert(grip.toArray().every(Number.isFinite), name + ' has lost a weapon');
      return { hand: grip.distanceTo(hand) - held, behind: chest.z - grip.z };
    };
    const calm = apart({ alert: false });
    assert(calm.hand > 0.1 && calm.behind > 0.1, name + ' does not carry the weapon on the back');
    if (job < 2) assert(apart({ alert: true }, false, 0.7).hand < 0.01, name + ' is slow to draw');
    assert(apart({ alert: true }, true).behind > 0.1, name + ' rides with a weapon in hand');
    if (job) continue;
    // The deepest blow may graze the ground, but never buries an axe in it.
    const { position, skinIndex } = hero.userData.body.geometry.attributes;
    const steel = Array.from({ length: position.count }, (_, i) => i).filter(
      (i) => i % 3 === 0 && skinIndex.getX(i) === bones.grip[0],
    );
    const heights = () => steel.map((i) => hero.userData.body.getVertexPosition(i, at).y);
    for (const act of [...blows[race], 'cleave', 'slam']) {
      apart({ alert: true, act });
      for (let since = -windUp; since < strikeTime; since += 0.04) {
        animate(hero, (t += 0.04), false, false, since);
        hero.updateMatrixWorld(true);
        assert(Math.min(...heights()) > -0.08, name + ' buries a weapon with ' + act);
      }
    }
    apart({ alert: true, act: '' });
    for (hero.userData.fall = 0; hero.userData.fall < 1; hero.userData.fall += 0.02)
      animate(hero, (t += 0.02), false);
    apart({ fall: 1 });
    const left = heights();
    assert(Math.min(...left) > -0.08 && Math.max(...left) < 0.4, name + ' leaves a weapon standing');
  }
for (const name of [...zones.map((z) => z.beast), ...petKinds, ...mounts, 'Skywing']) {
  peak = Math.max(peak, check(animal(name), name));
}
// A saddle and its blanket would poke through the skirt of a robe, so a mount leaves them off under one.
for (const name of [...mounts, 'Skywing']) {
  const drawn = (job) => {
    const mount = animal(name);
    new Group().add(mount, person(0, job));
    animate(mount, 0, false);
    let count = 0;
    mount.traverse((node) => (count += node.isMesh ? node.geometry.index.count : 0));
    return count;
  };
  assert(drawn(2) < drawn(0), name + ' keeps its saddle under a robe');
}
for (const zone of zones)
  for (const kind of ['chest', 'herb', 'ore', 'portal', 'beacon', 'shrine'])
    check(pickup({ kind, zone: zone.id }), kind);
// Hits come from the simulation itself, so the timing is proved on what the game really sends.
for (const [job] of classes.entries()) {
  const g = new Realm(newHero('Astra', 0, job, 7), { talk() {}, say() {}, save: () => true });
  const foe = g.entities.find((e) => e.kind === 'enemy');
  g.time = 5;
  foe.hp = foe.max = 1e6;
  g.hurt(foe, 40, { by: g.p, school: 'steel' });
  const strike = g.effects.findLast((f) => f.kind === 'hit');
  assert(strike?.src, classes[job][0] + ' hits carry no source');
  assert(impactProgress(strike, 5, job) < 0, classes[job][0] + ' hits show before the blow lands');
  assert(impactProgress(strike, 5.3, job) > 0);
  assert(Math.abs(impactProgress(strike, 5.78, job) - 1) < 1e-9);
  // Poison and burns tick on their own clock and show at once.
  g.hurt(foe, 5, { by: g.p, school: 'venom', tick: true });
  assert.equal(impactProgress(g.effects.at(-1), 5, job), 0);
}
console.log(
  'Validated ' +
    models +
    ' actor, creature and pickup variants, ' +
    checked.size +
    ' shared meshes, peak ' +
    peak +
    ' triangles. Contact timing passed.',
);
