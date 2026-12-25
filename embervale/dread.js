import { tube, shell, piping, carve, ball, meld, gouge, ease, hash, rock, shard } from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, spike, rag, bead } from './effigy.js';
import { skeletonWarrior, warrior, boneMage, mage, lantern } from './undead.js';
import { frostWraith, wraith } from './wraith.js';
import { monarch, king } from './lich.js';
import { fireElemental, blaze } from './embers.js';

// The lords of the dungeons. Each starts from the body of its kind and carries what its name promises.
export const dread = {};
const { plate, steel, gold, cloth, rock: stone, magma, ice, rust, rune, leather } = paint;
const circle = (n, form) => Array.from({ length: n + 1 }, (_, i) => form((i / n) * Math.PI * 2, i));

// Morth buried a kingdom. He guards himself with a gravestone and wears a stretch of the churchyard fence.
const lamp = 0x8dffa0;
dread.Morth = effigy({
  ...warrior,
  height: 3,
  accent: () => lamp,
  sculpt(c) {
    skeletonWarrior(c);
    const slab = (u, v) => {
      const y = 0.72 - 1.36 * v,
        arch = v < 0.22 ? Math.sqrt(1 - (1 - v / 0.22) ** 2) : 1,
        chip = u > 0.5 && v > 0.8 ? 0.16 * (u - 0.5) * (v - 0.8) * 10 : 0;
      return [0.07 + 0.03 * (1 - u * u), y, -u * 0.43 * (0.35 + 0.65 * arch) + chip];
    };
    const held = { bone: 'fore+', at: [0.68, 1.16, 0.05], turn: [1.4, -0.35, 0] };
    // Leaned back by as much as his arm leans it forward, so that the stone stands upright.
    c.add(shell(slab, { nu: 8, nv: 10, thick: 0.13 }), { ...held, tile: stone, c: 0xa4a6b8, uv: [1, 1.5] });
    const rim = (u, v) => {
      const [x, y, z] = slab(u, v);
      return [x + 0.02, y, z];
    };
    c.add(piping(rim, 0.035, { nu: 8, nv: 10, sides: 5 }), { ...held, tile: stone, c: 0x8a8ca4 });
    for (const [y, w] of [[0.3, 0.45], [-0.46, 0.46]]) // prettier-ignore
      c.add(
        tube(
          [
            [0.05, y, -w, 0.03, 0.05], [0.13, y, -w * 0.5, 0.025, 0.05], [0.15, y, 0, 0.025, 0.05],
            [0.13, y, w * 0.5, 0.025, 0.05], [0.05, y, w, 0.03, 0.05],
          ],
          { sides: 4, ref: [0, 1, 0] }
        ),
        { ...held, tile: rust }
      );
    const relief = gouge(
      0.02,
      meld(0.05, ball(0, 0.02, 0, 0.09, 0.15, 0.14), ball(0.02, -0.12, 0, 0.07, 0.08, 0.085)),
      ball(0.1, 0.0, 0.058, 0.07, 0.042, 0.036),
      ball(0.1, 0.0, -0.058, 0.07, 0.042, 0.036),
    );
    c.add(
      () => carve(relief, 0.05, [0.12, -0.24, 0.2, -0.1, 0.2]).translate(0.1, 0.4, 0),
      { ...held, tile: stone, c: 0xd8d8e4 }
    );
    for (const s of [1, -1])
      c.add(bead(0.034).translate(0.165, 0.41, s * 0.058), { ...held, tile: ice, c: lamp, glow: 1.6 });
    // An epitaph nobody can read any more, still alight.
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 4; k++)
        c.add(
          tube(
            [
              [0.125, -0.12 - i * 0.1, -0.2 + k * 0.13, 0.012, 0.018],
              [0.125, -0.12 - i * 0.1 + 0.03 * (hash(i * 4 + k) - 0.5), -0.12 + k * 0.13, 0.012, 0.016],
            ],
            { sides: 4 }
          ),
          { ...held, tile: ice, c: lamp, glow: 1.2 }
        );
    // The maul: a block of tomb wall, bound with iron.
    const hand = { bone: 'hand-', at: [-0.555, 0.8, 0.09] };
    c.add(
      tube([[0, 0, -0.55, 0.034], [0, 0, 0.3, 0.032], [0, 0, 1.12, 0.038]], { sides: 6, ref: [0, 1, 0] }),
      { ...hand, tile: paint.bark, c: 0xb09a98 }
    );
    c.add(
      tube(
        [
          [0, -0.36, 1.06, 0.15, 0.17], [0, -0.33, 1.06, 0.19, 0.21], [0, 0.33, 1.06, 0.19, 0.21],
          [0, 0.36, 1.06, 0.15, 0.17],
        ],
        { sides: 4, ref: [1, 1, 0] }
      ),
      { ...hand, tile: stone, c: 0x9a9cb0 }
    );
    for (const y of [-0.24, 0.24])
      c.add(
        tube(
          [[0, y - 0.04, 1.06, 0.205, 0.225], [0, y + 0.04, 1.06, 0.205, 0.225]], { sides: 4, ref: [1, 1, 0] }
        ),
        { ...hand, tile: rust }
      );
    c.add(
      tube([[0, 0, 0.92, 0.07], [0, 0, 1.24, 0.06], [0, 0, 1.42, 0]], { sides: 6, ref: [0, 1, 0] }),
      { ...hand, tile: rust }
    );
    c.add(
      tube([[0, 0, -0.55, 0.02], [0, 0, -0.62, 0.06], [0, 0, -0.7, 0]], { sides: 6, ref: [0, 1, 0] }),
      { ...hand, tile: gold, c: 0xb29a7c }
    );
    // Five railings on his back, one of them broken off.
    [-0.44, -0.22, 0, 0.22, 0.44].forEach((x, i) => {
      const top = [2.62, 2.86, 2.95, 2.3, 2.6][i],
        lean = x * 0.42,
        at = (y, r, k = 0) => [x + lean * (y - 1.4), y, -0.33 - 0.06 * (y - 1.4) + k, r];
      c.add(tube([at(1.02, 0.026), at(top - 0.2, 0.026)], { sides: 5 }), { tile: rust, bone: 'chest' });
      if (i !== 3)
        c.add(
          tube(
            [
              at(top - 0.24, 0.02), at(top - 0.2, 0.05), at(top - 0.14, 0.024), at(top - 0.08, 0.062),
              at(top + 0.12, 0),
            ],
            { sides: 4 }
          ),
          { tile: rust, bone: 'chest' }
        );
    });
    for (const [y, w] of [[1.36, 0.5], [2.1, 0.62]]) // prettier-ignore
      c.add(
        tube(
          [[-w, y, -0.3 - 0.06 * (y - 1.4), 0.022, 0.034], [w, y, -0.3 - 0.06 * (y - 1.4), 0.022, 0.034]],
          { sides: 4 }
        ),
        { tile: rust, bone: 'chest' }
      );
    lantern(c, 'chest', [-0.62, 1.86, -0.36], 0.1, lamp);
    // His shroud, green with the damp of six hundred years.
    const shroud = (u, v) => [
      -u * (0.34 + 0.26 * v),
      1.78 - 1.5 * v + 0.34 * v ** 3 * rag(u, 7, 3),
      -0.24 - 0.2 * v - 0.08 * Math.cos(u * 1.5) + 0.05 * v * Math.cos(u * 11),
    ];
    c.add(
      shell(shroud, { nu: 20, nv: 8 }),
      {
        tile: cloth, c: 0x3f6a58, bone: ['chest', 'hips'], soft: 0.5,
        sway: (p) => 0.05 * Math.max(0, 1.7 - p.y),
      }
    );
  },
});

// The Lantern Widow, in black, with a comb of candles; the lights of those she waited for circle her.
const amber = 0xffc266;
dread['Lantern Widow'] = effigy({
  ...mage,
  height: 3.1,
  joints: { ...mage.joints, ring: ['root', 0, 1.35, 0] },
  sculpt(c) {
    boneMage(c, { violet: 0x3a2f5c, dark: 0x1c1830, bright: 0x5a4a86, light: amber });
    const mourning = (u, v) => {
      const a = Math.PI + u * (1.75 - 0.35 * v),
        r = v < 0.16 ? Math.sin((v / 0.16) * 1.57) * 0.42 : 0.42 + 0.3 * ((v - 0.16) / 0.84) ** 1.3;
      return [
        Math.sin(a) * r * (1 + 0.05 * v * Math.cos(u * 15)),
        2.62 - 0.3 * Math.min(1, v / 0.16) ** 2 - 2.18 * Math.max(0, (v - 0.16) / 0.84) + 0.36 * v ** 4 *
          rag(u, 11, 6),
        Math.cos(a) * r - 0.06 - 0.16 * v * v,
      ];
    };
    const drift = (p) => 0.06 * Math.max(0, (2.2 - p.y) / 2) ** 2;
    const down = ['head', 'chest', 'hips', 'skirt', 'hem'];
    // Two worn bands of violet, one at the shoulder and one over the hem.
    const lace = (col, x, y) => {
      const band = Math.max(ease(1 - Math.abs(y - 0.62) / 0.17), 0.6 * ease(1 - Math.abs(y - 1.95) / 0.15));
      col.lerp(col.clone().setHex(0xa88ce0), 0.8 * band);
    };
    c.add(
      shell(mourning, { nu: 24, nv: 13, repeat: [4, 2] }),
      { tile: cloth, c: 0x2a2440, bone: down, soft: 0.3, sway: drift, dye: lace }
    );
    c.add(
      piping(mourning, 0.015, { nu: 24, nv: 13 }),
      { tile: steel, c: 0xb8b4d8, bone: down, soft: 0.3, sway: drift }
    );
    // The comb, five teeth high, a candle on every tooth.
    c.add(
      tube(
        circle(
          12, (a) => [Math.sin(a) * 0.3, 2.45 + 0.02 * Math.cos(a), Math.cos(a) * 0.3 + 0.02, 0.026, 0.05]
        ),
        { sides: 5, ref: [0, 1, 0] }
      ),
      { tile: gold, bone: 'head' }
    );
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.52,
        [s, k] = [Math.sin(a), Math.cos(a)],
        tall = 0.42 - 0.07 * Math.abs(i),
        p = (up, out, r) => [s * (0.29 + out), 2.46 + up, k * (0.29 + out) + 0.02, r];
      c.add(
        tube(
          [p(0, 0, 0.05), p(tall * 0.5, 0.03, 0.022), p(tall * 0.8, 0.05, 0.03), p(tall, 0.05, 0.065)],
          { sides: 5 }
        ),
        { tile: gold, bone: 'head' }
      );
      c.add(
        tube([p(tall, 0.05, 0.04), p(tall + 0.17, 0.05, 0.034), p(tall + 0.18, 0.05, 0)], { sides: 6 }),
        { tile: paint.bone, c: 0xfff0d8, bone: 'head', glow: 0.25 }
      );
      const [x, y, z] = p(tall + 0.25, 0.05, 0);
      c.spark(1, 'head', [x, y, z], 0.13, amber, { rise: 0.12, rate: 1.1, seed: i + 9 });
      c.spark(0, 'head', [x, y, z], 0.26, 0xa86a20);
    }
    // A crook instead of a staff, and in it the great lantern.
    const [x, z] = [-0.545, 0.15];
    c.add(
      tube(
        [
          [x, -0.05, z, 0.022], [x + 0.01, 0.9, z, 0.034], [x, 2.2, z, 0.036], [x - 0.02, 2.62, z, 0.036],
          [x - 0.02, 2.92, z + 0.16, 0.034], [x, 2.96, z + 0.42, 0.03], [x, 2.76, z + 0.56, 0.026],
          [x, 2.66, z + 0.48, 0.034],
        ],
        { sides: 7, smooth: 3 }
      ),
      { bone: 'hand-', tile: rust, c: 0xb8a8c8 }
    );
    for (const y of [0.7, 1.22, 2.1])
      c.add(
        tube([[x, y - 0.04, z, 0.045], [x, y, z, 0.062], [x, y + 0.04, z, 0.045]], { sides: 7 }),
        { bone: 'hand-', tile: gold }
      );
    lantern(c, 'hand-', [x, 2.24, z + 0.5], 0.2, amber);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566;
      lantern(
        c, 'ring', [Math.sin(a) * 1.05, 1.35 + 0.18 * Math.sin(i * 2.4), Math.cos(a) * 1.05], 0.1, amber
      );
    }
  },
  act(state) {
    mage.act(state);
    const { b, t, cast, fall } = state;
    b.ring.rotation.set(0.1 * Math.sin(t * 0.7), t * (0.45 + 1.6 * cast), 0.1 * Math.cos(t * 0.6));
    b.ring.position.y = b.ring.home.y + 0.08 * Math.sin(t * 1.3) - 1.1 * fall * fall;
    b.ring.scale.setScalar(1 - 0.25 * cast + 0.5 * fall);
  },
});

// Aurelith wears the northern lights: wings of clear ice, a halo of prisms, and colours that trail behind her.
const lights = [0x4dffb8, 0x58c8ff, 0xb070ff, 0xff7ad8];
dread.Aurelith = effigy({
  ...wraith,
  height: 3.4,
  joints: {
    ...wraith.joints,
    'wing+': ['chest', 0.14, 1.72, -0.22],
    'wing-': ['chest', -0.14, 1.72, -0.22],
    halo: ['head', 0, 2.34, -0.2],
  },
  sculpt(c) {
    frostWraith(
      c, { night: 0xe0a0ff, under: 0x6fd8ff, face: 0xa8c8f0, pale: 0xe8c8ff, frost: 0x8dffd8, thorny: false }
    );
    c.both((side) => {
      // Nine feathers from the shoulder, the longest pointing up and out, each a blade with a bright spine.
      for (let i = 0; i < 9; i++) {
        const a = 0.12 + i * 0.27,
          long = [1.05, 1.42, 1.62, 1.6, 1.45, 1.2, 0.95, 0.72, 0.5][i],
          [s, k] = [Math.sin(a), Math.cos(a)],
          root = [0.16 + 0.12 * s, 1.74 + 0.1 * k, -0.26 - 0.012 * i];
        const p = (t, w, back = 0) => [
          root[0] + s * long * t, root[1] + k * long * t - 0.12 * t * t, root[2] - 0.22 * t * t - back, w,
          w * 0.32,
        ];
        c.add(
          tube([p(0, 0.03), p(0.3, 0.085), p(0.72, 0.105), p(1, 0)], { sides: 4, ref: [k, -s, 0] }),
          { side, tile: ice, c: [0xb8ecff, 0xd0d0ff, 0xb8ffe8][i % 3], glow: 0.45, bone: 'wing+' }
        );
      }
      c.add(
        tube(
          [
            [0.1, 1.7, -0.22, 0.07], [0.3, 1.86, -0.27, 0.075], [0.42, 1.72, -0.29, 0.06],
            [0.4, 1.5, -0.3, 0],
          ],
          { sides: 6, smooth: 2 }
        ),
        { side, tile: steel, c: 0xe4ecff, bone: 'wing+' }
      );
      for (let i = 0; i < 3; i++)
        c.veil(
          (u, v) => [
            side * (0.55 + 0.42 * i + 0.16 * u + 0.1 * v),
            2.3 - 0.3 * i - (1.5 - 0.2 * i) * v,
            -0.42 - 0.35 * v + 0.08 * Math.sin(u * 3 + i),
          ],
          side > 0 ? 'wing+' : 'wing-',
          lights[(i + (side > 0 ? 0 : 2)) % 4],
          { seed: i + side * 5 + 20, sway: 0.14, nv: 6 },
        );
      c.add(
        spike([0.3, 1.88, 0.02], [0.52, 2.14, -0.02], 0.09, { sides: 5 }),
        { side, tile: ice, c: 0xc8f0ff, glow: 0.4, bone: ['chest', 'arm+'] }
      );
      c.add(
        spike([0.4, 1.82, 0.06], [0.68, 1.96, 0.08], 0.08, { sides: 5 }),
        { side, tile: ice, c: 0xd8d0ff, glow: 0.4, bone: ['chest', 'arm+'] }
      );
    });
    for (let i = 0; i < 11; i++) {
      const a = -1.85 + i * 0.37,
        [s, k] = [Math.sin(a), Math.cos(a)],
        tall = i % 2 ? 0.2 : 0.34,
        r = 0.52;
      c.add(
        tube(
          [
            [s * r, 2.3 + k * r, -0.24, 0], [s * (r + tall * 0.3), 2.3 + k * (r + tall * 0.3), -0.24, 0.05],
            [s * (r + tall), 2.3 + k * (r + tall), -0.26, 0],
          ],
          { sides: 4 }
        ),
        { tile: ice, c: lights[i % 4], glow: 0.9, bone: 'halo' }
      );
    }
    for (let i = 0; i < 4; i++)
      c.spark(
        0, 'halo', [Math.sin(i * 1.05 - 1.57) * 0.62, 2.3 + Math.cos(i * 1.05 - 1.57) * 0.62, -0.26], 0.5,
        [0x1c7a58, 0x20608a, 0x5a2c90, 0x8a3070][i]
      );
  },
  act(state) {
    wraith.act(state);
    const { b, t, walk, cast, since, fall } = state;
    const beatOf = Math.sin(t * 1.6 - 0.5),
      clap = since < 0.5 ? Math.sin((since / 0.5) * Math.PI) : 0;
    for (const [side, s] of [
      ['+', 1],
      ['-', -1],
    ])
      b['wing' + side].rotation.set(
        0.08 * beatOf + 0.25 * walk,
        s * (0.32 + 0.14 * beatOf + 0.35 * walk - 0.5 * cast - 0.7 * clap + 0.6 * fall),
        s * (-0.06 * beatOf + 0.16 * cast - 0.9 * fall),
      );
    b.halo.rotation.z = 0.1 * Math.sin(t * 0.8) + 0.4 * cast * Math.sin(t * 5);
    b.halo.scale.setScalar(1 + 0.12 * cast - 0.6 * fall);
  },
});

// The Unthawed King took the same oath as the Hollow King and froze with it: silver for gold, ice for fire.
const rime = 0x9fecff;
dread['Unthawed king'] = effigy({
  ...king,
  sculpt(c) {
    monarch(c, {
      iron: 0xd4e8ff,
      flame: rime,
      metal: steel,
      plates: steel,
      sail: cloth,
      gilt: 0xc4dcf8,
      dye: 0x3a6cc4,
      lining: 0x5c94ec,
      frost: 0xe4f8ff,
      horn: { tile: ice, c: 0xb4ecff, glow: 0.3 },
    });
    // His crown grew: antlers of ice out of a silver band.
    c.add(
      tube(
        circle(
          20, (a) => [Math.sin(a) * 0.275, 3.09 + 0.05 * Math.cos(a), Math.cos(a) * 0.315 + 0.02, 0.03, 0.075]
        ),
        { sides: 6, ref: [0, 1, 0] }
      ),
      { tile: steel, c: 0xe8f4ff, bone: 'head' }
    );
    const horn = { tile: ice, c: 0xb8f0ff, glow: 0.45, bone: 'head' };
    c.both((side) => {
      c.add(
        tube(
          [[0.2, 3.1, 0.06, 0.085], [0.42, 3.34, 0.02, 0.075], [0.62, 3.72, 0.0, 0.055], [0.6, 4.2, 0.08, 0]],
          { sides: 6, smooth: 2 }
        ),
        { ...horn, side }
      );
      for (const [from, to, r] of [
        [[0.4, 3.32, 0.02], [0.72, 3.42, 0.16], 0.05],
        [[0.56, 3.6, 0.0], [0.94, 3.84, 0.06], 0.05],
        [[0.61, 3.8, 0.02], [0.42, 4.1, 0.14], 0.04],
      ])
        c.add(spike(from, to, r, { sides: 5 }), { ...horn, side });
    });
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.36,
        tall = i === 4 ? 0.62 : 0.4 - 0.04 * Math.abs(i - 4);
      c.add(
        shard(i * 5 + 2, 0.075, tall, 5),
        {
          ...horn, at: [Math.sin(a) * 0.29, 3.08, Math.cos(a) * 0.33 + 0.02],
          turn: [0.16 * Math.cos(a), 0, -0.2 * Math.sin(a)],
        }
      );
    }
    c.add(bead(0.055), { tile: ice, c: 0xffffff, glow: 1.6, bone: 'head', at: [0, 3.15, 0.36] });
    c.spark(0, 'head', [0, 3.3, 0.1], 0.8, 0x2a6ea8);
    // A beard of icicles, long as the winter.
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.27,
        long = 0.62 - 0.075 * Math.abs(i - 4) + 0.08 * hash(i + 2);
      c.add(
        tube(
          [
            [Math.sin(a) * 0.17, 2.76 + 0.02 * Math.abs(i - 4), 0.16 + Math.cos(a) * 0.13, 0.05],
            [Math.sin(a) * 0.19, 2.66, 0.18 + Math.cos(a) * 0.15, 0.052],
            [Math.sin(a) * 0.17, 2.76 - long, 0.24 + Math.cos(a) * 0.17, 0],
          ],
          { sides: 5 }
        ),
        { tile: ice, c: 0xd0f4ff, glow: 0.25, bone: 'jaw' }
      );
    }
    // His blade is one icicle, frozen round the sword he can no longer let go.
    const sword = { bone: 'hand-', at: [-0.86, 1.13, 0.16] };
    const edge = (u, v) => {
      const tip = v > 0.7 ? 1 - ((v - 0.7) / 0.3) ** 1.6 : 1,
        jag = Math.abs(u) > 0.7 ? 0.28 * (Math.abs(((v * 7) % 1) - 0.5) - 0.25) : 0;
      return [0.075 * (1 - u * u) * (0.3 + 0.7 * tip) + 0.003, u * (0.2 + jag) * tip, 0.22 + v * 2.3];
    };
    for (const s of [1, -1]) {
      c.add(
        shell(edge, { nu: 6, nv: 21 }), { ...sword, tile: ice, c: 0xa8e4ff, glow: 0.35, size: [-s, 1, 1] }
      );
      c.add(
        shell(
          (u, v) => { const [x, y, z] = edge(u * 0.34, v * 0.72); return [x + 0.012, y, z]; },
          { nu: 2, nv: 10 }
        ),
        { ...sword, tile: rune, size: [-s, 1, 1] }
      );
    }
    c.add(
      tube([[0, 0, -0.44, 0.036], [0, 0, -0.3, 0.044], [0, 0, 0.2, 0.04]], { sides: 7, ref: [0, 1, 0] }),
      { ...sword, tile: leather, c: 0x8aa0d0 }
    );
    c.add(
      shard(7, 0.09, 0.26, 5),
      { ...sword, tile: ice, c: 0xb8f0ff, glow: 0.6, at: [-0.86, 1.13, -0.27], turn: [-Math.PI / 2, 0, 0] }
    );
    c.both((s) => {
      c.add(
        tube(
          [
            [0, 0, 0.2, 0.07, 0.08], [0, s * 0.2, 0.18, 0.055, 0.066], [0, s * 0.42, 0.26, 0.04, 0.05],
            [0, s * 0.6, 0.46, 0],
          ],
          { sides: 6, smooth: 2, ref: [1, 0, 0] }
        ),
        { ...sword, tile: ice, c: 0xb8f0ff, glow: 0.35 }
      );
      c.add(
        spike([0, s * 0.24, 0.2], [0, s * 0.38, -0.02], 0.045, { sides: 5 }),
        { ...sword, tile: ice, c: 0xb8f0ff, glow: 0.35 }
      );
    });
    for (let i = 0; i < 6; i++)
      c.spark(
        2, 'hand-', [-0.86, 1.13, 0.6 + i * 0.34], 0.34, 0x5aa8e0, { rise: -0.4, rate: 0.3, seed: i + 120 }
      );
    c.spark(0, 'hand-', [-0.86, 1.13, 0.4], 0.45, 0x2f7fc0);
  },
});

// Vulkhar is the forge itself: anvils for shoulders, a crown of tongs and nails, and the first hammer.
dread.Vulkhar = effigy({
  ...blaze,
  height: 3.9,
  sculpt(c) {
    fireElemental(c);
    const iron = { tile: plate, c: 0xc8bcc0 };
    c.both((side) => {
      const at = { side, bone: ['chest', 'arm+'], at: [0.74, 2.3, 0], turn: [0, 0, -0.16] };
      // Foot, waist, face and horn of an anvil.
      c.add(
        tube(
          [
            [0, -0.16, 0, 0.26, 0.3], [0, -0.06, 0, 0.24, 0.28], [0, 0.02, 0, 0.13, 0.17],
            [0, 0.12, 0, 0.13, 0.17], [0, 0.2, 0, 0.24, 0.22], [0, 0.34, 0, 0.25, 0.23],
          ],
          { sides: 4, ref: [1, 0, 1] }
        ),
        { ...at, ...iron }
      );
      c.add(
        tube(
          [
            [-0.36, 0.28, 0, 0.09, 0.15], [0.12, 0.28, 0, 0.1, 0.17], [0.3, 0.28, 0, 0.09, 0.13],
            [0.62, 0.38, 0, 0],
          ],
          { sides: 6, ref: [0, 1, 0] }
        ),
        { ...at, ...iron }
      );
      c.add(
        tube([[-0.36, 0.375, 0, 0.012, 0.13], [0.22, 0.38, 0, 0.012, 0.13]], { sides: 4, ref: [0, 1, 0] }),
        { ...at, tile: magma, c: 0xffc090, glow: 0.5 }
      );
      // Links of the chain he broke still hang from the wrist.
      for (let i = 0; i < 4; i++)
        c.add(
          tube(
            circle(
              6,
              (a) => [
                1.22 + 0.012 * i + (i % 2 ? 0 : Math.sin(a) * 0.05), 1.02 - i * 0.13 + Math.cos(a) * 0.085,
                0.02 + (i % 2 ? Math.sin(a) * 0.05 : 0), 0.02,
              ]
            ),
            { sides: 4 }
          ),
          { side, bone: 'fore+', tile: rust }
        );
    });
    c.add(
      tube(
        circle(
          12, (a) => [Math.sin(a) * 0.27, 2.62 + 0.03 * Math.cos(a), Math.cos(a) * 0.26 + 0.1, 0.03, 0.06]
        ),
        { sides: 5, ref: [0, 1, 0] }
      ),
      { tile: plate, bone: 'head' }
    );
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.62,
        [s, k] = [Math.sin(a), Math.cos(a)],
        tall = i === 3 ? 0.62 : i % 2 ? 0.44 : 0.32;
      c.add(
        tube(
          [
            [s * 0.27, 2.62, k * 0.26 + 0.1, 0.055], [s * 0.31, 2.62 + tall * 0.55, k * 0.3 + 0.1, 0.045],
            [s * 0.38, 2.62 + tall, k * 0.36 + 0.1, 0],
          ],
          { sides: 4 }
        ),
        { tile: plate, c: 0xffe0b0, bone: 'head' }
      );
    }
    const hammer = { bone: 'hand-', at: [-1.08, 0.72, 0.24] };
    c.add(
      tube([[0, 0, -0.75, 0.05], [0, 0, 0.4, 0.05], [0, 0, 1.5, 0.06]], { sides: 6, ref: [0, 1, 0] }),
      { ...hammer, tile: leather }
    );
    c.add(
      tube(
        [
          [0, -0.52, 1.4, 0.2, 0.22], [0, -0.46, 1.4, 0.27, 0.29], [0, -0.2, 1.4, 0.27, 0.29],
          [0, -0.14, 1.4, 0.2, 0.22], [0, 0.14, 1.4, 0.2, 0.22], [0, 0.2, 1.4, 0.27, 0.29],
          [0, 0.46, 1.4, 0.27, 0.29], [0, 0.52, 1.4, 0.2, 0.22],
        ],
        { sides: 8, ref: [1, 0, 0] }
      ),
      { ...hammer, ...iron }
    );
    c.add(
      tube([[0, -0.13, 1.4, 0.215, 0.235], [0, 0.13, 1.4, 0.215, 0.235]], { sides: 8, ref: [1, 0, 0] }),
      { ...hammer, tile: magma, c: 0xffd0a0, glow: 0.7 }
    );
    for (const y of [-0.53, 0.53])
      c.add(
        bead(0.16),
        { ...hammer, at: [-1.08, 0.72 + y, 1.64], size: [1, 0.25, 1], tile: magma, c: 0xffc080, glow: 0.8 }
      );
    c.add(
      tube([[0, 0, 1.5, 0.12], [0, 0, 1.76, 0.09], [0, 0, 2.02, 0]], { sides: 6, ref: [0, 1, 0] }),
      { ...hammer, ...iron }
    );
    c.add(
      rock(33, [0.09, 0.09, 0.09], { cuts: 7, detail: 1 }),
      { ...hammer, at: [-1.08, 0.72, -0.55], tile: magma, tri: 1.4 }
    );
    for (let i = 0; i < 5; i++)
      c.spark(
        1, 'hand-', [-1.08 + 0.2 * (hash(i) - 0.5), 0.8, 1.45 + 0.4 * (hash(i + 3) - 0.5)], 0.24, 0xff7a1a,
        { rise: 0.9, rate: 0.9, seed: i + 300 }
      );
    c.spark(0, 'hand-', [-1.08, 0.72, 1.64], 0.8, 0x8a2c08);
  },
});
