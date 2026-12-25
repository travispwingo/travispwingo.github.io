// The window of the flight trainers: where a skywing may carry the hero. One picture shows the six regions as
// they have always been, the other one the villages out in the wide land that he has walked to.
import { zones } from './realm.js';
import { make, threat } from './ui.js';
import { money } from './items.js';

// `option` and `act` are those of the talk (folk.js).
export function flights({ g, map, option, act }) {
  const { p } = g,
    { wide } = map;
  // Everywhere he could fly to from here, the nearest first.
  const villages = () => (p.known ?? []).filter((id) => id.startsWith('g:') && g.landing(id))
    .map((id) => ({ id, ...g.landing(id) }))
    .filter((v) => v.zone !== g.zone).sort((a, b) => a.cost - b.cost);

  function regions(box) {
    const chart = make('canvas', { className: 'atlas', width: 1080, height: 720 });
    box.append(chart);
    map(chart, true, true);
    for (const z of zones) {
      const here = z === g.zone;
      box.append(make(
        'button' + (here ? '.here' : ''),
        {
          disabled: here,
          onclick: act(() => g.fly(z.id)),
          style: 'left:' + ((z.x + 90) / 5.4).toFixed(1) + '%;top:' + ((z.z + 270) / 3.6).toFixed(1) + '%',
        },
        make('b', null, z.town),
        make(
          'small.' + threat(z.level - p.level),
          null,
          here ? 'You are here' : 'Level ' + z.level + '–' + z.high,
        ),
      ));
    }
  }
  // The part of the parchment on which the hero and all his villages lie. What is not painted yet comes on
  // while one looks.
  function beyond(box, list, goals) {
    const chart = make('canvas', { className: 'atlas', width: 1080, height: 470 }),
      all = [p, ...goals],
      [left, right] = [Math.min, Math.max].map((f) => f(...all.map((e) => e.x))),
      [top, foot] = [Math.min, Math.max].map((f) => f(...all.map((e) => e.z))),
      // Room for the names beside the pins, and for the pins themselves at the upper and the lower edge.
      rim = Math.max(260, (foot - top) * 0.16),
      side = 520;
    box.append(chart);
    wide.begin(chart);
    wide.jump(chart, 'frame', {
      x: left - side, z: top - rim, wide: right - left + side * 2, tall: foot - top + rim * 2,
    });
    while (wide.glide(1));
    const paint = () => {
      if (!chart.isConnected) return;
      map(chart, true);
      if (wide.busy) {
        wide.work(9);
        requestAnimationFrame(paint);
      }
    };
    requestAnimationFrame(paint);
    const lines = new Map();
    for (const v of goals) {
      const { name, level, high } = v.zone,
        about = make('small.' + threat(level - p.level), null, name + ' · Level ' + level + '–' + high),
        line = option(list, 'wing', make('span', null, v.town, about), act(() => g.fly(v.id)));
      line.append(make('em.fare', null, money(v.cost)));
      lines.set(v.id, line);
    }
    // A pin shines with its line in the list, and the other way round.
    requestAnimationFrame(() => {
      if (!chart.isConnected) return;
      for (const v of goals) {
        const spot = map.spot(chart, v),
          line = lines.get(v.id),
          pin = make('button.stud.pin', {
            onclick: act(() => g.fly(v.id)), title: v.town,
            style: 'left:' + (spot.x * 100).toFixed(1) + '%;top:' + (spot.y * 100).toFixed(1) + '%',
          }, '✦');
        pin.setAttribute('aria-label', 'Fly to ' + v.town);
        for (const [a, b] of [[pin, line], [line, pin]]) {
          a.onpointerenter = a.onfocus = () => b.classList.add('lit');
          a.onpointerleave = a.onblur = () => b.classList.remove('lit');
        }
        box.append(pin);
      }
    });
  }

  return function flight(e, el, list) {
    const goals = wide.open ? villages() : [],
      box = make('div.flights'),
      lines = make('div.landings'),
      bar = make('div.segmented'),
      note = make('p.note');
    const choose = (far) => {
      box.replaceChildren();
      lines.replaceChildren();
      for (const b of bar.children) b.setAttribute('aria-pressed', b.dataset.far === String(far));
      if (far) beyond(box, lines, goals);
      else regions(box);
    };
    if (goals.length) {
      for (const [far, words] of [[false, 'The six regions'], [true, 'The wide land']]) {
        const b = make('button', { type: 'button', onclick: () => choose(far) }, words);
        b.dataset.far = far;
        bar.append(b);
      }
      el.append(bar);
    }
    const { cost } = g.landing(g.zone === zones[0] ? 1 : 0);
    note.append('A landing costs ' + money(cost) + ' or more. You have ' + money(p.coin) + '.');
    el.append(box);
    list.prepend(lines);
    list.append(note);
    choose(goals.length > 0 && !!g.afield);
  };
}
