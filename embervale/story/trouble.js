// What is wrong in a land. Every land has one trouble, one number from 0 to 100 says how bad it is, and four stages
// show it: by what stands about, by what people say, and by who has work to give. It grows only while the hero
// plays, most where he is, and every story he brings to its end makes it smaller.
import { landNumber } from '../world.js';
import { SIGNS, TROUBLES } from '../tables/sayings.js';
import { apart, home, near, placeFor } from './ground.js';
import { dice, mixWords } from './words.js';

export const DAY = 1200; // seconds of play in a day of the stories
const QUIET = 12, // days of peace after a trouble is beaten
  GROWS = 3,
  NEXT_DOOR = 1;
export const STAGES = ['calm', 'uneasy', 'hard', 'dire'];
const kinds = Object.keys(TROUBLES);

// { kind, heat, stage, quiet, broken }: `s` is what the hero remembers of his stories. A land he has not changed yet
// stands as the world made it. No land begins at peace, for its trouble should be seen before it is told.
export function troubleOf(world, land, s) {
  const n = landNumber(land),
    first = world.card(land).trouble,
    [kind, heat, until, broken] = s.trouble[n] ?? [kinds.indexOf(first), 34 + (mixWords('g:' + n, 'heat') % 36), 0, 0],
    quiet = until > s.day;
  return { kind: kinds[kind] ?? first, heat, quiet, broken: !!broken,
    stage: quiet ? 0 : Math.min(3, Math.floor(heat / 25)) };
}
function put(world, land, s, change) {
  const n = landNumber(land),
    was = troubleOf(world, land, s),
    until = s.trouble[n]?.[2] ?? 0;
  let kind = kinds.indexOf(was.kind),
    heat = was.heat + (was.quiet ? 0 : change),
    broken = was.broken ? 1 : 0,
    quiet = until;
  if (heat >= 100) [heat, broken] = [60, 1];
  if (heat <= 0 && !was.quiet) {
    // Beaten. After some days of peace something else begins.
    quiet = s.day + QUIET;
    kind = (kind + 1 + (mixWords('g:' + n, 'next', s.day) % (kinds.length - 1))) % kinds.length;
    heat = 5;
    broken = 0;
  }
  s.trouble[n] = [kind, Math.round(heat * 100) / 100, quiet, broken];
}
// A story came to its end: its land breathes again. `by` is a number of degrees.
export const relieve = (world, land, s, by) => put(world, land, s, -by);
// Time goes by, in seconds of play, for the land the hero is in and for those beside it.
export function smoulder(world, land, s, seconds) {
  put(world, land, s, (GROWS * seconds) / DAY);
  for (const [id] of world.near(land)) if (s.trouble[landNumber(id)]) put(world, id, s, (NEXT_DOOR * seconds) / DAY);
}

// What stands about because of it, as [{ id, look, x, z, yaw, land, view }]: more of it with every stage.
export function signsOf(world, land, s) {
  const { kind, stage, broken } = troubleOf(world, land, s),
    n = landNumber(land),
    list = [];
  const put = (look, wish, k) => {
    const at = placeFor(world, land, wish, n, kind, 'sign', k),
      around = at && { ...at, turn: dice(n, kind, k) * 6 },
      roomy = (q) => list.every((e) => apart(e, q) > 7);
    let [p] = at ? near(world, around, 1, 2.6, land) : [];
    // Two stalls do not stand in each other.
    if (p && !roomy(p)) p = near(world, around, 9, 5, land).find(roomy);
    // `view` is the place on the road that lies nearest, and the way the road runs there.
    if (p) list.push({ id: `t:${n}:${kind}:${k}`, kind: 'sign', look, ...p, land, place: home(n),
      view: at.road && [at.road.x, at.road.z, at.road.dx, at.road.dz] });
  };
  SIGNS[kind].forEach(([from, look, wish], k) => {
    if (stage >= from) put(look, typeof wish === 'string' ? { in: wish } : wish, k);
  });
  if (broken) put('burnt', { in: 'edge' }, 'broken');
  return list;
}
