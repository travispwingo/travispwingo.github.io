// Which quests the hero keeps before his eyes, which one he follows, and where that one leads from here.
import { zones, dist } from './realm.js';
import { dungeonAt } from './dungeons.js';
import { options } from './settings.js';

const patience = 12; // metres by which another goal must be nearer before the way turns to it
const pause = 0.4; // seconds between two looks around for a goal
const hall = (x) => dungeonAt(x)?.id;

export const guiding = {
  // The open quests, land by land. Their places in this list are the numbers on the map and beside the
  // names.
  get journal() {
    return this.active.sort((a, b) => a.zone - b.zone || a.id - b.id);
  },
  // Every open quest stands in the list on the screen until it is taken off.
  tracked(q) {
    return this.p.quests[q.id] >= 0 && !this.p.follow.hidden.includes(q.id);
  },
  get followed() {
    const q = this.jobs[this.p.follow.quest];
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
    follow.hidden = follow.hidden.filter((n) => n !== q.id && quests[n] >= 0);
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
          ? this.entities.find((e) => e.kind === 'portal' && e.to === there)
          : this.nearest((e) => e.kind === 'portal' && hall(e.x) === here);
    else if (same && old.goal.kind && old.goal !== goal && this.live(old.goal))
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
    const kind = q.goods?.startsWith('ore') ? 'ore' : q.kind;
    return this.entities.find((e) => e.zone === q.zone && e.kind === kind) ?? zones[q.zone];
  },
  // Where the hero is being led right now, or null.
  get lead() {
    if (!options.guide || this.p.corpse || this.flight) return null;
    const q = this.followed;
    return q && this.whereto(q);
  },
};
