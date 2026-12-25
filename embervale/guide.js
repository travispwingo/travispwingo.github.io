// Which quests the hero keeps before his eyes, which one he follows, and where that one leads from here. The
// way over kilometres is in roadbook.js.
import { zones, dist } from './realm.js';
import { roadbook } from './roadbook.js';
import { kenOf } from './discovery.js';
import { dungeonAt } from './dungeons.js';
import { options } from './settings.js';

const patience = 12; // metres by which another goal must be nearer before the way turns to it
const pause = 0.4; // seconds between two looks around for a goal
const hall = (x) => dungeonAt(x)?.id;
// Metres that he would rather walk than go where everything is too strong for him, or too weak.
const unfit = ({ level, high }, his) => 500 * (Math.max(0, level - his - 2) + Math.max(0, his - high));

const ways = {
  // The open quests, land by land. Their places in this list are the numbers on the map and beside the
  // names. The six regions come first, then the lands around them.
  get journal() {
    const place = (q) => (typeof q.zone === 'number' ? q.zone : 6 + (this.world?.card(q.land)?.number ?? 0)),
      told = (a, b) => (typeof a === 'number' && typeof b === 'number'
        ? a - b : String(a) < String(b) ? -1 : 1);
    return this.active.sort((a, b) => place(a) - place(b) || told(a.id, b.id));
  },
  // Every open quest stands in the list on the screen until it is taken off.
  tracked(q) {
    return !this.p.follow.hidden.includes(q.id) && this.active.includes(q);
  },
  get followed() {
    const { quest } = this.p.follow,
      q = quest === -1 ? null : this.active.find((x) => x.id === quest);
    return q && this.tracked(q) ? q : null;
  },
  // Follow this quest, or none.
  followQuest(q) {
    const { follow } = this.p;
    follow.quest = q ? q.id : -1;
    if (q) follow.hidden = follow.hidden.filter((n) => n !== q.id);
    this.save();
  },
  trackQuest(q, on) {
    this.letGo(q);
    if (!on) this.p.follow.hidden.push(q.id);
    this.save();
  },
  // Forget what was chosen for this quest.
  letGo(q) {
    const { follow, quests } = this.p;
    follow.hidden = follow.hidden.filter((n) => n !== q.id && (typeof n !== 'number' || quests[n] >= 0));
    if (follow.quest === q.id) follow.quest = -1;
  },
  // A quest was taken on. It leads the way when no other does, or when it goes on with the story.
  taken(q) {
    this.letGo(q);
    if (!this.followed || (q.after !== null && q.after === this.finished)) this.p.follow.quest = q.id;
  },
  // A quest was brought home. The way goes on to whatever is nearest.
  settled(q) {
    const led = this.p.follow.quest === q.id;
    this.letGo(q);
    if (!led) return;
    this.finished = q.id;
    const far = (x) => dist(this.p, this.whereto(x)),
      [next] = this.journal.filter((x) => this.tracked(x)).sort((a, b) => far(a) - far(b));
    this.p.follow.quest = next ? next.id : -1;
  },
  // The next place or person on the way of a quest, as seen from here: through the door of a dungeon first,
  // and to the same beast as a moment ago unless another has come much nearer.
  whereto(q) {
    const { p, time } = this,
      here = hall(p.x),
      done = this.progress(q) >= q.need,
      old = this.leads.get(q.id),
      same = old && old.done === done && old.here === here;
    if (same && time >= old.at && time - old.at < pause) return old.goal;
    let goal = this.objective(q) ?? this.haunt(q);
    const there = hall(goal.x);
    if (there !== here)
      goal =
        here === undefined
          ? this.residents('portal').find((e) => e.to === there)
          : this.nearest((e) => e.kind === 'portal' && hall(e.x) === here);
    // Whoever has been far away meets the same beast born anew, and the one he knew is nobody any more.
    else if (same && old.goal.kind && old.goal !== goal && this.live(old.goal) &&
      this.byId(old.goal.id) === old.goal)
      if (dist(p, old.goal) < dist(p, goal) + patience) goal = old.goal;
    this.leads.set(q.id, { goal, done, here, at: time });
    return goal;
  },
  // What route() needs for the way of a quest. Where nothing stands just now he only goes and looks.
  path(q) {
    const goal = this.whereto(q);
    return [goal, !!goal.kind && this.live(goal)];
  },
  // Where to wait when everything of the kind has just been gathered.
  haunt(q) {
    if (q.spots?.length) return q.spots.reduce((a, b) => (dist(this.p, b) < dist(this.p, a) ? b : a));
    if (q.land && q.receiver) return q.receiver;
    const kind = q.goods?.startsWith('ore') ? 'ore' : q.kind;
    return this.residents(kind, q.zone)[0] ?? zones[q.zone];
  },
  // Where the hero is being led right now, or null. Whoever asked for the way home goes there first.
  get lead() {
    if (this.p.corpse || this.flight) return null;
    if (this.homeward) return this.homeInn;
    if (!options.guide) return null;
    const q = this.followed;
    return q && this.whereto(q);
  },
  // The land that needs a hero of his level most: near, and neither far above nor far below him. He has been there or
  // has heard of it; where he stands already nobody has to send him.
  get needy() {
    const { p, world } = this,
      { known, heard } = kenOf(p, world);
    let best = null;
    for (const id of [...known, ...heard]) {
      const [x, z] = world.made.lands[id].town,
        far = Math.hypot(x - p.x, z - p.z);
      if (far < 90) continue;
      const cost = far + (known.has(id) ? 0 : 600) + unfit(world.card('g:' + id), p.level);
      if (!best || cost < best.cost) best = { id, cost };
    }
    return best;
  },
  // Who has work for a hero with nothing to do: somebody near him, else somebody elsewhere in the six regions or the
  // village of a land. What to say of it, and where it is.
  get calling() {
    const { p, world, time, called } = this;
    if (this.dungeon || p.corpse) return null;
    if (called && time >= called.at && time - called.at < 1) return called.goal;
    const near = this.nearest((e) => this.questMark(e) === '!', 60);
    let goal = near ? { to: near, words: near.name + ' has work for you' } : null,
      cost = near ? 0 : Infinity;
    if (!near && !this.afield)
      for (const e of this.residents('npc')) {
        const way = this.questMark(e) === '!' ? dist(p, e) + unfit(zones[e.zone], p.level) : Infinity;
        if (way < cost) [goal, cost] = [{ to: e, words: `${e.name} in ${zones[e.zone].town} has work for you` }, way];
      }
    const land = !near && world?.open ? this.needy : null;
    if (land && land.cost < cost) {
      const { name } = world.card('g:' + land.id);
      goal = { to: world.place('g:' + land.id + ':0'), words: `The people of ${name} could use your help` };
    }
    this.called = { at: time, goal };
    return goal;
  },
  // How far it is to a goal on foot: along the road if there is one, else straight on.
  distanceTo(goal, name) {
    return this.roadTo(goal, name)?.long ?? dist(this.p, goal);
  },

  // ——— Home ———
  // The inn his Homeward Lantern is lit for.
  get homeInn() {
    const { p, world } = this,
      place = (typeof p.bound === 'string' && world?.place(p.bound))
        || world?.place('h:' + p.hearth + ':inn');
    if (place) return place;
    const { x, z, town: name } = zones[p.hearth];
    return { x, z, name };
  },
  leadHome(on = true) {
    this.homeward = on && !this.dungeon;
    this.homecoming();
  },
  // Asked for often: whoever stands at his own door needs no guide any more.
  homecoming() {
    if (!this.homeward || this.dungeon || dist(this.p, this.homeInn) > 14) return;
    this.homeward = false;
    this.say('You are home: ' + this.homeInn.name + '.');
  },
};
// Everything about the way in one, for Realm.
export const guiding = Object.defineProperties({}, {
  ...Object.getOwnPropertyDescriptors(ways),
  ...Object.getOwnPropertyDescriptors(roadbook),
});
