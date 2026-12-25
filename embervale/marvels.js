// What the abilities learned after level 20 look like: louder than those of the first twenty levels, and each like
// nothing else. effects.js owns the brushes and says when; here stands what they draw. `hit` is painted where a blow
// lands, `burst` over a circle of ground, `favour` around whoever is helped, `wear` for as long as something lasts.
import { cells } from './brushes.js';
import { styles } from './spells.js';
import { abilities } from './abilities.js';
import { lights } from './tables/lights.js';

const TAU = Math.PI * 2,
  any = (spread = 1) => (Math.random() - 0.5) * 2 * spread,
  ease = (u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3,
  swell = (u) => Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12));

export function marvels({
  S, G, K, H, height, clock, play, flare, shock, stain, scatter, sweep, helix, bolt, blade, rubble, inferno, shine, often, jolt,
  yaw,
}) {
  // Something bright comes down out of the sky, turning, and arrives after so many seconds.
  function plunge(x, z, seconds, from, draw, land, delay = 0) {
    const y = height(x, z);
    play(seconds, (u) => draw(x + from[0] * (1 - u), y + 0.3 + from[1] * (1 - u) ** 1.1, z + from[2] * (1 - u), u), delay);
    play(0.01, land, delay + seconds);
  }
  const ring = (x, z, radius, n, spin, draw) => {
    for (let i = 0; i < n; i++) {
      const a = spin + (i * TAU) / n;
      draw(x + Math.sin(a) * radius, z + Math.cos(a) * radius, a, i);
    }
  };
  // Two wings of light on the back of a hero, feather by feather. The arm of each goes out and up from the shoulder
  // to the wrist; long feathers hang from it like the fingers of a hand, and two rows of short ones lie over them.
  const plumage = [[11, 1.35, 0.8, lights.honey, 0.86], [9, 0.86, 0.66, lights.halo, 0.98], [7, 0.5, 0.52, lights.cream, 1.08]];
  function pinions(x, y, z, k, show) {
    const [fx, fz] = [Math.sin(yaw()), Math.cos(yaw())],
      open = ease(show),
      stroke = Math.sin(clock() * 2.4);
    for (const side of [-1, 1])
      for (const [n, reach, width, hex, gain] of plumage)
        for (let i = 0; i < n; i++) {
          // From the tip of the wing, u = 0, to the shorter feathers beside the hip.
          const u = i / (n - 1),
            lift = (1.12 - 2.3 * u ** 0.85 + 0.16 * stroke * (1 - u)) * (0.4 + 0.6 * open) - 0.5 * (1 - open),
            long = reach * k * (1.18 - 0.42 * u) * (0.55 + 0.45 * open),
            out = Math.cos(lift) * side,
            back = 0.34 + 0.18 * stroke * (1 - u),
            [dx, dy, dz] = [fz * out - fx * back, Math.sin(lift), -fx * out - fz * back],
            along = (1 - u) * open,
            arm = (0.14 + 0.62 * along) * side * k,
            deep = 0.22 + 0.2 * along,
            px = x - fx * deep + fz * arm,
            py = y + (0.12 + (0.62 + 0.08 * stroke) * along ** 0.8) * k,
            pz = z - fz * deep - fx * arm;
          S.beam(cells.quill, hex, px + (dx * long) / 2, py + (dy * long) / 2, pz + (dz * long) / 2, dx, dy, dz, long, width * k, 0.7 * show, gain);
        }
  }
  const hit = {
    // Two halves of a shield of light spring apart.
    sunder(x, y, z, k, yaw) {
      const sx = Math.cos(yaw),
        sz = -Math.sin(yaw);
      play(0.5, (u) => {
        for (const side of [-1, 1])
          S.put(cells.crest, lights.gold, x + sx * side * 1.5 * ease(u), y + 0.35 + 0.7 * u - 1.3 * u * u, z + sz * side * 1.5 * ease(u),
            1.5 * k, 1 - u ** 3, side * 1.5 * u, 0.55, 1.3);
        shine(lights.brass, x, y, z, 2.6 * k, 1.3 * (1 - u));
      });
      scatter(styles.spark, lights.honey, 22, x, y, z, 8, 2.4, 1.1 * k);
      stain('cracks', lights.spark, x, z, 1.7 * k, 1.6);
      rubble(x, z, 10, 3.2);
    },
    // Lightning runs down the thrown iron and into the ground.
    skysteel(x, y, z, k) {
      for (let i = 0; i < 3; i++) bolt(lights.bolt, x + any(2.4), y + 9, z + any(2.4), x, y - 0.6, z, 0.3 + i * 0.07, 0.34, 0.6);
      ring(x, z, 2.6, 5, any(3), (px, pz) => bolt(lights.deep, x, y - 0.5, z, px, height(px, pz) + 0.15, pz, 0.34, 0.16, 0.36));
      stain('cracks', lights.thunder, x, z, 2.3 * k, 1.9, { gain: 1.3 });
      shock(lights.gale, x, z, 3 * k, 0.4);
      scatter(styles.spark, lights.flash, 26, x, y, z, 9, 2.2, 1.2 * k);
      play(0.36, (u) => shine(lights.thunder, x, y, z, 4 * k, 2 * (1 - u)));
    },
    flight(x, y, z, k) {
      for (let i = 0; i < 3; i++) flare('ring', i ? lights.leaf : lights.dawn, x, y, z, (1.2 + i) * k, 0.26 + i * 0.09, 1.5);
      scatter(styles.feather, lights.cream, 9, x, y, z, 3.6, 1.8, 1.1 * k);
      scatter(styles.spark, lights.straw, 18, x, y, z, 9, 1.2, k);
    },
    quarry(x, y, z, k) {
      flare('claw', lights.ember, x, y + 0.3, z, 3.4 * k, 0.6, 1.4, 0.2);
      play(0.9, (u) => H.put('pillar', lights.ember, x, y - 0.8, z, 0.9 * k, 5 * (1 - u), 0.9 * (1 - u)));
      shock(lights.ember, x, z, 2.6 * k, 0.5);
      stain('seal', lights.ember, x, z, 1.9 * k, 1.6, { add: 0.6 });
    },
    thunderstring(x, y, z, k) {
      bolt(lights.gale, x + any(), y + 12, z + any(), x, y, z, 0.42, 0.5, 0.7);
      bolt(lights.deep, x + any(3), y + 9, z + any(3), x, y, z, 0.32, 0.3, 0.7);
      stain('cracks', lights.thunder, x, z, 2 * k, 1.9, { gain: 1.3 });
      shock(lights.flash, x, z, 3.2 * k, 0.42);
      scatter(styles.feather, lights.white, 8, x, y, z, 4.4, 2, k);
      scatter(styles.spark, lights.flash, 26, x, y, z, 10, 2.4, 1.2 * k);
      play(0.4, (u) => shine(lights.thunder, x, y, z, 4.4 * k, 2.2 * (1 - u)));
      jolt(0.08);
    },
    // Splinters stay in the ground around whoever was run through.
    lance(x, y, z, k, yaw) {
      play(0.9, (u) => {
        const out = ease(u * 6) * (1 - Math.max(0, u - 0.7) / 0.3);
        for (let i = -2; i < 3; i++) {
          const a = yaw + i * 0.34,
            r = 0.7 + 0.24 * Math.abs(i);
          K.put('crystal', lights.ice, x + Math.sin(a) * r * k, y - 1.25, z + Math.cos(a) * r * k, 0.5 * k * out, (2 - 0.36 * Math.abs(i)) * k * out, a, 0.62);
        }
      });
      flare('star', lights.frost, x, y, z, 2 * k, 0.26, 1.7, 0.4);
      scatter(styles.shard, lights.splinter, 20, x, y, z, 6.5, 2.4, 1.2 * k);
      stain('rime', lights.ice, x, z, 2 * k, 2.6, { add: 0.45, cool: 0.15 });
    },
    answer(x, y, z, k) {
      const floor = height(x, z);
      play(0.8, (u) => {
        const glow = Math.min(1, u * 12) * (1 - u) ** 0.8;
        H.put('pillar', lights.dawn, x, floor - 0.1, z, 0.5 * k, 13, 1.3 * glow);
        H.put('pillar', lights.amber, x, floor - 0.1, z, 1.25 * k * (1 - 0.3 * u), 11, glow);
        G.lay('dawn', lights.gold, x, z, 2.2 * k, glow, { turn: u, gain: 1.2 });
        shine(lights.gold, x, y, z, 3.6 * k, 1.8 * glow);
      });
      scatter(styles.mote, lights.halo, 22, x, y, z, 2.8, 2.6, 1.5 * k, 0.4);
    },
  };
  const burst = {
    // One full turn: three blades one after the other, each wider, and the grass they cut.
    round(x, z, radius) {
      const y = height(x, z) + 1;
      for (let i = 0; i < 3; i++)
        blade([lights.ember, lights.brass, lights.crimson][i], x, y - 0.25 + i * 0.25, z, i * 2.1, {
          from: -2.9, to: 3.1, tilt: 0.12, reach: radius * (0.5 + 0.16 * i), width: 1.5, seconds: 0.5, delay: i * 0.07,
        });
      shock(lights.flame, x, z, radius * 1.05, 0.45);
      sweep(styles.leaf, lights.hay, 20, x, z, 1, radius * 1.7, 2.4, 1.1);
      sweep(styles.dust, lights.dust, 24, x, z, 1, radius * 1.8, 0.8, 1.5);
      jolt(0.08);
    },
    // Arrows come down steeply all over the circle, and some of them stay for a moment.
    rain(x, z, radius) {
      for (let i = 0; i < 15; i++) {
        const a = Math.random() * TAU,
          r = radius * Math.sqrt(Math.random()) * 0.95,
          px = x + Math.sin(a) * r,
          pz = z + Math.cos(a) * r,
          y = height(px, pz),
          wait = Math.random() * 0.4;
        play(0.24, (u) => K.aim('arrow', lights.white, px + 2.6 * (1 - u), y + 0.5 + 12 * (1 - u), pz, -2.6, -12, 0, 1.3), wait);
        play(0.9, (u) => K.aim('arrow', lights.white, px, y + 0.42 - 0.5 * Math.max(0, u - 0.7), pz, -2.6, -12, 0, 1.3), wait + 0.24);
        if (i % 3 === 0) play(0.01, () => {
          scatter(styles.spark, lights.halo, 4, px, y + 0.2, pz, 4, 2, 0.9);
          shock(lights.gale, px, pz, 1.1, 0.3);
        }, wait + 0.24);
      }
      stain('scorch', lights.storm, x, z, radius, 1.1, { cool: 0.3, alpha: 0.4 });
    },
    // Tongues of fire run out from the middle along the ground.
    creep(x, z, radius) {
      stain('scorch', lights.fire, x, z, radius, 4.4, { cool: 0.75 });
      shock(lights.flame, x, z, radius, 0.6);
      ring(x, z, 1, 9, any(3), (_, __, a) => {
        const bend = any(0.9);
        play(0.9, (u) => {
          const r = 0.5 + (radius - 0.5) * ease(u),
            b = a + bend * u,
            px = x + Math.sin(b) * r,
            pz = z + Math.cos(b) * r,
            y = height(px, pz);
          S.put(cells.flame, lights.fire, px, y + 0.55, pz, 1.5 * (1 - 0.4 * u), 1 - u ** 3, any(0.2), 0.65, 1.3);
          if (often(34)) S.spawn(styles.flame, lights.fire, px, y + 0.4, pz, any(0.5), 1.6, any(0.5), 1.1);
          if (often(16)) S.spawn(styles.ember, lights.brass, px, y + 0.4, pz, any(), 3.4, any(), 1.2);
        });
      });
      play(0.8, (u) => shine(lights.fire, x, height(x, z) + 1, z, radius * 0.9, 1.6 * (1 - u)));
    },
    comet(x, z, radius) {
      plunge(x, z, 0.34, [9, 17, -6], (px, py, pz, u) => {
        S.beam(cells.streak, lights.fire, px + 2.2, py + 4.2, pz - 1.5, -9, -17, 6, 9, 2.4, 1, 1.3);
        for (let i = 0; i < 3; i++)
          S.put(i ? cells.flame : cells.glow, [lights.honey, lights.fire, lights.amber][i], px, py, pz, (3.4 - 0.7 * i) * (0.8 + 0.4 * u), 1, clock() * (i * 9 - 9), 0.7, 1.35);
        K.put('rubble', lights.honey, px, py, pz, 1.7, 1.7, clock() * 9, clock() * 7);
        shine(lights.flame, px, py, pz, 5, 1.8);
      }, () => {
        inferno(x, z, radius);
        stain('cracks', lights.flame, x, z, radius * 0.9, 3, { gain: 1.4 });
        flare('star', lights.halo, x, height(x, z) + 1.2, z, 5, 0.3, 1.8);
        rubble(x, z, 26, radius);
        jolt(0.15);
      });
    },
    // High noon: a sun over the circle, and its light standing in columns that let nobody go.
    noon(x, z, radius) {
      const y = height(x, z);
      play(1.5, (u) => {
        const glow = swell(u);
        G.lay('dawn', lights.amber, x, z, radius, 0.9 * glow, { turn: clock() * 0.25, gain: 1.1 });
        S.put(cells.glint, lights.halo, x, y + 6.2, z, 5.4 * glow, glow, clock() * 0.6);
        S.put(cells.glow, lights.amber, x, y + 6.2, z, 6.4 * glow, 0.7 * glow);
        ring(x, z, radius * 0.62, 7, 0.4, (px, pz) => H.put('pillar', lights.gold, px, height(px, pz) - 0.2, pz, 0.34, 6.2, 0.9 * glow));
        shine(lights.amber, x, y + 1.6, z, radius, 1.3 * glow);
      });
      shock(lights.honey, x, z, radius * 1.05, 0.55);
      sweep(styles.mote, lights.honey, 40, x, z, radius * 0.7, -radius * 0.5, 2.6, 1.7);
    },
  };
  const favour = {
    // The colours stand where they were planted, and everybody can see for how long the first call rings.
    colours(x, y, z) {
      play(3.2, (u) => {
        const rise = ease(u * 5),
          show = Math.min(1, (1 - u) * 4),
          sway = 0.08 * Math.sin(clock() * 5);
        S.put(cells.crest, lights.gold, x + 0.9, y + 2.5 * rise, z, 2.1 * rise, show, sway, 0.35, 1.25);
        H.put('pillar', lights.banner, x + 0.9, y - 0.1, z, 0.12, 3.6 * rise, 0.9 * show);
        G.lay('seal', lights.flame, x, z, 3.6, 0.7 * show, { turn: clock() * 0.4, gain: 1.15 });
      });
      for (let i = 0; i < 3; i++) shock(lights.brass, x, z, 9, 0.7, i * 0.16);
      sweep(styles.ember, lights.spark, 26, x, z, 0.9, 4, 4, 1.3);
      jolt(0.06);
    },
    oath(x, y, z) {
      play(1.1, (u) => {
        const glow = swell(u);
        H.put('pillar', lights.brass, x, y - 0.1, z, 0.9, 7, glow);
        ring(x, z, 1.25, 4, clock() * 2.4, (px, pz) => S.put(cells.crest, lights.gold, px, y + 1.2, pz, 1.1, glow, 0, 0.4, 1.2));
        shine(lights.brass, x, y + 1.2, z, 3, 1.3 * glow);
      });
      sweep(styles.lick, lights.spark, 18, x, z, 0.8, 0.4, 2.6, 1.3);
      shock(lights.honey, x, z, 3, 0.55);
    },
    whistle(x, y, z) {
      for (let i = 0; i < 4; i++) shock(lights.leaf, x, z, 5 + i, 0.55, i * 0.1, 0.8);
      sweep(styles.leaf, lights.grass, 22, x, z, 0.7, 3.4, 2.6, 1.3);
      flare('claw', lights.honey, x, y + 2.3, z, 1.7, 0.6, 1.2, 0.2);
    },
    surge(x, y, z) {
      ring(x, z, 1, 3, 0, (_, __, a, i) => helix([lights.violet, lights.dusk, lights.rose][i], x, y, z, 1.3 - 0.25 * i, 3.4, 0.9, 2, 0.17));
      flare('glint', lights.veil, x, y + 1.3, z, 4.2, 0.4, 1.3, 0.3);
      sweep(styles.glint, lights.violet, 24, x, z, 0.8, 1.2, 4, 1.4);
      play(0.6, (u) => shine(lights.star, x, y + 1.2, z, 3.4, 1.6 * (1 - u)));
    },
    moonlight(x, y, z) {
      play(1.3, (u) => {
        const glow = swell(u);
        H.put('pillar', lights.gale, x, y - 0.1, z, 0.85, 9, 0.9 * glow);
        G.lay('rune', lights.silver, x, z, 2, 0.8 * glow, { turn: -clock() * 0.4 });
        S.put(cells.ring, lights.moon, x, y + 3.1, z, 1.5, glow, 0.6, 0.8, 1.2, 0.8);
        shine(lights.silver, x, y + 1.6, z, 3, 1.1 * glow);
      });
      sweep(styles.flake, lights.moon, 24, x, z, 0.9, 0.2, 2.4, 1.3);
    },
    choir(x, y, z) {
      play(1.2, (u) => {
        const glow = swell(u);
        G.lay('dawn', lights.gold, x, z, 1.6 + 2.6 * ease(u), glow, { turn: clock() * 0.5, gain: 1.1 });
        H.put('pillar', lights.honey, x, y - 0.1, z, 0.7, 7, 0.9 * glow);
        shine(lights.gold, x, y + 1.2, z, 3, glow);
      });
      for (let i = 0; i < 3; i++) flare('ring', lights.halo, x, y + 1.6 + i * 0.5, z, 2 + i * 0.7, 0.6 + i * 0.12, 1.4);
      sweep(styles.mote, lights.honey, 26, x, z, 0.7, 0.9, 3, 1.5);
    },
    wings(x, y, z) {
      sweep(styles.feather, lights.white, 22, x, z, 0.6, 3, 3, 1.3);
      shock(lights.honey, x, z, 3.6, 0.55);
      play(0.7, (u) => shine(lights.honey, x, y + 1.4, z, 3.4, 1.5 * (1 - u)));
    },
    seconddawn(x, y, z) {
      play(1.8, (u) => {
        const glow = Math.min(1, u * 7) * (1 - u) ** 0.6;
        H.put('pillar', lights.brass, x, y - 0.2, z, 1.7, 14, 1.1 * glow);
        H.put('pillar', lights.cream, x, y - 0.2, z, 0.6, 14, 1.1 * glow);
        G.lay('dawn', lights.gold, x, z, 4.2, glow, { turn: clock() * 0.5, gain: 1.25, reveal: 0.1 + 3 * u });
        S.put(cells.glint, lights.dawn, x, y + 3.4 * ease(u * 2), z, 3.4, glow, clock());
        shine(lights.gold, x, y + 1.4, z, 4.6, 1.9 * glow);
      });
      for (let i = 0; i < 3; i++) shock(lights.honey, x, z, 5, 0.8, i * 0.18);
      sweep(styles.petal, lights.halo, 22, x, z, 0.8, 1.6, 3, 1.4);
    },
  };
  // ——— For as long as it lasts ———
  const mark = (hex, cell) => (x, y, z, k, show) => {
    const beat = 1 + 0.06 * Math.sin(clock() * 5);
    S.put(cells[cell], hex, x, y + 2.45 * k + 0.35, z, 0.75 * beat, show, 0, 0.5, 1.25);
    G.lay('seal', hex, x, z, 1.25 * k, 0.6 * show, { turn: -clock() * 0.6, add: 0.5 });
  };
  const wear = {
    sunder: mark(lights.brass, 'crest'),
    quarry: mark(lights.ember, 'claw'),
    wings(x, y, z, k, show) {
      pinions(x, y + 1.45 * k, z, k, show);
      if (often(8)) S.spawn(styles.feather, lights.white, x + any(1.1), y + 1.9, z + any(1.1), any(0.5), 0.2, any(0.5), 0.9);
      G.lay('dawn', lights.gold, x, z, 1.15, 0.6 * show, { turn: clock() * 0.8 });
    },
    surge(x, y, z, k, show) {
      ring(x, z, 0.95, 3, clock() * 3, (px, pz, a, i) =>
        S.put(i % 2 ? cells.glyphA : cells.glyphB, lights.violet, px, y + 1.1 + 0.35 * Math.sin(a), pz, 0.5, 0.95 * show, 0, 0.8, 1.2));
      if (often(12)) S.spawn(styles.glint, lights.veil, x + any(0.7), y + 0.2, z + any(0.7), 0, 2, 0, 0.9);
      G.lay('rune', lights.star, x, z, 1.1, 0.6 * show, { turn: clock() });
    },
    colours(x, y, z, k, show) {
      if (often(10)) S.spawn(styles.lick, lights.spark, x + any(0.5), y + 0.3 + Math.random(), z + any(0.5), 0, 1.4, 0, 0.8);
      G.lay('seal', lights.spark, x, z, 1.1, 0.55 * show, { turn: clock() * 0.8 });
    },
  };
  const ids = Object.fromEntries(Object.values(abilities).map((a) => [a.name, a.id])),
    under = (table) => (name) => table[ids[name]];
  return { hit: under(hit), burst: under(burst), favour: under(favour), wear };
}
