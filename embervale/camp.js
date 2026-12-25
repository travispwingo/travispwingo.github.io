import * as T from './lib/three.module.min.js';

const burning = 7,
  tongues = 26,
  puffs = 8;
// Living light for the whole world. The nearest few hearths carry real flames, and one of them casts light.
// Lamps glow where they hang, and smoke climbs from every chimney near the hero.
export function campsite(scene, g, emit) {
  const { sky, hearths } = scene.userData.terrain;
  const sources = [];
  const lamps = hearths.lights;
  // One card for each lamp, for as long as the lamp is on the list: places can be raised and dropped.
  const cards = new WeakMap(),
    card = (lamp) => {
      if (!cards.has(lamp)) cards.set(lamp, { x: lamp[0], y: lamp[1], z: lamp[2], tint: lamp[3] });
      return cards.get(lamp);
    };
  for (const kind of ['shrine', 'beacon'])
    for (const e of g.residents(kind)) {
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
  // Colours from the start, or the first fire in sight would need another shader.
  flames.setColorAt(0, color);
  // A spark that drifts past close to the lens would be a great ball of light, so it goes out before.
  const eye = new T.Vector3(),
    frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    round = new T.Sphere();
  // Where the lens looked in the last picture: a fire that nobody sees needs no flames.
  let aimed = false;
  flames.onBeforeRender = (renderer, of, camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld);
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    aimed = true;
  };
  const clear = (x, y, z) => T.MathUtils.smoothstep(Math.hypot(x - eye.x, y - eye.y, z - eye.z), 1.6, 3.6);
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
    const dusk = sky.material.uniforms.night.value;
    // By day a lamp is only glass. The lamplighter goes round while the sun is setting, and again after dawn.
    const { hour } = g.p,
      lit = 1 - T.MathUtils.smoothstep(hour, 5.8, 6.8) + T.MathUtils.smoothstep(hour, 17.7, 18.7),
      glow = lit * (0.36 + 0.24 * dusk);
    const flicker = Math.sin(t * 7) * 0.068 + Math.sin(t * 14) * 0.043;
    const fires = nearest(hearths.fires, 62, burning);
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
      round.center.set(f.x, f.y + f.size, f.z);
      // A little more than the fire, for the lens turns between two pictures.
      round.radius = 3 * f.size + 4;
      if (aimed && !frustum.intersectsSphere(round)) return;
      // From this far a spark is smaller than a dot of the screen.
      for (let i = 0; i < (d > 34 ** 2 ? 14 : tongues); i++) {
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
    // The smith leans on the bellows: every few breaths a plume of sparks leaves the forge and falls in arcs.
    for (const [, s] of nearest(hearths.sparks, 40, 2)) {
      const beat = t / 2.6 + s.x,
        u = (beat % 1) * 2.6;
      if (u > 1.2) continue;
      emit(s.x, s.y, s.z, 1.5, 0xff8a2a, 0.9 * (1 - u / 1.2));
      for (let i = 0; i < 16; i++) {
        const [a, w] = [i * 2.4 + Math.floor(beat), 0.5 + 0.5 * Math.sin(i * 7.7 + Math.floor(beat) * 3)];
        particle(
          s.x + Math.cos(a) * (0.35 + w) * u,
          s.y + (1.6 + 1.7 * w) * u - 2.4 * u * u,
          s.z + Math.sin(a) * (0.35 + w) * u,
          0.034 * (1 - u / 1.2),
          i % 3 ? 0xff9a34 : 0xffe08a,
        );
      }
    }
    let first, second;
    for (const s of [...sources, ...lamps.map(card)]) {
      if (s.entity && !g.live(s.entity)) continue;
      const { x, y, z, tint } = s;
      s.distance = range(s);
      // A burning lamp shows from the next bend of the road.
      if (s.distance > (s.entity ? 34 : 30 + 18 * lit) ** 2) continue;
      const phase = t * 3.47 + x + z;
      s.pulse = 0.95 + 0.06 * Math.cos(phase) + 0.05 * Math.cos(phase * 2.8);
      // Under a chandelier the halo shrinks, or it would hide the room.
      const away = Math.min(1, s.distance / 300);
      emit(
        x,
        y,
        z,
        s.entity ? 2.68 : 1.1 + 0.9 * away,
        tint,
        clear(x, y, z) * s.pulse * (s.entity ? 0.19 + 0.47 * dusk : 0.07 + glow * (0.35 + 0.65 * away)),
      );
      if (s.distance > 23 * 23) continue;
      if (s.entity)
        for (let i = 0; i < 7; i++) {
          const u = (i * 0.427 + t * 0.44) % 1,
            at = [
              x + 0.26 * Math.sin(i * 5 + phase * 0.42), y + 0.19 + u * 1.25,
              z + 0.27 * Math.cos(i * 3.74 + u),
            ];
          particle(...at, Math.sin(u * Math.PI) * 0.032 * clear(...at), tint);
        }
      if (!first || s.distance < first.distance) {
        second = first;
        first = s;
      } else if (!second || s.distance < second.distance) second = s;
    }
    for (let i = 0; i < local.length; i++) {
      const s = i === 0 ? first : second,
        lamp = local[i];
      const power = s?.entity ? 4 + 10 * dusk : 0.8 + lit * (6 + 7 * dusk);
      lamp.intensity = s ? s.pulse * power * Math.min(1, (529 - s.distance) / 260) : 0;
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
