import { tube, carve, ball, limb, meld, gouge, ease, mix } from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, beat, stride, spike, talons, bead } from './effigy.js';
import { robe } from './undead.js';

const { bone, cloth, hide, rust, leather } = paint;

function ghoul(c) {
  const flesh = 0xa6bd7c,
    raw = 0x8f2f3c;
  // One hunched body, hollowed under the ribs where the skin has gone.
  const trunk = gouge(
    0.05,
    meld(
      0.13,
      ball(0, 0.92, -0.1, 0.23, 0.2, 0.19),
      limb(0, 0.98, -0.12, 0, 1.4, -0.06, 0.14, 0.2),
      ball(0, 1.44, 0.02, 0.33, 0.3, 0.32),
      ball(0.24, 1.6, 0.06, 0.18, 0.15, 0.19),
      limb(0, 1.6, 0.12, 0, 1.68, 0.36, 0.13, 0.1),
      ball(0.13, 1.66, -0.14, 0.13, 0.12, 0.16),
    ),
    ball(0.0, 1.24, 0.24, 0.17, 0.17, 0.16),
    ball(0.16, 1.4, 0.32, 0.13, 0.14, 0.09),
  );
  c.add(() => carve(trunk, 0.062, [0.46, 0.68, 1.95, -0.42, 0.52]), {
    tile: hide,
    tri: 1.1,
    c: flesh,
    bone: ['hips', 'chest'],
    soft: 0.2,
    dye: (col, x, y, z) => {
      const wound = Math.max(ease(1 - Math.hypot(x / 0.2, (y - 1.24) / 0.2, (z - 0.14) / 0.17)), 0);
      if (z > 0.02 && y > 1.04 && y < 1.56) col.lerp(col.clone().setHex(raw), Math.min(1, wound * 2.2));
      // Bruised violet down the spine.
      col.lerp(col.clone().setHex(0x5c4a7c), 0.75 * ease((-z - 0.05) / 0.25));
      col.multiplyScalar(0.86 + 0.24 * Math.sin(y * 34 + x * 9) * (z < 0 ? 1 : 0.3));
    },
  });
  // Ribs over the wound, and a ridge of vertebrae breaking through the back.
  c.both((side) => {
    for (let i = 0; i < 5; i++) {
      const y = 1.17 + i * 0.09;
      c.add(
        tube(
          [
            [0.27, y + 0.09, 0.0, 0.024, 0.02],
            [0.3, y + 0.03, 0.16, 0.03, 0.024],
            [0.2, y - 0.03, 0.31, 0.028, 0.022],
            [0.05, y, 0.36 - 0.01 * i, 0.022, 0.018],
          ],
          { sides: 5, smooth: 2, ref: [0, 1, 0] },
        ),
        { side, tile: bone, c: 0xb49c74, bone: 'chest' },
      );
    }
  });
  for (let i = 0; i < 9; i++) {
    const k = i / 8,
      y = 0.95 + 0.85 * k,
      z = -0.27 - 0.13 * Math.sin(k * 3.1) + (k > 0.75 ? (k - 0.75) * 1.0 : 0);
    c.add(spike([0, y, z + 0.09], [0, y + 0.06, z - 0.17 - 0.06 * Math.sin(k * 3.1)], 0.06), {
      tile: bone,
      c: 0xd8c4a8,
      bone: i < 3 ? 'hips' : 'chest',
    });
  }
  // The head juts forward on a long neck: bald, snub-nosed, torn ears, and a jaw too wide for it.
  const face = gouge(
    0.025,
    meld(
      0.05,
      ball(0, 0.08, -0.05, 0.19, 0.18, 0.24),
      limb(0, 0.05, 0.16, 0.16, 0.09, 0.09, 0.045, 0.036),
      ball(0, -0.06, 0.12, 0.15, 0.09, 0.15),
      ball(0.15, -0.03, 0.04, 0.05, 0.06, 0.1),
      limb(0.17, 0.04, -0.05, 0.36, 0.2, -0.16, 0.045, 0.006),
    ),
    ball(0.085, 0.01, 0.2, 0.052, 0.036, 0.09),
    ball(0.02, -0.035, 0.28, 0.018, 0.028, 0.05),
  );
  c.add(() => carve(face, 0.032, [0.42, -0.2, 0.3, -0.33, 0.33]), {
    tile: hide,
    tri: 1.6,
    c: 0xb4c090,
    bone: 'head',
    at: [0, 1.74, 0.5],
    size: 1.1,
    dye: (col, x, y, z) => {
      const socket = Math.hypot((Math.abs(x) - 0.085) / 1.35, y - 0.01, (z - 0.19) * 0.35);
      col.multiplyScalar(mix(0.06, 1, ease((socket - 0.038) / 0.03)));
      if (y < -0.09) col.lerp(col.clone().setHex(raw), 0.75);
    },
  });
  c.add(
    () => carve(
      meld(
        0.04,
        limb(0.15, 0.02, -0.04, 0.13, -0.07, 0.1, 0.04, 0.04),
        limb(0.13, -0.07, 0.1, 0, -0.1, 0.24, 0.042, 0.05),
        ball(0, -0.07, 0.1, 0.12, 0.028, 0.13),
      ),
      0.034,
      [0.22, -0.17, 0.08, -0.1, 0.32],
    ),
    {
      tile: hide,
      tri: 1.6,
      c: 0x9fac7c,
      bone: 'jaw',
      at: [0, 1.62, 0.52],
      size: 1.1,
      dye: (col, x, y, z) => y > -0.055 && Math.hypot(x, z - 0.1) < 0.12 && col.setHex(raw),
    },
  );
  c.both((side) => {
    for (let i = 0; i < 5; i++) {
      const a = 0.16 + i * 0.3,
        x = Math.sin(a) * 0.15,
        z = 0.5 + Math.cos(a) * 0.21 + 0.03;
      c.add(
        spike([x, 1.655, z], [x * 1.03, 1.655 - 0.085 - 0.05 * (i === 1), z + 0.02], 0.021, { sides: 4 }),
        { side, tile: bone, bone: 'head' },
      );
      c.add(spike([x * 0.96, 1.53, z + 0.06], [x, 1.62 + 0.05 * (i === 2), z + 0.08], 0.022, { sides: 4 }), {
        side,
        tile: bone,
        bone: 'jaw',
      });
    }
    c.add(bead(0.022), { side, tile: bone, c: 0xffd23c, glow: 2, bone: 'head', at: [0.094, 1.752, 0.665] });
    // The light keeps close to the socket, or the far eye would shine past the face from the side.
    c.spark(0, 'head', [side * 0.09, 1.752, 0.69], 0.075, 0xffa51a);
    // Arms long enough to knuckle the ground.
    c.add(
      tube(
        [
          [0.2, 1.63, 0.06, 0.05, 0.05],
          [0.29, 1.625, 0.06, 0.12, 0.125],
          [0.395, 1.51, 0.05, 0.145, 0.15],
          [0.45, 1.37, 0.04, 0.105, 0.11],
          [0.49, 1.25, 0.03, 0.085, 0.09],
          [0.55, 1.05, 0, 0.075, 0.08],
          [0.58, 0.88, 0.06, 0.1, 0.105],
          [0.6, 0.65, 0.14, 0.075, 0.08],
          [0.6, 0.5, 0.18, 0.055, 0.06],
        ],
        { sides: 8, smooth: 2 },
      ),
      { side, tile: hide, tri: 1.1, c: flesh, bone: ['chest', 'arm+', 'fore+', 'hand+'], soft: 0.1 },
    );
    c.add(spike([0.56, 1.05, -0.05], [0.62, 1.12, -0.24], 0.05), { side, tile: bone, bone: 'fore+' });
    talons(c, {
      side,
      bone: 'hand+',
      at: [0.6, 0.47, 0.19],
      size: 1.5,
      curl: 0.3,
      tile: hide,
      tint: 0x8a966c,
      nail: 0x2d2430,
      thick: 1.3,
    });
    // Rag bindings on the forearms.
    for (let i = 0; i < 3; i++)
      c.add(
        tube(
          [
            [0.585 + i * 0.005, 0.8 - i * 0.075, 0.09 + i * 0.022, 0.1],
            [0.59 + i * 0.005, 0.75 - i * 0.075, 0.105 + i * 0.022, 0.098],
          ],
          { sides: 8 },
        ),
        { side, tile: cloth, c: i % 2 ? 0x8a7a6a : 0xb09c84, bone: 'fore+' },
      );
    c.add(
      tube(
        [
          [0.16, 0.98, -0.1, 0.13, 0.15],
          [0.24, 0.78, 0.04, 0.125, 0.14],
          [0.28, 0.55, 0.14, 0.08, 0.085],
          [0.28, 0.4, 0.05, 0.075, 0.085],
          [0.28, 0.2, -0.08, 0.05, 0.055],
          [0.28, 0.08, -0.08, 0.055, 0.06],
        ],
        { sides: 8, smooth: 2 },
      ),
      { side, tile: hide, tri: 1.1, c: flesh, bone: ['hips', 'thigh+', 'shin+', 'foot+'], soft: 0.09 },
    );
    c.add(
      tube(
        [
          [0.28, 0.08, -0.14, 0.04, 0.045],
          [0.28, 0.08, 0, 0.075, 0.055],
          [0.29, 0.045, 0.14, 0.1, 0.035],
        ],
        { sides: 7, ref: [0, 1, 0] },
      ),
      { side, tile: hide, c: 0x8a966c, bone: 'foot+' },
    );
    for (let i = -1; i < 2; i++)
      c.add(spike([0.29 + i * 0.07, 0.05, 0.12], [0.295 + i * 0.1, 0.015, 0.32], 0.036, { sides: 5 }), {
        side,
        tile: bone,
        c: 0x40313a,
        bone: 'foot+',
      });
  });
  // Grave-cloth breeches and a snapped shackle on one wrist.
  robe(c, {
    top: 1.02,
    low: 0.52,
    flare: (v) => 0.25 + 0.09 * v,
    tint: 0x6d4a3c,
    on: 'hips',
    tatter: 0.24,
    points: 11,
    nu: 33,
    nv: 4,
    lean: 0,
  });
  c.add(
    tube(
      Array.from({ length: 13 }, (_, i) => [
        Math.sin(i * 0.5236) * 0.26,
        1.01,
        -0.02 + Math.cos(i * 0.5236) * 0.235,
        0.024,
        0.03,
      ]),
      { sides: 5, ref: [0, 1, 0] },
    ),
    { tile: leather, bone: 'hips' },
  );
  c.add(
    tube(
      [
        [0.585, 0.6, 0.135, 0.095],
        [0.6, 0.52, 0.16, 0.095],
      ],
      { sides: 8 },
    ),
    { side: -1, tile: rust, bone: 'fore+' },
  );
  for (let i = 0; i < 4; i++)
    c.add(
      tube(
        [
          [0.66, 0.53 - i * 0.075, 0.13, 0.012 + 0.012 * (i % 2)],
          [0.66, 0.46 - i * 0.075, 0.13, 0.012 + 0.012 * (i % 2)],
        ],
        { sides: 5 },
      ),
      { side: -1, tile: rust, bone: 'fore+' },
    );
}
export const Ghoul = effigy({
  height: 2,
  joints: {
    root: [null, 0, 0, 0],
    hips: ['root', 0, 0.95, -0.1],
    chest: ['hips', 0, 1.15, -0.1],
    head: ['chest', 0, 1.68, 0.32],
    jaw: ['head', 0, 1.64, 0.5],
    'arm+': ['chest', 0.34, 1.6, 0.06],
    'fore+': ['arm+', 0.55, 1.05, 0],
    'hand+': ['fore+', 0.6, 0.52, 0.17],
    'arm-': ['chest', -0.34, 1.6, 0.06],
    'fore-': ['arm-', -0.55, 1.05, 0],
    'hand-': ['fore-', -0.6, 0.52, 0.17],
    'thigh+': ['hips', 0.18, 0.92, -0.06],
    'shin+': ['thigh+', 0.28, 0.5, 0.14],
    'foot+': ['shin+', 0.28, 0.12, -0.08],
    'thigh-': ['hips', -0.18, 0.92, -0.06],
    'shin-': ['thigh-', -0.28, 0.5, 0.14],
    'foot-': ['shin-', -0.28, 0.12, -0.08],
  },
  sculpt: ghoul,
  act({ b, t, walk, cast, since, fall, still }) {
    const g = stride(b, t, walk, { pace: 11, long: 0.7 }),
      pant = Math.sin(t * 5),
      rake = beat(since, [0.1, -0.7], [0.2, 1], [0.32, 0.8], [0.5, 0]),
      other = beat(since - 0.1, [0.1, -0.6], [0.2, 1], [0.4, 0]);
    b.root.position.y = -0.04 + 0.05 * Math.abs(Math.sin(g)) * walk;
    b.root.position.z = 0.16 * Math.max(0, rake);
    b.chest.rotation.set(
      0.12 + 0.03 * pant + 0.28 * walk + 0.2 * rake - 0.35 * cast,
      0.2 * Math.sin(g) * walk + 0.35 * (other - rake),
      0.05 * Math.sin(t * 1.3) * still,
    );
    b.head.rotation.set(
      -0.1 - 0.02 * pant - 0.3 * walk + 0.1 * cast,
      0.3 * Math.sin(t * 0.9) * still,
      0.16 * Math.sin(t * 1.7) * still,
    );
    b.jaw.rotation.x = 0.16 + 0.07 * pant + 0.4 * Math.max(0, rake) + 0.5 * cast;
    for (const [side, s, swipe] of [
      ['+', 1, other],
      ['-', -1, rake],
    ]) {
      b['arm' + side].rotation.set(
        -0.18 +
          0.55 * Math.sin(g) * s * walk -
          1.5 * Math.max(0, -swipe) * 1.3 -
          1.0 * Math.max(0, swipe) -
          1.1 * cast,
        0,
        s * (0.12 + 0.03 * pant + 0.8 * Math.max(0, -swipe) - 0.45 * Math.max(0, swipe) + 0.7 * cast),
      );
      b['fore' + side].rotation.x = -0.35 - 0.3 * walk - 0.5 * Math.max(0, -swipe) - 0.7 * cast;
      b['hand' + side].rotation.x = -0.2 + 0.1 * Math.sin(t * 3 + s) - 0.4 * Math.max(0, -swipe);
      b['thigh' + side].rotation.z += s * 0.1;
    }
    if (fall) {
      const k = ease(fall / 0.5);
      b.root.position.y -= 0.72 * k;
      b.root.rotation.x += 0.25 * k;
      b.hips.rotation.x += 0.75 * k;
      b.head.rotation.x -= 0.5 * k;
      for (const [side, s] of [
        ['+', 1],
        ['-', -1],
      ]) {
        b['arm' + side].rotation.x -= 1.2 * k;
        b['arm' + side].rotation.z += 0.7 * s * k;
        b['thigh' + side].rotation.z += 0.9 * s * k;
        b['thigh' + side].rotation.x += 0.6 * k;
        b['shin' + side].rotation.x += 0.4 * k;
      }
    }
  },
});
