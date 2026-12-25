// The buttons around the small map: closer, wider, and what it should point out.
import { $, make } from './ui.js';
import { art, tile } from './icons.js';
import { tip } from './tooltip.js';
import { textTip } from './cards.js';
import { clamp, dist, zones } from './realm.js';
import { questbook } from './questbook.js';
import { uncover, behold, memory, find, found } from './discovery.js';
import { stories } from './haunts.js';
import { options, setOption, capOf } from './settings.js';

const spans = [42, 62, 92, 136, 200];
const kinds = [
  ['enemy', 'Enemies', 'skull'],
  ['people', 'Townsfolk', 'banner'],
  ['player', 'Travelers', 'speed'],
  ['herb', 'Herbs', 'herb0'],
  ['ore', 'Ore', 'pick'],
  ['chest', 'Treasure', 'coin'],
];
export const trackIcons = ['eye', 'map', ...kinds.map(([, , icon]) => icon)];
export function surroundings(g, draw, onFound) {
  const { p } = g;
  let last, painted;
  const mini = $('#mini'),
    list = $('#tracks'),
    toggle = $('#mapTrack');
  function zoom(step) {
    const next = clamp(Math.max(0, spans.indexOf(options.span)) + step, 0, spans.length - 1);
    setOption('span', spans[next]);
    $('#mapIn').disabled = next === 0;
    $('#mapOut').disabled = next === spans.length - 1;
    draw(mini);
  }
  zoom(0);
  $('#mapIn').onclick = () => zoom(-1);
  $('#mapOut').onclick = () => zoom(1);
  $('#mapTrack').innerHTML = tile(art('eye'));
  $('#mapOpen').innerHTML = tile(art('map'));
  function open(on) {
    list.hidden = !on;
    toggle.setAttribute('aria-expanded', on);
  }
  open(false);
  list.replaceChildren(
    ...kinds.map(([key, name, icon]) => {
      const b = make('button', { html: tile(art(icon)) }, name);
      b.setAttribute('aria-pressed', options.track.includes(key));
      b.onclick = () => {
        const on = !options.track.includes(key);
        setOption('track', on ? [...options.track, key] : options.track.filter((k) => k !== key));
        b.setAttribute('aria-pressed', on);
        draw(mini);
      };
      return b;
    }),
  );
  toggle.onclick = () => open(list.hidden);
  tip($('#mapIn'), () => textTip('Closer (' + capOf('mapIn') + ')'));
  tip($('#mapOut'), () => textTip('Wider (' + capOf('mapOut') + ')'));
  tip(toggle, () => textTip('Tracking', 'Choose what the small map points out.'));
  tip($('#mapOpen'), () => textTip('World map (' + capOf('World map') + ')'));
  tip($('#pause'), () => textTip('Game menu (Esc)', 'Settings, saving and help.'));
  p.chart ||= memory(p, zones, questbook(zones));
  return {
    // Every few steps the land around the hero goes onto his map.
    update() {
      if (g.dungeon) return;
      g.homecoming();
      if (last && dist(p, last) < 3) return;
      last = { x: p.x, z: p.z };
      if (!g.world?.open || (p.x > -90 && p.x < 450 && p.z > -270 && p.z < 90))
        p.chart = uncover(p.chart, p.x, p.z);
      if (g.world?.open) {
        behold(p, p.x, p.z, g.world);
        // The sheets of the map are painted in quiet moments, so that it opens at once.
        const land = draw.wide.landAt?.(p.x, p.z);
        if (land !== painted) {
          painted = land;
          draw.wide.prepare();
        }
      }
      // Nobody is sent to the places with a story. Whoever comes upon one has it on his map from then on.
      if (g.flight) return;
      stories.forEach((s, n) => {
        const home = zones[s.zone];
        if (found(p.chart, n) || dist(p, { x: home.x + s.x, z: home.z + s.z }) > s.r + 3) return;
        p.chart = find(p.chart, n);
        onFound(s);
      });
    },
    // Says whether it had a list to close.
    close() {
      const was = !list.hidden;
      open(false);
      return was;
    },
    act(id) {
      if (id === 'mapIn') zoom(-1);
      else if (id === 'mapOut') zoom(1);
      else return false;
      return true;
    },
  };
}
