import * as T from './lib/three.module.min.js';
import { prop } from './models.js';
import { zones } from './realm.js';

const burning = 4,
  tongues = 26,
  puffs = 8;
// Living light for the whole world. The nearest few hearths carry real flames, and one of them casts light.
// Lamps glow where they hang, and smoke climbs from every chimney near the hero.
export function campsite(scene, g, emit) {
  const { sky, hearths } = scene.userData.terrain;
  const sources = [];
  const lamps = hearths.lights;
  let known = 0;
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
  const flameLight = new T.PointLight(0xff8428, 32, 13, 1.8);
  scene.add(...local, flameLight);
  // Every town keeps a ring of stones and logs in its square, even at flight distance.
  const squares = zones.map(({ x, z }) => {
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
    return { ...pit.position, size: 1 };
  });
  const flames = new T.InstancedMesh(
    flameShape(),
    new T.MeshBasicMaterial({
      opacity: 0.75,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    burning * tongues,
  );
  const dummy = new T.Object3D(),
    color = new T.Color(),
    white = new T.Color(0xffffff);
  flames.frustumCulled = false;
  scene.add(flames);
  const smoke = chimneySmoke();
  scene.add(smoke);
  const range = (s) => (s.x - g.p.x) ** 2 + (s.z - g.p.z) ** 2;
  const nearest = (list, reach, count) =>
    list
      .map((s) => [range(s), s])
      .filter(([d]) => d < reach * reach)
      .sort((a, b) => a[0] - b[0])
      .slice(0, count);
  return (t, particle) => {
    // Towns are raised as the hero nears them, so new lamps keep joining the list.
    for (; known < lamps.length; known++) {
      const [x, y, z, tint] = lamps[known];
      sources.push({ x, y, z, tint });
    }
    const dusk = sky.material.uniforms.night.value;
    const flicker = Math.sin(t * 7) * 0.068 + Math.sin(t * 14) * 0.043;
    const fires = nearest([...squares, ...hearths.fires], 62, burning);
    flameLight.intensity = 0;
    flames.count = 0;
    fires.forEach(([d, f], n) => {
      emit(
        f.x,
        f.y + 0.81 * f.size,
        f.z,
        3.1 * Math.sqrt(f.size),
        f.tint ?? 0xff721b,
        0.79 + 0.57 * dusk + flicker,
      );
      if (n === 0) {
        flameLight.position.set(f.x, f.y + 1.1 + 0.43 * f.size, f.z);
        flameLight.color.setHex(f.tint ?? 0xff8428);
        flameLight.intensity =
          (11 + 35 * dusk) *
          (1 + flicker) *
          Math.min(1, 0.35 + f.size * 0.65) *
          Math.min(1, (3844 - d) / 900);
      }
      for (let i = 0; i < tongues; i++) {
        const spark = i >= 14,
          phase = (i * 0.789 + n * 0.37 + t * (spark ? 0.64 : 1.43)) % 1;
        const a = i * 2.39,
          r = (0.35 + 0.15 * Math.sin(i)) * (1 - phase * 0.7) * f.size;
        dummy.position.set(
          f.x + r * Math.cos(a) + 0.15 * f.size * Math.sin(phase * 7 + i) * phase,
          f.y + (0.36 + phase * (spark ? 2.53 : 1.03)) * f.size,
          f.z + r * Math.sin(a),
        );
        const size = (spark ? 0.047 : 0.523) * (1 - phase) * f.size;
        dummy.scale.set(size, size * (spark ? 1.7 : 2.6 + 0.53 * Math.sin(i)), size);
        dummy.rotation.z = 0.34 * Math.sin(i + phase * 6);
        dummy.updateMatrix();
        flames.setMatrixAt(flames.count, dummy.matrix);
        if (f.tint) color.setHex(f.tint).lerp(white, 0.35 * (1 - phase) ** 2);
        else color.setRGB(1, 0.51 * (1 - phase) ** 2 + 0.045, 0.018);
        flames.setColorAt(flames.count++, color);
      }
    });
    flames.instanceMatrix.needsUpdate = true;
    if (flames.instanceColor) flames.instanceColor.needsUpdate = true;
    drawSmoke(smoke, nearest(hearths.smokes, 60, 7), t, dusk, scene.fog.color);
    let first, second;
    for (const s of sources) {
      if (s.entity && !g.live(s.entity)) continue;
      const { x, y, z, tint } = s;
      s.distance = range(s);
      if (s.distance > 34 * 34) continue;
      const phase = t * 3.47 + x + z;
      s.pulse = 0.95 + 0.06 * Math.cos(phase) + 0.05 * Math.cos(phase * 2.8);
      emit(x, y, z, s.entity ? 2.68 : 1.6, tint, s.pulse * (0.19 + 0.47 * dusk));
      if (s.distance > 23 * 23) continue;
      if (s.entity)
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
  };
}
// Soft billboards that swell and thin out as they drift downwind.
function chimneySmoke() {
  const g = new T.PlaneGeometry(1, 1);
  g.setAttribute('veil', new T.InstancedBufferAttribute(new Float32Array(7 * puffs), 1));
  const mesh = new T.InstancedMesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { tint: { value: new T.Color() } },
      vertexShader: `
        attribute float veil;
        varying float density;
        varying vec2 spot;
        void main(){
          vec4 eye=viewMatrix*vec4(instanceMatrix[3].xyz,1.);
          spot=position.xy*2.;
          eye.xy+=position.xy*instanceMatrix[0].x;
          density=veil;
          gl_Position=projectionMatrix*eye;
        }
      `,
      fragmentShader: `
        varying float density;
        varying vec2 spot;
        uniform vec3 tint;
        void main(){
          float r=length(spot);
          float lumps=.82+.18*sin(spot.x*5.+density*31.)*cos(spot.y*6.-density*17.);
          gl_FragColor=vec4(tint*(1.+.28*spot.y-.12*spot.x),density*lumps*(1.-smoothstep(.15,1.,r)));
        }
      `,
    }),
    7 * puffs,
  );
  mesh.frustumCulled = false;
  return mesh;
}
function drawSmoke(mesh, stacks, t, dusk, haze) {
  const { veil } = mesh.geometry.attributes;
  const m = mesh.instanceMatrix.array;
  mesh.material.uniforms.tint.value
    .setRGB(0.78, 0.7, 0.72)
    .lerp(haze, 0.45)
    .multiplyScalar(1 - 0.55 * dusk);
  mesh.count = 0;
  for (const [, s] of stacks)
    for (let i = 0; i < puffs; i++) {
      const u = (i / puffs + t * 0.075 + Math.abs(s.x) * 0.13) % 1;
      const k = mesh.count++ * 16;
      m[k] = 0.55 + 2.5 * u;
      m[k + 12] = s.x + 2.3 * u * u + 0.3 * Math.sin(i * 2.1 + u * 5);
      m[k + 13] = s.y + 5.2 * u;
      m[k + 14] = s.z + 0.9 * u + 0.25 * Math.cos(i * 1.7 + u * 4);
      veil.array[mesh.count - 1] = 0.42 * Math.min(1, u * 7) * (1 - u) ** 1.4;
    }
  mesh.instanceMatrix.needsUpdate = veil.needsUpdate = true;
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
