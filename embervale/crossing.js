import { $ } from './ui.js';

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
const tips = [
  'A gold ! marks someone with work for you. A gold ? means they are waiting to reward you.',
  'When light spreads across the ground beneath you, step clear before it fills.',
  'Tab picks the next enemy. Any ability starts your attack.',
  'Flight trainers can carry you to any town in the realm.',
  'H takes you home when the road grows long.',
  'Protect your healer. A party rarely outlives one.',
  'Fallen heroes rise as spirits. Walk back to your body to live again.',
  'Press G beside a lake to try your luck with a line.',
  'M opens the map. Quests you carry are marked on it.',
  'Talents wait under N. A few well placed ranks change how a skill feels.',
  'Dungeons are built for a party. Press O to gather one.',
  'Press R to ride between towns.',
];
let turn = Math.floor(Math.random() * tips.length),
  bar;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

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
  $('#crossing p').textContent = tips[turn++ % tips.length];
  el.hidden = false;
  // The browser moves transforms on a thread of its own, so both keep going while the world is being built.
  bar = $('#crossing .fill').animate([{ transform: 'scaleX(0.02)' }, { transform: 'scaleX(0.93)' }], {
    duration: 3200,
    easing: 'cubic-bezier(.16,.62,.4,1)',
    fill: 'forwards',
  });
  if (!calm.matches)
    $('#crossing .scene').animate([{ transform: 'scale(1.02)' }, { transform: 'scale(1.12)' }], {
      duration: 14000,
      easing: 'ease-out',
      fill: 'forwards',
    });
  await bar.ready;
  await new Promise((resolve) => setTimeout(resolve, 40));
}
export async function liftCurtain() {
  const el = $('#crossing');
  if (el.hidden || el.classList.contains('lifting')) return;
  el.classList.add('lifting');
  const fill = $('#crossing .fill'),
    from = getComputedStyle(fill).transform;
  bar.cancel();
  bar = fill.animate([{ transform: from }, { transform: 'none' }], { duration: 160, fill: 'forwards' });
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
