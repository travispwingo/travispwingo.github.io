import * as T from './lib/three.module.min.js';
import { anatomy, buildOf, usually } from './builds.js';
import { arms, reflect } from './armoury.js';
import { handiwork } from './handiwork.js';
import { paint } from './wardrobe.js';
import { strength, stuff } from './forge.js';
import { ease, heightOf, onArm, onLeg, onTrunk, unit } from './tailor.js';
import * as outfit from './outfit.js';
import * as workwear from './workwear.js';
import * as rabble from './rabble.js';
import { human } from './lionguard.js';
import { elf } from './leafweave.js';
import { orc } from './bonehide.js';
import { dwarf } from './runeplate.js';

// THE SKELETON OF EVERY PERSON
//
// No bone is turned at rest, so all of them share the model's axes: +X is the actor's left (the shield side),
// +Y is up and +Z is the way they face. Rotations are Euler XYZ in radians within the parent's frame.
// Pairs are listed [weapon side, shield side]. Below, `side` is -1 for the first and +1 for the second.
//
//   bone       parent      pivot                    what positive angles do
//   hips       (root)      pelvis                   x tips forward, y turns to the left, z leans to the right
//   spine      hips        waist                    the same, for everything above the belt
//   chest      spine       bottom of the ribs       the same, for ribs, shoulders, arms, neck and cloak
//   neck       chest       between the collarbones  the same
//   head       neck        top of the neck          x nods, y looks left, z tilts to the right
//   clavicle   chest       beside the breastbone    side * z shrugs up, side * y draws the shoulder back
//   arm        clavicle    shoulder                 x swings it back, side * z out, side * y turns it outward
//   fore       arm         elbow                    only ever negative: -x bends it
//   hand       fore        wrist                    -x lifts the hand in front, side * z out, y twists
//   grip       hand        middle of the fist       aims whatever is held: x tips its top forward
//   leg        hips        hip                      x swings it back, side * z out, side * y turns the toes
//   shin       leg         knee                     only ever positive: x folds the heel back
//   foot       shin        ankle                    x points the toes down
//   cape[0-2]  chest       nape, then each link     x blows it back, z sways it
//   nock       weapon grip middle of the bowstring  +z runs along the arrow. Its size shows or hides it
//   flap       hips        four down the front of a tabard, then four down the back
//   skirt      hips        ten columns of four around a robe
//
// Only the hips and the nock may also change position. Everything else hangs from them.
// Numbers are the bone's place in the skeleton. Older ones never move, so new bones join at the end. Those of
// hanging cloth come last, for only its wearers have them. drapery.js places them after everything else.
const series = (from, n) => Array.from({ length: n }, (_, i) => from + i);
export const bones = {
  hips: 0,
  spine: 1,
  head: 2,
  cape: [3, 4, 5],
  arm: [6, 8],
  fore: [7, 9],
  leg: [10, 12],
  shin: [11, 13],
  grip: [14, 15],
  chest: 16,
  neck: 17,
  clavicle: [18, 19],
  hand: [20, 21],
  foot: [22, 23],
  nock: 24,
  flap: series(25, 8),
  skirt: series(33, 40),
};
// How far the string of a bow rests behind the hand that holds it.
export const brace = 0.2;
// The bone each one hangs from, in skeleton order.
export const parents = [
  -1, // hips
  bones.hips, // spine
  bones.neck, // head
  bones.chest, // three links of the cloak
  bones.cape[0],
  bones.cape[1],
  bones.clavicle[0], // right arm and forearm, then left
  bones.arm[0],
  bones.clavicle[1],
  bones.arm[1],
  bones.hips, // right thigh and shin, then left
  bones.leg[0],
  bones.hips,
  bones.leg[1],
  ...bones.hand, // grips
  bones.spine, // chest
  bones.chest, // neck
  bones.chest, // clavicles
  bones.chest,
  ...bones.fore, // hands
  ...bones.shin, // feet
  bones.grip[0], // nock
  ...[...bones.flap, ...bones.skirt].map(() => bones.hips),
];

// Rest position of every joint of the body, in skeleton order. Skinning and animation both start from here.
export function joints(race, woman = usually(race)) {
  const list = [];
  for (const [name, [x, y, z]] of Object.entries(buildOf(race, woman).joints))
    if (name === 'cape')
      bones.cape.forEach((i, link) => (list[i] = [x, y - ((y - 0.1) / 3) * link, z - 0.05 * link]));
    else if (Array.isArray(bones[name])) bones[name].forEach((i, k) => (list[i] = [k ? x : -x, y, z]));
    else list[bones[name]] = [x, y, z];
  const [x, y, z] = list[bones.grip[0]];
  list[bones.nock] = [x, y, z - brace];
  return list;
}

const toward = (a, b) => unit(b.map((n, i) => n - a[i]));
// Flatten [[bone, weight], ...] into the four strongest, adding up to one.
export function bind(list) {
  const kept = [];
  for (const one of list) {
    if (!(one[1] > 0.001)) continue;
    let i = kept.length;
    for (; i && kept[i - 1][1] < one[1]; i--) kept[i] = kept[i - 1];
    kept[i] = one;
  }
  const n = Math.min(4, kept.length),
    flat = [];
  let total = 0;
  for (let i = 0; i < n; i++) total += kept[i][1];
  for (let i = 0; i < n; i++) flat.push(kept[i][0], kept[i][1] / total);
  return flat;
}
// Weights along a run of bones. `turns` lists each joint after the first as [bone, point, direction, reach].
// A point hands over from one bone to the next while it crosses the plane through that joint, `reach` metres
// to either side of it, so nothing creases or tears wherever the piece happens to be cut.
const run = (first, turns) => (x, y, z) => {
  const list = [];
  let left = 1;
  for (let i = turns.length - 1; i >= 0; i--) {
    const [bone, at, along, reach] = turns[i];
    const w = ease(-reach, reach, (x - at[0]) * along[0] + (y - at[1]) * along[1] + (z - at[2]) * along[2]);
    list.push([bone, left * w]);
    left *= 1 - w;
  }
  list.push([first, left]);
  return list;
};
// The skin of one race: each entry turns a point on the resting body into bone weights for `p.pin`.
//   trunk     belt, ribs and collar. The top corners follow the clavicles
//   head      throat to crown. Hair and beards that fall lower rest on the chest
//   arm[k]    shoulder to fingers        sleeve[k]  the same without the wrist
//   leg[k]    hip to toes
//   cape      the cloak, its top corners tucked under the shoulders
// Hard pieces must not bend: give `p.pin` the weights of a single point, as in p.pin(weights.trunk(x, y, z)).
export function skin(race, woman) {
  const pins = joints(race, woman),
    at = (bone) => pins[bone],
    up = [0, 1, 0];
  const waist = at(bones.spine)[1],
    ribs = at(bones.chest)[1],
    top = at(bones.arm[1])[1],
    wide = at(bones.arm[1])[0];
  const column = run(bones.hips, [
    [bones.spine, [0, waist - 0.01, 0], up, 0.11],
    [bones.chest, at(bones.chest), up, Math.min(0.1, (ribs - waist) * 0.45)],
  ]);
  // How much a point near the top of the body belongs to the shoulder on its own side.
  const shrug = (x, y, most) =>
    most * ease(0.25 * wide, 0.95 * wide, Math.abs(x)) * ease(ribs, T.MathUtils.lerp(ribs, top, 0.8), y);
  const tuck = (list, x, share) => [
    ...list.map(([bone, w]) => [bone, w * (1 - share)]),
    [bones.clavicle[x < 0 ? 0 : 1], share],
  ];
  const throat = at(bones.neck),
    chin = at(bones.head)[1] - 0.06,
    gap = Math.max(0.03, (chin - throat[1] - 0.01) / 2);
  const face = run(bones.chest, [
    [bones.neck, throat, up, 0.055],
    [bones.head, [0, chin - gap, 0], up, gap],
  ]);
  const limb = (k) => {
    const side = k ? 1 : -1,
      [shoulder, elbow, wrist, fist] = [bones.arm, bones.fore, bones.hand, bones.grip].map((b) => at(b[k])),
      [hip, knee, ankle] = [bones.leg, bones.shin, bones.foot].map((b) => at(b[k]));
    // Hinges share their angle evenly between the two bones they join.
    const hinge = (a, b, c) => unit(toward(a, b).map((n, i) => n + toward(b, c)[i]));
    const arm = [
      [bones.arm[k], shoulder, unit([side * 0.55, -1, 0]), 0.09],
      [bones.fore[k], elbow, hinge(shoulder, elbow, wrist), 0.065],
      [bones.hand[k], wrist, hinge(elbow, wrist, fist), 0.045],
    ];
    return {
      arm: run(bones.clavicle[k], arm),
      sleeve: run(bones.clavicle[k], arm.slice(0, 2)),
      leg: run(bones.hips, [
        [bones.leg[k], hip, unit([side * 0.3, -1, 0]), 0.09],
        [bones.shin[k], knee, hinge(hip, knee, ankle), 0.09],
        [bones.foot[k], ankle, unit([0, -1, 0.25]), 0.055],
      ]),
    };
  };
  const limbs = [limb(0), limb(1)],
    pin = (weigh) => (x, y, z = 0) => bind(weigh(x, y, z));
  const links = bones.cape.map(at);
  return {
    trunk: pin((x, y, z) => tuck(column(x, y, z), x, shrug(x, y, 0.8))),
    head: pin(face),
    arm: limbs.map((l) => pin(l.arm)),
    sleeve: limbs.map((l) => pin(l.sleeve)),
    leg: limbs.map((l) => pin(l.leg)),
    cape: pin((x, y) => {
      // Stiff at each seam, supple between, so the chain bends as one sheet.
      const f = T.MathUtils.clamp((links[0][1] - y) / (links[0][1] - links[1][1]), 0, 2),
        i = Math.min(1, Math.floor(f));
      const sheet = [
        [bones.cape[i], 1 - f + i],
        [bones.cape[i + 1], f - i],
      ];
      return tuck(sheet, x, shrug(x, y, 0.5));
    }),
  };
}

export const jewels = [0x56a8ff, 0x55f0a0, 0xc77dff, 0xffd76a];
const houses = [human, elf, orc, dwarf];
// Finished pieces are kept, for the next person of the same build can wear them too.
const made = new Map();

// The metals of late armour were mixed for light cells. Painted ones are paler, for their shadows are
// painted.
const burnished = (hex) => {
  const c = new T.Color(hex);
  return c.multiplyScalar(0.2 / Math.max(0.02, strength(c.r, c.g, c.b))).lerp(new T.Color(stuff.steel), 0.25);
};

// Light cells give a jewel its own light. A painted one is as deep as its colour, for it glows by itself.
const deep = (hex) => {
  const c = new T.Color(hex);
  return c
    .multiplyScalar(0.23)
    .add(new T.Color(hex).multiplyScalar(0.33).multiply(c.clone().multiplyScalar(4)));
};

// Dress one person. `p` places geometry, `p.pin` chooses the bones that carry whatever follows and `p.accent`
// its second dye. Each thing worn is one function: of the wearer's own people for a hero or a soldier, of
// workwear.js for the town and of rabble.js for an enemy. outfit.js has what the four peoples share.
// Sewn in steps, one for each thing or two, so that a frame has room for it.
export function* tailoring(p, kit) {
  const { race, woman, job, style, grade, trim } = kit;
  const a = anatomy(race, woman),
    house = houses[race],
    // Players and soldiers wear what their own people make.
    wear = { ...outfit, ...(kit.hero ? house : style === 'plain' ? workwear : rabble) },
    { joints: j, girth: g } = a;
  Object.assign(kit, {
    a,
    house,
    // What the metal of a painted cell looks like once it is forged of `kit.metal`.
    alloy: kit.exotic ? burnished(kit.metal) : stuff[house.metal ?? 'steel'],
    stone: deep(kit.jewel),
    gild: paint('gilt', trim(5)),
    plate: paint('plate', trim(5)),
    weave: paint('cloth', trim(5)),
  });
  const orc = race === 2,
    plated = style === 'plate',
    robed = style === 'robe',
    hunts = style === 'leather',
    // Orcs fight bare to the waist under a harness, and dwarven hunters lace on a coat of plates.
    bare = kit.hero && (plated || hunts) && orc && !woman,
    hip = j.hips[1],
    weights = skin(race, woman);
  // What every function of an outfit is given.
  const fit = {
    // The person being made, what was asked for, the body with its joints and girths, and the bones.
    ...{ p, kit, house, a, j, g, weights, pins: joints(race, woman) },
    ...{ race, woman, job, style, grade, trim, orc, plated, robed, hunts, bare },
    brigand: hunts && race === 3,
    // Other orcs need an open neckline, or their clothes would climb past the jaw. A hood hides that.
    bull: orc && !woman && !bare,
    // Elven plate leaves the arms free, and only orcs go to war without trousers.
    barearm: bare || (plated && race === 1),
    savage: plated && orc,
    under: kit.under,
    leather: 0x48301f,
    // Heights of the ribs, waist, hips and belt.
    rib: j.chest[1],
    waist: j.spine[1],
    hip,
    top: heightOf(a, 0.7),
    // Half the width, half the depth and the middle of the hips.
    hw: g.hip[0],
    hd: g.hip[1],
    hz: j.hips[2],
    // Points on the body: (how far down or along, how far around, how far off the skin).
    ...{ trunkAt: onTrunk(a), armAt: onArm(a), legAt: onLeg(a) },
    // Make a shape once for each race and sex, apart for heroes, townsfolk and enemies. `name` has to tell
    // apart whatever else it depends on.
    piece(name, make) {
      const key = [race, woman, kit.hero, style === 'plain', name].join();
      if (!made.has(key)) made.set(key, make());
      return made.get(key);
    },
    put: (geometry, color, tile) => p(geometry, color, 0, 0, 0, 1, 1, 1, 0, 0, 0, tile),
    // The same piece on both sides, carried by its own limb. `pin` is a kind of skin or a pair of bones.
    pair(geometry, color, tile, pin) {
      for (const k of [0, 1]) {
        p.pin(typeof pin === 'string' ? weights[pin][k] : pin[k]);
        for (const part of [geometry].flat()) fit.put(k ? part : reflect(part), color, tile);
      }
    },
    // Paint for whatever a gear slot made of gold, plate or cloth, and the light in its stones.
    gild: (slot) => paint('gilt', trim(slot)),
    armour: (slot) => paint('plate', trim(slot)),
    weave: (slot) => paint('cloth', trim(slot)),
    // The same for rich cells, on metal or on anything that can be dyed.
    rich: (slot) => paint('armour', trim(slot)),
    dress: (slot) => paint('dress', trim(slot)),
    jewel: (slot) => new T.Color(kit.jewel).multiplyScalar(grade[slot] > 2 ? 1.6 : 0.9),
  };
  p.accent(fit.under);
  for (const part of ['trunk', 'collar', 'trousers', 'boots', 'sleeves', 'bracers', 'hands']) {
    wear[part](fit);
    yield;
  }
  if (robed) wear.robe(fit);
  else if (style === 'plain') wear.tunic(fit);
  else {
    wear.tabard(fit);
    yield;
    wear.hips(fit);
  }
  yield;
  wear.belt(fit);
  if (hunts && kit.armed && job === 1) wear.quiver(fit);
  yield;
  if (kit.cape) wear.cloak(fit);
  yield;
  p.pin(weights.trunk);
  wear.head(fit);
  yield;
  p.accent(kit.lining);
  wear.shoulderguards(fit);
  yield;
  p.settle();
  yield;
  const held = {
    gild: fit.gild(4),
    plate: fit.armour(4),
    weave: fit.weave(4),
    jewel: fit.jewel(4),
    dress: fit.dress(4),
    rich: fit.rich(4),
  };
  if (kit.armed) arms(p, { ...kit, ...held }, fit.pins);
  if (kit.garb?.tool) handiwork(p, fit, kit.garb.tool);
}
