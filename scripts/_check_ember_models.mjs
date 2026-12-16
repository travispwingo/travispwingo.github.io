// Run with Node. Exercise the same procedural model factories as the live game.
import assert from 'node:assert/strict';
import { animal } from '../embervale/creatures.js';
import { animate, person, pickup } from '../embervale/models.js';
import { races, classes, petKinds, mounts, zones, bounds } from '../embervale/realm.js';
import { impactProgress } from '../embervale/effects.js';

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
    if (!node.isMesh) return;
    const g = node.geometry;
    const count = g.attributes.position.count;
    assert.equal(g.index.count % 3, 0, name);
    triangles += g.index.count / 3;
    if (checked.has(g)) return;
    checked.add(g);
    for (const attribute of ['position', 'normal', 'color', 'paintUV']) {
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
        assert.equal(twin.userData.cloak.geometry, hero.userData.cloak.geometry);
        assert.notEqual(twin.userData.cloak.morphTargetInfluences, hero.userData.cloak.morphTargetInfluences);
      }
  }
for (const name of [...zones.map((z) => z.beast), ...petKinds, ...mounts, 'Skywing']) {
  peak = Math.max(peak, check(animal(name), name));
}
for (const zone of zones)
  for (const kind of ['chest', 'herb', 'beacon', 'shrine']) check(pickup({ kind, zone: zone.id }), kind);
for (const [job] of classes.entries()) {
  const strike = { from: { x: 0, z: 0 }, at: 5, text: '−40' };
  assert(impactProgress(strike, 5, job) < 0);
  assert(impactProgress(strike, 5.3, job) > 0);
  assert(Math.abs(impactProgress(strike, 5.78, job) - 1) < 1e-9);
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
