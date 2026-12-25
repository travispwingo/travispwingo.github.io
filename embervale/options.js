// The windows that stop the world: the game menu, the settings, the keys and a page of help.
import { classes } from './realm.js';
import { LAST } from './tables/climb.js';
import { saveWarning } from './heroes.js';
import { $, make, closePanel, message } from './ui.js';
import { levels, volume } from './audio.js';
import { options, setOption, actions, keysOf, keyLabel, bind, resetKeys, stroke, capOf } from './settings.js';

export function optionPages(g, api, kit) {
  const { p } = g;
  const setting = (name, control, about) => {
    const label = make(
      'label.setting',
      null,
      make('span', null, name, about && make('small', null, about)),
      control,
    );
    return label;
  };
  function slider(name, value, min, max, step, change, unit = '%') {
    const shown = make('output', null, value + unit),
      input = make('input', { type: 'range', min, max, step, value });
    input.setAttribute('aria-label', name);
    input.oninput = () => {
      shown.textContent = input.value + unit;
      change(Number(input.value));
    };
    return setting(name, make('span.slider', null, input, shown));
  }
  function toggle(key, name, about) {
    const box = make('input', {
      type: 'checkbox',
      checked: options[key],
      onchange: () => setOption(key, box.checked),
    });
    return setting(name, box, about);
  }
  function choice(name, list, now, pick) {
    const row = make('div.segmented');
    for (const [value, words] of list) {
      const b = make(
        'button',
        {
          onclick() {
            pick(value);
            for (const x of row.children) x.setAttribute('aria-pressed', x === b);
          },
        },
        words,
      );
      b.setAttribute('aria-pressed', now === value);
      row.append(b);
    }
    return make('div.setting', null, make('span', null, name), row);
  }
  const back = (el) => kit.button('Back', () => kit.show('Game menu'), false, el);

  const pages = {
    Sound: () => Object.keys(levels).map((key) => slider(key, levels[key], 0, 100, 1, (n) => volume(key, n))),
    Camera: () => [
      slider('Look speed', options.lookSpeed, 30, 250, 10, (n) => setOption('lookSpeed', n)),
      toggle('invertLook', 'Turn up and down around'),
      toggle('followView', 'View follows the hero', 'It swings back behind you while you run.'),
      toggle('shake', 'Shake with heavy blows'),
      toggle('clickMove', 'Click to walk', 'A click on the ground walks there.'),
    ],
    Screen: () => [
      slider('Size of the interface', options.size, 80, 130, 5, (n) => setOption('size', n)),
      toggle('guide', 'Show the way', 'A sign leads to the quest you follow, and back to whoever gave it.'),
      toggle('plates', 'Names and health over enemies'),
      toggle('names', 'Names over people'),
      toggle('numbers', 'Numbers of a fight'),
      toggle('autoLoot', 'Take all loot at once'),
      choice(
        'Time of day',
        [
          ['auto', 'Natural'],
          ['day', 'Day'],
          ['night', 'Night'],
        ],
        g.clock,
        (value) => {
          g.clock = value;
          try {
            localStorage.setItem('embervale.time', value);
          } catch {}
        },
      ),
    ],
  };
  let page = 'Sound',
    listening = null;
  // Wait for one key or mouse button and give it to an action. Escape gives up, Backspace clears the place.
  function listen(id, place, b, again) {
    listening?.();
    b.textContent = 'Press a key…';
    b.classList.add('listening');
    const heard = (e) => {
      if (e.type === 'pointerdown' && !e.button) return stop();
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Escape') return stop();
      const key = e.key === 'Backspace' || e.key === 'Delete' ? '' : stroke(e);
      if (!key && !['Backspace', 'Delete'].includes(e.key)) return;
      const taken =
        key &&
        actions.flatMap(([, list]) => list).find(([other]) => other !== id && keysOf(other).includes(key));
      bind(id, place, key);
      if (taken) message(taken[1] + ' has lost this key.');
      stop();
    };
    const stop = () => {
      removeEventListener('keydown', heard, true);
      removeEventListener('pointerdown', heard, true);
      listening = null;
      if (b.isConnected) again();
    };
    listening = stop;
    addEventListener('keydown', heard, true);
    addEventListener('pointerdown', heard, true);
  }
  return {
    stop: () => listening?.(),
    'Game menu'(el, warning) {
      el.append(
        make(
          'p' + (warning ? '.error' : '.note'),
          null,
          warning || p.name + ' · Level ' + p.level + ' ' + classes[p.job][0] + ' · ' + g.zone.name,
        ),
      );
      kit.button('Resume', closePanel, true, el);
      kit.button('Settings', () => kit.show('Settings'), false, el);
      kit.button('Keys', () => kit.show('Keys'), false, el);
      kit.button('Controls & help', () => kit.show('Controls'), false, el);
      kit.button('Heroes & Save File', api.saves, false, el);
      kit.button(
        'Return to Main Menu',
        () => {
          // Whoever has read the warning may still go.
          if (g.save() || warning) api.leave();
          else kit.show('Game menu', saveWarning());
        },
        false,
        el,
      );
      el.append(make('a', { href: $('#creator nav a').href }, '‹ Back to Projects'));
    },
    Settings(el) {
      el.append(
        kit.tabs(Object.keys(pages), page, (name) => ((page = name), kit.show('Settings'))),
        make('div.settings', null, pages[page]()),
      );
      back(el);
    },
    Keys(el) {
      const again = () => kit.show('Keys');
      el.append(
        make('p.note', null, 'Choose a place, then press the new key or mouse button. Backspace clears it.'),
      );
      const table = make('div.keys');
      for (const [group, list] of actions)
        table.append(
          make(
            'section',
            null,
            make('h3', null, group),
            list
              .filter(([id]) => p.job === 1 || !/^(pet|Pets)/.test(id))
              .map(([id, name]) => {
                const spell = /^slot(\d)$/.exec(id),
                  row = make(
                    'div.binding',
                    null,
                    make('span', null, spell ? g.spells[spell[1] - 1].name : name),
                  );
                for (const place of [0, 1]) {
                  const b = make('button', null, keyLabel(keysOf(id)[place]) || '–');
                  b.setAttribute('aria-label', name + ', ' + (place ? 'second' : 'first') + ' key');
                  b.onclick = () => listen(id, place, b, again);
                  row.append(b);
                }
                return row;
              }),
          ),
        );
      el.append(table);
      const foot = make('div.pair');
      el.append(foot);
      kit.button('Standard keys', () => (resetKeys(), again()), false, foot);
      back(foot);
    },
    Controls(el) {
      const line = (cap, what) =>
        make(
          'p.key',
          null,
          make(
            'span',
            null,
            []
              .concat(cap)
              .filter(Boolean)
              .map((k) => make('kbd', null, k)),
          ),
          what,
        );
      const of = (...ids) => ids.map(capOf);
      const list = (name, rows) =>
        make(
          'section',
          null,
          make('h3', null, name),
          rows.map((r) => line(...r)),
        );
      el.append(
        make(
          'div.help',
          null,
          list('Moving', [
            [of('forward', 'turnLeft', 'back', 'turnRight'), 'Run and turn'],
            [of('left', 'right'), 'Step aside'],
            [of('jump'), 'Jump'],
            [of('autorun'), 'Keep running'],
            [of('mount'), 'Mount up'],
            [of('hearth'), 'Return home'],
            [['Drag'], 'Look around. With the right button the hero turns too.'],
            [['Wheel'], 'Closer and farther, or pinch'],
          ]),
          list('Fighting', [
            [of('next'), 'Next enemy'],
            [['Click'], 'Select'],
            [['Right click'], 'Attack, talk, loot'],
            [of('slot1', 'slot8'), 'The first eight abilities'],
            [of('slot9', 'slot13'), 'Those from level 22 on'],
            [of('attack'), 'Attack without an ability'],
            [of('potion', 'mana'), 'Potions'],
            [of('interact'), 'Talk, loot, gather, attack'],
            ...(p.job === 1 ? [[of('petAttack', 'petFollow'), 'Send and call your pet']] : []),
          ]),
          list('Windows', [
            [of('Character', 'Bag'), 'Character, bag'],
            [of('Spells', 'Talents'), 'Spells, talents'],
            [of('Quests', 'World map'), 'Quests, map'],
            [of('Crafting', 'Party'), 'Crafting, party'],
            ...(p.job === 1 ? [[of('Pets'), 'Pets']] : []),
            [of('fish'), 'Fish'],
            [of('chat'), 'Chat. /help lists commands.'],
            [of('focus'), 'Step into the windows, then Tab'],
            [['Esc'], 'Close, or game menu'],
          ]),
        ),
        make(
          'p.note',
          null,
          'A gold ! offers a quest. A gold ? is ready to turn in. Touch a quest on screen to travel there, and hold any button to read about it.',
        ),
        make(
          'p.note',
          null,
          'Beyond the gates of the six regions lies a wide land, and you can climb to level ' + LAST + '. ' +
            'Signposts tell the way and its dangers, and a skywing takes you to every village you have walked to.',
        ),
        make(
          'p.note',
          null,
          'No fight has to be finished: run, and most enemies tire of the chase. ' +
            'Nobody follows you into a town, a village or the light of a shrine.',
        ),
        make(
          'p.note',
          null,
          'Travelers and villagers are simulated on this device, where the game also saves. Export a copy before clearing browser data.',
        ),
      );
      back(el);
    },
  };
}
