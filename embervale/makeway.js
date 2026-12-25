// Who has to make way for the lens. Nothing here moves the lens (lens.js) or paints (aside.js): it knows what
// stands around the hero, things and plants alike, tells how much of that lies between two places, and lets go
// of whatever still hides him, each thing as a whole.
import { Vector3 } from './lib/three.module.min.js';
import { CELL, PLACES, fills, gone, nearness, outlineOf, pulse } from './aside.js';
import { PLANT, TRUNK } from './tables/plants.js';

const AROUND = 24, // metres round the hero in which anything may come before the lens
  CLOSE = 2.5, // what is nearer to the lens than this fills the picture and goes
  BACK = 3.3, // and comes back from here on
  HEAP = 0.9, // the same for the beams and lanterns of a house, which the lens never leaves behind
  LEAVE = 0.2, // seconds until a thing is gone,
  RETURN = 0.3, // until it is back,
  WAIT = 0.35, // and for so long nothing may be in the way before it comes back
  AGAIN = 0.3; // seconds between two looks round
// The rock that a plant of the land may be: too great to fade, so the lens stays before it.
const ROCK = new Set([PLANT.tor, PLANT.fin, PLANT.ledge, PLANT.crystal]);
const PEOPLE = new Set(['npc', 'player', 'enemy']);
const keyOf = (x, z) => Math.round(x * 5) * 1e6 + Math.round(z * 5);

export function makeway(game, scene, country) {
  let things = [],
    plants = [],
    looked = -9,
    from = { x: 1e9, z: 0 };
  const yields = new WeakSet(), // circles of the rules whose things can go
    slots = new Map(), // thing or foot of a plant -> how far it is gone
    a = new Vector3(),
    b = new Vector3(),
    way = new Vector3();

  // ——— What stands around ———
  function gather(at) {
    const now = performance.now() / 1000;
    if (now - looked < AGAIN && Math.hypot(at.x - from.x, at.z - from.z) < 5) return;
    looked = now;
    from = { x: at.x, z: at.z };
    things = [];
    plants = [];
    if (game.dungeon) return;
    for (const child of scene.children) if (child.visible)
      for (const mesh of child.userData.walls ?? [child]) visit(mesh, at, 0);
    wild(at);
    heart(at);
    for (const p of plants) for (const s of game.solids.near(p.x, p.z))
      if (!p.rock && Math.hypot(s.x - p.x, s.z - p.z) < 0.4) yields.add(s);
  }
  function visit(mesh, at, deep) {
    if (mesh.isInstancedMesh || mesh.isLight) return;
    const { things: own } = mesh.userData;
    if (own?.length) {
      const e = mesh.matrixWorld.elements,
        size = Math.hypot(e[0], e[2]) || 1,
        [c, s] = [e[0] / size, -e[2] / size];
      for (const t of own) {
        const mx = t.at[0] + (t.size[0] * CELL) / 2,
          mz = t.at[2] + (t.size[2] * CELL) / 2,
          x = e[12] + (mx * c + mz * s) * size,
          z = e[14] + (mz * c - mx * s) * size,
          r = (Math.hypot(t.size[0], t.size[2]) * CELL * size) / 2;
        if (Math.hypot(x - at.x, z - at.z) - r > AROUND) continue;
        things.push({ t, x, z, r: r + 0.35, c, s, size, ox: e[12], oy: e[13], oz: e[14] });
        if (!t.trim) stands(things.at(-1));
      }
    }
    if (deep < 3) for (const child of mesh.children) visit(child, at, deep + 1);
  }
  // A tower or a stall is a thing, and its circle need not hold the lens back.
  function stands(one) {
    const { t } = one,
      top = one.oy + (t.at[1] + t.size[1] * CELL) * one.size;
    for (const s of game.solids.near(one.x, one.z)) {
      if (s.roof || s.y === undefined || s.y + s.h > top + 1.5) continue;
      const [x, , z] = inside(one, s.x, 0, s.z);
      if (x > t.at[0] && z > t.at[2] && x < t.at[0] + t.size[0] * CELL && z < t.at[2] + t.size[2] * CELL)
        yields.add(s);
    }
  }
  // A place of the world in the metres of the yard that a thing was built in.
  function inside({ c, s, size, ox, oy, oz }, x, y, z) {
    const dx = (x - ox) / size,
      dz = (z - oz) / size;
    return [dx * c - dz * s, (y - oy) / size, dz * c + dx * s];
  }
  function wild({ x, z }) {
    const pool = country?.flora?.parts.pool;
    if (!pool || !game.afield) return;
    for (const cell of pool.cells.values()) {
      if (Math.hypot(cell.x - x, cell.z - z) - cell.r > AROUND) continue;
      for (const { kind, n, matrix: m } of cell.groups) {
        const parts = pool.shapes.get(kind)?.filter((p) => p.outline);
        if (!parts?.length || kind % 1) continue;
        for (let i = 0; i < n * 16; i += 16) {
          const [px, pz] = [m[i + 12], m[i + 14]];
          if (Math.hypot(px - x, pz - z) > AROUND) continue;
          for (const { outline } of parts)
            plants.push({ key: keyOf(px, pz), x: px, y: m[i + 13], z: pz, scale: m[i + 5], outline,
              rock: ROCK.has(kind) });
        }
      }
    }
  }
  function heart({ x, z }) {
    if (game.afield) return;
    for (const [geometry, { cells, shadow }] of scene.userData.terrain.copies ?? []) {
      if (!shadow) continue;
      const outline = outlineOf(geometry);
      if (!outline) continue;
      for (const { bound, sites } of cells.values()) {
        if (Math.hypot(bound.center.x - x, bound.center.z - z) - bound.radius > AROUND) continue;
        for (const site of sites) {
          if (Math.hypot(site.x - x, site.z - z) > AROUND) continue;
          const scale = site.transform.elements[5],
            broad = Math.max(...outline.wide) * scale,
            tall = outline.step * outline.wide.length * scale;
          plants.push({ key: keyOf(site.x, site.z), x: site.x, y: site.y, z: site.z, scale, outline,
            rock: broad > 1.4 && tall > 1.8 && tall < broad * 1.7 && !site.tint });
        }
      }
    }
  }

  // ——— What lies between two places ———
  // Along a line from the lens to the hero, but for the last step before him.
  function crosses(one, p, q) {
    const { t } = one,
      A = inside(one, p.x, p.y, p.z),
      B = inside(one, q.x, q.y, q.z);
    for (let k = 0; k < 3; k++) {
      const low = t.at[k],
        high = low + t.size[k] * CELL;
      if ((A[k] < low && B[k] < low) || (A[k] > high && B[k] > high)) return false;
    }
    const n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / (CELL * 0.6));
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 0.93;
      if (fills(t, A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u)) return true;
    }
    return false;
  }
  function shades({ x, y, z, scale, outline: { low, step, wide } }, p, q) {
    const dx = q.x - p.x,
      dz = q.z - p.z,
      flat = dx * dx + dz * dz || 1e-6,
      within = (u) => {
        const wood = wide[Math.floor(((p.y + (q.y - p.y) * u - y) / scale - low) / step)];
        return wood > 0 && Math.hypot(p.x + dx * u - x, p.z + dz * u - z) < wood * scale * 0.95;
      };
    // Where the line passes the stem, which may be thin, and then all along it.
    if (within(Math.max(0, Math.min(0.93, ((x - p.x) * dx + (z - p.z) * dz) / flat)))) return true;
    for (let i = 0; i < 14; i++) if (within((i / 14) * 0.93)) return true;
    return false;
  }
  // Metres from the lens to the nearest leaf, at most `most`.
  function gapOf({ x, y, z, scale, outline: { low, step, wide } }, p, most) {
    const away = Math.hypot(p.x - x, p.z - z);
    let best = most;
    for (let i = 0; i < wide.length; i++) {
      if (!wide[i]) continue;
      const over = Math.max(0, Math.abs(y + (low + (i + 0.5) * step) * scale - p.y) - (step * scale) / 2);
      if (over < best) best = Math.min(best, Math.hypot(over, Math.max(0, away - wide[i] * scale)));
    }
    return best;
  }
  // `look` is the way the lens looks. What stands beside or behind it is not in the picture.
  function ahead(p, look, x, z, r) {
    const dx = x - p.x,
      dz = z - p.z,
      flat = Math.hypot(look.x, look.z) || 1,
      deep = (dx * look.x + dz * look.z) / flat;
    return deep > -r * 0.6 && Math.abs(dx * look.z - dz * look.x) / flat < Math.max(0, deep) * 1.1 + r + 0.4;
  }
  // The lines that count: from the lens to his head, his chest and his belt.
  const heights = [0, -0.45, -0.95];
  function between(test, one, p, head) {
    for (const h of heights) if (test(one, p, b.set(head.x, head.y + h, head.z))) return true;
    return false;
  }
  // Whether a thing stands within `most` metres of the lens and in its picture.
  const pressing = (one, p, look, most) =>
    Math.hypot(one.x - p.x, one.z - p.z) < one.r + most && ahead(p, look, one.x, one.z, one.r) &&
    nearness(one.t, ...inside(one, p.x, p.y, p.z), most / one.size) * one.size < most;
  const crowding = (one, p, look, most) =>
    gapOf(one, p, most) < most && ahead(p, look, one.x, one.z, one.outline.wide[2] * one.scale);
  // How much would be in the way if the lens stood at `p`: one for each thing, less for a small one. `people` adds
  // whoever stands there save `but`, for people do not make way.
  function weigh(p, head, people, but) {
    let sum = 0;
    way.subVectors(head, p).normalize();
    for (const one of things) {
      if (Math.hypot(one.x - p.x, one.z - p.z) > one.r + 20) continue;
      if (between(crosses, one, p, head)) sum += one.t.trim ? 0.7 : 1;
      else if (!one.t.trim && pressing(one, p, way, 1.8)) sum += 0.6;
    }
    const seen = new Set();
    for (const one of plants) {
      if (seen.has(one.key)) continue;
      const covers = between(shades, one, p, head);
      if (!covers && !crowding(one, p, way, 1.6)) continue;
      sum += covers ? 1 : 0.5;
      seen.add(one.key);
    }
    if (people) for (const e of game.around) if (e !== but && PEOPLE.has(e.kind)) sum += body(e, p, head);
    return sum;
  }
  function body(e, p, head) {
    const off = Math.hypot(e.x - p.x, e.z - p.z);
    if (off > 12) return 0;
    const y = game.height(e.x, e.z) + 1,
      dx = head.x - p.x,
      dz = head.z - p.z,
      u = ((e.x - p.x) * dx + (e.z - p.z) * dz) / (dx * dx + dz * dz || 1),
      hides = u > 0.05 && u < 0.88 && Math.hypot(p.x + dx * u - e.x, p.z + dz * u - e.z) < 0.5 &&
        Math.abs(p.y + (head.y - p.y) * u - y) < 1.1;
    return (off < 1.5 && Math.abs(y - p.y) < 1.8 ? 2 : 0) + (hides ? 1 : 0);
  }

  // ——— Letting go ———
  // Once a picture, after the lens has found its stand. `heads` are his, and that of whom he talks to. With `now`
  // whatever hides him is gone at once.
  let turn = 0;
  function clear(camera, heads, dt, now = false) {
    pulse.value = (pulse.value + 1) % 64;
    const p = camera.position;
    // Every second picture is often enough to see what comes, and leaves the others free.
    if (now || turn++ % 2 === 0) {
      camera.getWorldDirection(way);
      const step = now ? 0 : dt * 2;
      for (const s of slots.values()) s.free += step;
      for (const one of things) {
        if (Math.hypot(one.x - p.x, one.z - p.z) > one.r + 20) continue;
        const near = one.t.trim ? HEAP : slots.has(one.t) ? BACK : CLOSE;
        if (heads.some((head) => between(crosses, one, p, head)) || pressing(one, p, way, near)) ask(one.t, one, now);
      }
      for (const one of plants) {
        if (one.rock) continue;
        const near = slots.has(one.key) ? BACK : CLOSE;
        if (heads.some((head) => between(shades, one, p, head)) || crowding(one, p, way, near)) ask(one.key, one, now);
      }
    }
    let n = 0;
    for (const [key, s] of slots) {
      s.gone = s.free < WAIT ? Math.min(1, s.gone + dt / LEAVE) : s.gone - dt / RETURN;
      if (s.gone <= 0) {
        slots.delete(key);
        continue;
      }
      const { one } = s;
      if (one.t) gone.value[n++].set(one.x, one.z, one.r, one.t.number + Math.min(0.999, s.gone));
      else gone.value[n++].set(one.x, one.z, -1, s.gone);
    }
    for (; n < PLACES; n++) gone.value[n].set(0, 0, 0, 0);
  }
  function ask(key, one, now) {
    const slot = slots.get(key);
    if (slot) Object.assign(slot, { one, free: 0, gone: now ? 1 : slot.gone });
    else if (slots.size < PLACES) slots.set(key, { one, free: 0, gone: now ? 1 : 0 });
  }
  return { gather, weigh, clear, yields: (s) => yields.has(s) };
}
