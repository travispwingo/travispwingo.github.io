// Makes jobs out of a tale: who asks, where it is, what stands there and what is said. A tale is written by hand
// (tables/errands.js, story/lines/) and knows its people and places only by letters; here it gets those of one
// village. The same tale in the same village with the same number is always the same story.
import { landNumber } from '../world.js';
import { errandShare } from '../tables/climb.js';
import { species } from '../tables/foes.js';
import { habitats, herbNames } from '../tables/habitats.js';
import { FAMILIES, GIANTS } from '../tables/sayings.js';
import { castOf, introduce } from './cast.js';
import { apart, home, near, neighbour, placeFor, roadName, village, walks } from './ground.js';
import { capital, dice, fill, mixWords, pick, shuffled, spelt, withA } from './words.js';

// The twelve kinds of step: what the rules count, what it pays next to a plain fight, and how it is told in the
// list on the screen when the tale has no better word.
export const KINDS = {
  slay: { kind: 'kill', pay: 1, fight: true, short: 'defeated' },
  hunt: { kind: 'kill', pay: 1.5, fight: true, short: 'defeated' },
  trophy: { kind: 'drop', pay: 1.1, fight: true, short: 'collected' },
  gather: { kind: 'spot', pay: 0.8, verb: 'Pick', short: 'gathered' },
  deliver: { kind: 'visit', pay: 0.9, short: 'delivered' },
  scout: { kind: 'reach', pay: 0.7, short: 'seen' },
  search: { kind: 'spot', pay: 0.8, verb: 'Search', short: 'searched' },
  light: { kind: 'spot', pay: 0.7, verb: 'Light', short: 'lit' },
  mend: { kind: 'spot', pay: 0.7, verb: 'Mend', short: 'mended' },
  tend: { kind: 'spot', pay: 0.7, verb: 'Tend', short: 'tended' },
  hear: { kind: 'visit', pay: 0.35, short: 'heard' },
  judge: { kind: 'judge', pay: 0.5, short: 'decided' },
};
export const pay = (lv, share = 1) => ({
  xp: Math.round((120 + lv * 34) * share),
  coin: Math.round((9 + lv * 3) * share),
});
// What a finished line and a dangerous errand leave in the hero's hands: a piece to choose, as in questbook.js.
function gift(lv, q, ...words) {
  const [a, b] = shuffled([0, 1, 2, 3, 5, 6, 7, 8, 9], ...words);
  return [{ s: a, l: lv + 1, q, a: 1 + (mixWords(...words, 'a') % 6) },
    { s: b, l: lv + 1, q, a: 1 + (mixWords(...words, 'b') % 6) }];
}
const inVillage = new Set(['cellar', 'board', 'shrine', 'post', 'inn', 'square', 'house', 'edge']);
// A tale that never leaves the village can be told to anybody, however strong the land around it is.
export const homely = (tale) =>
  !tale.foe && !tale.beast && Object.values(tale.places ?? {}).every((p) => inVillage.has(p.in ?? p)) &&
  !Object.values(tale.cast ?? {}).some((c) => c.next);

/* Casting */

const suits = (part, f) =>
  (!part.voice || part.voice.includes(f.temper)) && (!part.roles || part.roles.includes(f.role))
    && !part.not?.includes(f.role) &&
  (part.woman === undefined || part.woman === f.woman);
// Everybody who has a part in it: the one who asks (a), then the others. Null when nobody fits.
function casting(world, land, tale, n) {
  const folk = castOf(village(world, land)),
    parts = Object.entries(tale.cast ?? { a: {} }).sort((x, y) => (x[0] === 'a' ? -1 : y[0] === 'a' ? 1 : 0)),
    who = {},
    far = {};
  const free = (f) => f && !Object.values(who).includes(f);
  const [, first] = parts[0];
  for (const a of shuffled(folk.filter((f) => free(f) && suits(first, f)), land, tale.id, n, 'a')) {
    who.a = a;
    let whole = true;
    for (const [key, part] of parts.slice(1)) {
      let one = null;
      if (part.next) {
        const next = neighbour(world, land, dice(land, tale.id, n));
        if (next) {
          one = shuffled(castOf(village(world, next.id)), land, tale.id, n, key).find((f) => suits(part, f));
          far[key] = next.id;
        }
      } else if (part.tie) {
        const f = folk[a.tie?.to];
        one = f && (part.tie === true || part.tie.includes(a.tie.kind)) && free(f) && suits(part, f) ? f : null;
      } else one = shuffled(folk.filter((f) => free(f) && suits(part, f)), land, tale.id, n, key)[0];
      if (!one) {
        whole = false;
        break;
      }
      who[key] = one;
    }
    if (whole) return { who, far };
    for (const key of Object.keys(who)) delete who[key];
  }
  return null;
}
// Who is to be fought: something that lives in this kind of land, and best at this kind of place.
const ILKS = {
  any: () => true,
  beast: (s) => s.type === 'beast',
  dead: (s) => s.type === 'undead',
  odd: (s) => s.type !== 'beast' && s.type !== 'humanoid',
};
function foeFor(world, land, want, at, ...words) {
  const h = habitats[world.card(land).kind];
  if (want === 'folk') return h.folk[mixWords(...words) % 2];
  if (want === 'elder') return pick(h.elders, ...words);
  const fits = ([who, , , , hours]) => (ILKS[want] ? !hours && ILKS[want](species[who]) : FAMILIES[want].includes(who)),
    here = (h.foes[at.kind] ?? h.foes.meadow).filter(fits),
    list = here.length ? here : Object.values(h.foes).flat().filter(fits);
  return list.length ? pick(list, ...words)[0] : null;
}

/* One telling of a tale */

const tellings = new WeakMap();
const keep = (world) => {
  if (!tellings.has(world)) tellings.set(world, { tellings: new Map(), jobs: new Map() });
  return tellings.get(world);
};
// Everything a tale needs in this land, or null when it cannot be told here. `danger` is the level of the strongest
// that the hero will meet, or of the land he is sent to.
export function tell(world, land, tale, n) {
  const { tellings: kept } = keep(world),
    key = [land, tale.id, n].join(':');
  if (kept.has(key)) return kept.get(key);
  const card = world.card(land),
    place = village(world, land),
    num = landNumber(land),
    cast = casting(world, land, tale, n);
  if (!place || !cast) return null;
  const told = { town: place.name, land: card.name, giant: GIANTS[world.giants?.[num]?.plan] ?? 'the old landmark' },
    places = {};
  for (const [letter, wish] of Object.entries(tale.places ?? {})) {
    const w = typeof wish === 'string' ? { in: wish } : { ...wish };
    if (w.to) w.to = landNumber(cast.far[w.to]);
    if (w.of) w.of = cast.who[w.of].house;
    const p = placeFor(world, land, w, num, tale.id, n, letter);
    if (!p || (!tale.stands && Object.values(places).some((q) => apart(p, q) < 14))) return null;
    places[letter] = p;
    Object.assign(told, { [letter]: p.at, [letter + '.dir']: p.dir });
    if (p.road) told[letter + '.to'] = p.road.to < 0 ? 'Bellwick' : world.card('g:' + p.road.to).town;
  }
  for (const [letter, f] of Object.entries(cast.who)) {
    introduce(told, letter, f);
    told[letter + '.town'] = cast.far[letter] ? village(world, cast.far[letter]).name : place.name;
    if (cast.far[letter]) told[letter + '.road'] = roadName(world, landNumber(cast.far[letter]));
  }
  // People of the six regions have a town of their own.
  for (const [letter, f] of Object.entries(tale.hearts ?? {})) introduce(told, letter, f);
  let foe = null,
    beast = null,
    danger = 0;
  for (const id of Object.values(cast.far)) danger = Math.max(danger, world.card(id).low);
  if (tale.foe) {
    const at = places[tale.foe.at];
    foe = foeFor(world, land, tale.foe.who, at, num, tale.id, n);
    if (!foe) return null;
    danger = Math.max(danger, world.level(at.x, at.z));
    const s = species[foe];
    Object.assign(told, { foe: lower(s.name), foes: lower(s.plural), 'foe.a': withA(lower(s.name)) });
  }
  if (tale.beast) {
    const at = places[tale.beast.at];
    beast = { species: foeFor(world, land, tale.beast.who ?? 'elder', at, num, tale.id, n),
      name: fill(tale.beast.name, told) };
    // An old wolf walks alone, also through lands where his people do not live.
    if (FAMILIES[tale.beast.who]) beast.species ??= pick(FAMILIES[tale.beast.who], num, tale.id, n);
    if (!species[beast.species]) return null;
    danger = Math.max(danger, world.level(at.x, at.z) + 1);
    told.beast = beast.name;
  }
  const herb = habitats[card.kind].herb[0];
  Object.assign(told, { herb: herbNames[herb].toLowerCase() });
  // People of the tale who live nowhere but in it.
  const extras = {};
  for (const [letter, x] of Object.entries(tale.extras ?? {})) {
    const at = places[x.at],
      [spot] = near(world, { ...at, turn: dice(key, letter) * 6 }, 1, x.off ?? 1.6, land);
    if (!spot) return null;
    const { name, called, known = 0, garb = 'Wanderer', role = '', race = 0, woman = false, small, sits, ghost, hums,
      from = 0, to = 99 } = x;
    extras[letter] = { id: `q:${num}:${tale.id}:${n}:${letter}`, kind: 'npc', name, role, garb, race, woman, small,
      sits, ghost, hums,
      ...spot, land, from, to, called, known };
    introduce(told, letter, extras[letter]);
  }
  const telling = { key, tale, n, land, num, danger, told, places, who: { ...cast.who, ...tale.hearts, ...extras },
    far: cast.far, foe, beast, herb,
    extras };
  kept.set(key, telling);
  return telling;
}
const PROPER = /^(The|Red|Ash|Fen|Frost(?! [a-z])|Barrow|Reach|Amber [A-Z]|Violet)/;
const lower = (name) => (PROPER.test(name) ? name : name[0].toLowerCase() + name.slice(1));
// The name of a thing inside a sentence: 'the broken fence', 'half a cheese', 'Perrin’s stone'.
const within = (name) =>
  /^(The|An?|Half a) /.test(name) ? name[0].toLowerCase() + name.slice(1) : /’s /.test(name) ? name : 'the ' + lower(name);

/* One step of it */

// A step that belongs to one answer only is left out after the others.
export const stepOf = (tale, i, choice) => {
  const step = tale.steps[i];
  return step && (step.if === undefined || step.if === choice) ? step : null;
};
export function nextStep(tale, i, choice) {
  for (let k = i + 1; k < tale.steps.length; k++) if (stepOf(tale, k, choice)) return k;
  return -1;
}
const lastStep = (tale, i, choice) => {
  for (let k = i - 1; k >= 0; k--) if (stepOf(tale, k, choice)) return k;
  return -1;
};
// What the list on the screen calls a place that waits for the hero.
const SPOTS = { wood: 'the wood', field: 'the meadow', road: 'the road', shore: 'the bank', view: 'the lookout',
  edge: 'the gardens', cellar: 'the cellar', board: 'the board', shrine: 'the shrine', square: 'the square',
  house: 'the house', camp: 'the camp', tor: 'the top', door: 'the top', slope: 'the path', yard: 'the hut' };
// A step that begins or ends where the work is has a thing in the place of a person.
const nobody = (T, at, id, name) => ({ kind: 'spot', id: id + ':end', name, x: at.x, z: at.z, land: T.land,
  place: home(T.num) });
// What the key does to a thing, as the button says it: 'Mend the broken fence', but 'Bind the leg'.
const LOOSE = /^\S+$| (at|under|up|down|in|out|over)$/;
const label = (verb, name) => (LOOSE.test(verb) ? `${verb} ${within(name)}` : verb);
// Nobody has a name over his head before the hero has heard it.
const named = (f, i) => (i < f.known ? { ...f, name: f.called } : f);
const somebody = (T, letter, i) => {
  const f = T.who[letter],
    land = T.far[letter] ?? T.land,
    // A list says 'Return to the Girl with a Jar', though 'Girl with a Jar' stands over her head.
    { id, role, x, z, name } = i < f.known ? { ...f, name: 'the ' + f.called } : f;
  if (typeof id === 'number') return { kind: 'npc', id, name, role, x, z, zone: 0, place: 'h:0:town' };
  return { kind: 'npc', id, name, role, x, z, land, place: home(landNumber(land)) };
};
// Where a step begins that nobody asks for: where the last one ended, at its place or beside whoever heard of it.
function follows(T, i, choice, id) {
  const k = lastStep(T.tale, i, choice),
    { at, to, by = 'a' } = T.tale.steps[k] ?? {};
  return at || k < 0 ? nobody(T, T.places[at ?? T.tale.steps[i].at], id, 'the place') : somebody(T, to ?? by ?? 'a', k);
}
// The job of step `i`, in the shape that the head of offers.js describes. `lv` is the level it pays for.
export function jobOf(world, T, i, choice, lv) {
  const { jobs } = keep(world),
    { tale, told, places, num } = T,
    id = `e:${num}:${tale.id}:${T.n}:${i}`,
    key = id + ':' + choice + ':' + lv;
  if (jobs.has(key)) return jobs.get(key);
  const s = tale.steps[i],
    K = KINDS[s.do],
    at = places[s.at],
    last = nextStep(tale, i, choice) < 0,
    need = s.do === 'hunt' ? 1 : (s.need ?? 1),
    say = (text, more = {}) => text && fill(text, { ...told, ...more, n: spelt(need), count: need }),
    giver = s.by === undefined ? 'a' : s.by,
    receiver = s.to === undefined ? giver ?? 'a' : s.to,
    share = K.pay * (last && tale.line ? 1.6 : 1),
    thing = s.thing ? say([].concat(s.thing)[0], { herb: told.herb }) : T.beast
      && s.do === 'hunt' ? T.beast.name : 'place';
  const q = {
    id, land: T.land, zone: T.land, level: lv, story: tale.id, work: s.do, nth: i, name: say(s.name ?? tale.name),
    kind: K.kind, need, short: s.short ?? K.short, task: say(s.task),
    brief: say(s.brief) ?? '', thanks: say(s.thanks) ?? '',
    after: null, gift: null, ...pay(lv, share),
    giver: giver ? somebody(T, giver, i) : follows(T, i, choice, id),
    receiver: receiver ? somebody(T, receiver, i) : nobody(T, at, id,
      s.thing ? within(thing) : SPOTS[at.kind] ?? 'the place'), spots: [], props: [], flows: !giver,
  };
  q.role = q.giver.role ?? '';
  // A line has a name of its own, and its parts are counted along the way that was chosen.
  if (tale.line) {
    const parts = tale.steps.flatMap((_, k) => (stepOf(tale, k, Math.max(0, choice)) ? [k] : []));
    Object.assign(q, { tale: tale.line, step: parts.filter((k) => k <= i).length, steps: parts.length });
  }
  if (last && tale.line) q.gift = gift(lv, 3, id);
  else if (s.do === 'hunt') q.gift = gift(lv, 2, id);
  else if (last && !tale.line && mixWords(id, 'pack') % 3 === 0) q.pack = pick([['bread', 4], ['feast', 1],
    ['potion', 2]], id);
  if (s.answers) {
    q.ask = say(s.ask);
    q.answers = s.answers.map((x) => ({ say: say(x.say), cost: say(x.cost), end: say(x.end) }));
  }
  if (at) q.spots.push({ x: at.x, z: at.z, r: q.kind === 'reach' ? Math.max(9, at.r) : Math.max(at.r, 6), what: at.at });
  if (q.kind === 'spot') {
    const looks = [].concat(s.look),
      names = [].concat(s.thing),
      wide = s.apart ?? (at.r > 10 ? 6.5 : 2.4);
    q.props = near(world, { ...at, turn: dice(id, 'turn') * 6 }, need, wide, T.land).map((p, k) => {
      const name = say(names[k % names.length], { herb: capital(told.herb) }),
        look = looks[k % looks.length];
      // Only what is picked is gone afterwards. What was looked at stays where it is.
      return { id: `q:${id}:${k}`, kind: 'spot', errand: id, nth: k, look,
        then: s.then ?? (s.do === 'gather' ? null : look), lasts: s.lasts ?? 99, name,
        label: label(s.verb ?? K.verb, name), says: say(s.says?.[k % s.says.length]) ?? '', ...p, land: T.land,
          herb: T.herb };
    });
    q.need = Math.min(need, q.props.length);
    if (need > 1 && q.need !== need) return null;
  } else if (s.do === 'slay' || s.do === 'trophy') {
    q.targets = [T.foe];
    if (s.do === 'trophy') q.trophy = say(s.trophy);
    const level = Math.round(world.level(at.x, at.z)),
      many = need + 3,
      around = { ...at, turn: dice(id, 'turn') * 6 },
      // A beginner meets them one by one. Later they come in pairs that stand together, with room to the next pair,
      // so that one sees whom one is about to wake.
      pairs = level < 9 ? [] : near(world, around, Math.ceil(many / 2), 12, T.land).map((p) =>
        [p, near(world, p, 4, 4.4, T.land).find((m) => apart(m, p) < 7 && walks(world, at, m))].filter(Boolean)),
      posts = pairs.flat().length >= many - 1 ? pairs
        : near(world, around, many, level < 9 ? 11.5 : 7.5, T.land).map((p) => [p]);
    q.props = posts.flatMap((pair, n) => pair.map((p) => ({ kind: 'enemy', errand: id, species: T.foe,
      name: species[T.foe].name, rank: 'normal', level, pack: `${id}:${n}`, ...p, land: T.land })))
      .slice(0, many).map((p, k) => ({ id: `q:${id}:${k}`, ...p }));
    if (q.props.length < need) return null;
  } else if (s.do === 'hunt') {
    const level = Math.round(world.level(at.x, at.z)) + 1;
    q.targets = [T.beast.species];
    q.elite = q.own = true;
    q.props = [{ id: `q:${id}:0`, kind: 'enemy', errand: id, species: T.beast.species, name: T.beast.name,
      rank: 'rare', level, named: true,
      x: at.x, z: at.z, yaw: dice(id) * 6, land: T.land }];
  }
  q.props = q.props.concat(Object.values(T.extras).filter((x) => x.from <= i && i <= x.to).map((x) => named(x, i)));
  if (s.also) q.props.push(...s.also.map(([look, letter], k) => {
    const [p] = near(world, { ...places[letter], turn: k * 1.3 + 0.4 }, 1, 3.4, T.land);
    return p && { id: `q:${id}:s${k}`, kind: 'sign', look, ...p, land: T.land };
  }).filter(Boolean));
  // An errand without a fight pays by the way walked, there and back, and by what there is to do.
  if (!K.fight) {
    const { giver: a, receiver: b, spots: [c] } = q,
      way = (u, v) => Math.hypot(u.x - v.x, u.z - v.z),
      metres = c ? way(a, c) + way(c, b) : way(a, b),
      share = errandShare(metres, q.kind === 'visit' ? 1 : need, lv);
    Object.assign(q, pay(lv, share * (last && tale.line ? 1.6 : 1)));
  }
  jobs.set(key, q);
  return q;
}
// Whether every step can be done, whatever is chosen: there is room for all that it needs, and it is not too hard.
export function proven(world, T, lv) {
  const choices = T.tale.steps.flatMap((s) => s.answers?.map((_, c) => c) ?? []);
  for (const c of choices.length ? choices : [-1])
    for (let i = 0; i >= 0; i = nextStep(T.tale, i, c)) if (!jobOf(world, T, i, c, lv)) return false;
  return true;
}
