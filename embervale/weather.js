import * as T from './lib/three.module.min.js';
import { brushes, cells, ramp } from './brushes.js';
import { spriteCorners, cellCoord } from './spells.js';

// The living air of each place. A few layers of painted specks fill a box that travels with the camera.
// Every speck drifts, wraps and flutters on the GPU, so a snowstorm costs one draw call and no arithmetic here.
//   box      width and height of the volume in metres
//   rise     its floor above the ground
//   drift    steady wind in metres per second
//   sway     how far a speck wanders from its path
//   flap     turns per second of a tumbling leaf or wing
//   twinkle  how strongly it pulses
const layer = (cell, count, tints, options) => ({
  cell: cells[cell], count, tints, size: 0.12, box: [34, 9], rise: 0, drift: [0.25, 0, 0.12], sway: 0.6,
  flap: 0, roll: 0, twinkle: 0, add: 1, alpha: 1, gain: 1.1, tall: 1, ...options,
});
const motes = (tints, count = 110, more) =>
  layer('glow', count, tints, {
    size: 0.24,
    drift: [0.22, 0.1, 0.1],
    sway: 0.9,
    twinkle: 0.75,
    add: 0.72,
    alpha: 1.5,
    gain: 1.2,
    ...more,
  });
const leaves = (tints, count, more) =>
  layer('leaf', count, tints, {
    size: 0.3,
    box: [32, 10],
    drift: [0.95, -0.85, 0.5],
    sway: 1.1,
    flap: 0.62,
    roll: 0.9,
    add: 0,
    gain: 1.05,
    ...more,
  });
const butterflies = (tints, count = 9) =>
  layer('wings', count, tints, {
    size: 0.3,
    box: [30, 2.6],
    rise: 0.5,
    drift: [0.35, 0, 0.25],
    sway: 2.1,
    flap: 3.4,
    roll: 0.35,
    add: 0,
    gain: 0.82,
  });
const birds = layer('wings', 9, [0x2a2f52, 0x3a3358], {
  size: 1.05, box: [150, 9], rise: 21, drift: [
    4.6, 0, 1.7,
  ], sway: 1.6, flap: 1.35, add: 0, gain: 0.7, tall: 0.5,
});
const mist = (tints, count = 18, more) =>
  layer('mist', count, tints, {
    size: 11,
    box: [54, 3.2],
    rise: 0.1,
    drift: [0.5, 0, 0.2],
    sway: 1.2,
    add: 0.25,
    alpha: 0.3,
    gain: 0.8,
    ...more,
  });
const snow = (count, size, more) =>
  layer('glow', count, [0xffffff, 0xcfe6ff], {
    size,
    box: [26, 12],
    rise: -1,
    alpha: 2.2,
    drift: [0.9, -1.7, 0.45],
    sway: 0.75,
    add: 0.35,
    gain: 0.95,
    ...more,
  });

const gold = [0xffcf5c, 0xffe9a4],
  autumn = [0xd8481c, 0xf2a024];
// Two moods for every place: under the sun and under the moon.
const zones = [
  {
    day: [
      motes(gold),
      leaves(autumn, 34),
      butterflies([0xffb02e, 0x6aa8ff]),
      birds,
      mist([0xbfe6e2, 0xffe2c0], 8, { alpha: 0.14 }),
    ],
    night: [
      motes([0xd8ff6a, 0xffe27a], 70, { size: 0.27, twinkle: 1 }),
      leaves(autumn, 24),
      mist([0x5f7fd0, 0x7fb8c8], 14, { alpha: 0.2 }),
    ],
  },
  {
    day: [
      motes([0xffb948, 0xffe08c], 90),
      leaves([0x9c2408, 0xffd24a], 170),
      leaves([0xb8301c, 0xf07c1e], 44, { size: 0.42, drift: [1.5, -1.1, 0.7] }),
      birds,
      butterflies([0xff8a2a, 0xffd04a], 6),
    ],
    night: [
      motes([0xffc24a, 0xff9a3a], 60, { twinkle: 1 }),
      leaves([0x9c2408, 0xffc23a], 140),
      mist([0x7a6cc8, 0xc88a70], 12, { alpha: 0.18 }),
    ],
  },
  {
    day: [
      mist([0x8fded0, 0xc9f2e2], 30, { alpha: 0.4 }),
      motes([0x9dffd0, 0xe8ffb0], 80),
      motes([0xc6ff5a, 0x7dffb0], 34, { size: 0.33, box: [30, 3], rise: 0.4, twinkle: 1 }),
      layer('wings', 11, [0x3ff0d8, 0x58a0ff], {
        size: 0.2,
        box: [26, 2.2],
        rise: 0.4,
        drift: [0.6, 0, 0.4],
        sway: 1.8,
        flap: 6,
        add: 0.35,
        tall: 0.55,
      }),
    ],
    night: [
      mist([0x3f8fa4, 0x5fc4b8], 32, { alpha: 0.4 }),
      motes([0xd2ff4e, 0x86ffa2], 120, { size: 0.29, box: [34, 4], rise: 0.4, twinkle: 1 }),
      motes([0x5ae8ff, 0x7dffd8], 50),
    ],
  },
  {
    day: [
      layer('glow', 130, [0xff6a1c, 0xffb23c], {
        size: 0.22,
        drift: [0.8, 1.15, 0.3],
        sway: 0.8,
        twinkle: 0.9,
        gain: 1.3,
      }),
      layer('smoke', 190, [0x6d6470, 0x9a8d92], {
        size: 0.13,
        box: [30, 12],
        drift: [1.1, -0.42, 0.5],
        sway: 0.9,
        flap: 0.5,
        roll: 1,
        add: 0,
        gain: 0.75,
      }),
      mist([0xc2624a, 0x7a5a78], 14, { alpha: 0.24 }), birds,
    ],
    night: [
      layer('glow', 170, [0xff5a14, 0xffb23c], {
        size: 0.23,
        drift: [0.8, 1.2, 0.3],
        sway: 0.8,
        twinkle: 0.9,
        gain: 1.3,
      }),
      layer('smoke', 150, [0x5a5266, 0x7d7488], {
        size: 0.12,
        box: [30, 12],
        drift: [1.1, -0.42, 0.5],
        sway: 0.9,
        flap: 0.5,
        roll: 1,
        add: 0,
        gain: 0.7,
      }),
      mist([0x8a3a44, 0x4c3c74], 14, { alpha: 0.26 }),
    ],
  },
  {
    day: [
      motes([0xc07aff, 0xff9af0], 120, { size: 0.29, drift: [0.18, 0.32, 0.1] }),
      layer('petal', 44, [0xb45cf0, 0xff9ae0], {
        size: 0.24,
        box: [32, 10],
        drift: [0.7, -0.6, 0.4],
        sway: 1.1,
        flap: 0.7,
        roll: 1,
        add: 0.15,
      }),
      mist([0xb08cf0, 0xf0b4e0], 18, { alpha: 0.24 }),
      butterflies([0xd07aff, 0x7ad8ff], 9),
    ],
    night: [
      motes([0xb464ff, 0x6ad0ff], 150, { size: 0.3, drift: [0.18, 0.32, 0.1], twinkle: 1 }),
      layer('petal', 34, [0xb45cf0, 0xff9ae0], {
        size: 0.24,
        box: [32, 10],
        drift: [0.7, -0.6, 0.4],
        sway: 1.1,
        flap: 0.7,
        roll: 1,
        add: 0.3,
      }),
      mist([0x6a4cd0, 0x4c7ce0], 20, { alpha: 0.3 }),
    ],
  },
  {
    day: [
      snow(620, 0.13),
      snow(200, 0.16, { box: [20, 11], drift: [1.3, -2.1, 0.6] }),
      layer('flake', 40, [0xffffff, 0xbfe4ff], {
        size: 0.24,
        box: [18, 9],
        drift: [0.9, -1.2, 0.4],
        sway: 0.9,
        roll: 1,
        add: 0.5,
      }),
      mist([0xe6f2ff, 0xb8d4f4], 14, { alpha: 0.26, drift: [1.6, 0, 0.6] }),
    ],
    night: [
      snow(620, 0.13),
      snow(180, 0.16, { box: [20, 11], drift: [1.3, -2.1, 0.6] }),
      layer('flake', 34, [0xe6f6ff, 0x8fc8ff], {
        size: 0.24,
        box: [18, 9],
        drift: [0.9, -1.2, 0.4],
        sway: 0.9,
        roll: 1,
        add: 0.6,
      }),
      mist([0x7fa4e0, 0x5c7cd0], 14, { alpha: 0.24, drift: [1.6, 0, 0.6] }),
    ],
  },
];
const depths = {
  crypt: [
    layer('glow', 170, [0xb7a8c8, 0x8f8ab0], {
      size: 0.055,
      box: [24, 7],
      drift: [0.07, -0.05, 0.04],
      sway: 0.5,
      twinkle: 0.5,
      alpha: 0.8,
    }),
    motes([0x6affd0, 0x7aa8ff], 40, { size: 0.24, box: [24, 5], drift: [0.05, 0.3, 0.05], twinkle: 1 }),
    mist([0x4a9a90, 0x5a50a8], 20, { size: 8, box: [34, 1.7], alpha: 0.3 }),
  ],
  forge: [
    layer('streak', 90, [0xffa02c, 0xff5a14], {
      size: 0.2,
      box: [24, 8],
      drift: [0.35, 1.9, 0.2],
      sway: 0.45,
      twinkle: 0.9,
      gain: 1.4,
      roll: 1,
    }),
    layer('glow', 120, [0xff6a1c, 0xffc04a], {
      size: 0.17,
      box: [24, 7],
      drift: [0.2, 0.9, 0.1],
      sway: 0.6,
      twinkle: 0.9,
      gain: 1.3,
    }),
    mist([0x7a3020, 0x54324a], 12, { size: 9, box: [34, 6], rise: 1.4, alpha: 0.26, add: 0 }),
  ],
  ice: [
    layer('glint', 70, [0xe8fbff, 0x7fc8ff], {
      size: 0.24,
      box: [26, 7],
      drift: [0.05, -0.12, 0.05],
      sway: 0.4,
      twinkle: 1,
    }),
    snow(170, 0.055, { box: [26, 8], drift: [0.12, -0.45, 0.1] }),
    mist([0x9fd8ff, 0x6a9ce8], 18, { size: 8, box: [34, 1.8], alpha: 0.34 }),
  ],
};
const limit = 980,
  layers = 5;

export function weather(scene, g) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const geometry = spriteCorners();
  const seeds = new Float32Array(limit * 4).map(() => Math.random());
  const kind = new T.InstancedBufferAttribute(new Float32Array(limit), 1);
  geometry.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4));
  geometry.setAttribute('kind', kind);
  const vectors = () => Array.from({ length: layers }, () => new T.Vector4());
  const first = vectors(), // tint and opacity
    second = vectors(), // tint and wing beat
    wind = vectors(), // drift and sway
    volume = vectors(), // width, height, floor, size
    brush = vectors(), // cell, glow, gain, twinkle
    turn = vectors(); // roll, proportion
  const atlas = brushes().sprites;
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    premultipliedAlpha: true,
    side: T.DoubleSide,
    uniforms: {
      atlas: { value: atlas }, clock: { value: 0 }, focus: {
        value: new T.Vector3(),
      }, daylight: { value: 1 }, presence: { value: 0 },
      first: { value: first }, second: { value: second }, wind: { value: wind },
      volume: { value: volume }, brush: { value: brush }, turn: { value: turn },
    },
    vertexShader: `
      attribute vec4 seed;
      attribute float kind;
      uniform float clock,daylight,presence;
      uniform vec3 focus;
      uniform vec4 first[${layers}],second[${layers}],wind[${layers}],volume[${layers}],brush[${layers}],turn[${layers}];
      varying vec2 coord;
      varying vec4 paint;
      varying vec2 mixing;
      ${cellCoord}
      void main(){
        int i=int(kind+.5);
        vec3 box=vec3(volume[i].x,volume[i].y,volume[i].x);
        float own=.65+.7*seed.w,phase=seed.w*41.+seed.x*17.;
        vec3 p=seed.xyz*box+wind[i].xyz*clock*own;
        p+=wind[i].w*vec3(sin(clock*.61*own+phase),.55*sin(clock*.83*own+phase*1.7),cos(clock*.47*own+phase*2.3));
        // Wrap around the focus, then fade at the walls of the box so nothing pops in or out.
        vec3 origin=vec3(focus.x-box.x*.5,focus.y+volume[i].z,focus.z-box.z*.5);
        vec3 rel=mod(p-origin,box);
        vec3 edge=smoothstep(vec3(0.),vec3(.14),rel/box)*(1.-smoothstep(vec3(.86),vec3(1.),rel/box));
        vec4 eye=viewMatrix*vec4(origin+rel,1.);
        float size=volume[i].w*(.6+.8*seed.y);
        float near=smoothstep(size*.8+1.2,size*1.4+5.,-eye.z);
        float beat=clock*6.2832*second[i].w*own+phase;
        float flap=second[i].w>0.?.18+.82*abs(cos(beat)):1.;
        float angle=(turn[i].x>0.?turn[i].x*(sin(clock*.9*own+phase)+(seed.z-.5)*2.4):0.);
        vec2 corner=position.xy*vec2(flap,turn[i].y)*size;
        float s=sin(angle),c=cos(angle);
        eye.xy+=vec2(corner.x*c-corner.y*s,corner.x*s+corner.y*c);
        gl_Position=projectionMatrix*eye;
        coord=cellCoord(brush[i].x,position.xy);
        float pulse=.5+.5*sin(clock*(1.1+1.6*seed.x)+phase*3.);
        float glow=mix(1.,.2+1.2*pulse*pulse,brush[i].w);
        // Leaves and wings are lit by the sky. Motes and embers carry their own light.
        float lit=mix(daylight,1.,smoothstep(.2,.6,brush[i].y));
        paint=vec4(mix(first[i].rgb,second[i].rgb,seed.z)*lit,first[i].a*glow*near*edge.x*edge.y*edge.z*presence);
        mixing=brush[i].yz;
      }
    `,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec2 coord;
      varying vec4 paint;
      varying vec2 mixing;
      ${ramp}
      void main(){
        vec4 brush=texture2D(atlas,coord);
        // Past full strength a speck grows a solid heart, which is what makes snow read as snow.
        float a=min(1.,brush.a*paint.a);
        if(a<.004) discard;
        gl_FragColor=vec4(ramp(paint.rgb,brush.r,mixing.y)*a,a*(1.-mixing.x));
      }
    `,
  });
  material.map = atlas;
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  scene.add(mesh);
  const color = new T.Color(),
    ahead = new T.Vector3();
  let current = null,
    presence = 0,
    last = 0;
  function settle(list) {
    let n = 0;
    list.forEach((l, i) => {
      color.setHex(l.tints[0]);
      first[i].set(color.r, color.g, color.b, l.alpha);
      color.setHex(l.tints[1]);
      second[i].set(color.r, color.g, color.b, l.flap);
      wind[i].set(...l.drift, l.sway);
      volume[i].set(...l.box, l.rise, l.size);
      brush[i].set(l.cell, l.add, l.gain, l.twinkle);
      turn[i].set(l.roll, l.tall, 0, 0);
      const count = Math.ceil(l.count * (reduced.matches ? 0.4 : 1));
      for (let k = 0; k < count && n < limit; k++) kind.array[n++] = i;
    });
    kind.needsUpdate = true;
    geometry.instanceCount = n;
  }
  return (t, camera) => {
    const dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    const place = g.dungeon ? depths[g.dungeon.theme] : zones[g.zone.id][g.night ? 'night' : 'day'];
    // Let the old air clear before the new region's drifts in.
    presence = Math.min(1, Math.max(0, presence + (place === current ? dt : -dt) * 1.4));
    if (place !== current && presence === 0) {
      current = place;
      settle(place);
    }
    camera.getWorldDirection(ahead);
    const { focus, daylight, clock } = material.uniforms;
    focus.value.set(
      camera.position.x + ahead.x * 10,
      g.height(g.p.x, g.p.z) + (g.altitude || 0),
      camera.position.z + ahead.z * 10,
    );
    material.uniforms.presence.value = presence;
    daylight.value += ((g.night ? 0.34 : 1) - daylight.value) * Math.min(1, dt * 2);
    clock.value = t;
  };
}
