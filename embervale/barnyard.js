// Small life in the streets: hens that scratch in the dirt and run from your feet, ducks on the water, and
// cats that watch you pass. They take no part in the rules and nothing is saved.
import * as T from './lib/three.module.min.js';
import { random, waterAt } from './realm.js';
import { surface } from './paint.js';
import { Yard, plain, glow } from './masonry.js';
import { towns, origins, barriers, townAt, outOf } from './plots.js';
import { deck } from './layout.js';

const { sin, cos, abs, min, max, hypot, atan2, PI } = Math;
const tau = PI * 2;
const flesh = 0xe8942a,
  comb = 0xd8261c;

// ——— Bodies ———
const hen = {
  body(y) {
    y.sweep(
      [
        [0, 0.46, -0.27, 0.05], [0, 0.39, -0.17, 0.13], [0, 0.29, -0.02, 0.175], [0, 0.29, 0.12, 0.15],
        [0, 0.37, 0.2, 0.08],
      ],
      0xffffff, { sides: 9, tile: surface.fur, hint: [0, 1, 0] }
    );
    for (const s of [-1, 1]) y.part(
      'ball', 0xd8cbb8, s * 0.15, 0.32, -0.03, 0.08, 0.19, 0.32, 0.2, 0, 0, surface.fur
    );
    for (let k = -2; k <= 2; k++)
      y.sweep(
        [
          [k * 0.03, 0.44, -0.24, 0.045], [k * 0.06, 0.58, -0.34, 0.05],
          [k * 0.08, 0.68 - 0.03 * abs(k), -0.4, 0.01],
        ],
        k % 2 ? 0xb8a690 : 0xe8dccb, { sides: 4, tile: surface.fur }
      );
  },
  // Measured from the root of the neck.
  head(y) {
    y.sweep(
      [[0, -0.06, -0.05, 0.1], [0, 0.07, 0.01, 0.07], [0, 0.16, 0.04, 0.062], [0, 0.21, 0.05, 0.02]],
      0xffffff, { sides: 8, tile: surface.fur }
    );
    for (let k = 0; k < 3; k++) y.part(
      'ball', comb, 0, 0.225 - 0.012 * abs(k - 1), 0.075 - k * 0.04, 0.025, 0.07, 0.05, 0, 0, 0, plain
    );
    y.part('gem', flesh, 0, 0.145, 0.115, 0.045, 0.04, 0.1, 0, 0, 0, plain);
    y.part('ball', comb, 0, 0.085, 0.09, 0.03, 0.07, 0.03, 0, 0, 0, plain);
    for (const s of [-1, 1]) y.part(
      'ball', 0x1a1012, s * 0.055, 0.17, 0.06, 0.018, 0.026, 0.026, 0, 0, 0, plain
    );
  },
  // Measured from the hip.
  leg(y) {
    y.strut([0, 0, 0], [0, -0.18, 0.01], 0.022, 0.022, flesh, plain);
    for (const a of [-0.5, 0, 0.5]) y.strut(
      [0, -0.18, 0.01], [0.07 * sin(a), -0.185, 0.01 + 0.07 * cos(a)], 0.018, 0.012, flesh, plain
    );
  },
};
function duck(y) {
  y.sweep(
    [
      [0, 0.2, -0.36, 0.02], [0, 0.13, -0.26, 0.09], [0, 0.07, -0.13, 0.155], [0, 0.06, 0, 0.17],
      [0, 0.07, 0.12, 0.15], [0, 0.14, 0.21, 0.07],
    ],
    0xffffff, { sides: 10, tile: surface.fur, hint: [0, 1, 0] }
  );
  // Folded wings: three rows of feathers, each row under the one before it.
  for (const s of [-1, 1])
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 4 - row; k++) {
        const h = 0.19 - k * 0.042 - row * 0.012,
          z = 0.1 - row * 0.13;
        y.sweep(
          [
            [s * (0.1 + 0.022 * k), h, z, 0.02], [s * (0.14 + 0.02 * k), h - 0.008, z - 0.08, 0.05],
            [s * (0.105 + 0.016 * k), h + 0.022, z - 0.2 - 0.03 * row, 0.004],
          ],
          [0xf2eee6, 0xcfc6bb, 0x9a8f88][row], { sides: 6, tile: surface.fur, squash: 0.3, hint: [0, 1, 0] }
        );
      }
  for (const k of [-1, 0, 1]) y.sweep(
    [[k * 0.03, 0.18, -0.3, 0.03], [k * 0.06, 0.25, -0.42, 0.004]], 0xe8e0d4, {
      sides: 5, tile: surface.fur, squash: 0.5,
    }
  );
  y.sweep(
    [
      [0, 0.12, 0.17, 0.085], [0, 0.22, 0.225, 0.054], [0, 0.31, 0.225, 0.05], [0, 0.37, 0.235, 0.066],
      [0, 0.42, 0.24, 0.045], [0, 0.44, 0.24, 0.01],
    ],
    0xf4f0e6, { sides: 9, tile: surface.fur }
  );
  y.part('ball', 0xffffff, 0, 0.375, 0.27, 0.1, 0.1, 0.11, 0, 0, 0, surface.fur);
  for (const h of [0.362, 0.346]) y.part(
    'ball', flesh, 0, h, 0.345, 0.075, 0.022, 0.13, h > 0.35 ? 0.08 : -0.06, 0, 0, plain
  );
  for (const s of [-1, 1]) {
    y.part('ball', 0x1a1012, s * 0.056, 0.395, 0.27, 0.02, 0.028, 0.028, 0, 0, 0, plain);
    y.part('ball', 0xffffff, s * 0.064, 0.401, 0.277, 0.006, 0.008, 0.008, 0, 0, 0, glow);
  }
}
const cat = {
  body(y) {
    y.sweep(
      [
        [0, 0.05, -0.16, 0.12], [0, 0.17, -0.12, 0.165], [0, 0.32, -0.02, 0.135], [0, 0.45, 0.06, 0.09],
        [0, 0.52, 0.08, 0.05],
      ],
      0xffffff, { sides: 10, tile: surface.fur }
    );
    for (const s of [-1, 1]) {
      y.part('ball', 0xf2ece4, s * 0.12, 0.12, -0.04, 0.15, 0.24, 0.28, 0, 0, 0, surface.fur);
      y.sweep(
        [[s * 0.06, 0.32, 0.07, 0.055], [s * 0.055, 0.12, 0.13, 0.04], [s * 0.055, 0.03, 0.15, 0.045]],
        0xffffff, { sides: 6, tile: surface.fur }
      );
      y.part('ball', 0xffffff, s * 0.055, 0.025, 0.18, 0.075, 0.05, 0.1, 0, 0, 0, surface.fur);
      for (const a of [-0.018, 0, 0.018]) y.strut(
        [s * 0.055 + a, 0.03, 0.222], [s * 0.055 + a, 0.008, 0.232], 0.006, 0.01, 0x4a3a34, plain
      );
    }
    // The ruff on the chest: tufts that lie over one another.
    for (let k = 0; k < 7; k++) {
      const a = (k - 3) * 0.32;
      y.sweep(
        [
          [0.075 * sin(a), 0.45, 0.075 + 0.04 * cos(a), 0.03], [
            0.1 * sin(a), 0.37, 0.09 + 0.06 * cos(a), 0.036,
          ],
          [0.085 * sin(a), 0.29 - 0.03 * cos(a), 0.1 + 0.055 * cos(a), 0.004],
        ],
        0xffffff, { sides: 5, tile: surface.fur }
      );
    }
  },
  // Measured from the nape.
  head(y) {
    y.part('ball', 0xffffff, 0, 0.09, 0.04, 0.25, 0.21, 0.21, 0, 0, 0, surface.fur);
    y.part('ball', 0xffffff, 0, 0.055, 0.13, 0.12, 0.085, 0.08, 0, 0, 0, surface.fur);
    y.strut([0, 0.07, 0.172], [0, 0.04, 0.168], 0.008, 0.008, 0x4a2a2a, plain);
    y.part('gem', 0xe88a8a, 0, 0.078, 0.172, 0.03, 0.022, 0.02, 0, 0, 0, plain);
    for (const s of [-1, 1]) {
      y.sweep(
        [[s * 0.075, 0.15, 0.03, 0.05], [s * 0.095, 0.22, 0.03, 0.03], [s * 0.105, 0.28, 0.03, 0.003]],
        0xffffff, { sides: 4, tile: surface.fur }
      );
      y.part('ball', 0xffc83a, s * 0.055, 0.11, 0.125, 0.052, 0.05, 0.03, 0, s * 0.3, 0, glow);
      y.part('ball', 0x120c0c, s * 0.056, 0.11, 0.139, 0.014, 0.044, 0.012, 0, 0, 0, plain);
      // Cheeks stand out in tufts, whiskers in front of them, and each ear is rosy inside.
      for (let k = 0; k < 3; k++) y.sweep(
        [
          [s * 0.09, 0.075 - k * 0.022, 0.06, 0.026], [s * (0.15 - 0.012 * k), 0.05 - k * 0.028, 0.035, 0.003]
        ],
        0xffffff, { sides: 5, tile: surface.fur }
      );
      for (const h of [0.062, 0.045]) y.strut(
        [s * 0.045, h, 0.158], [s * 0.17, h + (h - 0.05) * 1.6, 0.15], 0.004, 0.004, 0xf6f1e8, plain
      );
      y.part('gem', 0xc98078, s * 0.095, 0.205, 0.052, 0.036, 0.085, 0.012, 0, 0, -s * 0.2, plain);
    }
  },
  // Measured from its root.
  tail(y) {
    y.sweep(
      [
        [0, 0, 0, 0.045], [0.07, -0.015, -0.12, 0.045], [0.2, -0.02, -0.13, 0.042], [0.29, 0, -0.03, 0.04],
        [0.31, 0.06, 0.06, 0.03], [0.29, 0.11, 0.09, 0.008],
      ],
      0xffffff, { sides: 7, tile: surface.fur, hint: [0, 1, 0] }
    );
  },
};
const plumage = [0xf7efe2, 0xc9793e, 0x8a5636, 0xf7efe2, 0x5a4a4a, 0xd9a35a, 0xc9793e];
const coats = [0x8a8a94, 0xe0863a, 0x5a4a44, 0x3a3440, 0xe8dccb, 0x8a8a94];
const drakes = [0xf4f2ea, 0xb59a74, 0xf4f2ea, 0x8f7a5c, 0xf4f2ea];

// ——— Where they live, one place at a time ——— The town around somebody, or null: { key, x, z, hens: [x, z, radius
// of their run, how many], ducks: the same in a list, cats: [x, z, height over the ground, yaw, coat or its
// number], circles: [x, z, r] of all they walk round }.
function town({ x, z }) {
  const id = townAt(x, z);
  if (id < 0 || hypot(x - origins[id][0], z - origins[id][1]) >= 58) return null;
  const [X, Z] = origins[id],
    { inn, pets } = towns[id],
    moved = ([a, b, ...rest]) => [a + X, b + Z, ...rest];
  return {
    key: id, x: X, z: Z, seed: 91 + id, hens: pets.hens && moved(pets.hens),
      ducks: (pets.ducks ?? []).map(moved),
      // On the stone beside the inn door, where it is warm and somebody always drops something.
    cats: [...pets.cats, [...outOf(inn, 2.05, inn.d / 2 + 0.95), 0.42, inn.yaw, coats[id]]].map(moved),
    circles: barriers(id).map(moved),
  };
}
// `where` tells whose animals somebody at { x, z } sees.
export function barnyard(scene, height, scenery, where = town) {
  // The lens looks past them.
  const material = scenery.clone();
  material.userData = {};
  material.onBeforeCompile = scenery.onBeforeCompile;
  const tint = new T.Color();
  const herd = (draw, room, casts) => {
    const y = new Yard(5);
    draw(y);
    const mesh = new T.InstancedMesh(y.mesh(material).geometry, material, room);
    mesh.castShadow = !!casts;
    mesh.receiveShadow = true;
    mesh.visible = false;
    mesh.userData.share = 'creatures';
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), 34);
    // With a coat from the start, or their shader would be built when the first of them comes in sight.
    for (let k = 0; k < room; k++) mesh.setColorAt(k, tint);
    scene.add(mesh);
    return mesh;
  };
  const birds = herd(hen.body, 8, true),
    necks = herd(hen.head, 8),
    legs = herd(hen.leg, 16),
    rafts = herd(duck, 8),
    cats = herd(cat.body, 4),
    faces = herd(cat.head, 4),
    tails = herd(cat.tail, 4);
  const all = [birds, necks, legs, rafts, cats, faces, tails];
  const body = new T.Object3D(),
    limb = new T.Object3D(),
    whole = new T.Matrix4();
  body.rotation.order = limb.rotation.order = 'YXZ';
  const put = (mesh, k, from) => {
    limb.updateMatrix();
    mesh.setMatrixAt(k, from ? whole.multiplyMatrices(from, limb.matrix) : limb.matrix);
  };
  let home = null,
    rand,
    flock = [],
    raft = [],
    watch = [],
    circles = [];
  // Hens keep off the water and out of the houses, ducks keep to it.
  const dry = (x, z) => circles.every(([a, b, r]) => hypot(x - a, z - b) > r + 0.3) && !waterAt(x, z, 0.4);
  const wet = (x, z) => waterAt(x, z)?.gap < -0.7 && deck(x, z) === null && deck(x + 0.6, z) === null &&
    deck(x - 0.6, z) === null;
  const somewhere = (pen, free) => {
    for (let k = 0; k < 24; k++) {
      const [a, r] = [rand() * tau, pen.r * Math.sqrt(rand())],
        x = pen.x + r * sin(a),
        z = pen.z + r * cos(a);
      if (free(x, z)) return { x, z };
    }
    return { x: pen.x, z: pen.z };
  };
  function settleIn(place) {
    const { key, x: X, z: Z, seed, hens, ducks = [], cats: seats } = place;
    home = key;
    rand = random(seed);
    ({ circles } = place);
    const raise = (list, free) =>
      list.flatMap(([x, z, r, n]) =>
        Array.from({ length: n }, () => {
          const pen = { x, z, r };
          return {
            pen, ...somewhere(pen, free), yaw: rand() * tau, goal: null, rest: rand() * 4, fright: 0,
            step: rand() * 9, size: 0.9 + 0.25 * rand(),
          };
        }),
      );
    flock = raise(hens ? [hens] : [], dry);
    raft = raise(ducks, wet);
    watch = seats.map(([x, z, h, yaw, coat]) => ({ x, z, h, yaw, coat: coats[coat] ?? coat, turn: 0 }));
    const show = (mesh, n, each = 1) => {
      mesh.count = n * each;
      mesh.visible = n > 0;
      mesh.boundingSphere.center.set(X, height(X, Z), Z);
    };
    for (const mesh of [birds, necks]) show(mesh, flock.length);
    show(legs, flock.length, 2);
    show(rafts, raft.length);
    for (const mesh of [cats, faces, tails]) show(mesh, watch.length);
    flock.forEach(
      (b, k) => [birds, necks].forEach((mesh) => mesh.setColorAt(k, tint.setHex(plumage[k % plumage.length])))
    );
    raft.forEach((b, k) => rafts.setColorAt(k, tint.setHex(drakes[k % drakes.length])));
    watch.forEach((c, k) => [cats, faces, tails].forEach((mesh) => mesh.setColorAt(k, tint.setHex(c.coat))));
    for (const mesh of all) mesh.instanceColor.needsUpdate = true;
  }
  const toward = (a, b, share) => a + (((b - a + PI * 3) % tau) - PI) * share;
  function wander(b, dt, player, free, pace, haste) {
    const near = hypot(b.x - player.x, b.z - player.z);
    if (near < 2.1 && b.fright <= 0) {
      const a = atan2(b.x - player.x, b.z - player.z) + (rand() - 0.5);
      b.fright = 0.9 + rand() * 0.6;
      b.goal = { x: b.x + 5 * sin(a), z: b.z + 5 * cos(a) };
      b.rest = 0;
    }
    b.fright -= dt;
    if (b.rest > 0) return void (b.rest -= dt);
    b.goal ??= somewhere(b.pen, free);
    const [dx, dz] = [b.goal.x - b.x, b.goal.z - b.z],
      left = hypot(dx, dz),
      s = min(left, dt * (b.fright > 0 ? haste : pace));
    b.yaw = toward(b.yaw, atan2(dx, dz), min(1, dt * (b.fright > 0 ? 12 : 4)));
    const x = b.x + sin(b.yaw) * s,
      z = b.z + cos(b.yaw) * s;
    if (left < 0.25 || !free(x, z)) {
      // It has arrived, or something is in the way. Whoever stands where it should not may always walk out.
      b.goal = null;
      if (free(b.x, b.z)) {
        b.rest = b.fright > 0 ? 0 : 1 + rand() * 5;
        return;
      }
    }
    b.x = x;
    b.z = z;
    b.step += s * 13;
  }
  let last = 0;
  return (player, time) => {
    const dt = min(0.1, max(0, time - last)),
      here = where(player);
    last = time;
    if (!here) {
      if (home !== null) for (const mesh of all) mesh.visible = false;
      home = null;
      return;
    }
    if (here.key !== home) settleIn(here);
    flock.forEach((b, k) => {
      wander(b, dt, player, dry, 0.75, 4.2);
      const scared = b.fright > 0,
        walks = b.rest <= 0,
        // Two or three pecks, then a look round.
        peck = walks ? 0 : max(0, sin(time * 1.1 + k * 1.7)) * (0.55 + 0.45 * sin(time * 9 + k));
      limb.position.set(b.x, height(b.x, b.z) + (scared ? abs(sin(b.step * 0.6)) * 0.16 : 0), b.z);
      limb.rotation.set(peck * 0.45, b.yaw, walks ? sin(b.step) * 0.09 : 0);
      limb.scale.setScalar(b.size * 1.15);
      put(birds, k);
      body.matrix.copy(limb.matrix);
      limb.scale.setScalar(1);
      const nod = walks ? 0.03 * sin(b.step * 2) : 0;
      limb.position.set(0, 0.4 - peck * 0.1, 0.17 + nod + peck * 0.08);
      limb.rotation.set(peck * 1.5, walks ? 0 : 0.7 * sin(time * 0.9 + k * 2) * (1 - peck), 0);
      put(necks, k, body.matrix);
      for (const s of [0, 1]) {
        limb.position.set(s ? 0.07 : -0.07, 0.19, 0);
        limb.rotation.set((walks ? 0.75 * sin(b.step + s * PI) : 0) - peck * 0.45, 0, 0);
        put(legs, k * 2 + s, body.matrix);
      }
    });
    raft.forEach((b, k) => {
      wander(b, dt, player, wet, 0.4, 1.8);
      limb.position.set(b.x, (waterAt(b.x, b.z, 9)?.level ?? 0) - 0.02 + 0.02 * sin(time * 1.6 + k * 2), b.z);
      limb.rotation.set(0.04 * sin(time * 1.3 + k), b.yaw, 0.05 * sin(time * 1.9 + k));
      limb.scale.setScalar(b.size * 1.25);
      put(rafts, k);
    });
    watch.forEach((c, k) => {
      limb.position.set(c.x, height(c.x, c.z) + c.h, c.z);
      limb.rotation.set(0, c.yaw, 0);
      limb.scale.setScalar(1.2);
      put(cats, k);
      body.matrix.copy(limb.matrix);
      limb.scale.setScalar(1);
      // It follows whoever comes near with its eyes, and otherwise looks about.
      const seen = toward(0, atan2(player.x - c.x, player.z - c.z) - c.yaw, 1),
        near = hypot(player.x - c.x, player.z - c.z) < 9 && abs(seen) < 1.5;
      c.turn += ((near ? seen : 0.6 * sin(time * 0.4 + k * 2)) - c.turn) * min(1, dt * 3);
      limb.position.set(0, 0.5, 0.07);
      limb.rotation.set(near ? -0.12 : 0.05, c.turn, 0.06 * sin(time * 0.5 + k));
      put(faces, k, body.matrix);
      limb.position.set(0, 0.07, -0.24);
      limb.rotation.set(0, 0.25 * sin(time * 1.3 + k), 0.12 + 0.12 * sin(time * 0.9 + k * 2));
      put(tails, k, body.matrix);
    });
    for (const mesh of all) mesh.instanceMatrix.needsUpdate = true;
  };
}
