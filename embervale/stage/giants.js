// Giants: one landmark for each land, seen from kilometres and worth the walk. Each has a far form that is
// always there and a near form that is built when the camera comes close, both one mesh of the shared
// scenery material. Whatever is raised here can be dropped again: meshes, lamps, fires and smoke.
import * as T from '../lib/three.module.min.js';
import { Yard } from '../masonry.js';
import { shade } from '../palette.js';
import { clearer } from './far.js';
import { shaded, slim } from './lighter.js';

// From here on the near form takes over, in heights of the giant, and a little later it gives way again.
const close = 5.5,
  leave = 6.2;

// How far away a giant is still raised, and where it is forgotten again, in metres. None stands behind the end of the
// land (far.js).
const sight = 4400,
  lost = 4800;

// How high the ground lies in a patch of heights, held at its rim.
export function within({ left, top, side, step, high }, x, z) {
  const u = Math.min(side - 1.001, Math.max(0, (x - left) / step)),
    v = Math.min(side - 1.001, Math.max(0, (z - top) / step)),
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    o = j * side + i;
  if (a + b <= 1) return high[o] * (1 - a - b) + high[o + 1] * a + high[o + side] * b;
  return high[o + side + 1] * (a + b - 1) + high[o + side] * (1 - a) + high[o + 1] * (1 - b);
}

// height(x, z) is the land under foot, where the place brings no `patch` of its own. `shapes` are the giants
// of works/giants.js: the stage is told what to show and knows no work by name. `hearths` are the lists of
// lamps, fires and smoke that camp.js tends. The two materials are for giants alone (see clearer). `thrift` is for a
// phone: how far apart corners stand in what throws the shadow of a near form, as a share of its height.
export function makeGiants(scene,
    { material, chill = material, height, shapes, thrift = 0,
      hearths = { lights: [], fires: [], smokes: [], sparks: [] } }) {
  const standing = new Map(),
    asked = new Set(),
    clock = { value: 0 },
    // The paints of their leaves, by whoever makes them. Leaves are there only near by, where one can tell one.
    foliage = new Map();
  // One form of a giant, in steps: a mill of twelve thousand triangles takes longer than a frame may.
  function* build(one, fine) {
    const yard = new Yard(one.place.seed ?? 7),
      { x, z, yaw = 0, scale = 1, patch, land, cold } = one.place,
      lie = patch ? (a, b) => within(patch, a, b) : height;
    Object.assign(yard, { land, cold });
    // What lies about the foot follows the land: metres above or below the middle, in the giant's own frame.
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    yard.ground = (a, b) => (lie(x + (a * c + b * s) * scale, z + (b * c - a * s) * scale) - one.y) / scale;
    yield* one.shape.draw(yard, fine, one.place);
    const mesh = yard.mesh(cold ? chill : material);
    if (fine && thrift) yield* shaded(mesh, one.shape.high * thrift);
    slim(mesh.geometry);
    mesh.position.set(x, one.y, z);
    mesh.rotation.y = yaw;
    mesh.scale.setScalar(scale);
    mesh.updateMatrixWorld();
    mesh.name = one.shape.name;
    mesh.userData.share = 'giants';
    clearer(mesh);
    if (!fine) return mesh;
    const { leafy } = one.shape;
    if (yard.canopy && leafy) {
      if (!foliage.has(leafy)) foliage.set(leafy, leafy(clock, { value: 8 }));
      const leaves = yard.canopy.mesh(foliage.get(leafy));
      leaves.userData.share = 'giants';
      clearer(leaves);
      mesh.add(leaves);
    }
    // Lamps and fires are told in the giant's own frame, and tended in the world's.
    const out = (p) => new T.Vector3(...p).applyMatrix4(mesh.matrixWorld);
    one.kept = {
      lights: yard.lights.map(([a, b, c, tint]) => [...out([a, b, c]).toArray(), tint]),
      fires: yard.fires.map((f) => ({ ...f, ...out([f.x, f.y, f.z]) })),
      smokes: yard.smokes.map((s) => out(s.toArray())),
      sparks: yard.sparks.map((s) => out(s.toArray())),
    };
    for (const key in one.kept) hearths[key]?.push(...one.kept[key]);
    return mesh;
  }
  const strike = (one) => {
    one.work = null;
    if (!one.near) return;
    scene.remove(one.near);
    for (const mesh of [one.near, ...one.near.children]) mesh.geometry.dispose();
    for (const key in one.kept) {
      const list = hearths[key];
      for (const lamp of one.kept[key]) if (list?.includes(lamp)) list.splice(list.indexOf(lamp), 1);
    }
    one.near = one.kept = null;
  };
  function* raise(card) {
    const place = card.giant ?? card,
      shape = shapes[place.plan];
    if (!shape || standing.has(card.id)) return;
    const one = { place, shape, y: place.y ?? height(place.x, place.z), near: null, work: null };
    standing.set(card.id, one);
    const far = yield* build(one, false);
    // Somebody may have dropped the giant while it was still being built.
    if (standing.get(card.id) !== one) return far.geometry.dispose();
    one.far = far;
    one.far.castShadow = false;
    scene.add(one.far);
    if (place.lit) light(card.id, true);
  }
  // Raises whatever of a list of places comes into sight, the nearest first, and drops what is left behind.
  function follow(list, { x, z }, queue) {
    for (const place of list) {
      const away = Math.hypot(place.x - x, place.z - z);
      if (away > lost && standing.has(place.id)) drop(place.id);
      else if (away < sight && shapes[place.plan] && !standing.has(place.id) && !asked.has(place.id)) {
        asked.add(place.id);
        queue.push(3 + away / 10000, 'giant ' + place.id, (function* () {
          yield* raise(place);
          asked.delete(place.id);
        })());
      }
    }
  }
  function drop(id) {
    const one = standing.get(id);
    if (!one) return;
    standing.delete(id);
    if (!one.far) return;
    strike(one);
    scene.remove(one.far);
    one.far.geometry.dispose();
    one.living?.dispose();
  }
  // The near form grows here, for `spare` milliseconds of a frame and one giant at a time. The far one stands
  // in for it until it is done.
  // `dark` is 0 at noon and 1 at night.
  function update(camera, hero, time = 0, dark = 1, spare = 3) {
    let busy = false;
    clock.value = time;
    for (const one of standing.values()) {
      if (!one.far) continue;
      const away = camera.position.distanceTo(one.far.position) / one.shape.high;
      if (away > leave) strike(one);
      else if (!one.near && !busy && (one.work || away < close)) {
        busy = true;
        one.work ??= build(one, true);
        const from = performance.now();
        let step;
        do step = one.work.next();
        while (!step.done && performance.now() - from < spare);
        if (step.done) {
          one.near = step.value;
          one.work = null;
          scene.add(one.near);
        }
      }
      one.far.visible = !one.near;
      one.living?.update(time, camera, dark);
    }
  }
  // Light the beacon, or let it go out.
  function light(id, on) {
    const one = standing.get(id);
    if (!one?.far || !one.shape.flame || on === !!one.living) return;
    if (on) one.living = blaze(scene, one.far.localToWorld(new T.Vector3(...one.shape.flame)),
      one.shape.flame[3]);
    else {
      one.living.dispose();
      one.living = null;
    }
  }
  return { raise, drop, follow, update, light, standing };
}

// The fire of a beacon: tongues of solid light that lean with the wind, a halo that stays a star at any
// distance, and a pillar of smoke that tells the way by day. Two draws, and no texture.
const glare = `
  #include <common>
  attribute float kind;
  uniform float time,size;
  uniform vec3 foot;
  varying vec2 spot;
  varying float age,sort;
  void main(){
    vec3 at=foot+instanceMatrix[3].xyz*size;
    sort=kind;
    age=0.;
    float wide=instanceMatrix[0].x*size;
    if(kind>.5){
      // Puffs climb, swell and drift. The number of the puff is its place in the pillar.
      age=fract(instanceMatrix[1].y+time*.018);
      at+=vec3(3.4*age*age+.12*sin(age*9.+instanceMatrix[1].y*40.),6.2*age,1.1*age*age+.1*cos(age*7.))*size;
      wide*=.6+2.6*age;
    }
    vec4 eye=viewMatrix*vec4(at,1.);
    if(kind<.5){
      wide=max(wide,-eye.z*.03);
      // The halo hangs before the tower and not in the middle of it, or whoever looks up sees it cut in two.
      float before=1.-min(.5,1.1*size/length(eye.xyz));
      eye.xyz*=before;
      wide*=before;
    }
    spot=position.xy*2.;
    eye.xy+=position.xy*wide;
    gl_Position=projectionMatrix*eye;
  }`;
const haloLight = `
  uniform vec3 hot,smoke;
  uniform float day;
  varying vec2 spot;
  varying float age,sort;
  void main(){
    float r=length(spot);
    if(r>1.) discard;
    if(sort<.5){
      float core=pow(1.-r,3.);
      float wash=.17*pow(1.-r,3.4);
      gl_FragColor=vec4(hot*(core*1.5+wash)*mix(1.,.16,day),(core+wash)*mix(.8,.12,day));
    }else{
      float lumps=.85+.15*sin(spot.x*5.+age*31.)*cos(spot.y*6.-age*17.);
      float veil=.5*smoothstep(0.,.05,age)*pow(1.-age,1.3)*lumps*(1.-smoothstep(.2,1.,r));
      // The fire lights the smoke from below, longest at night.
      vec3 body=smoke*(1.+.22*spot.y-.14*spot.x)+hot*.55*pow(max(0.,1.-age*4.),2.);
      gl_FragColor=vec4(body*veil,veil);
    }
  }`;
// A painter's flame: pale where one looks into its heart, orange at its rim, red at the tips.
const lick = `
  #include <common>
  uniform float time;
  attribute float own;
  varying vec3 facing,toward;
  varying float up;
  void main(){
    vec3 p=position;
    up=uv.y;
    float t=time*1.9+own*2.1;
    p.x+=(.045*sin(t+up*5.)+.03*sin(t*1.7+up*9.))*up*up*2.2;
    p.z+=.05*cos(t*.8+up*6.)*up*up*1.6;
    p.y*=1.+.05*sin(t*1.3)*up;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    facing=normalMatrix*normal;
    toward=-eye.xyz;
    gl_Position=projectionMatrix*eye;
  }`;
const flare = `
  uniform vec3 hot,deep,pale;
  varying vec3 facing,toward;
  varying float up;
  void main(){
    float heart=clamp(dot(normalize(facing),normalize(toward)),0.,1.);
    float glow=smoothstep(.25,.95,heart)*smoothstep(1.02,.2,up);
    vec3 c=mix(deep,hot,smoothstep(0.,.6,heart*(1.25-.75*up)));
    gl_FragColor=vec4(mix(c,pale*1.5,glow)*1.25,1.);
  }`;
function flameShape() {
  const points = [],
    bends = [],
    coords = [],
    own = [],
    index = [],
    [around, rows] = [14, 14];
  // One great tongue, two lesser ones that lean away from it, and a spark that has just torn loose.
  [[0, 0, 1, 1, 0], [0.13, 2.2, 0.56, 0.7, 0], [0.15, 4.9, 0.68, 0.74, 0],
      [0.12, 0.7, 0.4, 0.6, 0]].forEach(([out, a, high, wide, lift], n) => {
    const start = points.length / 3,
      r = (v) => 0.215 * wide * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v ** 0.62)) ** 1.15;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= around; i++) {
        const [v, q] = [j / rows, (i / around) * 2 * Math.PI],
          bend = 0.1 * Math.sin(v * 4.2 + n * 1.7) * v,
          reach = out * (1 + 0.9 * v);
        points.push(reach * Math.sin(a) + bend + r(v) * Math.sin(q), lift + high * v,
          reach * Math.cos(a) + r(v) * Math.cos(q));
        const slope = (r(Math.min(1, v + 0.01)) - r(Math.max(0, v - 0.01))) / (0.02 * high),
          l = Math.hypot(1, slope);
        bends.push(Math.sin(q) / l, -slope / l, Math.cos(q) / l);
        coords.push(i / around, v);
        own.push(n);
        if (i === around || j === rows) continue;
        const k = start + j * (around + 1) + i;
        index.push(k, k + 1, k + around + 1, k + around + 1, k + 1, k + around + 2);
      }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(bends, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  g.setAttribute('own', new T.Float32BufferAttribute(own, 1));
  g.setIndex(index);
  return g;
}
// `at` is where the wood lies, and `high` the metres of the flame. Whoever is far away sees it no smaller than the
// share `reach` of the distance: a fire on a low tower leads the way home like the great candle on its hill.
export function blaze(scene, at, high, reach = 0) {
  const color = (step) => ({ value: new T.Color(shade('made', 'flame', step)) }),
    time = { value: 0 };
  const body = new T.Mesh(flameShape(), new T.ShaderMaterial({
    uniforms: { time, deep: color(0), hot: color(1.4), pale: color(3) }, vertexShader: lick,
      fragmentShader: flare,
  }));
  body.position.copy(at);
  const puffs = 46,
    card = new T.PlaneGeometry(1, 1),
    kind = new Float32Array(puffs + 1).fill(1),
    m = new T.Matrix4();
  // The halo is drawn last, over the smoke.
  kind[puffs] = 0;
  card.setAttribute('kind', new T.InstancedBufferAttribute(kind, 1));
  const own = { time, size: { value: high }, foot: { value: at }, day: { value: 0 }, hot: color(1),
    smoke: { value: new T.Color() } };
  const veil = new T.InstancedMesh(card, new T.ShaderMaterial({
    uniforms: own, vertexShader: glare, fragmentShader: haloLight, transparent: true, depthWrite: false,
    // Smoke covers what is behind it, light only adds to it. One blending does both.
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  }), puffs + 1);
  for (let i = 0; i <= puffs; i++) {
    const halo = i === puffs;
    // Everything here is told in heights of the flame.
    m.makeScale(halo ? 3.6 : 0.5 + 0.2 * Math.sin(i * 2.7), i / puffs, 1);
    m.setPosition(halo ? 0 : 0.09 * Math.sin(i * 4.1), halo ? 0.4 : 0.85, halo ? 0 : 0.09 * Math.cos(i * 3.3));
    veil.setMatrixAt(i, m);
  }
  // Its shaders move flame and smoke, so the room that they need is told here, or they would be drawn also when they
  // burn behind the lens.
  body.geometry.computeBoundingSphere();
  body.geometry.boundingSphere.radius *= 1.4;
  veil.boundingSphere = new T.Sphere();
  body.userData.share = veil.userData.share = 'giants';
  scene.add(body, veil);
  return {
    // `dark` is 0 at noon and 1 at night.
    update(now, camera, dark = 1) {
      const away = camera.position.distanceTo(at),
        size = Math.hypot(high, away * reach);
      time.value = now;
      own.size.value = size;
      body.visible = veil.visible = away < lost;
      body.scale.setScalar(size);
      // From afar the halo grows with the distance.
      veil.boundingSphere.center.set(at.x + size * 1.5, at.y + size * 3.4, at.z + size * 0.4);
      veil.boundingSphere.radius = Math.max(size * 5.6, away * 0.03);
      own.day.value = 1 - dark;
      own.smoke.value.set(shade('made', 'linen', 2.4));
      if (scene.fog) own.smoke.value.lerp(scene.fog.color, 0.35).multiplyScalar(1 - 0.72 * dark);
    },
    dispose() {
      scene.remove(body, veil);
      for (const o of [body, veil]) {
        o.geometry.dispose();
        o.material.dispose();
      }
      veil.dispose();
    },
  };
}
