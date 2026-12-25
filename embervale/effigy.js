import * as T from './lib/three.module.min.js';
import {
  Carving,
  tube,
  shell,
  piping,
  carve,
  ball,
  limb,
  meld,
  gouge,
  ease,
  mix,
  clamp01,
} from './carving.js';
import { body, spirit, clock } from './monsterhide.js';
import { paint } from './monsterpaint.js';
import { recede } from './distance.js';
import { atOnce } from './steps.js';

// Keyframes in seconds after a blow, always starting and ending at rest.
export function beat(since, ...keys) {
  if (since < 0 || since >= keys[keys.length - 1][0]) return 0;
  let [from, value] = [0, 0];
  for (const [at, next] of keys) {
    if (since < at) return mix(value, next, ease((since - from) / (at - from)));
    [from, value] = [at, next];
  }
  return 0;
}

const skins = new Map();
const wardrobe = (tint, accent, burn) => {
  const key = [tint, accent, burn].join();
  if (!skins.has(key)) skins.set(key, { body: body(tint, accent, burn), spirit: spirit(accent) });
  return skins.get(key);
};
// One sculpture shared by every creature of its kind. Each instance owns only its joints.
//   joints  { name: [parent, x, y, z] }     sculpt(carving) models it standing at rest
//   act     moves the joints every frame     accent(tint) recolours the glow     burn  the colour it dies in
export function effigy({ joints, sculpt, act, accent = () => undefined, burn, finish, height = 2.4 }) {
  let cast;
  const names = Object.keys(joints);
  // In steps, for whoever has time (creatures.js).
  function* mould() {
    if (cast) return;
    const made = yield* new Carving(joints).shaped(sculpt, { height, ...finish });
    if (cast) return;
    made.inverses = names.map((n) =>
      new T.Matrix4().makeTranslation(-joints[n][1], -joints[n][2], -joints[n][3]),
    );
    made.solid.computeBoundingSphere();
    // Room for a raised weapon or a lunge, since the resting outline decides when to skip drawing.
    made.sphere = made.solid.boundingSphere.clone();
    made.sphere.radius *= 1.5;
    cast = made;
  }
  const build = (tint) => {
    atOnce(mould());
    const group = new T.Group(),
      b = {};
    for (const n of names) {
      const [parent, x, y, z] = joints[n];
      b[n] = new T.Bone();
      const from = joints[parent];
      b[n].home = new T.Vector3(x, y, z);
      if (from) {
        b[n].home.sub(new T.Vector3(from[1], from[2], from[3]));
        b[parent].add(b[n]);
      } else group.add(b[n]);
      b[n].position.copy(b[n].home);
    }
    const skeleton = new T.Skeleton(Object.values(b), cast.inverses),
      rest = new T.Matrix4();
    const worn = wardrobe(tint, accent(tint), burn);
    const wrap = (geometry, material) => {
      const mesh = new T.SkinnedMesh(geometry, material);
      mesh.bind(skeleton, rest);
      mesh.boundingSphere = cast.sphere;
      group.add(mesh);
      return mesh;
    };
    const flesh = wrap(cast.solid, worn.body);
    flesh.castShadow = flesh.receiveShadow = true;
    recede(flesh);
    const aura = cast.aura && wrap(cast.aura, worn.spirit);
    if (aura) {
      aura.renderOrder = 2;
      // The world switches shadows on by distance for every mesh, but light itself casts none.
      Object.defineProperty(aura, 'castShadow', { get: () => false, set() {} });
    }
    const mood = { walk: 0, cast: 0, last: null };
    group.userData.height = height;
    group.userData.pose = (t, moving, since = 9, casting = false) => {
      clock.value = performance.now() / 1000;
      const dt = mood.last === null ? 1 : Math.min(0.1, Math.abs(t - mood.last));
      mood.last = t;
      const blend = Math.min(1, dt * 9);
      mood.walk += (Number(moving) - mood.walk) * blend;
      mood.cast += (Number(casting) - mood.cast) * blend;
      const fall = clamp01(group.userData.fall ?? 0);
      for (const n of names) {
        b[n].position.copy(b[n].home);
        b[n].rotation.set(0, 0, 0);
        b[n].scale.setScalar(1);
      }
      act({ b, t, walk: mood.walk, cast: mood.cast, since, fall, still: 1 - mood.walk });
      // The fallen are singed and holed on their own copy of the paint, so their neighbours stay whole.
      // They never vanish: the game leaves them lying until they are looted.
      if (fall && flesh.material === worn.body) {
        flesh.material = body(tint, accent(tint), burn);
        if (aura) aura.material = spirit(accent(tint));
      } else if (!fall && flesh.material !== worn.body) {
        flesh.material.dispose();
        flesh.material = worn.body;
        if (aura) {
          aura.material.dispose();
          aura.material = worn.spirit;
        }
      }
      if (fall) {
        flesh.material.userData.fall.value = ease((fall - 0.3) / 0.7);
        if (aura) aura.material.userData.fade.value = 1 - ease(fall / 0.8);
      }
    };
    group.userData.pose(0, false);
    return group;
  };
  return Object.assign(build, { mould });
}

// Knees, elbows and hips for anything that walks upright. `long` is the stride in radians.
export function stride(b, t, walk, { pace = 8.6, long = 0.62, knee = 'shin' } = {}) {
  const g = t * pace;
  for (const s of [1, -1]) {
    const side = s > 0 ? '+' : '-';
    b['thigh' + side].rotation.x += -Math.sin(g) * s * long * walk;
    if (b[knee + side]) b[knee + side].rotation.x += Math.max(0, Math.cos(g) * s) * long * 1.5 * walk;
  }
  return g;
}

const mixed = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const spike = (a, b, r, opts = {}) =>
  tube(
    [
      [...a, r, r, 0.7],
      [...mixed(a, b, 0.5), r * 0.66, r * 0.66, 1],
      [...b, 0, 0, 1.35],
    ],
    { sides: 6, open: true, ...opts },
  );
export const bead = (r) =>
  tube(
    [
      [0, -r, 0, 0],
      [0, -r * 0.6, 0, r * 0.8],
      [0, 0, 0, r],
      [0, r * 0.6, 0, r * 0.8],
      [0, r, 0, 0],
    ],
    { sides: 6 },
  );
// A long bone with swollen joints at either end.
export const longBone = (a, b, r, sides = 6) => {
  const at = (k, w) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), w * r, w * r];
  return tube(
    [
      at(0, 0.9),
      at(0.05, 1.7),
      at(0.13, 1.45),
      at(0.24, 0.85),
      at(0.55, 0.75),
      at(0.8, 0.9),
      at(0.92, 1.6),
      at(1, 1),
    ],
    { sides },
  );
};

// A caricature skull, half a metre tall: heavy brow, deep sockets, broad cheekbones and a separate jaw.
const craniums = {};
const cranium = (step) => ({
  top: carve(
    gouge(
      0.024,
      meld(
        0.045,
        ball(0, 0.085, -0.045, 0.215, 0.2, 0.245),
        ball(0.1, 0.09, 0.075, 0.13, 0.11, 0.11),
        limb(0, 0.035, 0.185, 0.165, 0.062, 0.115, 0.042, 0.038),
        limb(0.175, -0.062, 0.09, 0.095, -0.105, 0.155, 0.04, 0.034),
        limb(0.175, -0.062, 0.09, 0.2, -0.03, -0.045, 0.034, 0.03),
        ball(0, -0.13, 0.125, 0.1, 0.075, 0.09),
        limb(0, 0.0, 0.2, 0, -0.045, 0.215, 0.026, 0.02),
      ),
      ball(0.092, -0.024, 0.215, 0.066, 0.052, 0.11),
      ball(0.022, -0.085, 0.235, 0.022, 0.036, 0.06),
      ball(0.255, 0.03, 0.06, 0.05, 0.09, 0.1),
    ),
    step,
    [0.24, -0.23, 0.3, -0.31, 0.27],
  ),
  jaw: carve(
    meld(
      0.03,
      limb(0.165, -0.07, 0, 0.135, -0.2, 0.045, 0.028, 0.034),
      limb(0.135, -0.2, 0.045, 0.05, -0.255, 0.17, 0.036, 0.042),
      limb(0, -0.255, 0.185, 0.05, -0.255, 0.17, 0.045),
    ),
    step,
    [0.21, -0.31, -0.03, -0.05, 0.25],
  ),
});
export function skull(
  c,
  {
    at,
    size = 1,
    bone = 'head',
    jaw = 'jaw',
    tint = 0xf6dfba,
    eye,
    glow = 1.6,
    teeth = true,
    halo = 0.13,
    fine = 0.055,
  },
) {
  const step = size < 0.6 ? 0.06 : fine,
    form = (craniums[step] ??= cranium(step));
  const spread = { at, size, tint, tri: 1.6 };
  const socket = (col, x, y, z) => {
    const hole = Math.min(
      Math.hypot((Math.abs(x) - 0.092) / 1.25, y + 0.024, (z - 0.19) * 0.45),
      Math.hypot(x, y + 0.085, (z - 0.22) * 0.5) + 0.022,
    );
    col.multiplyScalar(mix(0.05, 1, ease((hole - 0.04) / 0.03)) * (y > 0.12 ? 1.08 : 1));
  };
  c.add(form.top, { ...spread, tile: paint.bone, c: tint, bone, dye: socket });
  if (jaw) c.add(form.jaw, { ...spread, tile: paint.bone, c: tint, bone: jaw });
  const place = (x, y, z) => [at[0] + x * size, at[1] + y * size, at[2] + z * size];
  if (teeth)
    c.both((side) => {
      for (let i = 0; i < 3; i++) {
        const x = 0.018 + i * 0.033,
          z = 0.205 - i * i * 0.012;
        c.add(spike([x, -0.165, z], [x, -0.222, z + 0.004], 0.0165, { sides: 4 }), {
          tile: paint.bone,
          c: tint,
          bone,
          at,
          size,
          side,
        });
        if (jaw)
          c.add(spike([x, -0.232, z + 0.005], [x, -0.183, z + 0.012], 0.015, { sides: 4 }), {
            tile: paint.bone,
            c: tint,
            bone: jaw,
            at,
            size,
            side,
          });
      }
    });
  if (eye !== undefined)
    for (const s of [1, -1]) {
      c.add(bead(0.025), {
        tile: paint.bone,
        c: eye,
        bone,
        glow,
        at: place(s * 0.09, -0.024, 0.15),
        size,
      });
      c.spark(0, bone, place(s * 0.09, -0.024, 0.2), halo * size, eye);
    }
}

// Four hooked fingers and a thumb. `curl` closes them round a hilt.
export function talons(
  c,
  { side, bone, at, size = 1, curl = 0.5, tile = paint.bone, tint = 0xffffff, nail, thick = 1 },
) {
  const opts = { side, bone, tile, c: tint };
  const p = (x, y, z) => [at[0] + x * size, at[1] + y * size, at[2] + z * size];
  c.add(
    tube(
      [
        [...p(0, 0.05, 0), 0.05 * size, 0.045 * size],
        [...p(0, -0.05, 0.01), 0.075 * size, 0.045 * size],
        [...p(0, -0.12, 0.02), 0.07 * size, 0.035 * size],
      ],
      { sides: 7 },
    ),
    opts,
  );
  for (let i = 0; i < 5; i++) {
    const thumb = i === 4,
      k = thumb ? 0 : i - 1.5,
      long = thumb ? 0.8 : [0.88, 1.05, 1.04, 0.86][i],
      r = 0.019 * size * thick * (thumb ? 1.15 : 1),
      inward = thumb ? -0.4 : 1;
    // Fingers hang down the outside of the palm, fanning apart when open and folding in when closed.
    const fan = (n) => (thumb ? 0.06 + 0.03 * n : k * (0.046 + 0.034 * n * (1 - curl))),
      a = p(thumb ? -0.06 : 0.015, thumb ? -0.03 : -0.11, fan(0)),
      b = p(0.05 * (1 - curl) * inward, (thumb ? -0.1 : -0.11) - 0.12 * long, fan(1)),
      d = p(
        -0.11 * curl * inward,
        (thumb ? -0.17 : -0.2) - 0.11 * long + 0.1 * curl,
        fan(2) + 0.02 * (1 - curl),
      ),
      e = p(
        -0.17 * curl * inward - 0.02,
        (thumb ? -0.22 : -0.25) - 0.17 * long + 0.26 * curl,
        fan(3) + 0.05 * (1 - curl),
      );
    c.add(
      tube(
        [
          [...a, r],
          [...mixed(a, b, 0.5), r * 0.72],
          [...b, r * 1.2],
          [...mixed(b, d, 0.55), r * 0.7],
          [...d, r],
        ],
        { sides: 4, open: true },
      ),
      opts,
    );
    c.add(spike(d, e, r * 1.15, { sides: 4 }), nail === undefined ? opts : { ...opts, c: nail });
  }
}

// Overlapping lames cupped over the left shoulder, each edged with metal piping.
export function pauldron(
  c,
  {
    side,
    bone,
    at,
    r,
    lames = 3,
    tile = paint.plate,
    tint = 0xffffff,
    trim = 0xffffff,
    wrap = 1.5,
    squash = 0.82,
    trimTile = paint.gold,
    pipe = 0.018,
    tilt = 0,
    flare = 0.1,
  },
) {
  for (let i = lames - 1; i >= 0; i--) {
    const cup = (u, v) => {
      const a = Math.PI / 2 + u * wrap * (1 - 0.1 * i),
        polar = 0.1 + i * 0.4 + v * (i ? 0.52 : 0.95),
        k = r * (1 - 0.035 * i + flare * v * v),
        dip = 0.13 * r * (1 - u * u) * v;
      return [
        Math.sin(polar) * Math.sin(a) * k,
        Math.cos(polar) * k * squash - dip,
        Math.sin(polar) * Math.cos(a) * k * 1.06,
      ];
    };
    const spot = { side, bone, at, turn: [0, 0, tilt] };
    c.add(shell(cup, { nu: 8, nv: 3, thick: r * 0.05 }), { ...spot, tile, c: tint });
    c.add(piping(cup, pipe, { nu: 8, nv: 3, sides: 3 }), { ...spot, tile: trimTile, c: trim });
  }
}
// Tattered lower edges: long points of uneven length.
export const rag = (u, n, seed = 0) => {
  const k = (u + 1) * 0.5 * n,
    i = Math.floor(k),
    s = Math.sin((i + seed) * 91.7) * 437.58;
  return (1 - Math.abs((k - i) * 2 - 1)) * (0.45 + 0.55 * (s - Math.floor(s)));
};
