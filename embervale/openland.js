// The world beyond the arm of the hero: which spaces there are, whose land he is in, who is awake around him,
// and what stands in the way out there. world.js knows the land, life/cells.js who lives in it,
// land/settlement.js where people live. Here all of it comes and goes with the hero, square by square.
import { zones, zoneAt, solids, dist } from './realm.js';
import { arrivals, surround } from './layout.js';
import { doorway, dungeonAt, enterHall, hallOf } from './dungeons.js';
import { Grid } from './grid.js';
import { cellCorner, cellKey, cellOf, inHeart, outside, SQUARE, GATES } from './world.js';
import { makeAwake, makeBook } from './life/awake.js';
import { beingsOf } from './life/cells.js';
import { footholds, trunks } from './footholds.js';
import { detour, through } from './footpaths.js';
import { wallsOf } from './life/camps.js';
import { health, species } from './bestiary.js';

const { hypot, max, PI } = Math;
// Metres from the hero: within the first everybody lives every moment, up to the second one moment in four.
// Squares are woken up to the second and fall asleep at the third.
export const LIVELY = 70,
  DOZING = 130;
const ASLEEP = 165,
  helpers = 100000; // the first number of those who are called into a fight

// Metres from a place to the nearest corner or side of a square.
const away = (x, z, cx, cz) => {
  const [a, b] = cellCorner(cx, cz);
  return hypot(max(0, a - x, x - a - SQUARE), max(0, b - z, z - b - SQUARE));
};
// A number for whoever has a word for an id: for whatever must differ from one being to the next.
const numberOf = (id) => {
  let n = 7;
  for (let i = 0; i < id.length; i++) n = (Math.imul(n, 31) + id.charCodeAt(i)) | 0;
  return 1000 + (n >>> 0) % 90000;
};

export const openland = {
  // Everything that Realm knows of the world. `made` comes from createWorld() in realm.js.
  settleIn({ entities, jobs, height, world }) {
    const { p } = this;
    this.world = world;
    this.jobs = jobs;
    p.world ??= { pins: {}, cells: {} };
    this.book = makeBook(p.world.cells);
    this.past = p.played || 0;
    this.solids = new Grid(solids);
    // Whoever leaves the list and has a word for an id belonged to the open land, and is made anew when it is
    // his turn.
    const left = (e) => typeof e.id === 'string' && this.unlist(e);
    this.awake = makeAwake((e) => this.needed(e), left);
    this.waiting = []; // squares of the open land that are still asleep
    this.helpers = []; // those who were called into a fight, for the next one
    this.beat = 0;
    this.stirred = { x: 1e9, z: 1e9, hall: undefined, wasX: p.x, wasZ: p.z };
    this.landedAt = 0;
    // Where the hero's feet are. Whoever climbs the stairs of a giant or swims below a bridge is asked for
    // the height at a place that has more than one.
    this.foot = { x: p.x, z: p.z, y: 0, under: null };
    world.foot = this.foot;
    enterHall(undefined);
    surround(world);
    this.height = Object.assign((x, z) => (this.dungeon ? 0 : world.height(x, z)), {
      land: (x, z) => (this.dungeon ? 0 : world.land(x, z)),
      decks: height.decks,
    });
    this.entities = entities;
    for (const [key, cell] of Object.entries(p.world.cells))
      for (const n of Object.keys(cell.g ?? {})) {
        const e = entities[n];
        if (e && this.squareOf(e) === Number(key)) this.missing(e, Number(key), n);
      }
    world.whenOpen(() => this.unfold());
  },
  // The land around the six regions is there: the card of every land, what is built in it, and the hero in a
  // place where one can stand.
  unfold() {
    const { p, world } = this;
    for (const key of Object.keys(zones)) if (key.startsWith('g:')) delete zones[key];
    for (const id of world.lands) zones[id] = world.card(id);
    footholds(world);
    p.space ??= dungeonAt(p.x)?.space ?? 'world';
    this.tread();
    // Where he was, he can be again, and be it swimming. Only a land that was made anew may have a hill there
    // now.
    const anew = (p.gen ?? 0) !== world.gen;
    for (const at of [p.space === 'world' && p, p.space === 'world' && p.corpse]) {
      const spot = at && (anew || !world.inside(at.x, at.z)) && world.stand(at.x, at.z);
      if (spot) [at.x, at.z] = spot;
    }
    p.gen = world.gen;
    Object.assign(this.foot, { x: p.x, z: p.z, y: this.height(p.x, p.z) });
    Object.assign(this.pet, this.besides ?? {});
    // Squares beyond the six regions that woke while there was nothing in them.
    for (const key of [...this.awake.groups.keys()])
      if (typeof key === 'number' && !inHeart(...this.cornerOf(key))) this.lull(key);
    this.stir(true);
  },

  // Nobody has brought the land he was saved in: he begins at the fire of his lantern.
  strand() {
    const { x, z } = zones[this.p.hearth],
      [dx, dz] = arrivals[this.p.hearth].start;
    this.p.corpse = null;
    this.arriveAt(x + dx, z + dz);
    this.gather();
  },

  // ——— Where the hero is ———
  // 'world', or the hall he is in. Without the land around it, everything far in the east is a hall.
  get dungeon() {
    return this.world.open ? hallOf(this.p.space) : dungeonAt(this.p.x);
  },
  // Every question about a place that does not say which space it means, means that of the hero.
  tread() {
    enterHall(this.world.open ? this.dungeon : undefined);
  },
  // The record of the dungeon, the region or the land: name, town, x, z, level, high, id and like.
  get zone() {
    const { x, z } = this.p,
      hall = this.dungeon;
    if (hall) return hall;
    if (!this.world.open || outside(x, z) <= 0) return zoneAt(x, z);
    const was = this.whose;
    if (!was || hypot(was.x - x, was.z - z) > 1)
      this.whose = { x, z, card: this.world.card(this.world.landAt(x, z)) };
    return this.whose.card;
  },
  // Metres from the middle of the six regions do not count any more: is he out in the open land?
  get afield() {
    return !this.dungeon && outside(this.p.x, this.p.z) > 0;
  },

  // ——— Who is there ———
  // Those the rules go through: everybody within reach of the hero and nobody else.
  get around() {
    this.stir();
    return this.awake.list;
  },
  byId(id) {
    return this.awake.byId(id) ?? (typeof id === 'number' ? this.everybody[id] : undefined);
  },
  // Everybody there is just now: the people and creatures of the six regions, whether awake or not, and those
  // of the open land who are. For looking somebody up; whoever goes through a list in every frame takes
  // `around`.
  get entities() {
    return this.world.open && !this.dungeon ? this.abroad : this.everybody;
  },
  set entities(list) {
    this.everybody = list;
    this.homes = new Map();
    this.index = new Map();
    for (const e of list) {
      const key = this.squareOf(e);
      if (!this.homes.has(key)) this.homes.set(key, []);
      this.homes.get(key).push(e);
      e.nr ??= typeof e.id === 'number' ? e.id : numberOf(String(e.id));
      for (const word of [e.kind, e.kind + e.zone, e.species]) {
        if (!word) continue;
        if (!this.index.has(word)) this.index.set(word, []);
        this.index.get(word).push(e);
      }
    }
    this.abroad = list.filter((e) => typeof this.squareOf(e) === 'number');
    this.awake.clear();
    this.stir(true);
  },
  // All of one kind in the six regions, awake or not: `kind`, a species, or both a kind and a region.
  residents(kind, zone = '') {
    return this.index.get(kind + zone) ?? [];
  },
  // The square somebody belongs to, or the hall.
  squareOf(e) {
    const hall = typeof e.zone === 'number' && e.zone > 5 ? this.hallNumber(e.zone) : null,
      at = e.home ?? e;
    return hall ?? cellKey(...cellOf(at.x, at.z));
  },
  hallNumber: (zone) => ['h:barrow', 'h:forge', 'h:throne'][zone - 6],
  // Whoever is needed stays, even when his square has fallen asleep.
  needed(e) {
    return (
      e === this.focus || e === this.hand || e.companion || e.held || !!e.engaged || !!e.evading ||
      (!!e.drops && e.until > this.time) ||
      this.destination?.entity === e || this.casting?.gather === e
    );
  },
  // Squares wake and fall asleep as the hero moves. The six regions have everybody ready; the open land is
  // asked for one square after another, the nearest first (see rouse).
  stir(anew = false) {
    const { p, stirred: s, awake } = this,
      hall = this.dungeon?.space ?? '';
    // Nobody makes six metres in one step: he has been set down here.
    if (hypot(p.x - s.wasX, p.z - s.wasZ) > 6) this.landedAt = this.time;
    s.wasX = p.x;
    s.wasZ = p.z;
    if (!anew && s.hall === hall && hypot(p.x - s.x, p.z - s.z) < 8) return;
    if (s.hall !== hall) this.tread();
    Object.assign(s, { x: p.x, z: p.z, hall });
    for (const key of [...awake.groups.keys()])
      if (hall ? key !== hall : typeof key === 'string' || away(p.x, p.z, ...this.cornerOf(key)) > ASLEEP)
        this.lull(key);
    this.waiting.length = 0;
    if (hall) {
      if (!awake.groups.has(hall)) awake.wake(hall, this.homes.get(hall) ?? []);
      return awake.tidy();
    }
    const [i0, j0] = cellOf(p.x - DOZING, p.z - DOZING),
      [i1, j1] = cellOf(p.x + DOZING, p.z + DOZING);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const key = cellKey(i, j),
          far = away(p.x, p.z, i, j);
        if (far > DOZING || awake.groups.has(key)) continue;
        if (inHeart(i, j) || !this.world.open) awake.wake(key, this.homes.get(key) ?? []);
        else this.waiting.push({ key, i, j, far });
      }
    this.waiting.sort((a, b) => b.far - a.far);
    awake.tidy();
  },
  cornerOf: (key) => [Math.floor(key / 65536) - 32768, (key % 65536) - 32768],
  lull(key) {
    this.awake.sleep(key);
    this.solids.remove(key);
  },
  // One square of the open land wakes in one frame, as soon as its trees and stones are there.
  rouse() {
    // Without the land around them the six regions are all there is.
    if (!this.world.open) return void (this.afield && this.p.space === 'world' && this.strand());
    const { waiting, world, p } = this,
      n = waiting.findLastIndex(({ i, j }) => world.growth(i, j));
    if (n < 0) return;
    const [{ key, i, j }] = waiting.splice(n, 1);
    this.solids.add([...world.furnish(i, j), ...trunks(world.growth(i, j).solids)], key);
    if (this.landed && this.landed[0] === p.x && this.landed[1] === p.z) this.setDown();
    const beings = [...beingsOf(world, i, j), ...this.settlers(i, j)];
    for (const e of beings) this.arrive(e, key);
    for (const e of this.awake.wake(key, beings)) this.enlist(e);
  },
  // Everybody knows his place in the list, so that nobody has to be looked for. The last one takes the empty
  // place.
  enlist(e) {
    if (this.abroad[e.slot] === e) return;
    e.slot = this.abroad.length;
    this.abroad.push(e);
  },
  unlist(e) {
    const at = this.abroad[e.slot] === e ? e.slot : this.abroad.indexOf(e);
    if (at < 0) return;
    const last = this.abroad.pop();
    if (last !== e) this.abroad[(last.slot = at)] = last;
    e.slot = undefined;
  },
  // Somebody of the open land gets what the rules need and his square does not say.
  arrive(e, key) {
    e.nr = numberOf(e.id);
    e.home ??= { x: e.x, z: e.z, yaw: e.yaw, sits: !!e.sits };
    e.yaw ??= (e.nr % 63) / 10;
    e.phase ??= (e.nr % 61) / 10;
    if (e.kind === 'enemy') {
      e.rank ??= 'normal';
      e.cool ??= 0;
      e.max ??= Math.round(health(e.level, e.rank) * species[e.species].hp);
      e.hp ??= e.max;
    }
    this.turnIn(e);
    if (e.id.startsWith('c:')) this.missing(e, key, e.id.slice(e.id.lastIndexOf(':') + 1));
  },
  // Some are only about by day and some only by night, and the people of a village sit down at dusk. All of
  // them come and go while the hero is far away. Whoever has something to ask or waits for an answer stays at
  // his place, where the map says he is.
  turnIn(e) {
    if (e.hours) e.away = (e.hours === 'night') !== this.dark;
    if (!e.rest) return;
    const evening = this.dark && !this.questMark(e);
    if (!!e.seated === evening) return;
    const { x, z, yaw } = evening ? e.rest : e.home;
    Object.assign(e, { x, z, yaw, seated: evening, sits: evening ? !!e.rest.sit : e.home.sits });
  },
  // Whoever thinks of something to ask while he sits gets up and goes back to his place. Where the hero has
  // only just come down from the sky or out of a gate, he stands there already.
  getUp(e, dt) {
    if (this.time - this.landedAt < 6 || dist(this.p, e) > 45) return this.turnIn(e);
    e.sits = false;
    if (dist(e, e.home) > 0.3) this.walk(e, e.home, dt * 1.9);
    else Object.assign(e, { seated: false, yaw: e.home.yaw, sits: e.home.sits });
  },
  // The people of a village whose place is in this square, and the shrine where its fallen wake.
  settlers(i, j) {
    const { world } = this,
      [x, z] = cellCorner(i, j),
      here = (at) => at.x >= x && at.x < x + SQUARE && at.z >= z && at.z < z + SQUARE,
      out = [];
    for (const l of world.made.lands) {
      if (hypot(l.town[0] - x - SQUARE / 2, l.town[1] - z - SQUARE / 2) > 118) continue;
      const zone = 'g:' + l.id,
        { folk, shrine } = world.village(zone);
      for (const f of folk) if (here(f)) out.push({ ...f, kind: 'npc', zone, job: numberOf(f.id) & 3 });
      if (shrine && here(shrine))
        out.push({ ...shrine, id: zone + ':0:shrine', kind: 'shrine', name: 'Spirit shrine', zone });
    }
    // Whoever lives on a farm is a neighbour like those of the village.
    for (const p of world.farms(x + SQUARE / 2, z + SQUARE / 2, SQUARE * 0.71))
      for (const f of p.folk)
        if (here(f)) out.push({ ...f, kind: 'npc', zone: 'g:' + p.land, job: numberOf(f.id) & 3 });
    return out;
  },
  // A helper who is called into a fight. He belongs to no square and is used again in the next one.
  call(species) {
    let e = this.helpers.find((x) => x.species === species && !this.live(x));
    if (!e) {
      e = { id: helpers + this.helpers.length, nr: helpers + this.helpers.length };
      this.helpers.push(e);
      this.everybody.push(e);
      if (this.abroad !== this.everybody) this.enlist(e);
    }
    return this.awake.join(e);
  },

  // ——— Who is gone, and for how long ———
  get now() {
    return this.past + this.time;
  },
  // `until` in the time of this visit. It is written down in seconds of play, for the next one.
  gone(e, until) {
    e.until = until;
    if ((typeof e.zone === 'number' && e.zone > 5) || e.summoned) return;
    const word = String(e.id),
      key = word.startsWith('c:')
        ? Number(word.split(':')[1])
        : typeof e.id === 'number' && e.id < helpers && this.squareOf(e);
    if (key) this.book.mark(key, word.slice(word.lastIndexOf(':') + 1), this.past + until);
  },
  missing(e, key, n) {
    const until = this.book.gone(key, n) - this.past;
    if (until > this.time) e.until = until;
  },

  // Everybody of the open land who is gone was written down until some moment. Who is back by now is struck
  // off.
  recall() {
    this.book.tidy(this.now);
  },
  // A lost strongbox of the open land is opened once and for all.
  opened(e) {
    const [, key, n] = String(e.id).split(':');
    return this.book.opened(key, n);
  },
  unlock(e) {
    const [, key, n] = String(e.id).split(':');
    this.book.open(key, n);
  },

  // ——— Where one can go ———
  // Once a second: the first step through a gate, into a land and into a village is remembered.
  passing() {
    const { p, zone, world } = this;
    if (!this.dungeon) p.where = [zone.name, zone.like];
    if (!this.afield || typeof zone.id !== 'string') return void (this.warned = null);
    p.gates ??= [];
    p.known ??= ['h:0:town'];
    const gate = GATES.find((g) => hypot(p.x - g.x, p.z - g.z) < 40),
      { x, z } = world.place(zone.id);
    if (gate && !p.gates.includes(gate.id)) p.gates.push(gate.id);
    if (hypot(p.x - x, p.z - z) < 45 && !p.corpse && !p.known.includes(zone.id + ':0')) {
      p.known.push(zone.id + ':0');
      this.say(zone.town + ' is on your map now. Skywings will carry you here.');
      this.save();
    }
    // One word at the border, as long as the danger is new to him.
    if (this.warned !== zone.id && zone.level > p.level + 4)
      this.error('What lives in ' + zone.name + ' is far too strong for you.');
    this.warned = zone.id;
  },
  // The free spot nearest to a place, for whoever comes out of the air or out of the light: not in a well, on
  // no table and in no river.
  clearing(x, z) {
    const { world, solids, height } = this,
      level = height(x, z);
    const free = (a, b) => {
      const y = height(a, b);
      return Math.abs(y - level) < 2.5 && !(world.depth(a, b) > 0.3) &&
        !solids
          .near(a, b)
          .some((s) => !(s.y > y + 1.9) && !(s.y + s.h < y + 0.2) && hypot(s.x - a, s.z - b) < s.r + 0.6);
    };
    if (free(x, z)) return [x, z];
    for (let r = 0.8; r < 14; r += 0.8)
      for (let k = 0; k < 16; k++) {
        const [a, b] = [x + Math.sin(k * (PI / 8)) * r, z + Math.cos(k * (PI / 8)) * r];
        if (free(a, b)) return [a, b];
      }
    return [x, z];
  },
  // On free ground, now and again whenever a square has brought its walls and trees, until he walks away.
  setDown() {
    const { p, foot } = this;
    if (this.afield) [p.x, p.z] = this.clearing(p.x, p.z);
    this.landed = [p.x, p.z];
    Object.assign(foot, { x: p.x, z: p.z, under: null, y: this.height(p.x, p.z) });
  },
  // The next step on foot towards `to`: from room to room of a hall, round the houses of a town or a village, and
  // in and out of a camp by its gate.
  led(to) {
    const { p, world } = this;
    if (this.dungeon) return doorway(p, to);
    if (!this.afield) return detour(p, to);
    const near = ({ x, z, r }) => hypot(p.x - x, p.z - z) < r + 24;
    for (const { id, town: [x, z] } of world.made.lands)
      if (near({ x, z, r: 60 })) return through(this.quarter(id), p, to);
    const camp = world.lairs.find(near);
    return camp ? through(this.quarter(camp.id, camp), p, to) : to;
  },
  // What stands in the way within a village (by its number) or a camp, as footpaths.js wants to have it.
  quarter(id, camp) {
    this.quarters ??= new Map();
    if (!this.quarters.has(id)) {
      const { world } = this,
        circles = [];
      let place = camp;
      if (camp) circles.push(...wallsOf(world, camp));
      else {
        place = world.village('g:' + id);
        for (const { x, z, r, y, h } of trunks(place.solids)) {
          // Neither what one steps over nor what hangs above the head.
          const over = world.land(x, z);
          if (y < over + 1.9 && y + h > over + 0.4) circles.push([x, z, r, y + h - over]);
        }
      }
      this.quarters.set(id, { x: place.x, z: place.z, r: Math.max(place.r, 20), circles });
    }
    return this.quarters.get(id);
  },
  // The water before the feet of the hero, where he can cast a line: rivers, lakes and the sea, deep enough
  // for fish.
  get bank() {
    const { p, world, time } = this;
    if (!this.afield || this.swimming) return null;
    const was = this.shore;
    if (was && was.until > time && hypot(was.x - p.x, was.z - p.z) < 1) return was.at;
    let at = null;
    if (world.water(p.x, p.z, 7))
      for (let k = 0; !at && k < 24; k++) {
        const r = 3 + (k >> 3) * 2,
          a = this.playerYaw + (((k & 7) + 1) >> 1) * (k & 1 ? 0.8 : -0.8),
          x = p.x + Math.sin(a) * r,
          z = p.z + Math.cos(a) * r;
        if (world.depth(x, z) > 0.45)
          at = { kind: 'lake', id: 'bank', name: 'the water’s edge', zone: this.zone.id, x, z };
      }
    this.shore = { x: p.x, z: p.z, until: time + 1, at };
    return at;
  },
};
