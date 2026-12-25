import { air } from './climate.js';
import { waterAt } from './relief.js';
import { towns, origins } from './plots.js';
import { roomAt } from './layout.js';
import { sites } from './realm.js';
import { stories } from './haunts.js';
import { species, residents } from './bestiary.js';
import { usually } from './builds.js';

// The sound of a place: the wind that is always there, creatures that call now and then from somewhere, and
// water, fire, a forge or an inn heard from where they are. `stage` is what audio.js offers.

// Which voice a creature has, by kind or by body, where bestiary.js does not name one.
const families = {
  Boar: 'boar', 'Thicket spider': 'crawler', Ashsting: 'crawler', Wolf: 'wolf', 'Amber bear': 'bear',
    Rootwalker: 'wood',
  Mireling: 'mire', Snapjaw: 'croc', Wisp: 'wisp', 'Cinder imp': 'imp', 'Fire elemental': 'flame',
    Shade: 'ghost',
  'Frost wraith': 'ghost', 'Crystal golem': 'stone', 'Moon moth': 'moth', 'Ice giant': 'giant',
    'Snow leopard': 'cat',
  stag: 'stag', frog: 'frog', Dragon: 'wyrm', Skeleton: 'bones', 'Bone mage': 'bones', Ghoul: 'ghoul',
    'Barrow king': 'king',
};
// Answers { family, pitch }: large bodies speak lower than small ones of their kind.
export function voiceOf(kind) {
  const s = species[kind];
  if (!s) return null;
  const pitch = 1 / (s.scale || 1) ** 0.55;
  const beast = families[kind] || s.voice || families[s.model];
  if (s.model !== 'person') return beast ? { family: beast, pitch } : null;
  // Orcs rumble, dwarves growl, elves speak a little higher.
  return { family: (s.woman ?? usually(s.race)) ? 'woman' : 'man',
    pitch: pitch * [1, 1.08, 0.82, 0.9][s.race] };
}
export const familiesOf = (g) => {
  const home = residents[g.zone.like],
    keys = g.dungeon
      ? [...g.dungeon.packs.flat(), ...g.dungeon.bosses].map(([key]) => key)
      : [...home.wild, home.den, ...home.camp];
  return [...new Set(keys.map((key) => voiceOf(key)?.family).filter(Boolean))];
};

// ——— Beds ———
// Two winds for each land, [Hz, strength]: a low one and a high one, and how much the gusts swing them. `leaves`
// is the rustle itself. Callers are [name, seconds between calls, strength], by day and by night.
const lands = [
  {
    low: [260, 0.34], high: [1100, 0.1], leaves: 0.17, gusts: 0.5,
    day: [['finch', 5, 0.34], ['thrush', 9, 0.36], ['warbler', 13, 0.2], ['cuckoo', 41, 0.3],
      ['woodpecker', 47, 0.26]],
    night: [['cricket', 3.4, 0.16], ['owl', 26, 0.4], ['frog', 21, 0.2]], insects: 0.12,
  },
  {
    low: [240, 0.36], high: [1500, 0.13], leaves: 0.27, gusts: 0.75,
    day: [['thrush', 8, 0.32], ['finch', 9, 0.24], ['woodpecker', 21, 0.34], ['crow', 33, 0.24],
      ['creak', 27, 0.1]],
    night: [['owl', 19, 0.42], ['cricket', 5, 0.14], ['creak', 23, 0.12], ['howl', 71, 0.34]], insects: 0.08,
  },
  {
    low: [200, 0.5], high: [680, 0.17], leaves: 0.13, gusts: 0.35,
    day: [['frog', 4, 0.34], ['drip', 6, 0.24], ['peeper', 11, 0.16], ['crow', 29, 0.28],
      ['bubble', 13, 0.3]],
    night: [['frog', 2.4, 0.36], ['peeper', 4, 0.2], ['katydid', 15, 0.08], ['owl', 37, 0.3],
      ['bubble', 11, 0.3]], insects: 0.13,
  },
  {
    low: [130, 0.62], high: [430, 0.15], leaves: 0, gusts: 0.6,
    day: [['spark', 4, 0.2], ['rumble', 17, 0.5], ['bubble', 11, 0.3], ['hawk', 39, 0.2], ['crow', 31, 0.22]],
    night: [['spark', 3, 0.22], ['rumble', 13, 0.55], ['bubble', 9, 0.3], ['moan', 49, 0.14]],
  },
  {
    low: [230, 0.58], high: [1900, 0.2], leaves: 0.24, gusts: 0.45,
    day: [['chime', 6, 0.32], ['warbler', 11, 0.26], ['finch', 14, 0.28], ['chime', 9, 0.24]],
    night: [['chime', 5, 0.34], ['owl', 31, 0.4], ['moan', 43, 0.2], ['cricket', 7, 0.16]], insects: 0.09,
  },
  {
    low: [300, 0.5], high: [820, 0.24], leaves: 0, gusts: 1,
    day: [['hawk', 31, 0.22], ['creak', 13, 0.2], ['crow', 37, 0.2], ['chime', 19, 0.1]],
    night: [['creak', 11, 0.24], ['howl', 47, 0.34], ['chime', 14, 0.14], ['moan', 53, 0.1]],
  },
];
const depths = {
  crypt: { low: [110, 0.5], high: [300, 0.06], leaves: 0, gusts: 0.25,
    day: [['drip', 3.4, 0.4], ['moan', 23, 0.26], ['creak', 31, 0.16], ['rumble', 41, 0.3]] },
  forge: { low: [95, 0.85], high: [420, 0.12], leaves: 0, gusts: 0.3,
    day: [['rumble', 11, 0.6], ['spark', 3, 0.3], ['bubble', 5, 0.4], ['hammer', 7, 0.12]] },
  ice: { low: [140, 0.44], high: [1300, 0.09], leaves: 0, gusts: 0.7,
    day: [['creak', 7, 0.34], ['chime', 8, 0.2], ['drip', 9, 0.2], ['moan', 37, 0.16]] },
};
const aloft = { low: [430, 1], high: [1000, 0.42], leaves: 0, gusts: 1, day: [] };
const beyond = { low: [170, 0.3], high: [900, 0.05], leaves: 0, gusts: 0.8,
  day: [['moan', 9, 0.2], ['chime', 7, 0.16]] };
const inside = { low: [120, 0.12], high: [500, 0.01], leaves: 0, gusts: 0.2,
  day: [['laugh', 9, 0.24], ['clink', 4, 0.22]] };

// What stands in the towns and can be heard: which round, from how far, how loud, and what knocks beside it. A knock
// is [call, seconds between strokes, strength]. Those that are `loose` keep no time, `always` ones go on at night.
const heard = {
  fire: { name: 'fire', far: 17, level: 0.42 },
  fountain: { name: 'water', far: 18, level: 0.34 },
  smithy: { name: 'furnace', far: 22, level: 0.4, knock: ['hammer', 0.62, 0.5] },
  furnace: { name: 'furnace', far: 34, level: 0.6, pitch: 0.7 },
  anvil: { name: 'fire', far: 9, level: 0.1, knock: ['hammer', 0.7, 0.5] },
  mill: { name: 'air', far: 26, level: 0.3, pitch: 0.8, knock: ['creak', 1.9, 0.16], always: true },
  starpool: { name: 'hum', far: 16, level: 0.1, pitch: 2 },
  orrery: { name: 'hum', far: 14, level: 0.07, pitch: 1.5, knock: ['chime', 2.6, 0.16], always: true },
  washing: { far: 13, knock: ['flap', 3.4, 0.2], loose: true, always: true },
};
const kept = {
  hens: { far: 16, knock: ['cluck', 3.6, 0.26], loose: true },
  ducks: { far: 20, knock: ['quack', 9, 0.24], loose: true },
  cats: { far: 9, knock: ['mew', 24, 0.2], loose: true, always: true },
};
// The places with a story, by land. Two of them are silent, and should be.
const told = [
  [{ name: 'bees', far: 12, level: 0.16 }, { far: 13, knock: ['kettle', 5, 0.3], loose: true, always: true }],
  [],
  [{ far: 40, knock: ['bell', 10, 0.5], loose: true, always: true }],
  [],
  [{ name: 'hum', far: 15, level: 0.2, pitch: 0.5 }],
  [
    { far: 24, knock: ['creak', 7, 0.36], loose: true, always: true },
    { far: 22, knock: ['flap', 4, 0.34], loose: true, always: true },
  ],
];

export function surroundings(stage) {
  const { ctx, out } = stage;
  const loops = new Map();
  // A round of the chamber that plays for as long as somebody stands near it.
  function ring(id, name, { at = 0, pitch = 1 } = {}) {
    let loop = loops.get(id);
    if (loop) return loop;
    const buffer = stage.sound('round.' + name);
    if (!buffer) return null;
    const source = ctx.createBufferSource(),
      dull = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      side = ctx.createStereoPanner();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = pitch;
    dull.type = 'lowpass';
    gain.gain.value = 0;
    source.connect(dull).connect(gain).connect(side).connect(out);
    source.start(ctx.currentTime, (at || Math.random()) * buffer.duration);
    loop = { source, dull, gain, side, fresh: true };
    loops.set(id, loop);
    return loop;
  }
  function aim(loop, level, { pan = 0, dull = 16000, slow = 0.4 } = {}) {
    if (!loop) return;
    const t = ctx.currentTime;
    // A new round starts where it stands. An old one moves there.
    if (loop.fresh) {
      loop.side.pan.value = pan;
      loop.dull.frequency.value = dull;
      loop.fresh = false;
    }
    loop.gain.gain.setTargetAtTime(level, t, slow);
    loop.side.pan.setTargetAtTime(pan, t, 0.12);
    loop.dull.frequency.setTargetAtTime(dull, t, slow);
    loop.quiet = level > 0.0005 ? 0 : loop.quiet || t;
  }
  let names = [],
    due = [],
    gust = 0.5,
    blow = 0,
    look = 0,
    springs = [],
    storm = 0,
    room = null;
  // Fires, forges and gates do not move, so a land's list is made once.
  let listed = null;
  const list = [];
  function sources(g) {
    if (listed === g.zone) return list;
    listed = g.zone;
    list.length = 0;
    const hum = (e) => list.push({ x: e.x, z: e.z, name: 'hum', far: 11, level: 0.08, pitch: 2 });
    for (const e of g.residents('portal', g.zone.id)) list.push({ x: e.x, z: e.z, name: 'hum', far: 26, level: 0.17 });
    [...g.residents('beacon', g.zone.id), ...g.residents('shrine', g.zone.id)].forEach(hum);
    if (g.dungeon) return list;
    if (g.zone.number !== undefined) return abroad(g, hum);
    const [ox, oz] = origins[g.zone.id],
      { props, inn, pets } = towns[g.zone.id];
    for (const [kind, x, z] of props) {
      if (heard[kind]) list.push({ x: x + ox, z: z + oz, ...heard[kind] });
    }
    for (const [kind, animals] of Object.entries(pets))
      for (const [x, z] of Array.isArray(animals[0]) ? animals : [animals])
        list.push({ x: x + ox, z: z + oz, ...kept[kind] });
    const lonely = stories[g.zone.id];
    for (const one of told[g.zone.id]) list.push({ x: lonely.x + ox, z: lonely.z + oz, ...one });
    list.push({ x: inn.x + ox, z: inn.z + oz, name: 'murmur', far: 19, level: 0.42, inn });
    for (const s of sites)
      if (s.zone === g.zone.id && s.kind === 'camp') list.push({ x: s.x, z: s.z, name: 'fire', far: 26,
        level: 0.5 });
    return list;
  }
  // The same for a land of the open country: its village and the fires of its camps.
  function abroad({ world, zone }, hum) {
    const { things = [], inn, shrine } = world.village(zone.id) ?? {};
    for (const [kind, x, z] of things) if (heard[kind]) list.push({ x, z, ...heard[kind] });
    if (shrine) hum(shrine);
    if (inn) list.push({ x: inn.x, z: inn.z, name: 'murmur', far: 19, level: 0.42, inn });
    for (const { land, kind, x, z } of world.lairs)
      if (land === zone.number && kind !== 'haunt') list.push({ x, z, name: 'fire', far: 26, level: 0.5 });
    return list;
  }
  // Water is found by asking the land all round the hero.
  function wells(g) {
    springs = [];
    if (g.dungeon) return;
    for (const r of [0, 5, 11, 18])
      for (let i = 0; i < (r ? 8 : 1); i++) {
        const a = (i / 8) * Math.PI * 2 + r,
          x = g.p.x + Math.sin(a) * r,
          z = g.p.z + Math.cos(a) * r,
          w = waterAt(x, z);
        if (!w || w.ice) continue;
        const runs = !!(w.dx || w.dz);
        if (!springs.some((s) => s.runs === runs)) springs.push({ x, z, runs });
      }
  }
  function sing(g, [name, , level], t) {
    // Somewhere out of sight: another side and another distance each time.
    const a = Math.random() * Math.PI * 2,
      far = 9 + Math.random() * 20;
    const at = { x: g.p.x + Math.sin(a) * far, z: g.p.z + Math.cos(a) * far };
    const call = name === 'howl' ? 'voice.wolf.howl' : 'call.' + name;
    stage.play(call, { at, level: level * 1.7, bus: out, echo: 0.5, wander: 0.05 });
    return t;
  }
  function tick(g) {
    const t = ctx.currentTime;
    if (t < look) return;
    look = t + 0.25;
    room = g.dungeon || g.flight ? null : roomAt(g.p.x, g.p.z);
    const mood = g.p.corpse
      ? beyond
      : g.flight
        ? aloft
        : g.dungeon
          ? depths[g.dungeon.theme]
          : room
            ? inside
            : lands[g.zone.like];
    const choir = (g.night && mood.night) || mood.day;
    if (choir !== names) {
      names = choir;
      due = names.map(([, gap]) => t + Math.random() * gap);
    }
    // The wind wanders: a new strength every few seconds, reached slowly.
    if (t > blow) {
      blow = t + 1.5 + Math.random() * 4;
      gust = Math.random();
    }
    const swing = 1 + mood.gusts * (gust * 1.5 - 0.6),
      rain = air.rain.value,
      white = Math.max(air.snow.value, air.ash.value * 0.6);
    // Two copies of the same air, far apart in time, make it wide.
    for (const [side, at] of [[-0.8, 0.1], [0.8, 0.55]]) {
      const [low, deep] = mood.low,
        [high, thin] = mood.high;
      aim(ring('low' + side, 'air', { at }), deep * (swing + white * 0.6) * 0.42, {
        pan: side,
        dull: low * (0.75 + 0.5 * gust + white * 0.4),
        slow: 1.4,
      });
      aim(ring('high' + side, 'air', { at: at + 0.2, pitch: 1.6 }), thin * (swing ** 2 + white * 1.2) * 0.4, {
        pan: -side,
        dull: high * (1.4 + gust),
        slow: 1.1,
      });
      const leaves = mood.leaves * swing * (1 - rain * 0.4) * 0.5;
      if (leaves > 0.002 || loops.has('leaves' + side))
        aim(ring('leaves' + side, 'leaves', { at }), leaves,
          { pan: side, dull: 3600 + 2600 * gust, slow: 1.2 });
      const wet = room ? rain * 0.1 : g.dungeon || g.p.corpse ? 0 : rain * 0.27;
      if (wet > 0.004 || loops.has('rain' + side))
        aim(ring('rain' + side, 'rain', { at }), wet, { pan: side, dull: room ? 700 : 5200, slow: 1.5 });
    }
    const insects = g.night && !rain ? (mood.insects || 0) * 0.6 : 0;
    if (insects || loops.has('insects')) aim(ring('insects', 'crickets'), insects, { slow: 2 });
    // Thunder walks about behind heavy rain.
    if (rain > 0.55 && !g.dungeon) {
      if (!storm) storm = t + 8 + Math.random() * 25;
      if (t > storm) {
        storm = t + 18 + Math.random() * 50;
        const level = (room ? 0.3 : 0.55) + 0.5 * Math.random(),
          pan = Math.random() * 1.4 - 0.7;
        stage.play('call.thunder', { level, pan, bus: out, echo: 0.5, dull: room ? 260 : 900 });
      }
    } else storm = 0;
    names.forEach((caller, i) => {
      if (t < due[i]) return;
      due[i] = t + caller[1] * (0.45 + Math.random() * 1.1);
      const bird = 'finch thrush warbler cuckoo woodpecker cricket owl peeper katydid'.includes(caller[0]);
      // Birds keep still in the rain, and while blades are out.
      if (bird && (rain > 0.3 || g.engaged)) return;
      if (caller[0] === 'frog' && !g.engaged && rain > 0.2) due[i] = t + caller[1] * 0.4;
      sing(g, caller, t);
    });
    wells(g);
    // Everything that stands somewhere: louder from near, on its own side, dull behind walls.
    for (const s of sources(g)) {
      const id = (s.name || '') + Math.round(s.x) + ',' + Math.round(s.z),
        d = Math.hypot(s.x - g.p.x, s.z - g.p.z);
      if (d > s.far || g.flight || g.p.corpse) {
        if (loops.has(id)) aim(loops.get(id), 0);
        continue;
      }
      const place = stage.place(s),
        near = (1 - d / s.far) ** 1.6,
        within = s.inn && room === s.inn,
        muffled = (s.inn && !within) || (room && !s.inn);
      if (s.name === 'murmur' && g.night && g.p.hour > 0.5 && g.p.hour < 5) continue;
      if (s.name)
        aim(ring(id, s.name, { pitch: s.pitch }), within ? s.level : s.level * near * (muffled ? 0.4 : 1), {
          pan: within ? 0 : place.pan,
          dull: within ? 7000 : muffled ? 620 : 14000 * (0.25 + 0.75 * near),
        });
      if (within) aim(ring('hearth', 'fire'), 0.24, { dull: 5000 });
      // The smith works by day, four strokes and a rest. Mill sails turn all night.
      if (s.knock && (s.always || !g.night) && !room && t > (s.next || 0)) {
        const [call, pace, loud] = s.knock;
        // Nothing calls the moment somebody comes near.
        const first = s.loose && !s.next;
        s.stroke = s.loose ? 1 : ((s.stroke || 0) + 1) % 5;
        s.next = t + pace * (s.loose ? 0.4 + Math.random() * 1.2 : s.stroke ? 1 : 5 + Math.random() * 6);
        if (s.stroke && !first) stage.play('call.' + call, { at: s, level: loud, bus: out, echo: 0.4 });
      }
    }
    if (!room && loops.has('hearth')) aim(loops.get('hearth'), 0);
    for (const [id, runs] of [['brook', true], ['pond', false]]) {
      const w = springs.find((s) => s.runs === runs);
      if (!w || room || g.flight || g.p.corpse) {
        if (loops.has(id)) aim(loops.get(id), 0, { slow: 0.8 });
        continue;
      }
      const d = Math.hypot(w.x - g.p.x, w.z - g.p.z);
      aim(ring(id, runs ? 'water' : 'lapping'), (runs ? 0.4 : 0.3) * (1 - d / 24) ** 1.4, {
        pan: d < 1 ? 0 : stage.place(w).pan * 0.8,
        slow: 0.7,
      });
    }
    // What has been silent for a while is put away.
    for (const [id, loop] of loops)
      if (loop.quiet && t - loop.quiet > 6) {
        loop.source.stop();
        loop.side.disconnect();
        loops.delete(id);
      }
  }
  function hush() {
    for (const loop of loops.values()) {
      loop.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      loop.source.stop(ctx.currentTime + 1);
    }
    loops.clear();
    listed = null;
  }
  return { tick, hush, indoors: () => !!room, get loud() { return loops.size > 0; } };
}
