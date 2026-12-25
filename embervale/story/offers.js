// What the people of a made land ask of a hero, as jobs in the shape of questbook.js, so that the log, the map,
// the list on the screen and the marks over heads need not know the difference. A job has a word for its id,
// 'e:<land>:<tale>:<count>:<step>', and beside the fields of today:
//
//   land, zone, level    'g:12', twice, and how hard it is
//   giver, receiver      { id, name, role, x, z, land, place }: who asks, and who hears how it went. They stand
//                        for the person of that id, who may be kilometres away and asleep. A receiver of the
//                        kind 'spot' is a thing: the step ends there, and what is found is read on the spot
//   kind, need           kill, drop   beasts of `targets`, only those that die in this land; with `own` only the one
//                                     that the job brings along
//                        spot         `need` things of `props` are used: searched, lit, mended, picked, tended
//                        reach        the hero comes within `r` of the first of `spots`
//                        visit        speak with the receiver, who may live in the next village
//                        judge        the receiver asks, and one of `answers` is given
//   work                 one of the twelve words of steps.js, for those who care what kind of work it is
//   spots                [{ x, z, r, what }]: where the work is. The map lets them glow, the way leads there
//   props                [{ id, kind, name, x, z, yaw, ... }]: what the job brings along, awake from the moment
//                        it is taken until it is brought home: things to use (kind 'spot', with `look`, `verb` and
//                        `says`), people of the tale (kind 'npc'), what only stands there (kind 'sign', with
//                        `look`), and foes of its own (kind 'enemy', with `species`, `level` and `rank`)
//   short                what the list on the screen says after the count
//   ask, answers         what the receiver asks, and [{ say, cost, end }]: what a hero may answer, what follows from
//                        it, and what is said then
//   flows                it begins by itself when the step before it ends
//   story, nth           the word of the tale it belongs to and which of its steps this is
//   tale, step, steps    'Winter stores', 2, 5: only for a line, which is a story of several parts
//
// How far a job has come stands in hero.story.open under its id: 0 and up while it is under way.
//
// The main story (fires.js) is pinned in the same way, once in the life of a hero. How a chapter of it ended stands in
// hero.story.main under its word, as the number of the answer.
//
// A tale is dealt to a village for one hero and pinned there: [tale, count, step, choice, level]. Everything else
// follows from these five, so nothing more is saved, and nothing that was offered ever changes.
//
// No tale comes back before every other one that fits has been told (heard.js remembers them), and none before the
// hero has been in six other villages. A village therefore has only so much to ask at one visit.
import { landId, landNumber } from '../world.js';
import { errands, fires, lines } from './tales.js';
import { apart, hillOf, seekHill, village } from './ground.js';
import { AWAY, toldOf, tellOnce } from './heard.js';
import { homely, jobOf, nextStep, proven, tell } from './steps.js';
import { DAY, relieve, signsOf, smoulder, troubleOf } from './trouble.js';
import { mixWords } from './words.js';

const ERRANDS = 3, // offered in one village at a time
  LINES = 3, // under way at a time, in all lands together
  VISIT = 8, // tales that one village begins while the hero stays
  REST = 720, // seconds of play without a new line after one has ended
  MARKS = 60, // how many endings leave something in the world
  TRIES = 4, // tellings of one tale that are looked at before another is taken
  ABOVE = 2; // levels that a fight may be above the hero
const tales = new Map([...fires, ...lines, ...errands].map((t) => [t.id, t]));
export const taleOf = (id) => tales.get(id);

// What a hero remembers of his stories. Older saves have fewer fields.
export function storyOf(hero) {
  const s = (hero.story ??= {});
  s.v ??= 1;
  for (const k of ['open', 'deal', 'people', 'trouble', 'main']) s[k] ??= {};
  for (const k of ['done', 'recent']) s[k] ??= [];
  for (const k of ['day', 'secs', 'count', 'rest', 'since', 'way', 'given']) s[k] ??= 0;
  return s;
}
const known = (id) => (typeof id === 'number' ? landId(id) : id);
const idOf = (land, [tale, n, i]) => `e:${landNumber(land)}:${tale}:${n}:${i}`;

// What a tale leaves behind when it ended with this answer: { mark, later }.
export const ending = (t, choice) => t.steps.find((s) => s.answers)?.answers[choice]?.later
  ? t.steps.find((s) => s.answers).answers[choice] : t;

/* Dealing */

const jobFrom = (world, land, [tale, n, i, choice, lv]) => {
  const t = tales.get(tale),
    T = t && tell(world, land, t, n);
  return T && t.steps[i] ? jobOf(world, T, i, choice, lv) : null;
};
const fights = (t) => !!(t.foe || t.beast),
  // What kind of task a hunt is: all that is done in it, one after the other.
  course = (t) => t.steps.map((x) => x.do).join('.');
// Who asks or answers in the tales that are pinned to a village, where they take place and what is hunted there.
function taken(world, land, pins) {
  const busy = new Set(),
    places = [],
    first = new Set(),
    moves = new Set(),
    beasts = new Set();
  let hunt = false;
  for (const pin of pins) {
    const t = tales.get(pin[0]),
      T = t && tell(world, land, t, pin[1]);
    if (!T) continue;
    for (const f of Object.values(T.who)) busy.add(f.id);
    places.push(...Object.values(T.places).filter((p) => p.r > 6));
    first.add(t.steps[pin[2]]?.do);
    moves.add(t.move);
    beasts.add(T.foe ?? T.beast?.species);
    hunt ||= fights(t) && !t.line;
  }
  return { busy, places, first, moves, beasts, hunt };
}
// Whether a tale can be told to this hero in this land at all, before anybody has looked for its people and places.
export const suits = (world, land, hero, t, { kind } = troubleOf(world, land, storyOf(hero))) => {
  const card = world.card(land);
  return (!t.lands || t.lands.includes(card.kind)) && (!t.only || t.only.includes(kind)) &&
    hero.level >= (t.from ?? 0) && (card.low <= hero.level + ABOVE + 1 || homely(t));
};
// The next tale for a village: one that this hero has never heard, and when there is none left, the one that he heard
// longest ago. Among those that are new to him comes first one whose work and whose way to ask are unlike what is
// offered already. Then the dice fall, so that the first village asks no two heroes for the same; they are heavier for
// what fits the trouble of the land and for what is hard to place.
// It rests after every tale it has looked at, for the land has to be measured for each.
function* choose(world, land, hero, s, pins, wanted) {
  const trouble = troubleOf(world, land, s),
    card = world.card(land),
    n = landNumber(land),
    most = hero.level + ABOVE,
    around = taken(world, land, pins),
    heard = toldOf(s),
    elsewhere = new Set([...Object.values(s.deal).flat(), ...pins].map(([id]) => id));
  const like = (t) => (around.first.has(t.steps[0].do) ? 1 : 0) + (around.moves.has(t.move) ? 1 : 0),
    fall = (t) => (mixWords(n, t.id, hero.seed ?? 0) % 1000) / 1000 +
      (t.troubles?.includes(trouble.kind) ? 0 : 0.35) + (t.lands || fights(t) ? 0 : 0.15),
    rank = (t) => [heard.get(t.id)?.[1] ?? -1, like(t), fall(t)],
    before = ([a], [b]) => a.reduce((d, v, k) => d || v - b[k], 0);
  const fits = (t) =>
    !elsewhere.has(t.id) && suits(world, land, hero, t, trouble) && !(s.way - (heard.get(t.id)?.[1] ?? -99) <= AWAY) &&
    // One hunt at a time, and the next is another kind of task.
    !(fights(t) && !t.line && (around.hunt || course(t) === s.hunt?.[2]));
  for (const [, t] of wanted.filter(fits).map((t) => [rank(t), t]).sort(before)) {
    const times = heard.get(t.id)?.[0] ?? 0,
      hunt = fights(t) && !t.line;
    // Who asks and where it is depends on the number of the telling: some of them are tried.
    for (let k = 0; k < TRIES; k++) {
      const count = times * TRIES + k,
        T = tell(world, land, t, count),
        lv = Math.max(1, Math.min(card.low + (mixWords(n, t.id, count) % 3), hero.level + 3));
      yield;
      if (!T || T.danger > most || Object.values(T.who).some((f) => around.busy.has(f.id))) continue;
      if (Object.values(T.places).some((p) => p.r > 6 && around.places.some((q) => apart(p, q) < 34))) continue;
      const beast = T.foe ?? T.beast?.species,
        ground = T.places[(t.foe ?? t.beast)?.at]?.kind;
      // Another beast, and in another kind of place.
      if (hunt && (around.beasts.has(beast) || beast === s.hunt?.[0] || ground === s.hunt?.[1])) continue;
      const fine = proven(world, T, lv);
      yield;
      if (!fine) continue;
      if (hunt) s.hunt = [beast, ground, course(t)];
      return [t.id, count, 0, -1, lv];
    }
  }
  return null;
}
const isMain = ([id]) => !!tales.get(id)?.main,
  isLine = (pin) => !!tales.get(pin[0])?.line && !isMain(pin),
  begun = (s, land, pin) => isMain(pin) || pin[2] > 0 || s.open[idOf(land, pin)] >= 0;
// The tales that are pinned to a village, filled up when there is room for more.
function* pinned(world, land, hero) {
  const s = storyOf(hero),
    n = landNumber(land);
  // Another village on his way. What was asked there is remembered in the last six and here.
  if (s.recent[0] !== n) {
    s.way++;
    s.given = 0;
  }
  s.recent = [n, ...s.recent.filter((k) => k !== n)].slice(0, AWAY + 1);
  // Far away nobody waits: what was never begun there may be told elsewhere.
  for (const k of Object.keys(s.deal)) {
    if (!s.recent.includes(Number(k))) s.deal[k] = s.deal[k].filter((pin) => begun(s, landId(Number(k)), pin));
    if (!s.deal[k].length) delete s.deal[k];
  }
  // He may take something on or bring it home while this is still thinking, so what is pinned is asked for each time.
  const here = () => s.deal[n] ?? [],
    add = (pin) => {
      s.deal[n] = [...here(), pin];
      s.given++;
      tellOnce(s, pin[0]);
    },
    open = Object.entries(s.deal).flatMap(([k, list]) =>
      list.filter((pin) => isLine(pin) && begun(s, landId(Number(k)), pin))).length;
  s.deal[n] = here().filter((pin) => jobFrom(world, land, pin));
  if (!here().some(isLine) && open < LINES && s.secs >= s.rest) {
    const pin = yield* choose(world, land, hero, s, here(), lines);
    if (pin) add(pin);
  }
  while (s.given < VISIT) {
    // While no line is told here there is one errand more.
    const most = here().some(isLine) ? ERRANDS : ERRANDS + 1;
    if (here().filter((pin) => !isLine(pin) && !isMain(pin)).length >= most) break;
    const pin = yield* choose(world, land, hero, s, here(), errands);
    if (!pin) break;
    add(pin);
  }
  return here();
}

// The next chapter of the main story, as soon as the hero is a match for it. It is looked for in small bites, once at
// every level: finding its hill takes longer than a frame.
export function* chapter(world, hero) {
  const s = storyOf(hero);
  yield* seekHill(world);
  const t = fires.find((x) => !(x.id in s.main)),
    pins = (t && s.deal[t.land]) ?? [];
  if (!t || hero.level < t.from || pins.some(([id]) => id === t.id)) return;
  for (let n = 0; n < TRIES; n++) {
    const T = tell(world, landId(t.land), t, n),
      lv = Math.max(1, Math.min(hero.level + 1, Math.round(T?.danger ?? 1)));
    yield;
    if (!T || T.danger > hero.level + ABOVE || !proven(world, T, lv)) continue;
    s.deal[t.land] = [[t.id, n, 0, -1, lv], ...(s.deal[t.land] ?? [])];
    return;
  }
}

/* What the game asks */

// All jobs of a land for this hero, those on offer and those under way.
export function offersOf(world, land, hero) {
  const work = prepare(world, land, hero);
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}
// The same in small bites, for a hero who is still on his way: what was measured is remembered. A bite takes some
// milliseconds, and nothing is dealt before the last one.
export function* prepare(world, land, hero) {
  const id = known(land);
  if (!village(world, id)?.folk.length) return [];
  yield;
  const pins = yield* pinned(world, id, hero);
  return pins.map((pin) => jobFrom(world, id, pin)).filter(Boolean);
}
// The same without dealing anything: what is pinned to a village just now.
export const dealt = (world, land, hero) =>
  (storyOf(hero).deal[landNumber(known(land))] ?? []).map((pin) => jobFrom(world, known(land), pin)).filter(Boolean);
// The jobs that are under way, wherever their land lies.
export function underway(world, hero) {
  const s = storyOf(hero),
    list = [];
  for (const id of Object.keys(s.open)) {
    const [, n, tale] = id.split(':'),
      pin = s.deal[n]?.find((p) => p[0] === tale),
      job = pin && jobFrom(world, landId(Number(n)), pin);
    // A tale that this version does not know any more ends without a word.
    if (job?.id === id) list.push(job);
    else delete s.open[id];
  }
  return list;
}
// The next steps of tales that have begun and that nobody has taken on yet, wherever their land lies: whoever asks may
// live a village further on.
export function waiting(world, hero) {
  const s = storyOf(hero);
  return Object.entries(s.deal).flatMap(([n, list]) => list.filter((pin) => (pin[2] > 0 || isMain(pin))
    && !(s.open[idOf(landId(Number(n)), pin)] >= 0))
    .map((pin) => jobFrom(world, landId(Number(n)), pin))).filter(Boolean);
}
// A job was taken on: from here on it is under way. Whoever only has to speak with somebody is done already.
export function take(world, hero, q) {
  storyOf(hero).open[q.id] = q.kind === 'visit' || q.kind === 'judge' ? q.need : 0;
}
// It was given up. The tale begins again at the step where it was.
export function drop(world, hero, q) {
  delete storyOf(hero).open[q.id];
}
// A job was brought home, with the number of an answer where one was asked for. Answers the job that has begun by
// itself, or null.
export function finish(world, hero, q, answer = -1) {
  const s = storyOf(hero),
    n = landNumber(q.land),
    pins = s.deal[n] ?? [],
    pin = pins.find((p) => p[0] === q.story),
    t = tales.get(q.story);
  delete s.open[q.id];
  if (!pin || !t) return null;
  if (q.answers) pin[3] = Math.max(0, answer);
  remember(s, q);
  const next = nextStep(t, pin[2], pin[3]);
  if (next >= 0) {
    pin[2] = next;
    const job = jobFrom(world, q.land, pin);
    if (!job?.flows) return null;
    take(world, hero, job);
    return job;
  }
  s.deal[n] = pins.filter((p) => p !== pin);
  s.count++;
  // Whoever took his time over it has only just heard how it ends.
  if (!t.main) tellOnce(s, t.id, 0);
  // Everybody who was in it knows how it ended, and so does the place.
  s.done.push([t.id, n, pin[1], pin[3], s.day]);
  if (s.done.length > MARKS) s.done.splice(s.done.findIndex(([id]) => !tales.get(id)?.line) >>> 0 || 0, 1);
  const { kind } = troubleOf(world, q.land, s),
    fits = t.troubles?.includes(kind);
  relieve(world, q.land, s, t.line ? (fits ? 45 : 20) : fits ? 8 : 5);
  if (t.main) s.main[t.id] = pin[3];
  else if (t.line) s.rest = s.secs + REST;
  return null;
}
// Who has spoken with the hero about work, how often, and when last: { id: [times, day] }.
function remember(s, q) {
  for (const { id, kind } of [q.giver, q.receiver]) if (kind === 'npc'
    && String(id).startsWith('p:')) s.people[id] = [(s.people[id]?.[0] ?? 0) + 1, s.day];
  const all = Object.keys(s.people);
  if (all.length > 200) for (const id of all.sort((a, b) => s.people[a][1] - s.people[b][1]).slice(0,
    50)) delete s.people[id];
}
// Seconds of play go by in a land.
export function passTime(world, hero, land, seconds) {
  const s = storyOf(hero);
  s.secs += seconds;
  s.day = Math.floor(s.secs / DAY);
  s.since += seconds;
  if (s.since < 20) return;
  if (landNumber(known(land)) >= 0) smoulder(world, known(land), s, s.since);
  s.since = 0;
}

/* What stands in the world because of stories */

// The signs of the trouble of a land, and what the hero's own stories have left there: [{ id, look, x, z, yaw }].
export function sceneryOf(world, land, hero) {
  const id = known(land),
    s = storyOf(hero),
    n = landNumber(id),
    list = signsOf(world, id, s);
  for (const [tale, k, count, choice] of s.done) {
    const t = k === n && tales.get(tale),
      T = t && !t.main && tell(world, id, t, count),
      mark = t && ending(t, choice).mark;
    if (!T || !mark) continue;
    const [look, letter] = mark,
      at = T.places[letter];
    if (at) list.push({ id: `m:${n}:${tale}:${count}`, kind: 'sign', look, x: at.x, z: at.z,
      yaw: mixWords(tale, n) % 6, land: id });
  }
  return list;
}

// What the main story has put up stands there for every hero, whether he has been asked or not, and shows for good
// how he ended it. The hill has to be found first (`chapter`).
export function monuments(world, hero) {
  const s = storyOf(hero),
    hill = hillOf(world, true);
  if (!hill) return [];
  return fires.flatMap((t) => {
    const pin = s.deal[t.land]?.find(([id]) => id === t.id),
      at = pin?.[2] ?? 0,
      // A step that is done shows at once, before anybody has heard of it.
      done = pin && s.open[idOf(landId(t.land), pin)] >= (t.steps[at].need ?? 1),
      step = t.id in s.main ? 99 : at + (done ? 1 : 0),
      choice = Math.max(0, s.main[t.id] ?? pin?.[3] ?? 0);
    return Object.entries(t.stands).map(([where, list]) => {
      const { x, z, yaw } = hill[where],
        looks = list.findLast(([from]) => step >= from)[1];
      return { id: `m:${t.id}:${where}`, kind: 'sign', look: Array.isArray(looks) ? looks[choice] : looks, x, z, yaw,
        land: landId(t.land) };
    });
  });
}
