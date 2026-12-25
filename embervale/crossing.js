import { $ } from './ui.js';
import { capOf } from './settings.js';
import { LAST } from './tables/climb.js';

// A painted curtain hides the work of building the world, and falls again at every dungeon door.
// Each place crops one of the two panoramas and washes it in its own light:
// painting, place along it, wash, strength and how the two mix.
const scenes = [
  ['horizon', 12, '#e8a24a', 0.16],
  ['horizon', 47, '#d9691b', 0.5],
  ['horizon', 90, '#1d8468', 0.62],
  ['horizon', 63, 'linear-gradient(#5a1a1c, #e0561c 48%, #7a1c10)', 0.94, 'multiply'],
  ['moonrise', 14, '#8f3fd6', 0.42],
  ['horizon', 98, '#4aa3ee', 0.58],
  ['moonrise', 96, '#17805a', 0.62],
  ['horizon', 63, 'linear-gradient(#1c0a10, #b8370c 46%, #ff8a24 62%, #3a0c08)', 1, 'multiply'],
  ['moonrise', 62, '#45aefc', 0.36],
];
// Words in braces are the names of actions, and turn into the key of the moment.
const tips = [
  'A gold ! marks someone with work for you. A gold ? means they are waiting to reward you.',
  'When light spreads across the ground beneath you, step clear before it fills.',
  '{next} picks the next enemy. Any ability starts your attack.',
  'Hold the right mouse button to turn as you run. Hold both to run without a key.',
  '{left} and {right} step aside without turning your back on anybody.',
  '{autorun} keeps you running while you look around.',
  'Food heals quickly, but only while nobody is fighting you.',
  'Every key can be changed under Settings.',
  'Flight trainers can carry you to any town in the realm.',
  '{hearth} takes you home when the road grows long.',
  'Protect your healer. A party rarely outlives one.',
  'Fallen heroes rise as spirits. Walk back to your body to live again.',
  'Press {fish} beside a lake to try your luck with a line.',
  '{World map} opens the map. Quests you carry are marked on it.',
  'Talents wait under {Talents}. A few well placed ranks change how a skill feels.',
  'Dungeons are built for a party. Press {Party} to gather one.',
  'Press {mount} to ride between towns.',
  'No fight has to be finished. Run, and most enemies tire of the chase.',
  'Nobody follows you into a town, a village or the light of a shrine.',
  'Beyond the gates of the six regions lies a wide land, with villages and work along every road.',
  'Signposts at the forks name the next village, how far it is, and in red how dangerous it grows there.',
  'You can climb to level ' + LAST + '. The lands far from Bellwick are waiting for you.',
  'A skywing takes you to every village you have walked to.',
];
let turn = Math.floor(Math.random() * tips.length),
  bar,
  filled = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// The next tip in turn. One about a key that the player has taken away is passed over.
function tip() {
  const named = /\{(.+?)\}/g,
    usable = tips.filter((words) => [...words.matchAll(named)].every(([, id]) => capOf(id)));
  return usable[turn++ % usable.length].replace(named, (_, id) => capOf(id));
}
export async function lowerCurtain(place, race) {
  const el = $('#crossing'),
    [art, along, wash, strength, blend = 'color'] = scenes[place.id];
  if (!el.hidden && !el.classList.contains('lifting')) return;
  el.getAnimations().forEach((a) => a.cancel());
  el.classList.remove('lifting');
  el.dataset.art = art;
  el.dataset.race = race;
  const look = { along: along + '%', wash, strength, blend, offset: (race * 100) / 3 + '%' };
  for (const key in look) el.style.setProperty('--' + key, look[key]);
  $('#crossing h2 span').textContent = place.name;
  $('#crossing small').textContent = 'Level ' + place.level + '–' + place.high;
  curtainSays(tip());
  el.hidden = false;
  filled = 0;
  fillCurtain(0.03);
  if (!calm.matches)
    $('#crossing .scene').animate([{ transform: 'scale(1.02)' }, { transform: 'scale(1.12)' }], {
      duration: 14000,
      easing: 'ease-out',
      fill: 'forwards',
    });
  await new Promise((resolve) => setTimeout(resolve, 60));
}
// Put other words on the curtain, and let a click on them load the page again if nothing else helps.
export function curtainSays(words, reload = false) {
  const el = $('#crossing');
  $('#crossing p').textContent = words;
  el.onclick = reload ? () => location.reload() : null;
  el.style.cursor = reload ? 'pointer' : '';
}
// Show how much of the work is done, 0 to 1. The browser moves transforms on a thread of its own, so the bar glides
// from one step to the next while the world is being built.
export function fillCurtain(share) {
  if (share <= filled || $('#crossing').hidden) return;
  const fill = $('#crossing .fill'),
    from = filled ? getComputedStyle(fill).transform : 'scaleX(0)';
  filled = share;
  bar?.cancel();
  bar = fill.animate([{ transform: from }, { transform: 'scaleX(' + share + ')' }], {
    duration: 280,
    easing: 'ease-out',
    fill: 'forwards',
  });
}
export async function liftCurtain() {
  const el = $('#crossing');
  if (el.hidden || el.classList.contains('lifting')) return;
  el.classList.add('lifting');
  fillCurtain(1);
  const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 140, easing: 'ease-in' });
  try {
    await fade.finished;
  } catch {
    // Another crossing began before this one had faded.
    return;
  }
  el.hidden = true;
  el.classList.remove('lifting');
}
