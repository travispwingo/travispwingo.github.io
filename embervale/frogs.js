import { Sculpt, species, ball, limb, ramp } from './sculpt.js';
import { MathUtils } from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { mood, turn, shift } from './gait.js';
import { near, dyes } from './details.js';
import { footing } from './ground.js';
import { calm } from './lumber.js';

// The murk frog of Mistfen: a stomach with a mouth in front, sitting on two springs.
export const frogs = {};
const { clamp, smoothstep, lerp } = MathUtils;
const hill = (n, a, b) => (n > a && n < b ? Math.sin((Math.PI * (n - a)) / (b - a)) : 0);

function murk() {
  const s = new Sculpt([
    ['root', null, 0, 0.56, -0.16],
    ['chest', 'root', 0, 0.62, 0.16],
    ['head', 'chest', 0, 0.78, 0.36],
    ['jaw', 'head', 0, 0.6, 0.36],
    ['sac', 'jaw', 0, 0.46, 0.62],
    ['tongue1', 'jaw', 0, 0.62, 0.6],
    ['foreL', 'chest', 0.38, 0.5, 0.36],
    ['handL', 'foreL', 0.54, 0.24, 0.46],
    ['thighL', 'root', 0.36, 0.44, -0.38],
    ['shinL', 'thighL', 0.72, 0.5, 0.0],
    ['footL', 'shinL', 0.58, 0.1, -0.42],
  ]);
  const c = dyes(
    {
      moss: 0x4e7a34, dark: 0x1e3428, belly: 0xe8d890, gold: 0xd8a030, mouth: 0xa83c54, lime: 0x7ea83c,
      wart: 0xc89a3a,
    }
  );
  const col = c.moss.clone();
  // Warts lie in two rows down the back, a ring of black round each.
  const warts = [
    [0.12, 1.0, 0.1, 0.07], [0.27, 0.92, 0.02, 0.06], [0.1, 0.96, -0.18, 0.075], [0.28, 0.84, -0.24, 0.065],
    [0.12, 0.82, -0.44, 0.06], [0.4, 0.74, -0.08, 0.05], [0.2, 1.0, 0.26, 0.05],
  ];
  const paint = (x, y, z) => {
    // Blotches with a hard edge on the back, bars across the legs, pale only where the light never falls.
    const limbs = ramp(0.4, 0.48, x),
      blotch = Math.sin(x * 11 + z * 5) * Math.cos(z * 9 - x * 4) + 0.25 * Math.sin(z * 23 + y * 17);
    col.copy(c.moss).lerp(c.lime, 0.5 * ramp(0.7, 1.0, y));
    col.lerp(c.dark, 0.8 * ramp(0.34, 0.46, blotch) * (1 - limbs));
    col.lerp(c.dark, 0.85 * ramp(0.1, 0.35, Math.sin((x - z) * 21)) * limbs);
    col.lerp(c.belly, (1 - ramp(0.4, 0.52, y + 0.06 * Math.sin(z * 14))) * (1 - limbs));
    // A gold stripe from the nostril over the eye to the hip.
    col.lerp(
      c.gold,
      0.85 * near(0.022, 0.05, x - 0.33 + 0.2 * Math.max(0, z), y - 0.86 - 0.1 * z) * ramp(-0.5, -0.3, z)
    );
    for (const [u, v, w, r] of warts) {
      const d = Math.hypot(x - u, y - v, z - w);
      col.lerp(c.dark, 0.9 * (1 - ramp(r * 1.25, r * 1.6, d)));
      col.lerp(c.wart, 1 - ramp(r * 0.85, r * 1.15, d));
    }
    if (z > 0.35) col.lerp(c.mouth, 1 - ramp(0.012, 0.03, Math.abs(y - 0.665 - 0.03 * Math.sin(x * 6))));
    return col;
  };
  s.flesh(
    [
      ball('root', 0, 0.58, -0.2, 0.42, 0.34, 0.42),
      ball('chest', 0, 0.68, 0.12, 0.42, 0.34, 0.38),
      ball('head', 0, 0.8, 0.42, 0.42, 0.18, 0.36),
      ball('head', 0.24, 0.98, 0.42, 0.15, 0.15, 0.15, { k: 0.04 }),
      ball('head', 0.09, 0.82, 0.77, 0.04, 0.03, 0.04, { k: 0.03 }),
      ...warts.map(([x, y, z, r]) => ball(z > -0.1 ? 'chest' : 'root', x, y, z, r, r * 0.8, r, { k: 0.02 })),
      limb('foreL', [0.36, 0.5, 0.36, 0.14], [0.54, 0.25, 0.44, 0.09]),
      limb('handL', [0.54, 0.25, 0.44, 0.09], [0.5, 0.07, 0.56, 0.08]),
      limb('thighL', [0.34, 0.44, -0.36, 0.2], [0.72, 0.5, 0.0, 0.13]),
      limb('shinL', [0.72, 0.5, 0.0, 0.13], [0.6, 0.13, -0.42, 0.08]),
      limb('footL', [0.6, 0.12, -0.42, 0.08], [0.72, 0.06, -0.06, 0.07]),
    ],
    paint,
    { step: 0.07, fine: [[1, 0.3, 0.8, 0.05]], layer: pelt.hide, grain: 1.6 },
  );
  s.flesh(
    [ball('jaw', 0, 0.58, 0.42, 0.4, 0.1, 0.35), ball('sac', 0, 0.45, 0.5, 0.26, 0.16, 0.22)],
    (x, y) => col.copy(c.belly).lerp(c.moss, 0.6 * ramp(0.24, 0.36, x)).lerp(c.mouth, ramp(0.635, 0.66, y)),
    { step: 0.07, layer: pelt.hide, grain: 1.6, coat: false },
  );
  s.eye([0.27, 1.0, 0.53], [0.6, 0.3, 0.75], 0.19, 0.16, 0xffb41e, { slit: false });
  // Hooded lids give it the look of somebody woken too early.
  s.tube(
    [
      [0.12, 1.0, 0.56, 0.03], [0.2, 1.075, 0.565, 0.07, 0.05], [0.32, 1.1, 0.5, 0.07, 0.05],
      [0.4, 1.04, 0.4, 0.03],
    ],
    [0x2a4a20, 0x5c8a34], { sides: 6, smooth: 2, layer: pelt.hide, bone: 'head', pair: true }
  );
  s.tube(
    [
      [0, 0.63, 0.44, 0.13, 0.03], [0, 0.645, 0.62, 0.12, 0.034], [0, 0.65, 0.8, 0.1, 0.03],
      [0, 0.65, 0.92, 0.1, 0.05], [0, 0.65, 1.0, 0],
    ],
    [0x8a2c44, 0xf07890], { sides: 7, layer: pelt.plain, bone: 'tongue1' }
  );
  // Long webbed toes, spread.
  for (
    const [bone, x, z, turnOf, long, n] of [
      ['handL', 0.5, 0.56, 0.35, 0.24, 4], ['footL', 0.72, -0.06, 0.5, 0.36, 5],
    ]
  ) {
    const tips = Array.from({ length: n }, (_, i) => {
      const a = turnOf + (i - (n - 1) / 2) * 0.42;
      return [x + Math.sin(a) * long, 0.03, z + Math.cos(a) * long];
    });
    for (const [u, v, w] of tips)
      s.tube(
        [
          [x, 0.07, z, 0.05, 0.045], [(x + u) / 2, 0.055, (z + w) / 2, 0.036], [u, v, w, 0.05, 0.035],
          [u + (u - x) * 0.12, 0.02, w + (w - z) * 0.12, 0],
        ],
        [0x4e7a34, 0xa8a840], { sides: 5, layer: pelt.hide, bone, pair: true }
      );
    for (let i = 0; i < n - 1; i++)
      s.sheet(
        [
          [x, 0.05, z], [x, 0.05, z], tips[i].map((v, k) => (k === 1 ? v : v * 0.8 + [x, 0, z][k] * 0.2)),
          tips[i + 1].map((v, k) => (k === 1 ? v : v * 0.8 + [x, 0, z][k] * 0.2)),
        ],
        2, 0x7a9444, { layer: pelt.membrane, bone, pair: true, tile: [0.3, 0.3] }
      );
  }
  return s;
}

frogs['Murk frog'] = species(
  murk,
  (rig, group) => {
    const feel = mood(group),
      soil = footing(rig),
      trunk = [rig.root, rig.chest, rig.head];
    let clock = null,
      last = 0;
    return (t, moving, since = 9, casting = false) => {
      const { go, wind, fall, alive } = feel(t, moving, since, casting);
      const { daze, fear, sleep, sting } = group.userData.temper ?? calm;
      // One hop is one breath: gather, spring, sail with legs trailing, land and sink.
      clock = clock === null ? t * 1.55 : clock + clamp(t - last, 0, 0.1) * (1.55 + 0.6 * fear);
      last = t;
      const p = clock % 1,
        push = hill(p, 0.02, 0.3) * go,
        air = hill(p, 0.14, 0.78) * go,
        land = hill(p, 0.7, 1) * go,
        crouch = (hill(p, -0.14, 0.14) + 0.8 * land) * go;
      const n = since / 0.8,
        hot = n > 0 && n < 1 ? alive : 0,
        rear = hot * smoothstep(n, 0, 0.2) * (1 - smoothstep(n, 0.24, 0.36)),
        lash = hot * smoothstep(n, 0.24, 0.36) * (1 - smoothstep(n, 0.44, 0.8));
      const hurt = (hill((group.userData.flinch ?? 9) / 0.4, 0, 1) + sting) * alive;
      const croak = Math.max(0, Math.sin(t * 0.9)) ** 6 * (1 - go) * alive,
        breath = Math.sin(t * 2.6) * alive;
      shift(
        rig.root,
        0.05 * daze * Math.sin(t * 3),
        (0.62 * air - 0.1 * crouch - 0.05 * rear + 0.012 * breath - 0.1 * sleep) * alive,
        (0.2 * lash - 0.12 * rear - 0.1 * hurt) * alive,
      );
      turn(
        rig.root,
        (
          -0.45 * push + 0.3 * hill(p, 0.45, 0.85) * go - 0.2 * rear + 0.1 * lash - 0.18 * wind - 0.15 * hurt
        ) * alive,
        0,
        0.12 * daze * Math.sin(t * 2.4) * alive + 2.95 * smoothstep(fall, 0.05, 0.6),
      );
      turn(rig.chest, (0.02 * breath - 0.12 * rear) * alive);
      turn(
        rig.head,
        (0.1 * crouch - 0.22 * lash - 0.28 * wind - 0.1 * croak + 0.16 * sleep) * alive - 0.2 * fall,
        0.12 * Math.sin(t * 0.5) * (1 - go) * alive
      );
      turn(rig.jaw, 0.62 * lash + 0.2 * rear + 0.5 * wind + 0.3 * hurt + 0.35 * fall);
      const swell = 1 + (0.75 * croak + 0.05 * breath + 0.6 * wind) * alive;
      rig.sac.scale.set(swell, swell, swell);
      // The tongue lies folded in the mouth and is out and back before anybody has seen it.
      const out = 0.05 + 4.6 * lash;
      rig.tongue1.scale.set(lerp(0.7, 1, lash), 1, out);
      turn(rig.tongue1, -0.5 * lash + 0.3 * fall);
      for (const [side, k] of [
        ['L', 1],
        ['R', -1],
      ]) {
        const kick = push + 0.75 * air;
        turn(
          rig['thigh' + side], (0.9 * kick - 0.25 * crouch + 0.12 * wind) * alive + 0.5 * fall,
          k * (-0.9 * kick - 0.3 * fall), 0
        );
        turn(
          rig['shin' + side], (0.8 * kick - 0.2 * land) * alive + 0.5 * fall, k * (-0.5 * kick) * alive,
          k * 0.3 * fall
        );
        turn(rig['foot' + side], (1.5 * kick - 0.5 * land) * alive + 0.9 * fall, 0, 0);
        turn(
          rig['fore' + side], (0.75 * air - 0.7 * land - 0.35 * rear - 0.3 * lash) * alive - 0.6 * fall, 0,
          k * (0.2 * air + 0.7 * fall)
        );
        turn(rig['hand' + side], (0.8 * air + 0.3 * lash) * alive + 0.9 * fall, 0, 0);
      }
      if (fall > 0.3) {
        soil.drop(rig.root, trunk, smoothstep(fall, 0.3, 0.7));
      }
    };
  },
  { scale: 1.1 },
);
