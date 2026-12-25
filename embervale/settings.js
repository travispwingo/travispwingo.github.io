// What a player sets for this device: options, and which key does what. Heroes are saved elsewhere.
// Nothing here touches the page while loading, so the rules may import it as well.
const store = globalThis.localStorage;
const touch = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
function read(name, fallback) {
  try {
    const value = JSON.parse(store.getItem(name));
    return value && typeof value === 'object' ? value : fallback;
  } catch {
    return fallback;
  }
}
function write(name, value) {
  try {
    store.setItem(name, JSON.stringify(value));
  } catch {}
}

// ——— Options ———
const defaults = {
  // Percent of the usual speed when the view is turned by hand.
  lookSpeed: 100,
  invertLook: false,
  // The view swings back behind a hero on the move.
  followView: true,
  shake: true,
  // A finger has no second button, so on touch a tap on the ground walks there.
  clickMove: touch,
  autoLoot: false,
  // Names and health bars over enemies, names over people, and the numbers of a fight.
  plates: true,
  names: true,
  numbers: true,
  // Percent.
  size: 100,
  // What the small map points out, and how many metres it shows from edge to edge.
  track: ['enemy', 'people', 'player', 'herb', 'ore', 'chest'],
  span: 92,
  // Whether the way to the followed quest is shown in the world and on the maps.
  guide: true,
};
const saved = read('embervale.options', {});
export const options = { ...defaults };
for (const key in defaults) {
  const value = saved[key];
  if (Array.isArray(defaults[key]) ? Array.isArray(value) : typeof value === typeof defaults[key])
    options[key] = value;
}
const listeners = new Set();
export function setOption(key, value) {
  options[key] = value;
  // Only what differs is kept, so better defaults reach everybody else later.
  write(
    'embervale.options',
    Object.fromEntries(
      Object.entries(options).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(defaults[k])),
    ),
  );
  for (const fn of listeners) fn(key, value);
}
// Hear about changes until the signal ends.
export function onOption(fn, signal) {
  listeners.add(fn);
  signal?.addEventListener('abort', () => listeners.delete(fn));
}

// ——— Keys ———
// Each action has a name for the page of keys and up to two keys of its own.
export const actions = [
  [
    'Moving',
    [
      ['forward', 'Run forward', 'w', 'arrowup'],
      ['back', 'Step backward', 's', 'arrowdown'],
      ['turnLeft', 'Turn left', 'a', 'arrowleft'],
      ['turnRight', 'Turn right', 'd', 'arrowright'],
      ['left', 'Sidestep left', 'q'],
      ['right', 'Sidestep right', 'e'],
      ['jump', 'Jump', 'space'],
      ['autorun', 'Run on', 'numlock', 'mouse3'],
      ['sit', 'Sit down', 'x'],
      ['mount', 'Mount up', 'r'],
      ['hearth', 'Return home', 'h'],
    ],
  ],
  [
    'Fighting',
    [
      ['next', 'Next enemy', 'tab'],
      ['previous', 'Previous enemy', 'shift+tab'],
      ['attack', 'Attack', 't'],
      ['interact', 'Talk, loot, use', 'f'],
      ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ['slot' + n, 'Ability ' + n, String(n)]),
      ...[1, 2, 3, 4, 5].map((n) => ['slot' + (n + 8), 'Ability ' + (n + 8), 'shift+' + n]),
      ['potion', 'Health potion', '9'],
      ['mana', 'Clearwater potion', '0'],
      ['fish', 'Fish', 'g'],
    ],
  ],
  [
    'Company',
    [
      ['self', 'Select yourself', 'f1'],
      ...[1, 2, 3, 4].map((n) => ['friend' + n, 'Select companion ' + n, 'f' + (n + 1)]),
      ['petAttack', 'Pet: attack', 'shift+t'],
      ['petFollow', 'Pet: follow', 'shift+f'],
      ['petStay', 'Pet: stay', 'shift+g'],
      ['petGrowl', 'Pet: bristle', 'shift+r'],
      ['chat', 'Chat', 'enter'],
      ['command', 'Chat command', '/'],
    ],
  ],
  [
    'Windows',
    [
      ['Character', 'Character', 'c'],
      ['Bag', 'Bag', 'b'],
      ['Spells', 'Spells', 'k'],
      ['Talents', 'Talents', 'n'],
      ['Quests', 'Quests', 'l'],
      ['World map', 'World map', 'm'],
      ['Crafting', 'Crafting', 'j'],
      ['Party', 'Party', 'o'],
      ['Pets', 'Pets', 'p'],
      ['Controls', 'Controls', '?'],
      ['focus', 'Step into a window', 'f6'],
    ],
  ],
  [
    'View',
    [
      ['zoomIn', 'Closer', '='],
      ['zoomOut', 'Farther', '-'],
      ['mapIn', 'Small map: closer', '.'],
      ['mapOut', 'Small map: wider', ','],
      ['guide', 'Show or hide the way', 'y'],
      ['plates', 'Show or hide enemy names', 'v'],
    ],
  ],
];
const standard = Object.fromEntries(
  actions.flatMap(([, list]) => list.map(([id, , ...keys]) => [id, [keys[0] || '', keys[1] || '']])),
);
const bindings = structuredClone(standard);
const own = Object.entries(read('embervale.keys', {})).filter(([id, keys]) => id in bindings && Array.isArray(keys));
for (const [id, keys] of own) bindings[id] = [0, 1].map((i) => String(keys[i] || ''));
// What came to the game later never takes a key that somebody has given to something else.
const given = new Set(own.flatMap(([id]) => bindings[id]).filter(Boolean));
for (const id in bindings)
  if (!own.some(([mine]) => mine === id)) bindings[id] = bindings[id].map((k) => (given.has(k) ? '' : k));
let index;
const lookup = () =>
  (index ??= new Map(
    Object.entries(bindings).flatMap(([id, keys]) => keys.filter(Boolean).map((k) => [k, id])),
  ));
// One name for each key, whatever the keyboard's language or the state of Shift: 'w', '1', 'shift+t', 'f6'.
export function stroke(e) {
  if (/^(pointer|mouse)/.test(e.type)) return 'mouse' + [1, 3, 2, 4, 5][e.button];
  if (e.ctrlKey || e.metaKey || e.altKey) return '';
  // Digits go by their place, since many keyboards need Shift for them. The two signs of the chat do not.
  const digit = !'/?'.includes(e.key) && /^Digit(\d)$/.exec(e.code || '');
  const name = digit ? digit[1] : e.key === ' ' ? 'space' : e.key.toLowerCase();
  if (['shift', 'control', 'alt', 'meta', 'dead', 'unidentified'].includes(name)) return '';
  // Signs already carry their Shift. Letters, digits and named keys say it aloud.
  return (e.shiftKey && (digit || name.length > 1 || /\p{L}/u.test(name)) ? 'shift+' : '') + name;
}
// What a key press asks for. A held Shift does not get in the way of running. Escape always means the same.
export function actionOf(e) {
  const key = stroke(e);
  if (key === 'escape') return 'menu';
  return lookup().get(key) || lookup().get(key.replace('shift+', '')) || '';
}
export const keysOf = (id) => bindings[id] || [];
export function bind(id, place, key) {
  for (const [other, keys] of Object.entries(bindings))
    bindings[other] = keys.map((k, i) => (key && k === key && !(other === id && i === place) ? '' : k));
  bindings[id][place] = key;
  keep();
}
export function resetKeys() {
  Object.assign(bindings, structuredClone(standard));
  keep();
}
function keep() {
  index = null;
  write(
    'embervale.keys',
    Object.fromEntries(Object.entries(bindings).filter(([id, keys]) => keys.join() !== standard[id].join())),
  );
  for (const fn of listeners) fn('keys');
}
const labels = {
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  escape: 'Esc',
  numlock: 'Num Lock',
  mouse3: 'Middle button',
  mouse4: 'Fourth button',
  mouse5: 'Fifth button',
  pageup: 'Page Up',
  pagedown: 'Page Down',
};
// A key as it is written on a button: 'W', 'Shift T', '↑'.
export function keyLabel(key) {
  if (!key) return '';
  if (key.startsWith('shift+')) return 'Shift ' + keyLabel(key.slice(6));
  return labels[key] || key.replace(/^./, (x) => x.toUpperCase());
}
export const capOf = (id) => keyLabel(keysOf(id).find(Boolean));
