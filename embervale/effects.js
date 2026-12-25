import * as T from './lib/three.module.min.js';
import { clamp } from './realm.js';
import { species } from './bestiary.js';
import { abilities } from './abilities.js';
import { cells } from './brushes.js';
import { sprites, ribbons, ground, solids, shells, styles } from './spells.js';
import { contact } from './motion.js';
import { marvels } from './marvels.js';

// Every school paints with three colours: its light, its shadow and an accent.
const tones = {
  steel: [0xffd27c, 0xb06a2c, 0xfff3d0],
  blood: [0xff3527, 0x7a0d18, 0xff8a5a],
  life: [0x6cf58a, 0x1f8f56, 0xffe88a],
  storm: [0x86b4ff, 0x3b47d8, 0xe6f2ff],
  ward: [0x62b8ff, 0x2a5be0, 0xffd978],
  arrow: [0xffd777, 0x6fae3a, 0xe8ffb4],
  venom: [0x93ee2c, 0x2c7c1e, 0xd8ff6a],
  frost: [0x6fd4ff, 0x2a72e8, 0xe8fbff],
  wind: [0xb9f5ea, 0x5fb6c8, 0xffffff],
  fire: [0xff7a1c, 0xd42a08, 0xffc34a],
  arcane: [0xb468ff, 0x4a4dff, 0xff9df2],
  light: [0xffcf52, 0xff8a24, 0xfff2b8],
  shadow: [0x9145ff, 0x3a0f86, 0xe066ff],
  nature: [0x8fdc3c, 0x3f8a2a, 0xffb63c],
};
// Danger wears a purer, hotter version of its school so it never reads as friendly magic.
const alarms = {
  steel: 0xff7422, blood: 0xff2424, storm: 0x4f7dff, venom: 0x86e600, frost: 0x1fa8ff, wind: 0x58e0d8,
  fire: 0xff4d10, arcane: 0xd03cff, light: 0xffa81c, shadow: 0x9a2cff, nature: 0x9fdc10,
};
const named = Object.fromEntries(Object.values(abilities).map((a) => [a.name, a]));
const TAU = Math.PI * 2;
const mix = (a, b, u) => a + (b - a) * u;
const ease = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;
const any = (spread = 1) => (Math.random() - 0.5) * 2 * spread;

// The simulation resolves immediately. Synchronize the visible strike, damage
// number and particles to contact without delaying any gameplay or sound.
const snap = 0.084, // a beast's jaws, or a foe who wound up beforehand
  flight = contact[1];
const upClose = (f, job) =>
  f.kind === 'wound' ? Math.hypot(f.x - f.src.x, f.z - f.src.z) <= 5
    : f.by === 'pet' || ((f.src.job ?? job) === 0 && !(f.by === 'me' && named[f.name]?.range > 9 && !named[f.name].charge));
function contactDelay(f, job) {
  if (f.kind === 'xp') return contact[job];
  if (f.tick || !f.src || (f.kind !== 'hit' && f.kind !== 'wound')) return 0;
  // The hero's stroke begins as the damage is counted, except for a charge, which has already arrived.
  const skill = f.by === 'me' && named[f.name];
  if (skill && (skill.charge || (skill.channel && !skill.range))) return 0;
  if (f.by === 'me') return contact[job];
  return upClose(f, job) ? snap : flight;
}
export function impactProgress(f, t, job) {
  const delay = contactDelay(f, job);
  return (t - f.at - delay) / (0.78 - delay);
}

export function combat(scene, g, emit) {
  const S = sprites(scene),
    R = ribbons(scene),
    G = ground(scene, g.height),
    K = solids(scene),
    H = shells(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const flash = new T.PointLight(0xffbd67, 0, 11, 1.7);
  scene.add(flash);
  const seen = new WeakSet(),
    wards = new WeakMap();
  let plays = [];
  let now = 0,
    dt = 0,
    much = 1,
    swings = 0,
    impulse = 0,
    impact = -1,
    brightest = 0,
    glare = 0;

  // ——— Shorthand ———
  // Something that unfolds over time. `draw` receives its progress and age in seconds.
  function play(seconds, draw, delay = 0) {
    plays.push({ at: now + delay, seconds, draw });
  }
  const often = (rate) => Math.random() < rate * dt * much;
  const many = (n) => Math.max(1, Math.round(n * much));
  const sizeOf = (e) =>
    e?.kind === 'enemy' ? (e.species === 'vyrnath' ? 2.7 : species[e.species].scale || 1) : 1;
  const tone = (school) => tones[school] || tones.steel;
  // Local light and bloom belong to whichever event burns brightest this frame.
  function shine(hex, x, y, z, radius, energy) {
    if (energy <= 0) return;
    // Ten foes struck at once share the glare, so a crowded blast keeps its colour instead of turning white.
    emit(x, y, z, radius, hex, (energy * 0.55) / (1 + glare * 0.22));
    glare += energy;
    if (reduced.matches || energy <= brightest) return;
    brightest = energy;
    flash.position.set(x, y + 0.4, z);
    flash.color.setHex(hex);
    flash.intensity = energy * 15;
  }
  // Throw particles outward from a point. `up` lifts them and `spread` is the size of the cloud they start
  // in.
  function scatter(style, hex, n, x, y, z, speed, up = 0, scale = 1, spread = 0.15, delay = 0) {
    for (let i = many(n); i--; ) {
      const a = Math.random() * TAU,
        h = any(),
        r = Math.sqrt(1 - h * h),
        v = speed * (0.35 + 0.65 * Math.random());
      const dx = Math.cos(a) * r,
        dz = Math.sin(a) * r;
      S.spawn(
        style, hex, x + dx * spread, y + h * spread, z + dz * spread,
        dx * v, h * v * 0.75 + up * (0.6 + 0.8 * Math.random()), dz * v, scale, delay,
      );
    }
  }
  // Drive particles along the ground from a ring.
  function sweep(style, hex, n, x, z, radius, speed, up = 0.4, scale = 1, delay = 0) {
    for (let i = many(n), a = Math.random() * TAU; i--; a += TAU / many(n)) {
      const s = Math.sin(a),
        c = Math.cos(a),
        v = speed * (0.7 + 0.5 * Math.random()),
        px = x + s * radius,
        pz = z + c * radius;
      S.spawn(
        style,
        hex,
        px,
        g.height(px, pz) + 0.3 + 0.2 * Math.random(),
        pz,
        s * v,
        up * (0.5 + Math.random()),
        c * v,
        scale,
        delay,
      );
    }
  }
  function flare(cell, hex, x, y, z, size, seconds = 0.2, grow = 1.5, roll = Math.random() * 6) {
    play(
      seconds,
      (u) => S.put(
        cells[cell],
        hex,
        x,
        y,
        z,
        size * mix(0.55, grow, ease(u)),
        1 - u * u,
        roll,
        0.85,
        1.25 - 0.45 * u,
      ),
    );
  }
  // A ring of force that races over the ground.
  function shock(hex, x, z, radius, seconds = 0.42, delay = 0, alpha = 0.9) {
    play(
      seconds,
      (u) => G.lay('shock', hex, x, z, radius, alpha * (1 - u) ** 1.2, { scale: mix(0.12, 1.02, ease(u)) }),
      delay,
    );
  }
  // A stain that spreads quickly and lingers. `heat` lets it cool from glowing to dark.
  function stain(name, hex, x, z, radius, seconds, {
    add = 0.2,
    gain = 1.1,
    cool = 0.6,
    alpha = 0.9,
    delay = 0,
  } = {}) {
    const turn = Math.random() * TAU;
    play(
      seconds,
      (u, age) =>
        G.lay(name, hex, x, z, radius, alpha * Math.min(1, (1 - u) * 2.4), {
          turn,
          add: add * (1 - u),
          gain: gain * (1 - cool * Math.min(1, u * 1.4)),
          reveal: 0.1 + 1.3 * ease(age / 0.32),
        }),
      delay,
    );
  }
  // Strands of light that climb around a body.
  function helix(hex, x, y, z, radius, tall, seconds = 0.75, strands = 2, width = 0.13) {
    play(seconds, (u) => {
      const head = ease(u * 1.25),
        tail = clamp(u * 1.6 - 0.55, 0, 1);
      for (let j = 0; j < strands; j++) {
        if (!R.begin(hex, 1 - u ** 3, 1)) return;
        for (let i = 0; i <= R.segments; i++) {
          const v = mix(tail, head, i / R.segments),
            a = v * 9 + (j * TAU) / strands,
            r = radius * (1 - 0.35 * v);
          R.point(
            x + Math.cos(a) * r,
            y + v * tall,
            z + Math.sin(a) * r,
            -Math.sin(a),
            0.4,
            Math.cos(a),
            width,
          );
        }
      }
    });
  }
  // Forked lightning. The path is re-rolled several times a second so it crackles.
  function bolt(hex, ax, ay, az, bx, by, bz, seconds = 0.26, width = 0.26, jag = 0.34) {
    play(seconds, (u, age) => {
      const seed = Math.floor(age * 26) * 7.3 + ax + bz,
        fade = (1 - u) * (0.7 + 0.3 * Math.sin(age * 160));
      for (let j = 0; j < 3; j++) {
        if (!R.begin(j ? hex : 0xe8f1ff, fade * (j ? 0.75 : 1), 1)) return;
        const end = j === 2 ? 0.62 : 1;
        for (let i = 0; i <= R.segments; i++) {
          const v = (i / R.segments) * end,
            k = Math.min(v, 1 - v) > 0.02 ? jag * (j ? 1.7 : 1) : 0;
          const sx = Math.sin(seed + i * 12.9 + j * 5) * k,
            sy = Math.sin(seed * 1.7 + i * 7.7 + j * 3) * k * 0.5,
            sz = Math.sin(seed * 2.3 + i * 9.1 + j * 9) * k;
          R.point(
            mix(ax, bx, v) + sx,
            mix(ay, by, v) + sy,
            mix(az, bz, v) + sz,
            bx - ax,
            by - ay,
            bz - az,
            width * (j ? 1.5 : 0.75),
          );
        }
      }
    });
  }
  // A weapon's path: an arc in a tilted plane whose bright rim leads and whose bristles trail.
  function blade(hex, x, y, z, yaw, {
    from = -1.75,
    to = 1.25,
    tilt = 0.6,
    reach = 2.3,
    width = 0.9,
    seconds = 0.32,
    delay = 0,
  } = {}) {
    const fx = Math.sin(yaw),
      fz = Math.cos(yaw),
      sx = fz * Math.cos(tilt),
      sy = Math.sin(tilt),
      sz = -fx * Math.cos(tilt),
      // Seen from behind the shoulder a flat arc would vanish, so the band also leans out of its own plane.
      nx = -fz * Math.sin(tilt),
      ny = Math.cos(tilt),
      nz = fx * Math.sin(tilt),
      grain = Math.random() * 9;
    play(
      seconds,
      (u) => {
        const head = mix(from, to, ease(u * 1.7)),
          tail = mix(from, to, clamp(u * 1.5 - 0.42, 0, 0.97));
        for (let j = 0; j < 2; j++) {
          // The second pass is an afterimage, lower and a little behind the first.
          if (!R.begin(hex, (1 - u ** 2.4) * (j ? 0.45 : 1.15), 0, grain + j)) return;
          for (let i = 0; i <= R.segments; i++) {
            const v = i / R.segments,
              a = mix(tail, head, v) - j * Math.sign(to - from) * 0.16,
              c = Math.cos(a),
              s = Math.sin(a);
            const dx = fx * c + sx * s,
              dy = sy * s,
              dz = fz * c + sz * s;
            // The crescent swells in the middle and closes to a point at both ends.
            const w = width * Math.sin(Math.PI * (0.02 + 0.96 * v)) ** 1.15,
              r = reach - w * 0.45 - j * 0.16;
            R.point(
              x + dx * r - nx * w * 0.6, y + dy * r - ny * w * 0.6, z + dz * r - nz * w * 0.6,
              dx * w * 0.6 + nx * w * 0.8, dy * w * 0.6 + ny * w * 0.8, dz * w * 0.6 + nz * w * 0.8, 0,
            );
          }
        }
      },
      delay,
    );
  }
  // Crystals or thorns that burst from the ground, stand for a while and sink again.
  function erupt(kind, hex, spots, seconds, tall, delay = 0) {
    play(
      seconds,
      (u, age) => {
        for (const p of spots) {
          const rise = ease((age - p.wait) / 0.16),
            sink = clamp((seconds - age) / 0.3, 0, 1);
          if (rise <= 0) continue;
          const h = tall * p.size * rise * (0.25 + 0.75 * sink);
          K.put(
            kind,
            hex,
            p.x,
            p.y - 0.14 - 0.3 * (1 - sink),
            p.z,
            tall * p.size * p.wide * (0.6 + 0.4 * rise) * (0.4 + 0.6 * sink),
            h,
            p.yaw,
            p.lean,
          );
        }
      },
      delay,
    );
  }
  function spots(x, z, n, inner, outer, lean = 0.5, wide = 0.34) {
    return Array.from({ length: n }, (_, i) => {
      const a = i * 2.4 + any(0.4),
        r = mix(inner, outer, Math.sqrt((i + 0.6) / n)),
        px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r;
      return {
        x: px, z: pz, y: g.height(px, pz), yaw: a, lean: lean * (0.4 + 0.6 * Math.random()) * Math.min(1, r),
        size: 0.55 + 0.6 * Math.random(), wide: wide * (0.75 + 0.5 * Math.random()), wait: r * 0.03,
      };
    });
  }
  function rubble(x, z, n, speed) {
    const y = g.height(x, z);
    const stones = Array.from({ length: many(n) }, () => ({
      a: Math.random() * TAU,
      v: speed * (0.4 + 0.6 * Math.random()),
      up: 3 + 4 * Math.random(),
      s: 0.1 + 0.2 * Math.random(),
      spin: any(9),
    }));
    play(0.8, (u, age) => {
      for (const q of stones) {
        const h = q.up * age - 9.5 * age * age;
        if (h > -0.3)
          K.put(
            'rubble',
            0xc9bfd6,
            x + Math.sin(q.a) * q.v * age,
            y + h + 0.1,
            z + Math.cos(q.a) * q.v * age,
            q.s,
            q.s,
            q.spin * age,
            q.spin * age * 0.7,
          );
      }
    });
  }
  // Ribbons of living dark that claw upward from the ground.
  function tendrils(hex, x, z, radius, n, tall, seconds = 0.7) {
    const y = g.height(x, z),
      phase = Math.random() * 6;
    play(seconds, (u) => {
      const reach = ease(u * 1.8),
        fade = 1 - u ** 3;
      for (let j = 0; j < n; j++) {
        if (!R.begin(hex, fade, 2, j)) return;
        const a = phase + (j * TAU) / n;
        for (let i = 0; i <= R.segments; i++) {
          const v = (1 - i / R.segments) * reach,
            r = radius * (1 - 0.72 * v) + 0.14 * Math.sin(v * 9 + phase + now * 7),
            b = a + v * 1.9;
          R.point(
            x + Math.cos(b) * r,
            y + 0.05 + tall * v * v ** 0.4,
            z + Math.sin(b) * r,
            -Math.sin(b) * 0.8,
            1,
            Math.cos(b) * 0.8,
            0.27 * (1.05 - v),
          );
        }
      }
    });
  }

  // ——— What a blow looks like when it lands ———
  const lands = {
    steel(x, y, z, k, crit) {
      flare('impact', 0xffd98a, x, y, z, 1.5 * k, 0.17);
      scatter(styles.spark, 0xffc65a, crit ? 22 : 12, x, y, z, 7.5, 1.8, k);
      scatter(styles.puff, 0xb59a86, 2, x, y - 0.3, z, 1, 0.3, 0.6 * k);
    },
    blood(x, y, z, k, crit) {
      flare('impact', 0xff3a26, x, y, z, 1.4 * k, 0.17);
      scatter(styles.blood, 0xd81522, crit ? 20 : 11, x, y, z, 4, 2.2, k);
      scatter(styles.spark, 0xff8455, 6, x, y, z, 6, 1, k);
    },
    arrow(x, y, z, k, crit) {
      flare('impact', 0xffc04a, x, y, z, 1.6 * k, 0.17);
      scatter(styles.spark, 0xffe29a, crit ? 14 : 7, x, y, z, 6, 1.2, k);
      scatter(styles.feather, 0xf4ecd0, 3, x, y, z, 2.2, 1.4, k);
      scatter(styles.leaf, 0x9fc83a, crit ? 6 : 3, x, y, z, 2.6, 1.3, 0.8 * k);
    },
    fire(x, y, z, k, crit) {
      const force = k * (crit ? 1.35 : 1);
      flare('impact', 0xffb23e, x, y, z, 2.5 * force, 0.2);
      play(0.34, (u) => {
        S.put(cells.glow, 0xff7a1c, x, y, z, 3.4 * force * (0.6 + u), (1 - u) ** 1.5, 0, 0.9, 1.3);
        shine(0xff7a26, x, y, z, 3.1 * force, 1.5 * (1 - u));
      });
      scatter(styles.flame, 0xff6a12, crit ? 17 : 12, x, y, z, 3.6 * force, 1, force, 0.35);
      scatter(styles.lick, 0xffa02a, 7, x, y, z, 2.2, 1.6, 1.2 * force, 0.3);
      scatter(styles.smoke, 0x3f2a35, 5, x, y + 0.2, z, 1.6, 0.9, force, 0.3, 0.12);
      scatter(styles.ember, 0xffa336, crit ? 32 : 20, x, y, z, 6, 3.2, 1.1 * k);
      shock(0xff8a2a, x, z, 2 * force, 0.36);
      stain('scorch', 0xff5a14, x, z, 1.55 * force, 3.4, { cool: 0.85 });
    },
    frost(x, y, z, k, crit) {
      flare('impact', 0x9be4ff, x, y, z, 2 * k, 0.2);
      play(0.3, (u) => shine(0x5cc4ff, x, y, z, 2.4 * k, 1.1 * (1 - u)));
      scatter(styles.shard, 0xa6e8ff, crit ? 16 : 10, x, y, z, 4.6, 2.2, k);
      scatter(styles.puff, 0x9fdcff, 6, x, y, z, 2.2, 0.2, k);
      scatter(styles.flake, 0xd4f5ff, 9, x, y, z, 2.6, 0.9, k);
      stain('rime', 0x9be2ff, x, z, 1.5 * k, 2.2, { add: 0.45, cool: 0.15 });
      erupt('crystal', 0x8fd8ff, spots(x, z, crit ? 9 : 5, 0.35, 0.8 * k, 0.8), 0.85, 0.75 * k);
    },
    arcane(x, y, z, k, crit) {
      flare('glint', 0xe3a8ff, x, y, z, 2.7 * k, 0.24, 1.3, 0.4);
      play(0.36, (u) => {
        for (let j = 0; j < 2; j++)
          S.put(
            cells.ring,
            j ? 0x5c62ff : 0xc678ff,
            x,
            y,
            z,
            (0.6 + 2.4 * ease(u)) * k,
            1 - u,
            0.8 + j * 1.3,
            0.9,
            1.1,
            0.42,
          );
        S.put(cells.glow, 0xa14dff, x, y, z, 2.2 * k, 0.7 * (1 - u));
        shine(0xa65cff, x, y, z, 2.6 * k, 1.2 * (1 - u));
      });
      scatter(styles.glyphA, 0xc98aff, 2, x, y, z, 1.6, 0.6, k, 0.4);
      scatter(styles.glyphB, 0x7f8cff, 2, x, y, z, 1.6, 0.6, k, 0.4);
      scatter(styles.glint, 0xffb0f4, crit ? 11 : 6, x, y, z, 3.4, 0.4, k);
      scatter(styles.glow, 0x7a6cff, 14, x, y, z, 4.4, 0.3, 1.1 * k);
    },
    storm(x, y, z, k) {
      flare('impact', 0xbcd6ff, x, y, z, 1.8 * k, 0.18);
      bolt(0x6f8cff, x + any(1.4), y + 6.5, z + any(1.4), x, y, z);
      play(0.24, (u) => shine(0x8fb2ff, x, y, z, 2.6 * k, 1.5 * (1 - u)));
      scatter(styles.spark, 0xbdd4ff, 14, x, y, z, 7, 1.5, k);
      stain('cracks', 0x86a8ff, x, z, 1.4 * k, 1.5);
    },
    shadow(x, y, z, k, crit) {
      play(0.4, (u) => {
        S.put(cells.smoke, 0x2c0a5e, x, y, z, 2.3 * k * (0.7 + 0.5 * u), 0.85 * (1 - u), u * 2, 0, 0.6);
        S.put(cells.glint, 0xd07bff, x, y, z, 2 * k * (1 - 0.4 * u), 1 - u, 0.5, 0.9);
        shine(0x8a3cff, x, y, z, 2.5 * k, 0.9 * (1 - u));
      });
      scatter(styles.puff, 0x5a1fb4, crit ? 11 : 7, x, y, z, 2.4, 0.3, k, 0.3);
      scatter(styles.lick, 0x9a45ff, 8, x, y, z, 1.7, 1.2, 1.1 * k, 0.4);
      scatter(styles.glow, 0xd98aff, 9, x, y, z, 3.2, 0.9, k);
      tendrils(0x6a22d8, x, z, 0.95 * k, 5, 2.2 * k);
    },
    venom(x, y, z, k, crit) {
      flare('impact', 0xa6f03c, x, y, z, 1.4 * k, 0.18);
      scatter(styles.blood, 0x7fe01e, crit ? 18 : 11, x, y, z, 3.6, 2.1, k);
      scatter(styles.bubble, 0xa8f048, 8, x, y, z, 1.6, 0.9, k, 0.35);
      scatter(styles.puff, 0x4f9a24, 5, x, y, z, 1.7, 0.2, k);
    },
    nature(x, y, z, k, crit) {
      flare('impact', 0xb7ec5a, x, y, z, 1.5 * k, 0.18);
      scatter(styles.leaf, 0x86c832, crit ? 14 : 9, x, y, z, 3.8, 1.8, 1.1 * k);
      scatter(styles.leaf, 0xe08a26, 4, x, y, z, 3.4, 1.8, k);
      scatter(styles.puff, 0x7fae3a, 5, x, y, z, 1.8, 0.2, k);
      erupt('thorn', 0xb08a5c, spots(x, z, 5, 0.3, 0.75 * k, 0.3, 0.8), 0.8, 0.95 * k);
    },
    light(x, y, z, k, crit) {
      const floor = g.height(x, z);
      flare('glint', 0xffe07a, x, y, z, 3.1 * k, 0.28, 1.2, 0);
      play(0.62, (u) => {
        H.put(
          'pillar',
          0xffc447,
          x,
          floor - 0.1,
          z,
          0.66 * k * (1 - 0.35 * u),
          7.5,
          1.1 * (1 - u) * Math.min(1, u * 14),
        );
        G.lay('dawn', 0xffc24a, x, z, 1.45 * k, 1 - u, { turn: u * 0.7, scale: 0.7 + 0.3 * ease(u * 2) });
        shine(0xffc257, x, y, z, 2.9 * k, 1.35 * (1 - u));
      });
      scatter(styles.mote, 0xffd766, crit ? 20 : 12, x, y - 0.2, z, 2.2, 1.7, 1.3 * k, 0.3);
      scatter(styles.glint, 0xfff0a4, crit ? 9 : 5, x, y, z, 2.8, 0.9, k);
    },
    life(x, y, z, k) {
      scatter(styles.cross, 0x7dff97, 5, x, y, z, 1.2, 1.1, k, 0.4);
      scatter(styles.petal, 0xffe59a, 6, x, y, z, 1.8, 1, k);
    },
    ward(x, y, z, k) {
      flare('ring', 0x7cc4ff, x, y, z, 2 * k, 0.3);
      scatter(styles.glint, 0xffe08a, 6, x, y, z, 2.6, 0.4, k);
    },
    wind(x, y, z, k) {
      flare('ring', 0xd6fff6, x, y, z, 2.2 * k, 0.3);
      scatter(styles.puff, 0xd4eef0, 7, x, y, z, 3.4, 0.4, k);
      scatter(styles.feather, 0xffffff, 5, x, y, z, 3, 1, k);
    },
  };
  // A lingering wound: small, quiet and unmistakably its own school.
  function simmer(school, x, y, z, k) {
    const [hex, , accent] = tone(school);
    if (school === 'fire') scatter(styles.lick, hex, 5, x, y, z, 0.8, 1.2, 1.1 * k, 0.4);
    else if (school === 'blood') scatter(styles.blood, 0xd81522, 6, x, y, z, 1.6, 1.4, 0.9 * k, 0.2);
    else if (school === 'venom') scatter(styles.bubble, hex, 5, x, y, z, 1, 0.9, k, 0.35);
    else if (school === 'shadow') scatter(styles.puff, 0x5a1fb4, 4, x, y, z, 1, 0.7, 0.8 * k, 0.3);
    else if (school === 'light') scatter(styles.glint, hex, 4, x, y, z, 1.1, 0.8, k, 0.35);
    else scatter(styles.glow, accent, 6, x, y, z, 1.8, 0.7, k, 0.3);
  }

  // ——— Things in flight ———
  const arc = { arrow: 0.35, fire: 0.75, arcane: 0.5, shadow: 0.7, nature: 1.4, venom: 1, steel: 1.6 };
  function hurl(school, skill, a, b, big = 1) {
    if (school === 'storm') return bolt(0x7d9cff, a.x, a.y, a.z, b.x, b.y, b.z, 0.3);
    const [hex, deep, accent] = tone(school),
      dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z,
      length = Math.hypot(dx, dy, dz) || 1;
    const sting = skill === abilities.sting.name,
      shot = school === 'arrow' || sting,
      rise = (sting ? 0.35 : (arc[school] ?? 0.4)) * Math.min(1, length / 14);
    // Shafts fly narrow, spells roll along fat and wrapped in thinner strands.
    const girth = (strand) => (shot ? 0.16 : strand ? 0.075 : school === 'light' ? 0.24 : 0.3);
    const height = (u) => a.y + dy * u + rise * 4 * u * (1 - u);
    let last = 0;
    play(flight * 1.7, (_, age) => {
      const u = Math.min(1, age / flight),
        tail = clamp(age / flight - (shot ? 0.42 : 0.6), 0, 1);
      const x = a.x + dx * u,
        y = height(u),
        z = a.z + dz * u,
        slope = dy + rise * 4 * (1 - 2 * u);
      const strands = shot || school === 'light' ? 1 : 3;
      for (let j = 0; tail < 1 && j < strands; j++) {
        const dark = school === 'shadow' && !j;
        if (!R.begin(j ? (j > 1 ? accent : deep) : hex, 1 - tail, dark ? 2 : 1, j)) break;
        for (let i = 0; i <= R.segments; i++) {
          const v = mix(tail, u, i / R.segments),
            twist = v * 17 - age * 14 + j * Math.PI,
            wobble = j ? 0.24 * big * Math.sin(Math.PI * Math.min(1, v * 1.2)) : 0;
          R.point(
            a.x + dx * v + (dz / length) * Math.cos(twist) * wobble, height(v) + Math.sin(twist) * wobble,
            a.z + dz * v - (dx / length) * Math.cos(twist) * wobble, dx, slope, dz,
            big * girth(j) * (0.25 + 0.75 * (i / R.segments)),
          );
        }
      }
      if (u >= 1) return;
      shine(hex, x, y, z, (shot ? 0.8 : 1.6) * big, shot ? 0.5 : 1.25);
      if (shot) {
        K.aim('arrow', 0xffffff, x, y, z, dx, slope, dz, 1.35 * big);
        S.put(cells.glint, accent, x, y, z, 0.55, 0.8, age * 9);
      } else {
        S.put(cells.glow, hex, x, y, z, 2 * big, 1);
        if (school === 'fire')
          for (let j = 0; j < 3; j++)
            S.put(j % 2 ? cells.lick : cells.flame, j ? 0xffa22c : 0xff6414, x, y, z, (1.45 - 0.25 * j) * big, 1,
              age * (j ? 13 : -11) + j * 2, 0.65, 1.3);
        else if (school === 'frost')
          K.aim('crystal', 0x9fe4ff, x - dx * 0.02, y, z - dz * 0.02, dx, slope, dz, (M.hit(skill) ? 1.9 : 0.85) * big);
        else if (skill === abilities.hammer.name)
          S.put(cells.hammer, 0xffd052, x, y, z, 1.5, 1, -age * 32, 0.5, 1.25);
        else if (school === 'light') S.put(cells.glint, 0xffe48c, x, y, z, 1.5 * big, 1, age * 8);
        else if (school === 'steel') K.put('rubble', 0xb9c4dd, x, y, z, 0.7 * big, 0.7 * big, age * 9, age * 7);
        else S.put(cells.glint, accent, x, y, z, 1.1 * big, 0.9, age * 11);
      }
      // Shed the tail evenly along the path no matter the frame rate.
      const trail = {
        fire: styles.flame,
        frost: styles.flake,
        shadow: styles.puff,
        venom: styles.blood,
        nature: styles.leaf,
        light: styles.mote,
        arcane: styles.glint,
      }[school];
      const step = 1.05 / (length * much);
      for (; last < u; last += step) {
        const px = a.x + dx * last,
          py = height(last),
          pz = a.z + dz * last;
        if (trail) S.spawn(
          trail,
          hex,
          px + any(0.12),
          py + any(0.12),
          pz + any(0.12),
          any(0.7),
          any(0.5) + 0.3,
          any(0.7),
          0.8 * big,
        );
        if (school === 'fire') S.spawn(styles.ember, 0xffa73c, px, py, pz, any(2), any(1.4) + 0.8, any(2));
        else if (sting) S.spawn(
          styles.bubble,
          0x9bea3a,
          px,
          py,
          pz,
          any(0.6),
          any(0.4),
          any(0.6),
          0.6,
        );
        else if (shot) S.spawn(styles.glow, accent, px, py, pz, any(0.5), any(0.4), any(0.5), 0.7);
      }
    });
  }

  // ——— Melee ———
  // Every weapon leaves its own light behind it, in trails.js. Only the named blows add to that.
  function swing(name, x, y, z, yaw, reach, delay) {
    const side = swings++ % 2 ? 1 : -1;
    if (name === abilities.bash.name) {
      const px = x + Math.sin(yaw) * reach * 0.8,
        pz = z + Math.cos(yaw) * reach * 0.8;
      return play(0.01, () => {
        flare('crest', 0xffcb58, px, y + 0.15, pz, 1.7, 0.34, 1.5, 0);
        flare('ring', 0xffd98c, px, y, pz, 2.1, 0.3, 1.5);
      }, delay);
    }
    if (name === abilities.strike.name || name === abilities.execute.name) {
      const cruel = name === abilities.execute.name;
      // Overhead: the plane stands upright and the edge comes down through the foe.
      blade(cruel ? 0xff2a1c : 0xffb53a, x, y + 0.35, z, yaw, {
        from: 2.6,
        to: -0.9,
        tilt: 1.35,
        reach,
        width: cruel ? 1.15 : 0.9,
        seconds: 0.4,
        delay,
      });
      if (cruel) blade(0xff5a30, x, y, z, yaw, {
        from: -1.7 * side,
        to: 1.3 * side,
        tilt: 0.55,
        reach: reach * 0.9,
        width: 0.85,
        delay: delay + 0.09,
        seconds: 0.34,
      });
      return;
    }
    if (name === abilities.rend.name)
      blade(0xff5a3a, x, y, z, yaw, {
        from: 1.7 * side,
        to: -1.2 * side,
        tilt: 0.75 * side,
        reach: reach * 0.85,
        width: 0.65,
        delay,
      });
  }
  function rake(hex, x, y, z, size) {
    const roll = any(0.5) + (swings++ % 2 ? 0.4 : -0.4);
    play(
      0.24,
      (u) => S.put(
        cells.claw,
        hex,
        x,
        y,
        z,
        size * (0.82 + 0.35 * ease(u * 2)),
        1 - u ** 2,
        roll,
        0.6,
        1.3 - 0.5 * u,
      ),
    );
  }
  function strike(f) {
    const e = g.byId(f.id),
      mine = f.kind === 'hit',
      foe = mine ? e : null;
    const k = mine ? Math.min(2.2, 0.96 + 0.3 * sizeOf(e)) : 0.85;
    const x = f.x,
      z = f.z,
      y = g.height(x, z) + 1.12 * (foe ? sizeOf(foe) ** 0.8 : 1);
    if (f.tick) return simmer(f.school, x, y, z, k);
    const wait = contactDelay(f, g.p.job);
    if (f.src) {
      const { src } = f,
        yaw = Math.atan2(x - src.x, z - src.z),
        gap = Math.hypot(x - src.x, z - src.z);
      const from = mine ? 1 : sizeOf(g.byId(src.id));
      const sy = g.height(src.x, src.z) + 1.2 * from;
      const close = upClose(f, g.p.job),
        skill = f.by === 'me' && named[f.name];
      if (!close && !skill?.channel && skill?.range !== 0 && !skill?.sky) {
        const reach = 0.62 * from;
        hurl(
          f.school,
          f.name,
          { x: src.x + Math.sin(yaw) * reach, y: sy + 0.2 * from, z: src.z + Math.cos(yaw) * reach },
          { x, y, z },
          mine ? 1 : clamp(from, 0.9, 1.6),
        );
      } else if (close && !(skill && skill.aoe)) {
        const brute = mine ? f.by === 'pet' : species[g.byId(src.id)?.species]?.model !== 'person';
        if (brute) play(
          0.01,
          () => rake(mine && g.p.pet >= 2 ? 0x6fe8ff : mine ? 0xffc27a : 0xff5238, x, y, z, 1.5 * k),
          wait * 0.7,
        );
        else swing(
          f.name,
          src.x,
          sy,
          src.z,
          yaw,
          clamp(gap + 0.35, 1.5, 2.5 * from),
          Math.max(0, wait - 0.09),
        );
      }
    }
    const weight = f.by === 'me' || f.me ? 1 : 0.62;
    play(0.01, () => {
      (lands[f.school] || lands.steel)(x, y, z, k * (weight < 1 ? 0.8 : 1), f.crit);
      if (f.by === 'me') M.hit(f.name)?.(x, y, z, k, f.src ? Math.atan2(x - f.src.x, z - f.src.z) : 0);
      if (f.crit && f.by === 'me') {
        flare('star', 0xffd34e, x, y + 0.2, z, 1.5 * k, 0.26, 1.7, any(0.4));
        shock(tone(f.school)[0], x, z, 2.1 * k, 0.34);
      }
      if (f.name === abilities.strike.name || f.name === abilities.execute.name) {
        stain('cracks', f.school === 'blood' ? 0xff3a1c : 0xffa63a, x, z, 1.5 * k, 1.5);
        rubble(x, z, 7, 2.6);
      }
      if (f.name === abilities.charge.name) {
        shock(0xffc56a, x, z, 2.6, 0.4);
        sweep(styles.dust, 0xb79a7e, 12, x, z, 0.5, 4.2);
        rubble(x, z, 9, 3.4);
      }
      if (weight === 1) jolt(f.me ? 0.043 : f.crit ? 0.085 : f.src?.job === 0 ? 0.052 : 0.028);
    }, wait);
  }
  function jolt(power) {
    if (power < impulse && now - impact < 0.1) return;
    impulse = power;
    impact = now;
  }

  // ——— Areas ———
  function nova(hex, x, z, radius, seconds = 1.25) {
    const y = g.height(x, z);
    erupt('crystal', hex, spots(x, z, Math.round(9 + radius * 4.2), 0.9, radius * 0.94, 0.75), seconds, 1.15);
    stain('rime', 0x8fdcff, x, z, radius * 1.06, 2.8, { add: 0.4, cool: 0.1, alpha: 0.62 });
    shock(0x9fe6ff, x, z, radius * 1.05, 0.45);
    sweep(styles.puff, 0xb4e6ff, 26, x, z, 0.8, radius * 2.7, 0.6, 1.25);
    sweep(styles.flake, 0xdcf7ff, 34, x, z, 1, radius * 2, 1.7, 1.2);
    scatter(styles.shard, 0xbfeeff, 14, x, y + 0.7, z, 5.5, 3, 1.1);
    play(0.4, (u) => shine(0x5cc0ff, x, y + 0.8, z, radius * 0.8, 1.5 * (1 - u)));
  }
  function quake(hex, x, z, radius, sky = true) {
    const y = g.height(x, z);
    stain('cracks', hex, x, z, radius, 2.3, { gain: 1.25 });
    shock(hex, x, z, radius * 1.05, 0.4);
    shock(0xfff0d0, x, z, radius * 0.75, 0.36, 0.08, 0.7);
    sweep(styles.dust, 0xb09a94, 26, x, z, 0.9, radius * 1.9, 0.9, 1.7);
    rubble(x, z, 22, radius * 1.1);
    if (!sky) return;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + any(0.3),
        r = radius * (0.7 + 0.25 * Math.random()),
        px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r;
      bolt(hex, x, y + 0.6, z, px, g.height(px, pz) + 0.25, pz, 0.34, 0.2, 0.42);
    }
    bolt(0x9fb4ff, x + any(), y + 9, z + any(), x, y + 0.2, z, 0.3, 0.42, 0.55);
    scatter(styles.spark, 0xc6dcff, 30, x, y + 0.4, z, 9, 2.4, 1.3);
    play(0.32, (u) => shine(hex, x, y + 1, z, radius * 0.85, 1.9 * (1 - u)));
  }
  function inferno(x, z, radius) {
    const y = g.height(x, z);
    stain('scorch', 0xff5a14, x, z, radius, 3.8, { cool: 0.8 });
    shock(0xff8a2a, x, z, radius * 1.08, 0.44);
    for (let i = many(radius * 7); i--; ) {
      const a = Math.random() * TAU,
        r = radius * Math.sqrt(Math.random()) * 0.92,
        px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r,
        delay = r * 0.028;
      S.spawn(
        styles.flame,
        i % 3 ? 0xff6410 : 0xff9a26,
        px,
        g.height(px, pz) + 0.6,
        pz,
        any(0.7),
        2.4 + 1.6 * Math.random(),
        any(0.7),
        1.55,
        delay,
      );
      if (i % 3 === 0) S.spawn(
        styles.smoke,
        0x3a2632,
        px,
        g.height(px, pz) + 1.1,
        pz,
        any(0.6),
        1.3,
        any(0.6),
        1.5,
        delay + 0.18,
      );
    }
    sweep(styles.ember, 0xffa336, 46, x, z, 0.7, radius * 1.7, 5.2, 1.4);
    rubble(x, z, 14, radius);
    play(0.5, (u) => shine(0xff6a1c, x, y + 1.1, z, radius, 2.1 * (1 - u)));
  }
  function gloom(x, z, radius) {
    const y = g.height(x, z);
    shock(0x9a45ff, x, z, radius * 1.06, 0.5);
    stain('scorch', 0x8a35ff, x, z, radius, 2.6, { cool: 0.7 });
    tendrils(0x5a1cc4, x, z, radius * 0.95, 11, 3.6, 1.05);
    sweep(styles.puff, 0x4a1a96, 28, x, z, radius * 0.35, radius * 1.3, 0.8, 1.8);
    sweep(styles.lick, 0xa04cff, 26, x, z, radius * 0.6, radius * 0.6, 2.2, 1.8);
    sweep(styles.glow, 0xdf96ff, 26, x, z, radius * 0.5, radius, 2.6, 1.3);
    play(0.5, (u) => shine(0x8638ff, x, y + 1, z, radius * 0.9, 1.5 * (1 - u)));
  }
  function bramble(x, z, radius) {
    erupt(
      'thorn',
      0xb58d5c,
      spots(x, z, Math.round(8 + radius * 3.4), 0.6, radius * 0.92, 0.35, 0.75),
      1.35,
      1.9,
    );
    stain('cracks', 0xb4cc3a, x, z, radius, 2.2, { gain: 0.9 });
    shock(0xb8e04a, x, z, radius, 0.45);
    sweep(styles.leaf, 0x88c632, 30, x, z, 0.8, radius * 1.5, 3, 1.4);
    sweep(styles.leaf, 0xe88a26, 14, x, z, 0.8, radius * 1.5, 3, 1.3);
    sweep(styles.dust, 0x9a7a58, 20, x, z, 0.8, radius * 1.6, 0.8, 1.6);
    rubble(x, z, 14, radius);
  }
  // Breath and gusts pour out of the mouth for half a second, then the ground remembers.
  function breathe(school, x, z, radius, half, yaw, size) {
    const y = g.height(x, z) + 1.5 * size ** 0.6;
    const body = { fire: styles.flame, frost: styles.puff, wind: styles.puff }[school] || styles.puff,
      bits = { fire: styles.ember, frost: styles.shard, wind: styles.feather }[school] || styles.glow;
    const [hex, , accent] = tone(school);
    for (let i = 0; i < 4; i++) {
      const d = radius * (0.3 + i * 0.19),
        w = Math.min(d * Math.sin(half) * 1.15, 4.6);
      stain(
        school === 'fire' ? 'scorch' : 'rime',
        hex,
        x + Math.sin(yaw) * d,
        z + Math.cos(yaw) * d,
        w,
        2.4,
        { add: 0.4, cool: 0.5, delay: 0.06 + i * 0.07 },
      );
    }
    play(0.55, (u) => {
      for (let i = many(190 * dt); i--; ) {
        const a = yaw + any(half) * 0.92,
          v = (radius / 0.62) * (0.65 + 0.7 * Math.random());
        const s = Math.sin(a),
          c = Math.cos(a);
        S.spawn(
          body,
          Math.random() < 0.6 ? hex : accent,
          x + s * 0.9,
          y,
          z + c * 0.9,
          s * v,
          -1.4 + any(1.4),
          c * v,
          1.15 + 0.6 * Math.random(),
        );
        if (i % 2) S.spawn(bits, accent, x + s, y, z + c, s * v * 1.15, any(1.8), c * v * 1.15, 1.25);
      }
      shine(hex, x + Math.sin(yaw) * radius * 0.4, y, z + Math.cos(yaw) * radius * 0.4, 4.5, 1.6 * (1 - u));
    });
  }
  function slam(f) {
    const { x, z, school, radius } = f;
    if (Math.hypot(x - g.p.x, z - g.p.z) < radius + 9) jolt(0.12);
    if (f.arc) return breathe(school, x, z, radius, f.arc, f.yaw, 1.6);
    if (school === 'fire') inferno(x, z, radius);
    else if (school === 'frost') nova(0x86ccff, x, z, radius, 1.05);
    else if (school === 'shadow') gloom(x, z, radius);
    else if (school === 'nature' || school === 'venom') bramble(x, z, radius);
    else if (school === 'arcane') {
      erupt('crystal', 0xc27cff, spots(x, z, Math.round(8 + radius * 3), 0.7, radius * 0.9, 0.7), 1.1, 1.4);
      stain('rune', 0xb765ff, x, z, radius, 1.6);
      shock(0xc98aff, x, z, radius * 1.05, 0.45);
      sweep(styles.glint, 0xf0a6ff, 30, x, z, 0.8, radius * 1.8, 2, 1.4);
      play(0.4, (u) => shine(0xa95cff, x, g.height(x, z) + 1, z, radius * 0.8, 1.7 * (1 - u)));
    } else if (school === 'wind') {
      for (let i = 0; i < 3; i++) shock(0xd8fff8, x, z, radius * 1.05, 0.5, i * 0.1, 0.8);
      sweep(styles.puff, 0xd6ecf0, 34, x, z, 1, radius * 2.4, 0.9, 1.8);
      sweep(styles.feather, 0xffffff, 18, x, z, 1, radius * 2, 2.4, 1.3);
    } else {
      const y = g.height(x, z) + 1;
      if (school === 'blood' || school === 'steel')
        for (let i = 0; i < 3; i++)
          blade(school === 'blood' ? 0xff3322 : 0xffc058, x, y + i * 0.15, z, i * 2.1, {
            from: -2,
            to: 2.2,
            tilt: 0.1,
            reach: radius * 0.74,
            width: 1.35,
            seconds: 0.42,
            delay: i * 0.05,
          });
      quake(
        school === 'storm' ? 0x7f9cff : school === 'blood' ? 0xff4a2c : 0xffa53e,
        x,
        z,
        radius,
        school === 'storm',
      );
    }
  }
  function star(x, z, delay, k = 1) {
    const y = g.height(x, z),
      lx = any(2) + 2.6,
      lz = any(1.5) - 1.5;
    play(
      flight,
      (u) => {
        const away = 1 - u,
          px = x + lx * away,
          py = y + 0.3 + 11 * away,
          pz = z + lz * away;
        S.beam(
          cells.streak,
          0xa86aff,
          px + lx * 0.16,
          py + 1.75,
          pz + lz * 0.16,
          -lx,
          -11,
          -lz,
          4.6,
          0.75 * k,
          1,
          1.25,
        );
        S.put(cells.glint, 0xffd4ff, px, py, pz, 1.9 * k, 1, now * 6);
        S.put(cells.glow, 0xa35cff, px, py, pz, 1.5 * k, 1);
      },
      delay,
    );
    play(
      0.01,
      () => {
        flare('impact', 0xd49cff, x, y + 0.35, z, 1.7 * k, 0.2);
        scatter(styles.glint, 0xffb6f6, 5, x, y + 0.3, z, 3.2, 1.8, 0.9);
        scatter(styles.glow, 0x7f74ff, 8, x, y + 0.3, z, 3.6, 2, 1.1);
        shock(0xb87aff, x, z, 1.5 * k, 0.34);
      },
      delay + flight,
    );
  }
  function burst(f) {
    const { x, z, school } = f,
      radius = f.radius || 2,
      y = g.height(x, z),
      marvel = M.burst(f.name);
    if (marvel) return marvel(x, z, radius);
    if (f.name === abilities.hallow.name) {
      play(0.95, (u) => {
        const glow = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.1));
        G.lay('dawn', 0xffb52e, x, z, radius, 0.7 * glow, { turn: now * 0.3, gain: 0.8 });
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047 + f.at,
            r = radius * 0.72;
          H.put(
            'pillar',
            0xffc84e,
            x + Math.sin(a) * r,
            y - 0.2,
            z + Math.cos(a) * r,
            0.5,
            5.4,
            0.85 * glow * (1 - u),
          );
        }
        shine(0xffb030, x, y + 0.8, z, radius * 0.75, 0.7 * glow);
      });
      shock(0xffdf86, x, z, radius, 0.5);
      return sweep(styles.mote, 0xffdc74, 36, x, z, radius * 0.55, 1.4, 2.4, 1.7);
    }
    if (f.name === abilities.starfall.name) {
      play(0.95, (u) => {
        G.lay('rune', 0xa866ff, x, z, radius, Math.sin(Math.PI * Math.min(1, u + 0.12)), {
          turn: -now * 0.35,
          gain: 1.15,
        });
        shine(0x9a5cff, x, y + 1, z, radius * 0.7, 1 - u);
      });
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + f.at,
          r = radius * Math.sqrt((i + 0.3) / 9) * 0.92;
        star(x + Math.sin(a) * r, z + Math.cos(a) * r, i * 0.035, i ? 1 : 1.4);
      }
      return;
    }
    jolt(0.07);
    if (school === 'frost') return nova(0x86d4ff, x, z, radius);
    if (school === 'storm') return quake(0x7d9cff, x, z, radius);
    // Anything smaller, such as a hex taking hold, goes up in a puff of its own colour.
    const [hex, deep, accent] = tone(school);
    flare('ring', hex, x, y + 0.9, z, 3 * radius, 0.4);
    shock(hex, x, z, radius * 1.4, 0.45);
    scatter(styles.puff, deep, 14, x, y + 0.7, z, 2.6, 0.5, 1.5, 0.4);
    scatter(styles.puff, hex, 9, x, y + 0.9, z, 2.2, 0.7, 1.2, 0.4);
    scatter(styles.glint, accent, 12, x, y + 0.9, z, 3.6, 1, 1.2);
    helix(hex, x, y, z, 1, 2.2, 0.7, 3);
  }
  function leap(f) {
    const { x, z, school } = f,
      y = g.height(x, z);
    if (school === 'wind') {
      shock(0xd4fff2, x, z, 2.6, 0.45);
      sweep(styles.puff, 0xd9e8dc, 14, x, z, 0.5, 4, 0.6, 1.1);
      return sweep(styles.feather, 0xffffff, 7, x, z, 0.4, 2.6, 2.4, 1.2);
    }
    const arrive = (px, pz) => {
      const py = g.height(px, pz);
      flare('glint', 0xe0a4ff, px, py + 1.1, pz, 3.6, 0.32, 1.1, 0);
      shock(0xb272ff, px, pz, 2.3, 0.42);
      scatter(styles.glow, 0x8d78ff, 18, px, py + 1, pz, 3.4, 0.6, 1.2, 0.4);
      scatter(styles.glyphA, 0xc58cff, 4, px, py + 1, pz, 1.4, 0.7, 1, 0.6);
      helix(0xb06aff, px, py, pz, 0.8, 2.4, 0.5, 3);
      play(0.35, (u) => {
        H.put('pillar', 0xa45cff, px, py - 0.1, pz, 0.75 * (1 - 0.6 * u), 6.5, 1 - u);
        shine(0xa45cff, px, py + 1, pz, 2.6, 1.3 * (1 - u));
      });
    };
    arrive(x, z);
    // The hero is carried away later in the same tick, so the far end is known from here on.
    play(0.36, (u) => {
      const { p } = g;
      if (Math.hypot(p.x - x, p.z - z) < 2) return;
      for (let j = -1; j < 2; j++) {
        if (!R.begin(j ? 0x6f6cff : 0xc98aff, (1 - u) ** 1.4, 1)) return;
        for (let i = 0; i <= R.segments; i++) {
          const v = i / R.segments,
            px = mix(x, p.x, v),
            pz = mix(z, p.z, v);
          R.point(
            px,
            g.height(px, pz) + 1.05 + j * 0.42 + 0.16 * Math.sin(v * 15 + now * 20 + j),
            pz,
            p.x - x,
            0,
            p.z - z,
            j ? 0.13 : 0.34,
          );
        }
      }
    });
    if (f.text !== '' && f.name) play(0.01, () => arrive(g.p.x, g.p.z), 0.05);
  }
  // Rally, bless or mend: the light gathers on whoever is favoured.
  function favour(f) {
    const { x, z } = f,
      y = g.height(x, z),
      school = f.school || 'light',
      [hex, , accent] = tone(school),
      marvel = M.favour(f.name);
    if (marvel) return marvel(x, y, z);
    if (f.name === abilities.wall.name || school === 'ward' || school === 'steel') {
      flare('crest', 0xffce5c, x, y + 1.35, z, 2.5, 0.6, 1.25, 0);
      shock(0xffd070, x, z, 2.4, 0.5);
      helix(hex, x, y, z, 0.95, 2.3, 0.7);
      return scatter(styles.glint, 0xffe39a, 10, x, y + 1.1, z, 2.6, 0.6, 1.1, 0.5);
    }
    if (school === 'light' || school === 'life') {
      const holy = school === 'light';
      play(0.75, (u) => {
        const glow = Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12));
        H.put('pillar', holy ? 0xffc94e : 0x7cf08a, x, y - 0.1, z, 0.95, 6.5, 0.85 * glow);
        G.lay(holy ? 'dawn' : 'wreath', holy ? 0xffc64e : 0x8cf07a, x, z, 1.75, glow, { turn: now * 0.7 });
        shine(hex, x, y + 1.1, z, 2.6, 0.9 * glow);
      });
      if (holy && f.text) flare('crest', 0xffd66a, x, y + 2.9, z, 1.6, 0.7, 1.15, 0);
      helix(accent, x, y, z, 0.85, 2.5, 0.8);
      return sweep(
        holy ? styles.mote : styles.petal,
        holy ? 0xffe07c : 0xfff0a4,
        16,
        x,
        z,
        0.8,
        0.5,
        2.4,
        1.3,
      );
    }
    if (school === 'fire' || school === 'blood') {
      // An enemy working itself into a rage, or a beacon taking light.
      shock(hex, x, z, 3, 0.45);
      sweep(styles.flame, hex, 14, x, z, 0.7, 0.8, 2.6, 1.15);
      sweep(styles.ember, accent, 22, x, z, 0.6, 1.5, 5, 1.2);
      return play(0.5, (u) => shine(hex, x, y + 1.2, z, 2.6, 1.3 * (1 - u)));
    }
    stain('rune', hex, x, z, 2, 0.95, { add: 0.75, cool: 0.2 });
    helix(hex, x, y, z, 0.95, 2.4, 0.75, 3);
    scatter(styles.glint, accent, 10, x, y + 1.1, z, 2, 0.8, 1.1, 0.5);
    if (school === 'arrow') sweep(styles.leaf, 0xa5d43c, 12, x, z, 0.7, 1.6, 2.6, 1.1);
  }
  function mend(f) {
    const { x, z } = f,
      y = g.height(x, z);
    play(
      0.75,
      (u) => G.lay(
        'wreath',
        f.school === 'shadow' ? 0xa865ff : 0x86f27c,
        x,
        z,
        1.2,
        Math.sin(Math.PI * Math.min(1, u + 0.1)) * 0.9,
        { turn: -now, scale: 0.7 + 0.3 * ease(u * 2) },
      ),
    );
    sweep(styles.cross, 0x86ffa0, 6, x, z, 0.62, 0.15, 1.9, 1.15);
    sweep(styles.mote, 0xffe98e, 12, x, z, 0.7, 0.2, 2.2, 1.2);
    helix(0x7dffa0, x, y, z, 0.72, 2.1, 0.72, 2, 0.1);
  }
  function ascend(f) {
    const at = () => g.height(g.p.x, g.p.z);
    play(2.2, (u) => {
      const { x, z } = g.p,
        y = at(),
        glow = Math.min(1, u * 9) * (1 - u) ** 0.7;
      H.put('pillar', 0xffbf3e, x, y - 0.2, z, 1.35 * (1 - 0.3 * u), 12, 1.15 * glow);
      H.put('pillar', 0xfff0b0, x, y - 0.2, z, 0.55, 12, 0.9 * glow);
      G.lay('dawn', 0xffc246, x, z, 3, glow, { turn: now * 0.55, gain: 1.2, reveal: 0.1 + 2.6 * u });
      S.put(cells.crest, 0xffcf58, x, y + 3.3 + 0.35 * u, z, 2.6 * ease(u * 5), glow, 0, 0.6, 1.25);
      S.put(cells.glow, 0xffb43a, x, y + 3.3, z, 4.4, 0.55 * glow);
      shine(0xffc049, x, y + 1.4, z, 4.2, 1.8 * glow);
      if (often(46)) {
        const a = Math.random() * TAU;
        S.spawn(styles.mote, 0xffdb70, x + Math.cos(a) * 1.3, y + 0.1, z + Math.sin(a) * 1.3, 0, 2.6, 0, 1.6);
      }
      if (often(16)) S.spawn(
        styles.petal,
        0xffd75e,
        x + any(1.6),
        y + 3.8,
        z + any(1.6),
        any(0.8),
        -0.4,
        any(0.8),
        1.2,
      );
    });
    for (let i = 0; i < 3; i++) shock(0xffd268, f.x, f.z, 4.4, 0.75, i * 0.22);
    helix(0xffe48c, f.x, g.height(f.x, f.z), f.z, 1.25, 4.6, 1.3, 3, 0.17);
    scatter(styles.glint, 0xfff0ac, 26, f.x, g.height(f.x, f.z) + 1.4, f.z, 5, 2, 1.4);
  }
  function notice(f) {
    const { x, z } = f,
      e = g.around.find((q) => q.x === x && q.z === z),
      top = g.height(x, z) + 1.3 + 1.2 * sizeOf(e);
    if (f.text === 'Taunted') {
      flare('impact', 0xff3a20, x, top, z, 1.9, 0.4, 1.35, 0);
      flare('claw', 0xffb04a, x, top, z, 1.1, 0.5, 1.2, 0.2);
      return shock(0xff4a28, x, z, 2.1, 0.45);
    }
    if (f.text === 'Interrupted') {
      flare('ring', 0xffffff, x, top - 0.7, z, 2, 0.3);
      return scatter(styles.shard, 0xd6b6ff, 12, x, top - 0.7, z, 4, 1.6);
    }
    if (f.text === 'Absorbed') return lands.ward(x, top - 1.1, z, 0.9);
    if (f.src) hurl(
      f.school,
      '',
      { x: f.src.x, y: g.height(f.src.x, f.src.z) + 1.3, z: f.src.z },
      { x, y: top - 1.1, z },
      0.8,
    );
  }
  // Those of the last thirty levels bring their own.
  const M = marvels({
    S, G, K, H, height: g.height, clock: () => now, play, flare, shock, stain, scatter, sweep, helix, bolt, blade, rubble,
    inferno, shine, often, jolt, yaw: () => g.playerYaw,
  });
  const events = {
    hit: strike,
    wound: strike,
    slam,
    burst,
    leap,
    buff: favour,
    heal: mend,
    level: ascend,
    text: notice,
  };
  function begin(f) {
    // Whatever the hero's own hand throws up waits for that hand to land.
    const skill = f.kind === 'burst' && named[f.name];
    if (skill && !skill.channel) return play(0.01, () => burst(f), contact[g.p.job]);
    if (f.kind) return events[f.kind]?.(f);
    // Fellow travellers sparring nearby send up only a glint.
    if (Math.hypot(f.x - g.p.x, f.z - g.p.z) < 40) lands.steel(f.x, g.height(f.x, f.z) + 1, f.z, 0.6);
  }

  // ——— Gathering a spell ———
  const circles = {
    arcane: 'rune',
    shadow: 'rune',
    fire: 'rune',
    frost: 'rune',
    storm: 'rune',
    light: 'dawn',
    life: 'wreath',
    nature: 'wreath',
  };
  const gathers = {
    fire: styles.lick,
    light: styles.mote,
    shadow: styles.puff,
    frost: styles.flake,
    nature: styles.leaf,
    venom: styles.bubble,
    arcane: styles.glint,
  };
  function conjure(c, school, x, y, z, yaw, k) {
    const [hex, , accent] = tone(school);
    const u = clamp((now - c.start) / Math.max(0.1, c.end - c.start), 0, 1),
      build = c.channel ? 1 : 0.35 + 0.65 * u,
      open = ease((now - c.start) / 0.3);
    const fx = Math.sin(yaw),
      fz = Math.cos(yaw);
    if (c.gather) {
      if (often(16)) S.spawn(
        styles.mote,
        0xffe08c,
        c.gather.x + any(0.7),
        g.height(c.gather.x, c.gather.z) + 0.2,
        c.gather.z + any(0.7),
        0,
        0.9,
        0,
        1.1,
      );
      if (often(5)) S.spawn(
        styles.leaf,
        0x93cc3c,
        c.gather.x + any(0.5),
        g.height(c.gather.x, c.gather.z) + 0.6,
        c.gather.z + any(0.5),
        any(),
        1.5,
        any(),
        0.8,
      );
      return;
    }
    if (circles[school])
      G.lay(circles[school], hex, x, z, 1.5 * k * (0.6 + 0.4 * open), 0.95 * open, {
        turn: now * 0.6,
        gain: 0.95 + 0.25 * u,
      });
    // A drawn arrow or a raised hammer needs one bright point. Spells burn in both palms.
    const hands = school === 'arrow' || school === 'steel' || school === 'blood' ? 1 : 2;
    for (let i = 0; i < hands; i++) {
      const side = hands === 1 ? 0.1 : i ? 0.4 : -0.4,
        reach = hands === 1 ? 0.85 : 0.46;
      const hx = x + (fx * reach + fz * side) * k,
        hy = y + (1.3 + 0.05 * Math.sin(now * 9 + i)) * k,
        hz = z + (fz * reach - fx * side) * k;
      const throb = 1 + 0.14 * Math.sin(now * 23 + i * 2);
      S.put(cells.glow, hex, hx, hy, hz, 1.15 * k * build * throb, 0.95);
      if (school === 'fire') {
        S.put(
          cells.flame,
          hex,
          hx,
          hy + 0.16 * k,
          hz,
          0.66 * k * build,
          1,
          0.2 * Math.sin(now * 13 + i),
          0.6,
          1.25,
        );
        S.put(
          cells.lick,
          accent,
          hx,
          hy + 0.12 * k,
          hz,
          0.48 * k * build,
          1,
          -0.25 * Math.sin(now * 17 + i),
          0.75,
          1.25,
        );
      } else S.put(cells.glint, accent, hx, hy, hz, 0.8 * k * build, 0.85, now * (i ? 3 : -3));
      emit(hx, hy, hz, 0.95 * k, hex, 0.7 * build);
      // Motes spiral inward and are swallowed by the hand.
      if (often(26)) {
        const a = Math.random() * TAU,
          r = 0.75 * k,
          h = any(0.6) * k;
        S.spawn(
          styles.glow,
          Math.random() < 0.5 ? hex : accent,
          hx + Math.cos(a) * r,
          hy + h,
          hz + Math.sin(a) * r,
          (-Math.cos(a) * r - Math.sin(a) * 0.5) * 3,
          -h * 3,
          (-Math.sin(a) * r + Math.cos(a) * 0.5) * 3,
          0.9 * k,
        );
      }
      if (often(9) && gathers[school]) S.spawn(
        gathers[school],
        hex,
        hx,
        hy,
        hz,
        any(0.5),
        0.9,
        any(0.5),
        0.6 * k,
      );
    }
    if (circles[school] && often(16)) {
      const a = Math.random() * TAU,
        r = 1.35 * k;
      S.spawn(
        Math.random() < 0.3 ? styles.glyphA : styles.mote,
        hex,
        x + Math.cos(a) * r,
        y + 0.1,
        z + Math.sin(a) * r,
        0,
        1.3,
        0,
        0.8,
      );
    }
    shine(hex, x + fx * 0.6, y + 1.3 * k, z + fz * 0.6, 0.5, build * 0.6);
  }

  // ——— Lasting auras ———
  function wear(u, auras, x, y, z, k) {
    for (const a of auras) {
      const age = now - a.start,
        left = a.until - now;
      const show = Math.min(1, age * 5, left * 4);
      if (show <= 0) continue;
      const school = a.school,
        [hex, , accent] = tone(school);
      if (a.absorb) {
        const holy = school !== 'arcane';
        // The bubble flares whenever it swallows a blow.
        const last = wards.get(a) || { left: a.absorb, hit: -9 };
        if (a.absorb < last.left) last.hit = now;
        last.left = a.absorb;
        wards.set(a, last);
        const hurt = clamp(1 - (now - last.hit) * 3, 0, 1);
        H.put(
          'bubble',
          holy ? 0xffc650 : 0xa06cff,
          x,
          y + 1.08 * k,
          z,
          1.28 * k * (0.8 + 0.2 * ease(age * 4)),
          1.42 * k,
          0.85 * show,
          hurt,
        );
        G.lay('halo', holy ? 0xffc650 : 0xa06cff, x, z, 1.35 * k, 0.6 * show);
        if (often(7)) S.spawn(
          styles.glint,
          holy ? 0xffe79c : 0xd9b0ff,
          x + any(1.1) * k,
          y + (0.4 + 1.5 * Math.random()) * k,
          z + any(1.1) * k,
          0,
          0.3,
          0,
          0.8,
        );
      }
      if (a.stun)
        for (let i = 0; i < 4; i++) {
          const b = now * 3.6 + i * (TAU / 4),
            sy = y + (1.95 + 0.07 * Math.sin(now * 5 + i * 2)) * k + 0.22;
          S.put(cells.star, 0xffcf3c, x + Math.cos(b) * 0.52 * k, sy, z + Math.sin(b) * 0.52 * k, 0.4 * k, show,
            0.3 * Math.sin(now * 6 + i), 0.25, 1.05);
        }
      if (a.root) bind(school, x, y, z, k, show, u.id || 0);
      if (a.hex) {
        for (let i = 0; i < 3; i++) {
          const b = now * 2.2 + i * 2.1;
          S.put(
            i % 2 ? cells.glyphA : cells.glyphB,
            0xc27cff,
            x + Math.cos(b) * 0.75 * k,
            y + 1.1 + 0.16 * Math.sin(now * 3 + i),
            z + Math.sin(b) * 0.75 * k,
            0.4,
            show * 0.9,
          );
        }
        if (often(10)) S.spawn(
          styles.glint,
          0xffa6f0,
          x + any(0.6),
          y + 1.2 * Math.random(),
          z + any(0.6),
          0,
          0.5,
          0,
          0.8,
        );
      }
      if (a.slow) {
        G.lay('halo', hex, x, z, 0.95 * k, 0.5 * show);
        if (often(6)) S.spawn(
          school === 'arrow' ? styles.dust : styles.puff,
          school === 'arrow' ? 0x9a8a70 : hex,
          x + any(0.5) * k,
          y + 0.15,
          z + any(0.5) * k,
          any(0.4),
          0.2,
          any(0.4),
          0.55,
        );
      }
      if (a.tick?.dmg) linger(school, hex, accent, x, y, z, k);
      if (a.tick?.pct && !a.food) {
        if (often(6)) S.spawn(
          styles.cross,
          0x8cffa6,
          x + any(0.6) * k,
          y + (0.3 + Math.random()) * k,
          z + any(0.6) * k,
          0,
          0.7,
          0,
          0.7,
        );
        if (often(6)) S.spawn(
          styles.petal,
          0xc8f28a,
          x + any(0.7) * k,
          y + 0.2,
          z + any(0.7) * k,
          any(0.4),
          1.5,
          any(0.4),
          0.8,
        );
      }
      if (a.rage) {
        G.lay('halo', 0xff3a22, x, z, 1.15 * k, 0.75 * show * (0.8 + 0.2 * Math.sin(now * 9)));
        if (often(18)) S.spawn(
          styles.lick,
          school === 'shadow' ? 0x9a45ff : school === 'frost' ? 0x5cc0ff : 0xff4a20,
          x + any(0.55) * k,
          y + (0.2 + 1.3 * Math.random()) * k,
          z + any(0.55) * k,
          0,
          1.5,
          0,
          0.95 * k,
        );
      }
      if (M.wear[a.id]) {
        M.wear[a.id](x, y, z, k, show);
        continue;
      }
      if (!a.good || !a.mods || !abilities[a.id]) continue;
      if (a.id === 'wall')
        // Three heraldic panes of light patrol the hero.
        for (let i = 0; i < 3; i++) {
          const b = now * 1.9 + (i * TAU) / 3;
          S.put(
            cells.crest,
            0xffc64c,
            x + Math.cos(b) * 1.05,
            y + 1.12,
            z + Math.sin(b) * 1.05,
            0.92,
            0.85 * show,
            0,
            0.4,
            1.15,
          );
        }
      else if (often(9)) {
        const b = Math.random() * TAU;
        S.spawn(
          a.id === 'rapid' ? styles.leaf : styles.mote,
          a.id === 'rapid' ? 0xb6dd44 : hex,
          x + Math.cos(b) * 0.7,
          y + 0.1,
          z + Math.sin(b) * 0.7,
          -Math.sin(b) * 1.4,
          1.5,
          Math.cos(b) * 1.4,
          0.85,
        );
      }
      G.lay('seal', hex, x, z, 1.05, 0.45 * show, { turn: now * 0.8 });
    }
  }
  // Held fast: ice around the boots, thorns around the shins or shadows gripping the knees.
  function bind(school, x, y, z, k, show, seed) {
    const wood = school === 'nature' || school === 'venom';
    const n = wood ? 7 : 11;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + seed,
        r = (0.26 + 0.05 * (i % 4)) * k * (wood ? 1.6 : 1.2),
        s = (0.62 + 0.13 * ((i * 7) % 5)) * k * ease(show);
      const px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r;
      if (wood) K.put('thorn', 0xc09a68, px, y - 0.08, pz, 0.62 * s, 1.05 * s, a + 1.6, -0.2);
      else K.put(
        'crystal',
        school === 'frost' ? 0x93dcff : 0xb27cff,
        px,
        y - 0.1,
        pz,
        0.34 * s,
        0.98 * s,
        a,
        0.42,
      );
    }
    if (wood) G.lay('wreath', 0x9ad83c, x, z, 1.1 * k, 0.8 * show);
    else G.lay('rime', school === 'frost' ? 0x9be2ff : 0xb880ff, x, z, 1.25 * k, 0.85 * show, {
      turn: seed,
      add: 0.4,
    });
    if (often(5)) S.spawn(
      wood ? styles.leaf : styles.flake,
      wood ? 0x93cc3c : 0xdaf6ff,
      x + any(0.6) * k,
      y + 0.5 * k,
      z + any(0.6) * k,
      any(0.4),
      0.8,
      any(0.4),
      0.8,
    );
  }
  function linger(school, hex, accent, x, y, z, k) {
    const px = x + any(0.42) * k,
      py = y + (0.35 + 1.2 * Math.random()) * k,
      pz = z + any(0.42) * k;
    if (school === 'fire') {
      if (often(20)) S.spawn(styles.lick, hex, px, py, pz, 0, 0.9, 0, 0.85 * k);
      if (often(7)) S.spawn(styles.ember, accent, px, py, pz, any(), 2.4, any(), 0.8);
    } else if (school === 'blood') {
      if (often(6)) S.spawn(styles.blood, 0xc81420, px, py, pz, any(0.4), 0.2, any(0.4), 0.7);
    } else if (school === 'venom') {
      if (often(9)) S.spawn(styles.bubble, hex, px, py, pz, any(0.2), 0.5, any(0.2), 0.75 * k);
      if (often(5)) S.spawn(styles.puff, 0x4c9422, px, py, pz, any(0.3), 0.5, any(0.3), 0.6 * k);
    } else if (school === 'light') {
      // Searing Word leaves its verdict burning over the condemned.
      S.put(
        cells.glyphB,
        0xffcf4e,
        x,
        y + 2.35 * k,
        z,
        0.55 * (1 + 0.07 * Math.sin(now * 6)),
        0.95,
        0,
        0.5,
        1.15,
      );
      if (often(8)) S.spawn(styles.mote, hex, px, py, pz, 0, 1, 0);
    } else if (school === 'shadow') {
      if (often(9)) S.spawn(styles.puff, 0x4a1a96, px, py, pz, any(0.3), 0.8, any(0.3), 0.7 * k);
      if (often(6)) S.spawn(styles.glow, accent, px, py, pz, 0, 0.8, 0);
    } else if (often(9)) S.spawn(
      school === 'frost' ? styles.flake : styles.glow,
      accent,
      px,
      py,
      pz,
      any(0.3),
      0.6,
      any(0.3),
      0.8,
    );
  }

  // ——— Quiet things: targets, companions, spoils and footsteps ———
  function aim() {
    const target = g.routeTarget || g.focus;
    if (target && target !== g.p) {
      const foe = target.kind === 'enemy',
        spot = !target.kind;
      const hex = foe ? 0xff3a1e : spot || !['npc', 'player'].includes(target.kind) ? 0xffc53c : 0x74ee6a;
      const beat = 1 + 0.025 * Math.sin(now * 4);
      G.lay('seal', hex, target.x, target.z, (spot ? 0.8 : 1.2 * sizeOf(target) ** 0.85) * beat, 0.95, {
        turn: reduced.matches ? 0 : now * (spot ? 1.6 : 0.35), add: 0.5, gain: 1.12,
      });
    }
    for (const m of g.party) if (!m.down && m !== target) G.lay(
      'halo',
      0x4fb4ff,
      m.x,
      m.z,
      0.85,
      0.5,
      { add: 0.5 },
    );
  }
  function telegraphs() {
    for (const h of g.hazards) {
      const progress = clamp((now - h.start) / (h.until - h.start), 0, 1);
      const shape = h.shape === 'cone' ? 'cone' : 'warning',
        appear = Math.min(1, (now - h.start) * 6);
      G.lay(shape, alarms[h.school] || alarms.fire, h.x, h.z, h.radius, appear, {
        progress, arc: h.arc, yaw: h.yaw, gain: 1.05,
      });
      if (!often(12)) continue;
      const a = h.shape === 'cone' ? h.yaw + any(h.arc) : Math.random() * TAU,
        px = h.x + Math.sin(a) * h.radius * 0.96,
        pz = h.z + Math.cos(a) * h.radius * 0.96;
      S.spawn(styles.mote, alarms[h.school] || alarms.fire, px, g.height(px, pz) + 0.1, pz, 0, 1.6, 0, 1.3);
    }
  }
  function spoils() {
    for (const e of g.around) {
      if (!e.drops || !g.lootable(e) || Math.hypot(e.x - g.p.x, e.z - g.p.z) > 32) continue;
      const y = g.height(e.x, e.z);
      S.put(cells.glow, 0xffc23c, e.x, y + 0.35, e.z, 1.5, 0.3 + 0.1 * Math.sin(now * 4));
      if (often(9)) S.spawn(
        styles.glint,
        0xffe07a,
        e.x + any(0.6),
        y + 0.2 + 0.5 * Math.random(),
        e.z + any(0.6),
        0,
        0.9,
        0,
        0.75,
      );
    }
  }
  function motion() {
    const { p } = g;
    if (g.fishing) {
      const pond = g.nearest('lake', 10);
      if (pond) {
        const bite = now > g.fishing.bite;
        for (let i = 0; i < 2; i++) {
          const u = (now * (bite ? 1.6 : 0.6) + i / 2) % 1;
          G.lay('shock', 0xc4f4ff, pond.x, pond.z, bite ? 2.2 : 1.4, (1 - u) * 0.75, {
            scale: 0.1 + 0.9 * u,
            level: -0.16,
          });
        }
        if (bite && often(40)) S.spawn(
          styles.blood,
          0xaeeeff,
          pond.x,
          -0.05,
          pond.z,
          any(1.6),
          3 + Math.random(),
          any(1.6),
          0.8,
        );
      }
    }
    if (p.corpse) {
      if (often(9)) S.spawn(
        styles.mote,
        0x8fd4ff,
        p.x + any(0.6),
        g.height(p.x, p.z) + 1.5 * Math.random(),
        p.z + any(0.6),
        0,
        0.5,
        0,
      );
      return;
    }
    if (g.dash) {
      const y = g.height(p.x, p.z);
      if (often(70)) S.spawn(
        styles.dust,
        0xb79a7e,
        p.x + any(0.3),
        y + 0.2,
        p.z + any(0.3),
        any(),
        0.7,
        any(),
        1.3,
      );
      if (often(60)) S.spawn(
        styles.spark,
        0xffc65a,
        p.x + any(0.4),
        y + 0.4 + Math.random(),
        p.z + any(0.4),
        -Math.sin(g.playerYaw) * 7,
        0.6,
        -Math.cos(g.playerYaw) * 7,
        1.6,
      );
    } else if (g.moving && p.riding && !g.flight && !g.jump && often(14))
      S.spawn(
        styles.dust,
        g.zone.like === 5 ? 0xe8f2fa : 0xa58d72,
        p.x + any(0.35),
        g.height(p.x, p.z) + 0.12,
        p.z + any(0.35),
        any(0.5),
        0.5,
        any(0.5),
        0.85,
      );
  }
  function auras() {
    const { p } = g;
    if (!p.corpse && !g.flight) wear(p, g.auras, p.x, g.height(p.x, p.z), p.z, 1);
    if (g.petAlive && g.pet.auras) wear(
      g.pet,
      g.pet.auras,
      g.pet.x,
      g.height(g.pet.x, g.pet.z),
      g.pet.z,
      0.75,
    );
    for (const m of g.party) if (!m.down) wear(m, m.auras, m.x, g.height(m.x, m.z), m.z, 1);
    for (const e of g.fighters || []) {
      const y = g.height(e.x, e.z),
        k = sizeOf(e);
      if (e.auras?.length) wear(e, e.auras, e.x, y, e.z, k);
      if (e.casting) conjure(e.casting, e.casting.school || 'shadow', e.x, y, e.z, e.yaw, k);
    }
    if (g.casting) conjure(
      g.casting,
      g.casting.school || 'arcane',
      p.x,
      g.height(p.x, p.z),
      p.z,
      g.playerYaw,
      1,
    );
  }

  return {
    update(t) {
      dt = clamp(t - now, 0, 0.1);
      now = t;
      much = reduced.matches ? 0.35 : 1;
      flash.intensity = brightest = glare = 0;
      H.begin();
      S.update(dt);
      aim();
      telegraphs();
      auras();
      spoils();
      motion();
      for (const f of g.effects)
        if (!seen.has(f)) {
          seen.add(f);
          begin(f);
        }
      // Plays may start further plays, which take their first bow in the same frame.
      for (let i = 0; i < plays.length; i++) {
        const { at, seconds, draw } = plays[i],
          age = now - at;
        if (age < 0) continue;
        // A one-shot cue always fires, even when a slow frame steps right over it.
        if (age <= seconds || !plays[i].begun) draw(Math.min(1, age / seconds), age);
        plays[i].begun = true;
      }
      plays = plays.filter((q) => now - q.at < q.seconds && !(q.begun && q.seconds < 0.02));
      // Hold only poses, not simulation time, input, cooldowns or quest state.
      return reduced.matches ? t : t - Math.max(0, Math.min(t - impact, 0.046, 0.19 - (t - impact)));
    },
    // A soft speck for this frame only: lanterns, shrines and halls paint their dust with it.
    mote(x, y, z, radius, hex) {
      S.put(cells.glow, hex, x, y, z, radius * 7, 0.95);
    },
    // Send the frame's strokes to the GPU once every painter has had a turn.
    finish(t) {
      S.finish();
      R.finish();
      G.finish(t);
      K.finish();
      H.finish(t);
    },
    shake(camera, t) {
      if (reduced.matches) return;
      const age = t - impact,
        length = impulse > 0.06 ? 0.3 : 0.164;
      const fade = Math.max(0, 1 - age / length) ** 2 * impulse;
      camera.translateX(fade * Math.sin(age * 149));
      camera.translateY(fade * Math.cos(age * 103));
    },
  };
}
