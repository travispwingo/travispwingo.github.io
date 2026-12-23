// What people say, the commands a player can type, and the window at the lower left that shows it all.
// The rules import this file too, so nothing here touches the page before chat() is called.
import { zones, dist } from './realm.js';
import { saveWarning } from './heroes.js';
import { battleLog } from './battlelog.js';
import { gear } from './items.js';

// All channels are local to this simulation. Keep NPC lines tied to their actual roles.
function dialogue(g, e) {
  const z = zones[e.zone] || zones[0];
  const lines = {
    Warden: [
      'Keep to the road beyond the gate.',
      z.town + ' needs a steady hand.',
      'Tracks outside the gate again.',
    ],
    Herbalist: [
      'Fresh ' + z.herb + ' in the meadow today.',
      'Gather the blossoms, leave the roots.',
      'Mind the bees in the long grass!',
    ],
    Pathfinder: ['A beacon lies northwest of town.', 'Watch the ridgeline on your way back.'],
    'Flight trainer': [
      'Saddled and ready! Five coins a flight.',
      'The wind is fair for flying.',
      'Keep your feet in the stirrups!',
    ],
    'Fishing trainer': ['Silverfin are biting at the pond.', 'Wait for the splash before you reel in.'],
    'Stable master': ['Brush your mare before a long ride.', 'Fresh hay for the coursers!'],
    Quartermaster: ['Buying spare gear!', 'Stock up on potions before you go.'],
    Innkeeper: ['Bread’s hot, beds are dry!', 'Rest a while. The road will wait.'],
    Blacksmith: ['Bring me ore and I will show you something.', 'Mind the sparks!'],
    Captain: ['There is a camp out there with our name on its list.', 'Volunteers? Anyone? You there!'],
    tank: ['Stay behind me.', 'I will hold them.'],
    healer: ['Try not to stand in the fire.', 'I have you.'],
    damage: ['Point me at something.', 'Mine! That one is mine!'],
    traveler: [
      'Anyone seen a spirit beast?',
      'Heading to ' + zones[(z.id + 1) % zones.length].town + '!',
      'Meet you at the shrine.',
      'I found a chest!',
      'Anyone fishing?',
      'Taking the long way home.',
      'Watch out for the ' + z.beast.toLowerCase() + 's.',
    ],
  };
  const options = lines[e.role] || lines.traveler;
  e.phrase = ((e.phrase ?? e.id) + 1) % options.length;
  return options[e.phrase];
}
function speak(g, e, line, channel) {
  e.speech = line;
  e.speaking = g.time + 3;
  g.log('[' + channel + '] ' + e.name + ': ' + line, channel === 'Local' ? 'npc' : 'traveler');
}
export function chatter(g) {
  if (g.time < g.nextChat || g.p.corpse || g.flight) return;
  g.nextChat = g.time + 4 + Math.random() * 3;
  const travelers = g.entities.filter((e) => e.kind === 'player' && (e.companion || e.zone === g.zone.id));
  const nearby = g.entities.filter((e) => e.kind === 'npc' && dist(g.p, e) < 23);
  const local = nearby.length && g.chatTurn % 3 !== 1;
  const group = local ? nearby : travelers;
  if (!group.length) return;
  const speaker = group[(local ? g.localTurn++ : g.worldTurn++) % group.length];
  g.chatTurn++;
  speak(g, speaker, dialogue(g, speaker), local ? 'Local' : 'General');
}
const panels = {
  map: 'World map',
  bag: 'Bag',
  bags: 'Bag',
  quests: 'Quests',
  character: 'Character',
  spells: 'Spells',
  talents: 'Talents',
  crafting: 'Crafting',
  friends: 'Party',
  controls: 'Controls',
  keys: 'Keys',
  settings: 'Settings',
  menu: 'Game menu',
  logout: 'Game menu',
};
const skills = {
  attack: 'attack',
  potion: 'potion',
  mount: 'mount',
  fish: 'fish',
  hearth: 'hearth',
  eat: 'bread',
};
function command(g, menu, text, item) {
  const p = g.p;
  const [head, ...words] = text.split(/\s+/);
  const cmd = head.startsWith('/') ? head.slice(1).toLowerCase() : 'say';
  const arg = cmd === 'say' && !text.startsWith('/') ? text : words.join(' ');
  const people = g.entities
    .filter((e) => ['player', 'npc'].includes(e.kind) && dist(e, p) < 30)
    .sort((a, b) => dist(a, p) - dist(b, p));
  const find = (name) => people.find((e) => e.name.toLowerCase() === name.toLowerCase());
  if (Object.hasOwn(panels, cmd)) return menu.show(panels[cmd]);
  if (Object.hasOwn(skills, cmd)) return g.use(skills[cmd]);
  switch (cmd) {
    case 'help':
    case '?':
      g.log('Chat · /say /yell /w name message /me /wave /dance /who /roll /clear');
      g.log(
        'World · /map /quests /bag /character /spells /talents /crafting /settings /where /target name /talk /pets',
      );
      g.log('Actions · /attack /potion /eat /mount /fish /hearth /save /menu');
      if (p.job === 1) g.log('Pet · /pet attack, /pet follow, /pet stay, /pet growl');
      g.log('Party · /invite name, /party to gather one, /leave');
      break;
    case 's':
    case 'say':
    case 'y':
    case 'yell':
    case '1':
    case 'general': {
      if (!arg) return g.log('Add a message after the command.');
      const channel = ['y', 'yell'].includes(cmd)
        ? 'Yell'
        : ['1', 'general'].includes(cmd)
          ? 'General'
          : 'Say';
      g.messages.push({
        line: '[' + channel + '] ' + p.name + ': ' + arg,
        channel: channel === 'Yell' ? 'yell' : 'self',
        item,
      });
      const reply = people[0];
      if (reply && /\b(hi|hello|greetings|hey)\b/i.test(arg))
        speak(g, reply, 'Well met, ' + p.name + '!', 'Local');
      break;
    }
    case 'whisper':
    case 'w':
    case 'tell': {
      const e = find(words[0] || '');
      if (!e || words.length < 2) return g.log('Use /w name message with someone nearby. Try /who.');
      g.log('[To ' + e.name + '] ' + words.slice(1).join(' '), 'whisper');
      g.log('[From ' + e.name + '] ' + dialogue(g, e), 'whisper');
      break;
    }
    case 'me':
    case 'emote':
    case 'wave':
    case 'dance':
    case 'cheer':
    case 'bow':
      g.log(
        p.name + ' ' + ({ wave: 'waves.', dance: 'dances.', cheer: 'cheers!', bow: 'bows.' }[cmd] || arg),
        'emote',
      );
      if (cmd === 'wave' && people.length) speak(g, people[0], 'Safe travels, ' + p.name + '!', 'Local');
      break;
    case 'roll': {
      const limit = Number(arg || 100);
      if (!Number.isInteger(limit) || limit < 1 || limit > 10000)
        return g.log('Use /roll with a number from 1 to 10000.');
      g.log(p.name + ' rolls ' + (1 + Math.floor(Math.random() * limit)) + ' (1–' + limit + ').', 'emote');
      break;
    }
    case 'who':
      g.log('Nearby · ' + (people.map((e) => e.name).join(', ') || 'Nobody within 30 m.'));
      break;
    case 'where':
    case 'loc':
      g.log(g.zone.name + ' · ' + Math.round(p.x) + ', ' + Math.round(p.z));
      break;
    case 'target':
    case 'tar':
    case 'talk': {
      const e = arg
        ? find(arg) || g.nearest((e) => e.kind === 'enemy' && e.name.toLowerCase() === arg.toLowerCase(), 40)
        : g.focus || g.nearby();
      if (!e?.kind) return g.log('No matching target nearby.');
      if (cmd === 'talk') {
        if (e.kind !== 'player' && e.kind !== 'npc') return g.log('Choose a nearby villager or traveler.');
        return g.interact(e);
      }
      g.clear();
      g.focus = e;
      g.log('Target · ' + e.name);
      break;
    }
    case 'invite':
    case 'inv': {
      const e = find(arg) || (g.focus?.kind === 'player' && g.focus);
      if (!e || e.kind !== 'player') return g.log('Use /invite name with a traveler nearby. Try /who.');
      g.invite(e);
      break;
    }
    case 'party':
      g.log('Your party has ' + g.assemble() + ' companions.', 'party');
      break;
    case 'leave':
    case 'disband':
      for (const e of [...g.party]) g.dismiss(e);
      break;
    case 'save':
      g.log(g.save() ? 'Progress saved.' : saveWarning());
      break;
    case 'pets':
      if (p.job === 1) menu.show('Pets');
      else g.log('Only hunters train companions.');
      break;
    case 'pet':
      if (!g.petAlive || !['attack', 'follow', 'stay', 'growl'].includes(words[0]))
        return g.log(
          g.petAlive ? 'Use /pet attack, follow, stay or growl.' : 'You have no pet at your side.',
        );
      g.order(words[0]);
      break;
    case 'clear':
      g.messages.length = 0;
      break;
    default:
      g.log('Unknown command. Type /help to see commands.');
  }
}
// One line in the window. A thing that is spoken of can be clicked to see what it is.
function rowOf(menu, { line, channel, item, color }) {
  const row = document.createElement('div');
  row.className = channel;
  row.textContent = line;
  if (color && !item) row.style.color = color;
  if (!item) return row;
  const { name } = gear(item),
    [before, after = ''] = line.replace('[' + name + ']', name).split(name);
  row.replaceChildren(before, menu.link(item), after);
  return row;
}
// A page of the window follows its list: new lines are added below, old ones fall away at the top.
function page(el, list, menu) {
  let last;
  el.replaceChildren();
  return () => {
    const latest = list.at(-1);
    if (latest === last) return false;
    const stick = el.scrollHeight - el.clientHeight - el.scrollTop < 8,
      from = last ? list.lastIndexOf(last) + 1 : 0;
    if (!from) el.replaceChildren();
    for (const m of list.slice(from)) el.append(rowOf(menu, m));
    while (el.childElementCount > list.length) el.firstChild.remove();
    last = latest;
    if (stick) el.scrollTop = el.scrollHeight;
    return true;
  };
}
export function chat(g, menu, on, release) {
  const form = document.querySelector('#chat'),
    box = form.querySelector('input'),
    tabs = [...form.querySelectorAll('[role=tab]')],
    views = tabs.map((t) => form.querySelector('#' + t.getAttribute('aria-controls')));
  const fights = battleLog(g);
  g.events.blow = fights.blow;
  const pages = [page(views[0], g.messages, menu), page(views[1], fights.lines, menu)];
  const history = [];
  let cursor = 0,
    front = 0,
    shared = null;
  box.value = '';
  function turn(i) {
    front = i;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', i === j);
      views[j].hidden = i !== j;
    });
    tabs[i].classList.remove('news');
    views[i].scrollTop = views[i].scrollHeight;
  }
  turn(0);
  tabs.forEach((t, i) => on(t, 'click', () => turn(i)));
  function render() {
    pages.forEach((draw, i) => {
      // A fight fills its page by itself. Only words that were meant for somebody ask for a look.
      if (draw() && i !== front && i === 0) tabs[i].classList.add('news');
    });
  }
  on(box, 'focus', () => {
    release();
    views[front].scrollTop = views[front].scrollHeight;
  });
  on(box, 'keydown', (e) => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      box.value = '';
      box.blur();
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      cursor = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)));
      box.value = history[cursor] || '';
    }
  });
  on(form, 'submit', (e) => {
    e.preventDefault();
    const text = box.value.trim();
    box.value = '';
    box.blur();
    if (!text) return;
    history.push(text);
    if (history.length > 30) history.shift();
    cursor = history.length;
    turn(0);
    command(g, menu, text, shared && text.includes('[' + gear(shared).name + ']') ? shared : undefined);
    shared = null;
    render();
    views[0].scrollTop = views[0].scrollHeight;
  });
  return {
    render,
    open(key) {
      box.focus();
      if (key === '/') box.value = '/';
    },
    // Speak of a thing: its name goes into the line that is being written.
    mention(item) {
      shared = item;
      box.value = (box.value + ' [' + gear(item).name + ']').trimStart();
      box.focus();
    },
  };
}
