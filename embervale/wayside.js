// What lies about at the end of a road, whether something has closed it (closings.js) or it goes on into the
// land (thresholds.js): lamps, notices, crates, wrecked carts and heaps of stone.
import * as T from './lib/three.module.min.js';
import { ink, glow, plain, snowy } from './masonry.js';
import { surface } from './paint.js';
import { ripples } from './waters.js';
import { broken } from './rubble.js';
import { dyes } from './tables/thresholds.js';

const { sin, cos, PI } = Math;
const { oak, pale, iron } = ink;
const scale = new T.Matrix4();
export const pick = (y, list) => list[Math.floor(y.rand() * list.length)];

export function lantern(y, x, h, z, tint) {
  y.part('eaves', iron, x, h + 0.33, z, 0.44, 0.2, 0.44, 0, 0.78, 0, plain);
  y.part('ball', tint, x, h, z, 0.33, 0.48, 0.33, 0, 0, 0, glow);
  y.part('eaves', iron, x, h - 0.29, z, 0.36, 0.12, 0.36, 0, 0.78, 0, plain);
  y.light(x, h, z, tint);
}
export function lampPost(y, x, z, base, tint, lean = 0) {
  y.at(x, base, z, 0, () => {
    y.sweep([[0, -0.8, 0, 0.13], [0, 1.6, 0, 0.11], [0, 3.1, 0, 0.09]], oak, { tile: surface.wood });
    y.sweep([[-0.05, 2.9, 0, 0.07], [0.35, 3.12, 0, 0.06], [0.72, 3, 0, 0.05]], oak, { tile: surface.wood });
    lantern(y, 0.72, 2.6, 0, tint);
  }, 1, lean * 0.6, lean);
}
// A board nailed to a stake: the road is closed.
export function notice(y, x, z, base, yaw, cloth) {
  y.at(x, base, z, yaw, () => {
    y.strut([0, -0.5, 0], [0.04, 2, 0], 0.16, 0.16, oak);
    y.part('beam', pale, 0.02, 1.62, -0.12, 1.5, 0.62, 0.09, 0, 0, 0.05, surface.wood);
    y.part('beam', cloth, 0.02, 1.62, -0.18, 0.94, 0.13, 0.03, 0, 0, 0.72, plain);
    y.part('beam', cloth, 0.02, 1.62, -0.185, 0.94, 0.13, 0.03, 0, 0, -0.62, plain);
  });
}
export function crate(y, x, h, z, s, yaw) {
  y.at(x, h, z, yaw, () => {
    y.box(dyes.box, 0, 0, 0, s, s, s, { tile: surface.wood });
    for (const e of [-1, 1])
      for (const v of [0.06, 0.94]) {
        y.part('beam', oak, 0, s * v, (e * s) / 2, s * 1.06, 0.12, 0.09);
        y.part('beam', oak, (e * s) / 2, s * v, 0, 0.09, 0.12, s * 1.06);
      }
  });
}
export function barrel(y, x, h, z, s = 1, roll = 0) {
  y.at(x, h, z, 0.4 * x, () => {
    y.drum(dyes.cask, 0, 0, [[0, 0.32], [0.3, 0.42], [0.66, 0.42], [0.96, 0.32], [0.97, 0.02]], {
      tile: surface.wood,
      sides: 12,
    });
    for (const [v, r] of [[0.2, 0.41], [0.74, 0.42]])
      y.drum(iron, 0, 0, [[v, r], [v + 0.09, r]], { tile: plain, sides: 12 });
  }, s, 0, roll);
}
export function wheel(y, x, h, z, yaw, pitch, r = 0.62) {
  y.at(x, h, z, yaw, () => {
    const rim = [];
    for (let k = 0; k <= 14; k++) rim.push([r * cos((k * PI) / 7), r * sin((k * PI) / 7), 0, 0.07]);
    y.sweep(rim, dyes.rim, { tile: surface.wood });
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 4;
      y.strut([-r * cos(a), -r * sin(a), 0], [r * cos(a), r * sin(a), 0], 0.08, 0.08, dyes.log);
    }
    y.part('ball', iron, 0, 0, 0, 0.26, 0.26, 0.24, 0, 0, 0, plain);
  }, 1, pitch);
}
// A cart that did not make it.
export function wreck(y, x, z, base, yaw, roll, load) {
  y.at(x, base, z, yaw, () => {
    for (let k = 0; k < 6; k++)
      y.part('beam', dyes.cart[k % 2], -0.62 + k * 0.25, 0.72, 0, 0.23, 0.09, 2.6);
    for (const s of [-1, 1]) {
      for (const v of [0.95, 1.24]) y.part('beam', dyes.rail, s * 0.8, v, 0.05, 0.08, 0.24, 2.6, 0.02 * s);
      for (const e of [-1.2, 0, 1.2]) y.strut([s * 0.84, 0.6, e], [s * 0.9, 1.45, e], 0.1, 0.1, oak);
      y.strut([s * 0.5, 0.66, -1.2], [s * 0.42, 0.24, -3.1], 0.11, 0.11, oak);
    }
    wheel(y, 0.98, 0.6, 0.3, PI / 2, 0);
    wheel(y, -1.35, 0.12, 0.8, 0.3, PI / 2 - 0.12);
    if (load) {
      barrel(y, 0.3, 0.78, 0.6, 0.72);
      y.at(
        -0.25,
        1.05,
        -0.3,
        0.2,
        () => y.box(dyes.sack, 0, -0.28, 0, 0.8, 0.5, 0.6, {
          tile: surface.fabric,
          top: [0.5, 0.36],
          bulge: 0.1,
        }),
      );
    }
  }, 1, 0, roll);
}
// Stones heaped over the road, wide at the foot and lower towards the sides.
export function heap(y, g, { from, to, half, tall, tints, count, white }) {
  const crest = (x, z) => {
    const u = (z - from) / (to - from);
    return u < 0 || u > 1
      ? 0
      : tall * sin(PI * u ** 0.72) ** 0.8 * (1 - 0.45 * (x / half) ** 2) * (0.85 + 0.15 * sin(x * 1.3 + z));
  };
  // Rubble and earth fill the heap, so no light shines through between the stones.
  const mound = (u, v) => {
    const x = (u - 0.5) * 2.3 * half,
      z = from + (to - from) * v;
    return [-x, g(-x, z) - 0.4 + crest(x, z) * 0.74 + 0.16 * sin(x * 2.3 + z * 1.7) * sin(z * 2.9 - x), z];
  };
  y.sheet(mound, white ? dyes.snow : tints[0], white ? snowy : surface.dirt, {
    across: 6,
    rise: 5,
    sub: [4, 3],
    crop: [0.04, 0.04, 0.96, 0.96],
  });
  const stone = (grade, k, x, h, z, s) => y.at(x, h, z, y.rand() * 6.28, () =>
    y.pour(broken(grade, k), pick(y, tints), scale.makeScale(s * 1.15, s, s), surface.rock,
      grade === 'chip' ? y.fittings : grade === 'stone' ? y.loose : y.indices),
  1, (y.rand() - 0.5) * 0.9, (y.rand() - 0.5) * 0.9);
  // A few great blocks carry the heap, stones that a man could roll fill it, and chips have run out over the
  // road. From afar only the blocks are there.
  const blocks = Math.ceil(count * 0.42);
  for (let k = 0; k < count * 1.9; k++) {
    const big = k < blocks,
      x = (big ? 2 * ((k * 0.618) % 1) - 1 : y.rand() * 2 - 1) * half * 0.98,
      z = from + (to - from) * (big ? 0.05 + 0.6 * ((k * 0.382 + 0.2) % 1) : 0.01 + 0.62 * y.rand()),
      top = crest(-x, z),
      s = (big ? 1.6 + 1.5 * y.rand() : 0.7 + 0.6 * y.rand()) * (0.6 + 0.5 * (top / tall));
    stone(big ? 'block' : 'stone', k, x, g(x, z) - 0.2 + top * 0.86 + s * (big ? 0.12 : 0.2), z, s);
    // The wind has packed snow behind the stones.
    if (white && k % 4 === 1) y.part(
      'drift', dyes.snow, x + 0.6, g(x, z) - 0.35 + top * 0.8, z + 0.3 * s, 1.9, 0.8, 1.5, -0.4, k, 0, snowy
    );
  }
  for (let k = 0; k < count * 2.4; k++) {
    const x = (y.rand() * 2 - 1) * half,
      far = y.rand() ** 1.7,
      z = from + 0.5 - 2.7 * far,
      s = (0.2 + 0.42 * y.rand() ** 2) * (1.15 - 0.5 * far);
    stone('chip', k, x, g(x, z) + s * 0.16, z, s);
  }
}
// A course of masonry whose top is broken off in steps.
export function ruin(y, color, x0, x1, z, foot, tops, deep) {
  const w = (x1 - x0) / tops.length;
  tops.forEach((top, k) => y.box(
    color,
    x0 + (k + 0.5) * w,
    foot,
    z,
    w + 0.02,
    top - foot,
    deep - 0.05 * (k % 2),
    { tile: surface.wall, cell: 1.4 },
  ));
}

// Moving light on a flat piece, such as the seal of the Violet Reach. `body` is what its shader paints.
export function radiance(clock, body, solid) {
  return new T.ShaderMaterial({
    transparent: !solid,
    depthWrite: solid,
    side: T.DoubleSide,
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock, ripples: { value: ripples() } },
    vertexShader: `varying vec2 at;
      #include <fog_pars_vertex>
      void main(){
        at=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 at; uniform float clock; uniform sampler2D ripples;
      #include <fog_pars_fragment>
      void main(){ ${body}
      #include <fog_fragment>
      }`,
  });
}
