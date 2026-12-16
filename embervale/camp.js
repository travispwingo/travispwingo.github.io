import * as T from './lib/three.module.min.js';
import { prop } from './models.js';

import { zones } from './realm.js';

// One animated fire and local light follow the nearest settlement. The surrounding
// ring of stones and logs stays in each town even at flight distance.
export function campsite(scene, g, emit) {
  const { sky } = scene.userData.terrain;
  const sources = scene.userData.terrain.lights.map(([x, y, z]) => ({ x, y, z, tint: 0xff9231 }));
  for (const e of g.entities)
    if (e.kind === 'shrine' || e.kind === 'beacon') {
      sources.push({
        x: e.x,
        y: g.height(e.x, e.z) + 2.36,
        z: e.z,
        tint: e.kind === 'beacon' ? 0xffb13f : 0x73eafa,
        entity: e,
      });
    }
  // A fixed-size light pool avoids recompiling materials as landmarks change.
  const local = [new T.PointLight(0xff9636, 0, 9, 1.74), new T.PointLight(0xff9636, 0, 9, 1.74)];
  scene.add(...local);
  const fire = new T.Group();
  const flameLight = new T.PointLight(0xff8428, 32, 13, 1.8);
  flameLight.position.y = 1.53;
  fire.add(flameLight);
  scene.add(fire);
  const locations = zones.map(({ x, z }) => {
    const pit = prop('camp', (p) => {
      for (let i = 0; i < 15; i++) {
        const a = (i * 2 * Math.PI) / 15;
        p(
          'ball',
          i % 2 ? 0x646172 : 0x585267,
          Math.cos(a) * 0.91,
          0.133,
          Math.sin(a) * 0.91,
          0.457,
          0.22 + 0.113 * (i % 3),
          0.363,
          0,
          -a,
        );
      }
      p('drum', 0x302331, 0, 0.052, 0, 1.76, 0.115, 1.76);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        p('drum', 0x563225, 0.371 * Math.cos(a), 0.312, 0.371 * Math.sin(a), 0.216, 0.985, 0.23, 0, -a, 1.01);
      }
    });
    pit.position.set(x + 3.61, g.height(x + 3.61, z - 3), z - 3);
    scene.add(pit);
    return pit.position;
  });
  const flames = new T.InstancedMesh(
    flameShape(),
    new T.MeshBasicMaterial({
      opacity: 0.75,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    32,
  );
  const dummy = new T.Object3D(),
    color = new T.Color();
  flames.frustumCulled = false;
  fire.add(flames);
  return (t, particle) => {
    const dusk = sky.material.uniforms.night.value;
    fire.position.copy(locations[g.zone.id]);
    const flicker = Math.sin(t * 7) * 0.068 + Math.sin(t * 14) * 0.043;
    flameLight.intensity = (11 + 35 * dusk) * (1 + flicker);
    emit(
      fire.position.x,
      fire.position.y + 0.81,
      fire.position.z,
      3.1,
      0xff721b,
      0.79 + 0.57 * dusk + flicker,
    );
    let first, second;
    for (const s of sources) {
      if (s.entity && !g.live(s.entity)) continue;
      const { x, y, z, tint } = s;
      s.distance = (x - g.p.x) ** 2 + (z - g.p.z) ** 2;
      if (s.distance > 42 * 42) continue;
      const phase = t * 3.47 + x + z;
      s.pulse = 0.95 + 0.06 * Math.cos(phase) + 0.05 * Math.cos(phase * 2.8);
      emit(x, y, z, s.entity ? 2.68 : 1.86, tint, s.pulse * (0.21 + 0.47 * dusk));
      if (s.distance > 23 * 23) continue;
      for (let i = 0; i < 7; i++) {
        const u = (i * 0.427 + t * 0.44) % 1;
        particle(
          x + 0.26 * Math.sin(i * 5 + phase * 0.42),
          y + 0.19 + u * 1.25,
          z + 0.27 * Math.cos(i * 3.74 + u),
          Math.sin(u * Math.PI) * 0.032,
          tint,
        );
      }
      if (!first || s.distance < first.distance) {
        second = first;
        first = s;
      } else if (!second || s.distance < second.distance) second = s;
    }
    for (let i = 0; i < local.length; i++) {
      const s = i === 0 ? first : second,
        lamp = local[i];
      lamp.intensity = s ? s.pulse * (4 + 10 * dusk) * Math.min(1, (529 - s.distance) / 260) : 0;
      if (s) {
        lamp.position.set(s.x, s.y - 0.37, s.z + 0.25);
        lamp.color.setHex(s.tint);
      }
    }
    for (let i = 0; i < flames.count; i++) {
      const spark = i >= 14,
        phase = (i * 0.789 + t * (spark ? 0.64 : 1.43)) % 1;
      const a = i * 2.39,
        r = (0.35 + 0.15 * Math.sin(i)) * (1 - phase * 0.7);
      dummy.position.set(
        r * Math.cos(a) + 0.15 * Math.sin(phase * 7 + i) * phase,
        0.36 + phase * (spark ? 2.53 : 1.03),
        r * Math.sin(a),
      );
      const size = spark ? 0.047 * (1 - phase) : 0.523 * (1 - phase);
      dummy.scale.set(size, size * (spark ? 1.7 : 2.6 + 0.53 * Math.sin(i)), size);
      dummy.rotation.z = 0.34 * Math.sin(i + phase * 6);
      dummy.updateMatrix();
      flames.setMatrixAt(i, dummy.matrix);
      flames.setColorAt(i, color.setRGB(1, 0.51 * (1 - phase) ** 2 + 0.045, 0.018));
    }
    flames.instanceMatrix.needsUpdate = true;
    flames.instanceColor.needsUpdate = true;
  };
}
function flameShape() {
  const points = [
    [0.04, -0.5],
    [0.31, -0.39],
    [0.38, -0.22],
    [0.32, -0.07],
    [0.18, 0.16],
    [0.061, 0.33],
    [0.002, 0.5],
  ];
  const g = new T.LatheGeometry(
    points.map((q) => new T.Vector2(...q)),
    6,
  );
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) + 0.11 * Math.sin(y * 8) + y * 0.28);
  }
  return g;
}
