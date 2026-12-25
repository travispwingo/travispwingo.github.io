// The stories in the running game: what the rules ask about quests, answered for those of the made lands as well, and
// everything a story brings along into the world. Mixed into Realm after quests.js (simulation.js), whose words go on
// to answer for the numbered quests. offers.js knows the stories, here they meet the clock and the ground.
//
// For whoever draws or tells: `scenery` is all that stands about because of stories, `greeting(e)` what somebody says
// first, `events.tale(q)` asks for the page of a step that ends on the spot, and quest(q, choice, answer) hands a job
// in. It answers the job that has begun by itself, or null.
import { looks } from './looks.js';
import {
  chapter, dealt, drop, finish, monuments, passTime, prepare, sceneryOf, storyOf, take, underway, waiting,
} from './offers.js';
import { landNumber } from '../world.js';
import { hello } from './greeting.js';

const { hypot } = Math;
const KNOCK = 430, // metres to a village at which its people have thought of what to ask
  GONE = 700, // and at which nobody there needs to know it any more
  SIGHT = 760, // metres to a village whose signs of trouble may be seen
  AWAKE = 140, // metres at which the things and people of a job come and go
  ASLEEP = 175,
  BITE = 3, // milliseconds of one frame for thinking up offers
  KEPT = 40, // so many things that he has put right stay where they are
  LATER = 45, // seconds until somebody else has thought of something
  LUCK = 0.65; // how often a beast has on it what is asked for, and never twice in a row nothing
// How far the things of a look reach, and a step more.
const rooms = new Map();
function roomOf(look) {
  const { things = [], solids = [] } = looks[look] ?? {};
  if (!rooms.has(look))
    rooms.set(look, 1.6 + Math.max(0, ...things.map(([, x, z]) => hypot(x, z)),
      ...solids.map(([x, z, r]) => hypot(x, z) + r)));
  return rooms.get(look);
}
const told = (q) => typeof q.id === 'string',
  far = (a, b) => hypot(a.x - b.x, a.z - b.z);
const order = { ready: 0, offer: 1, active: 2 };

export const telling = (quests, trade) => ({
  // What the stories know of this visit. Nothing of it is saved: hero.story holds what lasts.
  get stories() {
    return (this.storybook ??= { jobs: null, next: 0, people: null, begun: null, offers: new Map(), due: new Map(),
      signs: new Map(), work: null, told: null, clearings: [], kept: [],
      awake: new Map(), day: 0, version: 0, luck: 0 });
  },
  // The jobs of the made lands that are under way.
  get errands() {
    const st = this.stories;
    if (!this.world.open) return [];
    return (st.jobs ??= underway(this.world, this.p));
  },
  // The next steps that wait for him with somebody.
  get begun() {
    const st = this.stories;
    return (st.begun ??= waiting(this.world, this.p));
  },
  get active() {
    return [...numbered(this), ...this.errands];
  },
  quested(q) {
    return told(q) || quests.quested.call(this, q);
  },
  progress(q) {
    return told(q) ? (storyOf(this.p).open[q.id] ?? -1) : quests.progress.call(this, q);
  },
  // Who asks and who waits, by the id of the person: { hears, gives }.
  get askers() {
    const st = this.stories;
    if (st.people) return st.people;
    const by = (st.people = new Map()),
      of = ({ id }) => by.get(id) ?? by.set(id, { hears: [], gives: [] }).get(id);
    for (const q of this.errands) of(q.receiver).hears.push(q), of(q.giver).gives.push(q);
    for (const q of new Set([...this.begun,
      ...[...st.offers.values()].flat()])) if (this.progress(q) < 0) of(q.giver).gives.push(q);
    return by;
  },
  business(e) {
    const list = quests.business.call(this, e),
      { hears = [], gives = [] } = this.askers.get(e.id) ?? {};
    for (const q of hears) if (this.progress(q) >= q.need) list.push({ q, state: 'ready' });
    for (const q of gives)
      if (this.progress(q) < 0) list.push({ q, state: 'offer' });
      else if (!list.some((x) => x.q === q)) list.push({ q, state: 'active' });
    return list.sort((a, b) => order[a.state] - order[b.state]);
  },
  questMark(e) {
    if (!e.gives && !e.hears && !this.askers.has(e.id)) return '';
    const [first] = this.business(e);
    return first?.state === 'ready' ? '?' : first?.state === 'offer' ? '!' : '';
  },
  wants(e) {
    if (e.kind === 'spot') return !e.away;
    return this.errands.some((q) => this.progress(q) < q.need && this.counts(q, e.species, e)) ||
      quests.wants.call({ active: numbered(this), progress: (q) => quests.progress.call(this, q) }, e);
  },
  // Does the fall of this one count for a job?
  counts(q, species, e) {
    if (!q.targets?.includes(species)) return false;
    return q.own ? e.errand === q.id : e.zone === q.land;
  },
  // Where a job goes on. Whoever is asleep far away is only a place until the hero comes near.
  objective(q) {
    if (!told(q)) return quests.objective.call(this, q);
    if (this.progress(q) >= q.need) return this.byId(q.receiver.id) ?? q.receiver;
    const [spot] = q.spots,
      place = spot && { x: spot.x, z: spot.z, name: '' };
    if (q.kind === 'reach') return place;
    if (q.kind === 'spot') {
      const left = q.props.filter((x) => x.kind === 'spot' && !this.used(q,
        x)).map((x) => this.byId(x.id) ?? { x: x.x, z: x.z, name: x.name });
      return left.sort((a, b) => far(a, this.p) - far(b, this.p))[0] ?? place;
    }
    if (q.own) return this.nearest((e) => e.errand === q.id, AWAKE) ?? place;
    return this.nearest((e) => e.kind === 'enemy' && this.counts(q, e.species, e) && far(e, spot) < spot.r + 60,
      90) ?? place;
  },

  // ——— Taking, doing, bringing home ———
  quest(q, choice = 0, answer = -1) {
    if (!told(q)) return quests.quest.call(this, q, choice);
    const { p, world } = this,
      n = this.progress(q),
      ready = n >= q.need,
      // What has ended is read where the last of it was done, and that may be further up the hill than its middle.
      at = !ready ? q.giver : this.stories.ended?.id === q.id ? this.stories.ended : q.receiver;
    if (p.corpse || far(p, this.byId(at.id) ?? at) > (at.kind === 'spot' ? 30 : 6)) return null;
    if (n < 0) {
      take(world, p, q);
      this.changed();
      this.taken(q);
      this.sound('accept');
      this.say('Quest accepted · ' + q.name);
      this.save();
    }
    if (!ready || (q.answers && !q.answers[answer])) return null;
    const item = this.reward(q, choice);
    if (this.crowded(q)) return void this.error('Make room in your bag for the reward first.');
    const led = p.follow.quest === q.id,
      next = finish(world, p, q, answer);
    delete storyOf(p).used?.[q.id];
    this.stories.offers.set(q.land, dealt(world, q.land, p));
    this.stories.due.set(q.land, this.time + LATER);
    this.keep(q);
    this.changed();
    // Whoever has just said his name has it on the next page.
    this.rest();
    this.settled(q);
    if (next) {
      this.taken(next);
      if (led) p.follow.quest = next.id;
    }
    this.sound('reward');
    p.coin += q.coin;
    if (item) this.loot(item);
    if (q.pack) this.gain(...q.pack);
    this.xp(q.xp);
    this.say('Quest complete · ' + q.name);
    this.events.done?.(q);
    this.save();
    return next;
  },
  // What he has mended, lit or laid down stands there as long as he is about, also when nobody asks for it any more.
  keep(q) {
    const st = this.stories;
    // Some of it is carried on by a later step of the same tale (`lasts` until the step of that number).
    st.kept = st.kept.filter((e) => e.story !== q.story || e.lasts > q.nth + 1);
    for (const { id, kind, then, lasts, x, z, yaw, land } of q.props)
      if (kind === 'spot' && then)
        st.kept.push({ id: 'k:' + id, kind: 'sign', look: then, x, z, yaw, land, story: q.story, lasts });
    if (st.kept.length > KEPT) st.kept.splice(0, st.kept.length - KEPT);
  },
  abandon(q) {
    if (!told(q)) return quests.abandon.call(this, q);
    if (this.progress(q) < 0) return;
    drop(this.world, this.p, q);
    delete storyOf(this.p).used?.[q.id];
    this.changed();
    this.letGo(q);
    this.say('Quest abandoned · ' + q.name);
    this.save();
  },
  advance(kind, key, e) {
    quests.advance.call(this, kind, key);
    if (!e) return;
    for (const q of [...this.errands]) {
      if (q.kind !== kind || this.progress(q) >= q.need || !this.counts(q, key, e)) continue;
      const st = this.stories;
      if (kind === 'drop' && Math.random() > LUCK && !st.luck) st.luck = 1;
      else {
        st.luck = 0;
        this.oneMore(q);
      }
    }
  },
  // One more of what a job asks for.
  oneMore(q) {
    const { open } = storyOf(this.p),
      n = ++open[q.id];
    this.sound('progress');
    this.say((q.trophy || q.name) + (q.need > 1 ? ' · ' + n + ' / ' + q.need : '') + (n >= q.need ? ' (Complete)' : ''));
    this.changed();
    if (n >= q.need && q.receiver.kind === 'spot') this.stories.page = q;
    this.save();
  },
  // A thing of a job was used: searched, lit, mended, picked.
  collect(e) {
    if (e.kind !== 'spot') return trade.collect.call(this, e);
    const { p } = this;
    if (!this.live(e) || p.corpse || far(e, p) > 5.4 || this.casting?.gather === e) return;
    if (e.end) return void this.events.tale?.(this.errands.find((q) => q.id === e.errand));
    p.riding = false;
    this.focus = null;
    this.playerYaw = Math.atan2(e.x - p.x, e.z - p.z);
    this.casting = { name: e.label, gather: e, start: this.time, end: this.time + 1.3, school: 'nature' };
    this.sound('gather');
  },
  gathered(e) {
    if (e.kind !== 'spot') return trade.gathered.call(this, e);
    const q = this.errands.find((x) => x.id === e.errand);
    if (!q || !this.live(e) || this.used(q, e)) return;
    const s = storyOf(this.p);
    ((s.used ??= {})[q.id] ??= []).push(e.nth);
    e.away = true;
    if (e.says) this.say(e.says);
    this.oneMore(q);
  },
  used(q, { nth }) {
    return !!this.p.story.used?.[q.id]?.includes(nth);
  },
  greeting(e, calls) {
    return hello(this.world, this.p, e, calls);
  },

  // ——— The clock ———
  // Something was taken, done, or handed in: whatever was worked out from it is worked out again when it is asked for.
  changed() {
    const st = this.stories;
    st.jobs = st.begun = st.people = null;
    st.next = 0;
    st.signs.clear();
    st.version++;
  },
  // Once in every frame.
  narrate() {
    const { p, world, time, stories: st } = this;
    if (!world.open) return;
    this.thinkUp();
    if (time < st.next) return;
    const passed = Math.min(1, time - (st.last ?? time));
    st.last = time;
    st.next = time + 0.25;
    if (!p.corpse) passTime(world, p, this.afield ? this.zone.id : null, passed);
    if (this.dungeon) return this.rest();
    const at = (l) => hypot(l.town[0] - p.x, l.town[1] - p.z);
    let wanted = null; // the next village, if it does not know yet what to ask
    for (const l of world.made.lands) {
      const id = 'g:' + l.id,
        away = at(l);
      if (away > GONE && st.offers.delete(id)) st.people = null;
      if (away < (wanted?.away ?? KNOCK)) wanted = { id, away };
      if (away > SIGHT) st.signs.delete(id) && st.version++;
      else if (!st.signs.has(id)) {
        st.signs.set(id, sceneryOf(world, id, p));
        st.version++;
      }
    }
    // The main story waits with somebody, and its hill is found, as soon as he is there and again at every level.
    if (!st.work && st.told !== p.level) {
      st.told = p.level;
      st.work = { id: null, steps: chapter(world, p) };
    }
    if (wanted && !st.work && (!st.offers.has(wanted.id) || st.due.get(wanted.id) < time)) {
      st.due.delete(wanted.id);
      st.work = { id: wanted.id, steps: prepare(world, wanted.id, p) };
    }
    if (st.kept.some((e) => far(e, p) > SIGHT)) {
      st.kept = st.kept.filter((e) => far(e, p) <= SIGHT);
      st.version++;
    }
    // Another day may have made the trouble of a land worse.
    const day = Math.floor(storyOf(p).secs / 300);
    if (day !== st.day) {
      st.day = day;
      st.signs.clear();
    }
    this.rest();
    this.putUp();
    // A page waits until nobody is at the hero's throat.
    if (st.page && !this.fighting && !this.casting) {
      st.ended = { id: st.page.id, kind: 'spot', x: p.x, z: p.z };
      this.events.tale?.(st.page);
      st.page = null;
    }
    if (!p.corpse && !this.flight)
      for (const q of this.errands)
        if (q.kind === 'reach' && this.progress(q) < 1 && far(p, q.spots[0]) < q.spots[0].r) this.oneMore(q);
  },
  // What the people of the next village ask is worked out a little in every frame, while the hero is on his way.
  thinkUp() {
    const st = this.stories;
    if (!st.work) return;
    const until = performance.now() + BITE;
    do {
      if (!st.work.steps.next().done) continue;
      if (st.work.id === null) {
        st.work = null;
        return this.changed();
      }
      st.offers.set(st.work.id, []);
      // For it, what was never begun in a land further off may have been forgotten: that land is asked again.
      for (const id of [...st.offers.keys()])
        if (this.p.story.recent.includes(landNumber(id))) st.offers.set(id, dealt(this.world, id, this.p));
        else st.offers.delete(id);
      st.work = st.people = null;
      return;
    } while (performance.now() < until);
  },
  // The things, people and foes of a job wake when the hero comes near, and go when he leaves or has done it.
  rest() {
    const { p, stories: st, awake } = this,
      wanted = new Map();
    const call = (x, more) => {
      const d = this.dungeon ? Infinity : far(x, p);
      if (d < AWAKE || (d < ASLEEP && st.awake.has(x.id))) wanted.set(x.id, { ...x, ...more });
    };
    for (const q of this.errands) {
      const ready = this.progress(q) >= q.need;
      for (const x of q.props) if (x.kind !== 'enemy' || !ready) call(x,
        x.kind === 'spot' ? { away: ready || this.used(q, x) } : null);
      if (ready && q.receiver.kind === 'spot') call({ ...q.receiver, errand: q.id, end: true, label: 'Look around' });
    }
    // Somebody of a story who has the next word is there before he is answered.
    for (const q of this.begun) for (const x of q.props) if (x.kind === 'npc') call(x);
    for (const [id, e] of st.awake)
      if (!wanted.has(id) && !(e.kind === 'enemy' && (e.engaged || !this.live(e)) && far(e, p) < ASLEEP
        && !this.dungeon)) {
        e.held = false;
        st.awake.delete(id);
        awake.leave(e);
        st.version++;
      }
    for (const [id, x] of wanted) {
      const old = st.awake.get(id);
      if (old) {
        if (old.kind === 'spot' && old.away !== !!x.away) old.away = !!x.away;
        if (old.name !== x.name) old.name = x.name;
        continue;
      }
      const e = { ...x, zone: x.land, home: { x: x.x, z: x.z, yaw: x.yaw }, held: true };
      if (e.kind === 'npc') e.job ??= e.name.length & 3;
      this.arrive(e);
      st.awake.set(id, awake.join(e));
      this.enlist(e);
      st.version++;
    }
  },
  // Everything that stands about because of stories and is no person and no foe: [{ id, look, x, z, yaw, land }].
  get scenery() {
    const st = this.stories;
    if (st.shown === st.version) return st.list;
    st.shown = st.version;
    st.list = [...monuments(this.world, this.p), ...[...st.signs.values()].flat()];
    // The next errand may need the same place, or its tale has left something there for good.
    const instead = [...st.awake.values(), ...st.list]
      .filter((e) => e.kind === 'spot' || (e.kind === 'sign' && !e.id.startsWith('t:')));
    st.list.push(...st.kept.filter((e) => !instead.some((x) => far(x, e) < 2.4)));
    for (const e of st.awake.values())
      if (e.kind === 'sign') st.list.push(e);
      else if (e.kind === 'spot' && !e.end) {
        const look = e.away ? e.then : e.look;
        if (look) st.list.push({ id: e.id, look, x: e.x, z: e.z, yaw: e.yaw, land: e.land });
      }
    return st.list;
  },
  // Where no tree may stand because of them, for whoever draws trees.
  get clearings() {
    return this.stories.clearings;
  },
  // And what stands there stops a walker.
  putUp() {
    const st = this.stories,
      list = this.scenery;
    if (st.stands === list) return this.fell();
    st.stands = list;
    // Whoever puts something up fells the trees that stood there: [x, z, metres].
    st.clearings = [...list.map(({ look, x, z, view }) => [x, z, roomOf(look) + (view ? 3 : 0)]),
      // No tree hides from the road what is to be seen from there, by whoever comes one way or the other.
      ...list.filter((e) => e.view).flatMap(({ x, z, view: [a, b, dx, dz] }) =>
        [-14, -7, 0, 7, 14].map((k) => [x + (a + dx * k - x) * 0.6, z + (b + dz * k - z) * 0.6, 5])),
      ...[...st.awake.values()].filter((e) => e.kind === 'npc').map((e) => [e.x, e.z, 1.4])];
    this.solids.remove('tales');
    this.solids.add(list.flatMap(({ look, x, z, yaw = 0 }) => {
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      return (looks[look]?.solids ?? []).map(([a, b, r, h]) => {
        const at = { x: x + a * c + b * s, z: z + b * c - a * s };
        return { ...at, r, y: this.world.land(at.x, at.z) - 0.5, h: h + 0.5 };
      });
    }), 'tales');
    this.fell();
  },
  // A tree that is gone stops nobody. Its square may have come later than the clearing.
  fell() {
    for (const [x, z, r] of this.stories.clearings) {
      if (hypot(x - this.p.x, z - this.p.z) > 40) continue;
      for (let i = -8; i <= 8; i += 8) for (let j = -8; j <= 8; j += 8)
        for (const s of this.solids.near(x + i, z + j))
          if (s.r > 0 && !s.wall && typeof s.of === 'number' && hypot(s.x - x, s.z - z) < r) s.r = -1;
    }
  },
});
const numbered = (g) => g.jobs.filter((q) => g.p.quests[q.id] >= 0);
