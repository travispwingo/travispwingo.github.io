import * as T from './lib/three.module.min.js';
import { bones, bind } from './attire.js';
import { cell, paint } from './wardrobe.js';
import { stuff } from './forge.js';
import { add, ease, gown, hand, look, panel, plaque, sleeve, unit } from './tailor.js';
import { cast, fringe, hoop, track } from './plating.js';
import { flapPins, pattern } from './drapery.js';
import { hats } from './hats.js';
import { horn, quill, shag } from './pauldrons.js';
import { reflect } from './armoury.js';
import {
  bag, boot, cutOf, deepNeck, girdle, hangs, hose, nape, onHip, shell, shoes, swathe,
} from './workwear.js';

// WHAT ENEMIES WEAR
//
// Robbers wear hide that was cut up and sewn together again, raiders and their warlords iron beaten in a
// camp, worshippers the robes of their cult, and the people of the frost fur under plates the colour of old
// ice. Which of the three outfits below it is follows from what they fight with. Their colours come from
// `kit.garb`, out of the table of looks in models.js:
//   cloth  the dye of whatever is woven         second  its linings, windings and signs
//   hide   leather and boots                    iron    plates      rim  the metal along their edges
//   pelt   fur, for those who wear it           ice     crystals that grow out of the iron
const { sin, cos, PI, abs, min, max } = Math;
const { lerp } = T.MathUtils;
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const flesh = paint('skin'),
  strands = paint('cloth');
const darker = (dye, k) => new T.Color(dye).multiplyScalar(k);
// The paints of one enemy: woven or tanned, forged, and grown out of ice.
const paints = ({ kit: { garb } }) => ({
  ...garb,
  woven: paint('dress', garb.rim),
  forged: paint('armour', garb.rim),
  gem: paint('gem'),
});
// Which outfit it is.
const ragged = ({ hunts }) => hunts;
const sacred = ({ kit }) => kit.look === 'cultist';

// ——— The trunk ———
export function trunk(fit) {
  const { p, weights, plated, robed, put } = fit,
    { cloth, second, hide, iron, woven, forged } = paints(fit);
  p.pin(weights.trunk);
  if (plated) {
    p.accent(hide);
    put(shell(fit, 'scrapiron', { lift: 0.022 }), iron, forged);
  } else if (robed && sacred(fit)) {
    p.accent(second);
    put(shell(fit, 'vestment', { lift: 0.016 }), cloth, woven);
  } else {
    p.accent(second);
    put(shell(fit, 'jerkin', { lift: 0.017 }), robed ? cloth : hide, woven);
  }
  if (deepNeck(fit)) nape(fit);
}
export function collar(fit) {
  const { p, kit, weights, plated, robed, bull, piece, put, trunkAt } = fit,
    { cloth, second, pelt, woven, scarf } = paints(fit);
  p.pin(weights.trunk);
  if (pelt) {
    // Fur is laid around the neck with the hair outward, one row of tufts over the next.
    const at = bull ? 0.2 : 0.02;
    const [roll, locks] = piece('foe ruff' + [plated, bull], () => [
      hoop(
        trunkAt,
        at - 0.06,
        at + 0.09,
        { cols: 20, lift: 0.026, high: 0.02, bevel: 0.45, region: cell('shag'), times: 4 },
      ),
      shag(
        (v, u) => trunkAt(v, u, look([[at - 0.06, 0.03], [at + 0.03, 0.056], [at + 0.13, 0.046]], v)[0]),
        [
          [at + 0.12, 21, 1.1], [at + 0.07, 19], [at + 0.02, 17, 0.9], [at - 0.03, 17, 0.8],
          [at - 0.06, 15, 0.6],
        ],
        {
          region: cell('fell'),
          long: bull ? 0.15 : 0.11,
          rise: 0.34,
          sway: 0.3,
          step: 0.03,
          tone: (v) => lerp(1.3, 1, (v - at) / 0.12),
        },
      ),
    ]);
    put(roll, pelt, woven);
    put(locks, pelt, woven);
    return;
  }
  if (sacred(fit)) {
    // A heavy chain of office, with the sign of the cult hanging from it.
    const { forged } = paints(fit);
    const chain = piece('chain' + bull, () => {
      const from = bull ? 0.13 : 0.05,
        links = around(26).map((t) => {
          const u = 0.5 + (t - 0.5) * 0.62,
            hang = 1 - abs(2 * t - 1);
          return trunkAt(from + 0.29 * sin((hang * PI) / 2) ** 1.3, u, 0.03);
        });
      const [x, y, z] = links[13];
      return [
        ...links.map((at, i) =>
          plaque(
            [[-0.016, 0.011], [0.016, 0.011], [0.016, -0.011], [-0.016, -0.011]],
            0.012,
            { bevel: 0.35, region: cell('edging') },
          )
            .rotateZ(i % 2 ? 0.7 : -0.7)
            .rotateY(Math.atan2(at[0], at[2]))
            .translate(...at),
        ),
        plaque(
          [[0, 0.062], [0.062, -0.04], [-0.062, -0.04]],
          0.018,
          { bevel: 0.24, region: cell('scrap') },
        ).translate(x, y - 0.05, z),
      ];
    });
    for (const link of chain) put(link, stuff.gold, forged);
    const eye = piece('chain eye' + bull, () => {
      const [x, y, z] = trunkAt((bull ? 0.13 : 0.05) + 0.29, 0.5, 0.03);
      return plaque(
        [[0, 0.016], [0.026, 0], [0, -0.016], [-0.026, 0]],
        0.02,
        { bevel: 0.4, region: cell('ice') },
      ).translate(x, y - 0.064, z + 0.012);
    });
    put(eye, kit.stone, paint('gem'));
    return;
  }
  const wrap = piece('torn scarf' + bull, () => swathe(fit, { torn: 0.03 }));
  put(wrap, scarf ?? (robed ? second : cloth), woven);
}
// ——— Legs ———
export function trousers(fit) {
  const { p, robed, plated, pair } = fit,
    { hide, second, iron, legs, woven, forged } = paints(fit);
  if (robed) return;
  p.accent(second);
  pair(hose(fit, 'windings', { loose: 0.014 }), legs ?? hide, woven, 'leg');
  if (!plated) return;
  const mail = fit.piece('mail skirt', () =>
    [0, 1].map((i) =>
      cast((s, u) => fit.legAt(lerp(-0.1, 0.5, s), u, 0.026 + 0.012 * s), {
        rows: [0, 0.5, 1],
        cols: around(12),
        thick: 0,
        region: cell('ringmail'),
      }),
    )[0],
  );
  pair(mail, iron, forged, 'leg');
}
// Spikes, each with its root in a socket: [root, tip, thickness].
const spikes = (list) =>
  list.map(
    ([root, tip, r]) => horn(
      [root, add(root, add(tip, root, -1), 0.55), tip],
      r,
      { sides: 5, region: cell('scrap'), socket: cell('edging') },
    ),
  );
export function boots(fit) {
  const { plated, robed, race, piece, pair, legAt } = fit,
    { hide, second, iron, pelt, ice, forged, woven, gem } = paints(fit),
    size = race >= 2 ? 1.2 : 1,
    dye = darker(hide, 0.82);
  if (robed) return shoes(fit, boot(fit, { top: 1.5, cuff: false }), dye, second);
  const wound = ragged(fit);
  const shape = { top: wound ? 1.6 : 1.3, cuff: wound, ...(plated && { last: 'plate', skin: 'ironshoe' }) };
  shoes(fit, boot(fit, shape), dye, second, plated ? [iron, forged] : undefined);
  if (pelt) {
    const [cuff, locks] = piece('fur boots', () => {
      const line = around(12).map((u) => legAt(1.84, u, 0.05 * size));
      return [
        hoop(
          legAt,
          1.74,
          1.9,
          { cols: 12, lift: 0.034 * size, high: 0.024, bevel: 0.4, region: cell('shag'), times: 2 },
        ),
        fringe(
          line,
          () => [0, -0.075 * size, 0],
          cell('fell'),
          { ups: (i) => unit([line[i][0] - fit.j.foot[0], 0.25, line[i][2] - fit.j.foot[2]]) },
        ),
      ];
    });
    pair(cuff, pelt, woven, 'leg');
    pair(locks, pelt, woven, 'leg');
  }
  if (!plated) return;
  // A keeled plate down the shin, one over the knee and a third on the foot, strapped on over the hide.
  const plates = piece('greaves' + !!pelt, () => {
    const shin = cast(
      (s, u) => {
        const mid = 1 - abs(2 * u - 1);
        return legAt(
          lerp(1.24 - 0.06 * mid, 1.84 + 0.05 * mid, s),
          0.25 + (u - 0.5) * lerp(0.62, 0.5, s),
          (lerp(0.06, 0.044, s) + 0.018 * mid) * size,
        );
      },
      {
        rows: [0, 0.35, 0.7, 1], cols: [0, 0.25, 0.5, 0.75, 1], lip: 0.008, band: [0.1, 0.1, 0.1, 0.1],
        thick: 0.03, region: cell('scrap'),
      },
    );
    const cop = cast(
      (s, u) => {
        const mid = 1 - abs(2 * u - 1),
          [wide, lift] = look([[0, 0.34, 0.05], [0.42, 1, 0.074], [1, 0.3, 0.076]], s);
        return legAt(lerp(0.78, 1.2, s), 0.25 + (u - 0.5) * 0.46 * wide, (lift + 0.022 * mid) * size);
      },
      {
        rows: [0, 0.4, 1], cols: [0, 0.5, 1], lip: 0.008, band: [0.12, 0.1, 0.12, 0.1], thick: 0.04,
        region: cell('scrap'),
      },
    );
    const strap = [1.42, 1.7].map((v) =>
      track(
        legAt,
        around(12).map((u) => [v, u]),
        0.034 * size,
        0.045,
        0.012,
        { closed: true, region: cell('strap'), whole: 0.5 },
      ),
    );
    const [root, tip] = [legAt(0.98, 0.25, 0.09 * size), legAt(0.93, 0.25, 0.2 * size)];
    return { shin, cop, strap, spike: spikes([[root, add(tip, [0, 0.03, 0]), 0.026 * size]]) };
  });
  const knees = bones.shin.map((b) => [b, 1]),
    hinge = bones.leg.map((leg, k) => [leg, 0.45, bones.shin[k], 0.55]);
  pair(plates.strap, darker(hide, 0.7), woven, 'leg');
  pair(plates.shin, iron, forged, knees);
  pair(plates.cop, iron, forged, hinge);
  for (const { horn, collar } of plates.spike) {
    pair(horn, ice ?? iron, ice ? gem : forged, hinge);
    pair(collar, iron, forged, hinge);
  }
}

// ——— Arms ———
export function sleeves(fit) {
  const { p, kit, a, plated, robed, orc, woman, piece, pair } = fit,
    { cloth, second, iron, woven, forged, sleeve: arms } = paints(fit);
  // Orcs fight with bare arms, whatever covers the rest.
  if (orc && !woman && !robed) {
    const arm = piece('foe bare arm', () =>
      sleeve(
        a,
        [
          -0.4, -0.1, 0.1, 0.3, 0.52, 0.72, 0.9, 1, 1.12, 1.3, 1.55, 1.8, 2.02,
        ].map((v) => ({ v, lift: v < 0 ? -0.012 : 0.001 })),
        12,
        cell('arm-bare'),
      ),
    );
    pair(arm, darker(kit.skin, 0.66), flesh, 'arm');
    return;
  }
  const region = plated ? 'ringmail' : robed && sacred(fit) ? 'drape' : 'linen',
    full = robed ? 1.3 : 1.98;
  const arm = piece('foe sleeve' + region, () =>
    sleeve(
      a,
      [
        [-0.7, -0.034], [-0.42, -0.02], [-0.2, -0.002], [0, 0.012], [0.22, 0.02], [0.46, 0.022],
        [0.7, 0.022], [0.9, 0.024], [1.04, 0.022], [1.24, 0.02], [1.5, 0.022], [1.75, 0.022], [1.98, 0.012],
      ]
        .filter(([v]) => v <= full)
        .map(([v, lift]) => ({
          v,
          lift: lift + (robed ? 0.014 * ease(0.2, 1, v) : 0),
          // The band of signs belongs to the hem, further down.
          paint: (_, t) => (region === 'drape' ? max(0, t) * 0.58 : max(0, t) / 2),
        })),
      14,
      cell(region),
    ),
  );
  p.accent(second);
  pair(arm, plated ? iron : arms ?? cloth, plated ? forged : woven, 'arm');
}
export function bracers(fit) {
  const { p, kit, robed, plated, race, orc, woman, piece, pair, armAt } = fit,
    { cloth, second, iron, hide, ice, woven, forged, gem } = paints(fit),
    size = race >= 2 ? 1.2 : 1;
  if (robed) {
    // Sleeves fall open and stop short of the wrist, so that a reaching hand is never lost in them.
    const holy = sacred(fit),
      wide = orc && !woman ? 0.8 : 1,
      drop = (u) => 0.72 + 0.5 * max(0, -cos((u - 0.05) * 2 * PI + 1.2)),
      flare = (s) => look([[0, 0.022], [0.3, 0.04], [0.65, 0.066], [1, 0.096]], s)[0] * wide;
    const rag = (s, u) => (holy ? 0 : s * 0.07 * sin(u * 44));
    // The bare arm goes on inside.
    const bare = piece('foe forearm', () =>
      sleeve(
        fit.a,
        [1.05, 1.3, 1.55, 1.8, 1.94, 2.04].map((v) => ({ v, lift: 0.001 })),
        10,
        cell('arm-bare'),
      ),
    );
    pair(bare, darker(kit.skin, orc ? 0.66 : 0.9), flesh, 'arm');
    const [bell, inside] = piece('foe bells' + holy, () => [
      cast((s, u) => armAt(lerp(1.0, 1.76, s) + rag(s, u), u, flare(s) * drop(u)), {
        rows: [0, 0.3, 0.65, 1], cols: around(holy ? 12 : 18), thick: 0,
        region: (
          (c) => ({ ...c, y: c.y + c.h * (holy ? 0.4 : 0.3), h: c.h * (holy ? 0.6 : 0.7) })
        )(cell(holy ? 'drape' : 'tatters')),
      }),
      cast((s, u) => armAt(lerp(1.74, 1.2, s) + rag(1 - s, u), u, flare(1 - 0.7 * s) * drop(u) - 0.01), {
        rows: [0, 1], cols: around(holy ? 12 : 18), thick: 0, region: cell('homespun'),
        tone: (s) => 0.7 - 0.45 * s,
      }),
    ]);
    p.accent(second);
    pair(bell, cloth, woven, 'arm');
    pair(inside, second, woven, 'arm');
    return;
  }
  const straps = piece('foe wrists', () => [
    sleeve(
      fit.a,
      [[1.3, 0.008], [1.31, 0.024], [1.6, 0.018], [1.9, 0.02], [1.91, 0.006]].map(([v, lift], i) => ({
        v,
        lift: lift * size,
        paint: () => [0, 0.04, 0.5, 0.96, 1][i],
      })),
      12,
      cell('tanned'),
    ),
    ...[1.42, 1.62, 1.82].map((v, i) =>
      track(
        armAt,
        around(12).map((u) => [v + 0.05 * sin(u * 2 * PI + i), u]),
        0.022 * size,
        0.034,
        0.012,
        { closed: true, region: cell('strap'), whole: 0.45 },
      ),
    ),
  ]);
  p.accent(second);
  pair(straps[0], hide, woven, 'arm');
  pair(straps.slice(1), darker(hide, 0.62), woven, 'arm');
  if (!plated) return;
  const { guard, thorns } = piece('foe guard', () => ({
    guard: cast(
      (s, u) => {
        const mid = 1 - abs(2 * u - 1);
        return armAt(
          lerp(1.12 - 0.14 * mid, 1.86 + 0.05 * mid, s),
          0.5 + (u - 0.5) * lerp(0.62, 0.54, s),
          (lerp(0.062, 0.036, s) + 0.02 * mid) * size,
        );
      },
      {
        rows: [0, 0.35, 0.7, 1], cols: [0, 0.25, 0.5, 0.75, 1], lip: 0.008, band: [0.1, 0.1, 0.1, 0.1],
        thick: 0.03, region: cell('scrap'),
      },
    ),
    thorns: spikes(
      [1.24, 1.46, 1.68].map(
        (v, i) => [
          armAt(v, 0.5, 0.06 * size), add(armAt(v - 0.12, 0.5, (0.17 - 0.02 * i) * size), [0, 0.02, 0]),
          (0.022 - 0.002 * i) * size,
        ],
      ),
    ),
  }));
  const pin = bones.fore.map((b) => [b, 1]);
  pair(guard, iron, forged, pin);
  for (const { horn, collar } of thorns) {
    pair(horn, ice ?? iron, ice ? gem : forged, pin);
    pair(collar, iron, forged, pin);
  }
}
export function hands(fit) {
  const { p, kit, a, orc, robed, piece, put } = fit,
    { hide, second } = paints(fit),
    gloved = !robed && !orc;
  const fists = piece('foe hands' + gloved, () =>
    [1, 0.34].map((curl) =>
      hand(a, curl, cell(gloved ? 'glove' : 'hand'), { bulk: gloved ? 1.12 : 1.04, knuckles: true }),
    ),
  );
  p.accent(second);
  for (const k of [0, 1]) {
    p.pin([bones.hand[k], 1]);
    // The weapon hand is always closed.
    for (const part of fists[k === 0 && kit.armed ? 0 : 1])
      put(
        k ? part : reflect(part),
        gloved ? darker(hide, 0.6) : darker(kit.skin, orc ? 0.66 : 0.9),
        gloved ? strands : flesh,
      );
  }
}

// ——— Below the belt ———
const torn = (c, v, deep) => (c % 2 ? -deep : deep * 0.4) * v ** 3;
export function robe(fit) {
  const { p, kit, a, top, piece, put, hw } = fit,
    { cloth, second, woven } = paints(fit),
    holy = sacred(fit),
    low = 0.11,
    cut = cutOf(fit, low, 1.1);
  const across = (t) => hw * lerp(0.5, 0.64, t),
    before = (t) => {
      const [y, , d, z] = cut(t * 0.86);
      return [y, z + d + 0.026];
    };
  const [skirt, flap] = piece('foe robe' + holy, () => {
    const cols = 44;
    const skirt = gown(
      [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.69, 0.78, 0.89, 1].map(cut),
      cols,
      cell(holy ? 'habit' : 'tatters'),
      { folds: 11, deep: 0.085 },
    );
    // Its hem has been dragged through every thorn between here and the sea.
    const { position: v } = skirt.attributes;
    for (let c = 0; c <= cols; c++) {
      const i = v.count - 1 - c;
      v.setY(
        i,
        v.getY(i) + (c % 2 ? 0.05 : -0.01) * (holy ? 0.6 : 1.4) * (0.6 + 0.4 * sin((c % cols) * 2.3)),
      );
    }
    const flap = panel(12, 6, cell(holy ? 'scroll' : 'warrag'), (u, v, r, c) => {
      const [y, z] = before(v);
      return [
        u * across(v), y - (holy ? 0.08 * (1 - abs(u)) * v : 0) + (holy ? 0 : torn(c, v, 0.05)),
        z - 0.03 * u * u + 0.012, 1.04 - 0.1 * v,
      ];
    });
    return [skirt, flap];
  });
  kit.hung = pattern(a, { skirt: cut, flaps: [before], wide: across(0.6) });
  p.accent(second);
  p.pin(hangs(top, low, cut));
  put(skirt, cloth, woven);
  p.pin((x, y) => bind(flapPins((top - y) / (top - before(1)[0]), 0)));
  put(flap, holy ? second : darker(cloth, 0.7), woven);
}
// Rags before and behind, each hung from the middle of the belt.
export function tabard(fit) {
  const { p, kit, a, g, hip, top, plated, piece, put, hw, hd, hz } = fit,
    { cloth, second, woven } = paints(fit);
  const long = 0.62 * (hip / 1.16),
    half = (t) => lerp(0.62, 0.74, t) * hw;
  const falls = [1, 0.86].map((share) => (t) => {
    const y = lerp(top, hip - long * share, t),
      s = share === 1 ? 1 : -1,
      out = max(
        lerp(hd + 0.05, hd + 0.09 + g.thigh * 0.24, ease(0, 0.6, t)),
        s * a.torso.leave([0, max(y, hip), hz], [0, 0, s], 0.05),
      );
    return [y, hz + s * out];
  });
  const flaps = piece('war rags', () =>
    falls.map((fall, back) =>
      panel(10, 10, cell('warrag'), (u, v, r, c) => {
        const [y, z] = fall(v),
          s = back ? -1 : 1,
          wave = 0.35 * sin(u * 7) + 0.65 * cos(u * 4.4);
        return [
          s * u * half(v),
          y + torn(c, v, 0.055) - 0.05 * v * (1 - abs(u)),
          z + s * (0.02 * v * wave - 0.03 * u * u),
          1 - 0.1 * v + 0.14 * v * wave,
        ];
      }),
    ),
  );
  kit.hung = pattern(a, { flaps: falls, wide: half(0.6), cop: plated ? 0.09 : 0.03 });
  p.accent(second);
  flaps.forEach((flap, back) => {
    const low = falls[back](1)[0];
    p.pin((x, y) => bind(flapPins((top - y) / (top - low), back)));
    put(flap, cloth, woven);
  });
}
// Plates or flaps of hide over the outside of each thigh, every row wider than the one that covers it.
export function hips(fit) {
  const { p, j, g, race, plated, hip, top, piece, pair, hw, hd, hz } = fit,
    { hide, iron, pelt, second, woven, forged } = paints(fit);
  const rows = piece('foe hips' + plated, () =>
    [1, 0].map((i) => {
      const drop = 0.15 * (hip / 1.16) * (race === 3 ? 1.2 : 1),
        high = top + 0.012 - i * drop * 0.9;
      return cast(
        (s, u) => {
          const mid = 1 - abs(2 * u - 1),
            turn = lerp(1.62 - 1.12, 1.62 + 0.98, u),
            y = high - drop * (1.3 * s + (plated ? 0.3 * s * mid : 0.22 * s * abs(sin(u * PI * 3)))),
            low = ease(0, 0.24, top - y),
            flare = 0.024 + 0.014 * i + 0.036 * s + 0.008 * mid;
          return [
            sin(turn) * (lerp(hw + 0.02, j.leg[0] + g.thigh * 1.12, low) + flare),
            y,
            hz + cos(turn) * (lerp(hd + 0.03, g.thigh * 1.28, low) + flare),
          ];
        },
        {
          rows: [0, 0.5, 1],
          cols: [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1],
          lip: plated ? 0.008 : 0.004,
          band: plated ? [0, 0.1, 0.12, 0.1] : [0, 0, 0, 0],
          thick: 0.02,
          region: cell(plated ? 'scrap' : 'tanned'),
          shut: ['top'],
          tone: (s) => 0.72 + 0.28 * s,
        },
      );
    }),
  );
  const thigh = [0, 1].map((k) => [bones.hips, 0.45, bones.leg[k], 0.55]);
  p.accent(second);
  rows.forEach(
    (row, i) => pair(row, plated ? iron : darker(hide, i ? 1 : 0.8), plated ? forged : woven, thigh),
  );
  if (!pelt) return;
  const locks = piece('hip fur', () => {
    const line = around(12).map((u) => {
      const turn = lerp(0.42, 2.7, u);
      return [sin(turn) * (hw + 0.05), top + 0.02, hz + cos(turn) * (hd + 0.055)];
    });
    return fringe(
      line,
      () => [0.05, -0.14 * (hip / 1.16), 0],
      cell('fell'),
      { ups: (i) => unit([line[i][0], 0.3, line[i][2] - hz]) },
    );
  });
  pair(locks, pelt, woven, thigh);
}
export function belt(fit) {
  const { p, weights, plated, piece, put } = fit,
    { hide, iron, forged, woven, pouches = !plated } = paints(fit);
  p.pin(weights.trunk);
  const { band, tail, metal } = girdle(
    fit,
    { lift: plated ? 0.044 : 0.036, wide: plated ? 0.052 : 0.036, big: plated ? 1.1 : 1 },
  );
  const dye = darker(hide, 0.72);
  put(band, dye, woven);
  if (!plated) put(tail, dye, woven);
  for (const part of metal) put(part, iron, forged);
  if (sacred(fit) || !pouches) return;
  p.pin([bones.hips, 1]);
  const bags = piece('foe pouches', () =>
    [[0.98, 0.052, 0.052], [-1.04, 0.045, 0.05]].flatMap(
      ([turn, w, h]) => bag(w, h, 0.05).map((g) => onHip(fit, g, turn, 0.8, 0.024)),
    ),
  );
  for (const g of bags) put(g, hide, woven);
}
// Arrows in a case across the back.
export function quiver(fit) {
  const { p, a, j, rib, hip, piece, put } = fit,
    { hide, cloth, forged, iron, woven } = paints(fit);
  const { hull, rims, vanes } = piece('foe quiver', () => {
    const size = hip / 1.16,
      from = [0, rib - 0.02, j.chest[2]],
      behind = from[2] - a.torso.leave(from, [0, 0, -1], 0.03);
    const set = (part) => part.scale(size, size, size).rotateZ(-0.52).rotateX(-0.12).translate(
      -j.arm[0] * 0.18,
      rib - 0.2 * size,
      behind - 0.1 * size,
    );
    const about = (y, r) => (u) => [r * sin(u * 2 * PI), y, r * cos(u * 2 * PI)];
    const band = (y, r) => hoop(
      (v, u) => about(y - v, r)(u),
      0,
      0.05,
      { cols: 9, lift: 0, high: 0.012, region: cell('edging') },
    );
    return {
      hull: set(
        cast(
          (s, u) => about(lerp(0.48, -0.08, s), lerp(0.09, 0.062, s))(u),
          {
            rows: [0, 0.5, 1], cols: around(10), thick: 0.02, region: cell('bootleg'),
            shut: ['left', 'right'],
          },
        ),
      ),
      rims: [band(0.48, 0.096), band(0, 0.076)].map(set),
      vanes: [
        [-0.04, 0.02, 0.14], [0.034, 0.036, 0.19], [0.01, -0.042, 0.11], [0.052, -0.02, 0.15],
      ].flatMap(([x, z, y]) =>
        [0, 1].map((n) =>
          set(
            quill(
              [x, 0.4 + y, z],
              [x * 1.1, 0.62 + y, z],
              0.03,
              [cos(n * 1.57 + x * 9), 0, sin(n * 1.57 + x * 9)],
              cell('leaf'),
              0.6,
            ),
          ),
        ),
      ),
    };
  });
  p.pin([bones.chest, 1]);
  p.accent(cloth);
  put(hull, hide, woven);
  for (const rim of rims) put(rim, iron, forged);
  vanes.forEach((vane, i) => put(vane, i % 4 < 2 ? 0xb8a888 : cloth, strands));
}

// ——— On the back, the head and the shoulders ———
export function cloak(fit) {
  const { p, a, j, weights, robed, hip, piece, put } = fit,
    { cloth, second, woven } = paints(fit);
  const sheet = piece('foe cloak' + robed, () => {
    const [, nape] = j.cape,
      wide = j.arm[0] * (robed ? 0.94 : 1),
      cols = 20,
      back = (y) => -a.torso.leave([0, y, j.chest[2]], [0, 0, -1], 0.045) + j.chest[2],
      fall = [];
    return panel(10, cols, cell('tatters'), (u, v, r, c) => {
      const [half] = look([[0, 0.5], [0.12, 0.78], [0.4, 0.9], [1, 1.18]], v);
      const fold = 1 - 2 * abs(sin(u * PI * 1.82 + 0.35)) ** 0.75,
        deep = 0.012 + 0.058 * ease(0.08, 0.9, v),
        // Long tongues of cloth are left where the rest has gone.
        hem = 0.16 * hip + (c % 2 ? 0.1 : 0) * hip + 0.07 * hip * sin(c * 2.6),
        y = lerp(nape + 0.015 - 0.05 * u * u, hem, v ** 0.92);
      fall[r] = min(fall[r - 1] ?? 1, back(max(y, hip)));
      return [
        -u * half * wide - 0.35 * deep * cos(u * PI * 3.64 + 0.7),
        y,
        fall[r] - 0.02 - 0.12 * v * v + 0.1 * u * u * (1 - 0.6 * v) - deep * (0.5 + 0.5 * fold),
        0.8 + 0.3 * fold * ease(0, 0.35, v),
      ];
    });
  });
  p.pin(weights.cape);
  p.accent(second);
  put(sheet, cloth, woven);
}
export const head = (fit) => {
  const { kit, plated, robed, race } = fit,
    { garb } = kit,
    { iron, rim, ice } = garb;
  hats(fit, {
    ...garb,
    name: kit.look,
    metal: iron,
    // Nobody ties a rag over tusks.
    // An orc's jaw is too broad for a mask.
    hat: robed ? garb.crownOf : plated ? 'pot' : race === 2 && garb.hood === 'mask' ? 'hood' : garb.hood,
    ice,
    rim,
  });
};
