// The windows around the heroes of this player: who is here and since when he is safe, one file with
// everybody in it, a look into a file before anything changes, the way back, older copies, and plain words
// when a browser will not keep what it was given. keep/ does the work; this is only what one sees and
// presses.
import { $, make, face, openPanel, closePanel, message } from './ui.js';
import { races, classes } from './realm.js';
import { inks } from './tables/inks.js';

const DAY = 864e5;
// How long ago, the way one would say it.
export function ago(time, now = Date.now()) {
  if (!time) return 'never';
  const s = (now - time) / 1000,
    at = new Date(time),
    hour = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (s < 50) return 'just now';
  if (s < 3300) return Math.max(1, Math.round(s / 60)) + ' min ago';
  const nights = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(time).setHours(0, 0, 0, 0)) / DAY);
  if (!nights) return 'today, ' + hour;
  if (nights === 1) return 'yesterday, ' + hour;
  if (nights < 7) return nights + ' days ago';
  const year = at.getFullYear() !== new Date(now).getFullYear() ? { year: 'numeric' } : {};
  return at.toLocaleDateString([], { day: 'numeric', month: 'long', ...year });
}
const road = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  if (hours) return hours + (hours === 1 ? ' hour' : ' hours');
  return seconds < 60 ? '' : Math.round(seconds / 60) + ' min';
};
const level = (p) => 'Level ' + p.level;
const kindOf = (p) => level(p) + ' · ' + races[p.race][0] + ' ' + classes[p.job][0];
const several = (n, one, many = one + 's') => (n === 1 ? 'one ' + one : n + ' ' + many);
const upper = (text) => text[0].toUpperCase() + text.slice(1);
// Names the way one would say them.
const spoken = (names) =>
  names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
// Some heroes by name, and how many more there are.
function some(all, most) {
  const names = all.slice(0, most).map((p) => p.name);
  return spoken(all.length > most ? [...names, several(all.length - most, 'more', 'more')] : names);
}

// The painted scroll with its red ribbon stands for the file. It comes from the same sheet as the icons of
// style.css.
const scroll = () => make('i.icon.keep-scroll', { style: '--ix:33.333%;--iy:100%' });

// `heroes` is the store of keep/store.js. The rest belongs to the page the windows stand on:
//   place(hero)      the name of the land a hero is in           play(id)     enter the world with him
//   before()         write down the hero in play, if there is one
//   changed(ids)     heroes were replaced or added; the page redraws its list and lets go of older selves
//   portrait(el, hero)   paint somebody who is not on the paintings
export function strongbox({
  heroes,
  place,
  play,
  before = () => {},
  changed = () => {},
  portrait = () => {},
}) {
  const { words } = heroes,
    { style } = document.documentElement;
  for (const [name, ink] of Object.entries(inks)) style.setProperty('--ink-' + name, ink);
  // The head of the window shows a corner of the painting behind the menu, which is loaded already.
  style.setProperty('--vale', getComputedStyle($('#creator')).backgroundImage.split(', ').at(-1));
  const button = (text, onclick, style = 'metal') =>
    make('button.' + style, { type: 'button', onclick }, text);
  const picture = (p) => {
    const holder = make('span.keep-face', { html: face(p.race ?? 0) });
    if (p.woman !== undefined) portrait(holder.firstChild, p);
    return holder;
  };
  // The place stands on a line of its own where a phone has no room beside the rest.
  const about = (p) =>
    make('small.keep-about', null, make('span', null, kindOf(p)), make('span', null, place(p)));
  // A small gem and what it says: green is safe, amber could be safer, grey is nothing.
  const gem = (colour, text) => make('small.keep-gem', { 'data-gem': colour }, text);
  const open = (title, kind = '') => {
    const content = openPanel(title, 'keep ' + kind);
    content.classList.add('keep');
    return content;
  };
  $('#panel').addEventListener('close', () => $('#content').classList.remove('keep'));
  const foot = (...buttons) => make('div.keep-foot', null, buttons);
  const banner = (title, text) =>
    make(
      'header.keep-banner',
      null,
      scroll(),
      make('div', null, make('h3', null, title), make('p', null, text)),
    );

  // ——— Files in and out ———
  const picker = make('input', { type: 'file', hidden: true });
  picker.onchange = () => {
    const [file] = picker.files;
    if (file) load(file);
    picker.value = '';
  };
  document.body.append(picker);
  const choose = () => picker.click();
  // A phone passes a file on through its own sheet; everywhere else it goes to the downloads.
  async function hand({ blob, name }) {
    const file = new File([blob], name, { type: 'application/json' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Embervale' });
        return true;
      } catch (error) {
        if (error.name === 'AbortError') return false;
      }
    }
    const link = make('a', { href: URL.createObjectURL(blob), download: name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    return true;
  }
  async function download() {
    before();
    if (!(await hand(await heroes.file()))) return false;
    heroes.filed();
    message('All your heroes are in one file. Keep it somewhere safe.');
    return true;
  }
  const raw = (id) => hand(heroes.raw(id));

  // ——— Your heroes ———
  function hero(e) {
    if (e.state !== 'ready') {
      const newer = e.state === 'newer';
      return make(
        'li.keep-hero.lost',
        null,
        picture({}),
        make(
          'div.keep-who',
          null,
          make('strong', null, e.name || 'A hero without a name'),
          make(
            'small',
            null,
            newer
              ? 'Comes from a newer Embervale. Reload the page.'
              : 'This save could not be read. Nothing was deleted.',
          ),
        ),
        button('Download the raw save', () => raw(e.id), 'metal.small'),
      );
    }
    const p = e.hero,
      late = !e.filed || p.seen > e.filed;
    return make(
      'li.keep-hero',
      null,
      picture(p),
      make(
        'div.keep-who',
        null,
        make('strong', null, p.name),
        about(p),
        e.waiting
          ? make('small.keep-waits', null, several(e.waiting, 'thing') + ' kept for a newer version')
          : null,
      ),
      make(
        'div.keep-when',
        null,
        gem('green', 'Saved ' + ago(e.saved)),
        gem(late ? 'amber' : 'green', e.filed ? 'Downloaded ' + ago(e.filed) : 'Not downloaded yet'),
      ),
    );
  }
  function list() {
    before();
    heroes.refresh();
    const all = heroes.list(),
      content = open('Your Heroes', 'heroes');
    content.append(
      banner(
        'One file, every hero',
        'Your heroes are saved in this browser as you play. Download them, and you can go on from the same ' +
          'spot on any device.',
      ),
    );
    if (heroes.trouble && heroes.trouble !== 'another tab')
      content.append(
        make(
          'p.keep-warning',
          null,
          make('b', null, words[heroes.trouble][0] + '. '),
          words[heroes.trouble][1],
        ),
      );
    const lost = all.filter((e) => e.state === 'broken').length;
    if (lost)
      content.append(
        make(
          'p.keep-warning',
          null,
          make('b', null, upper(several(lost, 'save')) + ' could not be read. '),
          'Look at the end of the list.',
        ),
      );
    content.append(
      all.length
        ? make('ul.keep-list', null, all.map(hero))
        : make('p.keep-empty', null, 'No heroes here yet. Create one, or upload a file.'),
    );
    const save = button('Download all in one file', async () => (await download()) && list(), 'primary');
    save.disabled = !all.length;
    content.append(foot(save, button('Upload a file', choose)));
    const small = make('div.keep-links', null, button('Older copies', copies, 'keep-link'));
    if (heroes.canUndo) small.prepend(button('Undo the last upload', undo, 'keep-link'));
    content.append(small);
    return content;
  }

  // ——— A look inside ———
  const say = {
    new: () => 'Not here yet.',
    mends: () => 'The one here cannot be read. This one can.',
    same: () => 'Already here, just the same.',
    ahead: () => 'Has come further than the one here.',
    behind: () => 'The one here has come further.',
  };
  const verbs = { add: 'Bring in', replace: 'Replace', both: 'Keep both', leave: 'Leave out' };
  function found(r, sum) {
    const top = [picture(r.hero ?? {})];
    if (r.state !== 'ready') {
      const text = r.state === 'newer'
        ? 'Comes from a newer Embervale. Reload the page first.'
        : 'Cannot be read. The others are not affected.';
      return make(
        'li.keep-hero.lost',
        null,
        top,
        make(
          'div.keep-who',
          null,
          make('strong', null, r.name || 'A hero without a name'),
          make('small', null, text),
        ),
      );
    }
    const p = r.hero,
      choices = make('div.segmented', { role: 'group', 'aria-label': 'What to do with ' + p.name });
    for (const c of r.choices) {
      const b = button(verbs[c], () => {
        r.choice = c;
        for (const other of choices.children) other.setAttribute('aria-pressed', other === b);
        sum();
      }, 'keep-choice');
      b.setAttribute('aria-pressed', r.choice === c);
      choices.append(b);
    }
    const line = (who, x, time) => {
      const facts = [level(x), road(x.played), time && ago(time)].filter(Boolean);
      const words = facts.map((fact) => make('b', null, fact));
      return make('small.keep-line', null, make('i', null, who), make('span', null, words));
    };
    return make(
      'li.keep-hero.found',
      { 'data-fate': r.fate },
      top,
      make(
        'div.keep-who',
        null,
        make('strong', null, p.name),
        about(p),
        r.here && r.fate !== 'same'
          ? [line('In the file', p, p.seen), line('Here', r.here, r.hereSeen)]
          : null,
        p.aside.length
          ? make('small.keep-waits', null, several(p.aside.length, 'thing') + ' unknown here, kept for later')
          : null,
      ),
      make('div.keep-fate', null, make('small', null, say[r.fate](r)), r.choices.length > 1 ? choices : null),
    );
  }
  function trouble(why, more = []) {
    const [title, text] = words[why],
      content = open(title, 'word');
    content.append(make('p.keep-word', null, text), foot(...more));
    return content;
  }
  async function load(file) {
    before();
    const seen = await heroes.look(file);
    const more = () => [button('Choose another file', choose, 'primary'), button('Close', closePanel)];
    if (seen.fault) return trouble(seen.fault, more());
    return look(seen, 'A Look Inside');
  }
  function look(seen, title, kind = 'file') {
    const content = open(title, 'inside'),
      go = button('', bring, 'primary'),
      ready = () => seen.rows.filter((r) => r.state === 'ready' && r.choice !== 'leave');
    const settings = Object.keys(seen.settings).length > 0,
      box = make('input', { type: 'checkbox', checked: !heroes.list().length });
    const sum = () => {
      const n = ready().length;
      go.textContent = n ? 'Bring in ' + (n === 1 ? ready()[0].name : n + ' heroes') : 'Nothing to bring in';
      go.disabled = !n;
    };
    async function bring() {
      go.disabled = true;
      go.textContent = 'One moment…';
      const done = await heroes.take(seen, { withSettings: settings && box.checked, kind });
      if (!done.ok) {
        changed([]);
        const back = button('Back', () => look(seen, title, kind), 'primary');
        return trouble(done.why, [back, button('Close', closePanel)]);
      }
      changed(done.ids);
      arrived(done.ids);
    }
    const n = seen.rows.length,
      when = seen.made ? 'Written ' + ago(seen.made) + '. ' : '',
      inside = upper(several(n, 'hero is', 'heroes are'));
    content.append(
      make('p.keep-lead', null, when + inside + ' inside. Nothing has changed yet.'),
    );
    if (!seen.whole)
      content.append(
        make('p.keep-warning', null, 'This file was changed by hand or damaged. What can be read is shown.'),
      );
    content.append(make('ul.keep-list', null, seen.rows.map((r) => found(r, sum))));
    if (settings)
      content.append(make('label.keep-tick', null, box, 'Also take the keys and settings from this file'));
    content.append(foot(go, button('Cancel', closePanel)), make(
        'p.note',
        null,
        heroes.keepsCopies
          ? 'A copy of everything here is put aside first, so you can always go back.'
          : 'This browser keeps no older copies. Download your heroes first, to be able to go back.',
      ));
    sum();
    return content;
  }
  function arrived(ids) {
    const all = ids.map((id) => heroes.hero(id)),
      content = open('Welcome Back', 'arrived');
    content.append(
      make(
        'div.keep-row',
        null,
        all.slice(0, 4).map((p) => make('figure', null, picture(p), make('figcaption', null, p.name))),
      ),
      make('p.keep-word', null, some(all, 4) + (all.length === 1 ? ' is' : ' are') + ' here and safe.'),
      foot(
        button('Play as ' + all[0].name, () => (closePanel(), play(ids[0])), 'primary'),
        button('Done', closePanel),
      ),
      make('div.keep-links', null, button('Undo, as it was before', undo, 'keep-link')),
    );
  }
  async function undo() {
    before();
    const { ok, ids } = await heroes.undo();
    changed(ids);
    message(
      ok ? 'Everything is as it was.' : 'Not every hero could be put back. Look among the older copies.',
    );
    list();
  }

  // ——— Older copies ———
  const kinds = {
    start: 'When a visit began',
    yesterday: 'From the day before',
    week: 'Weekly copy',
    file: 'Before an upload',
    undo: 'Before you undid an upload',
    upgrade: 'Before the new Embervale',
  };
  async function copies() {
    before();
    const all = await heroes.copies(),
      content = open('Older Copies', 'copies');
    content.append(
      make(
        'p.keep-lead',
        null,
        'The game puts these aside by itself. Look into one; nothing changes until you say so.',
      ),
    );
    content.append(
      all.length
        ? make(
            'ul.keep-list',
            null,
            all.map((c) =>
              make(
                'li.keep-hero.copy',
                null,
                make('span.keep-heads', null, c.heroes.slice(0, 3).map(picture)),
                make(
                  'div.keep-who',
                  null,
                  make('strong', null, kinds[c.kind]),
                  make(
                    'small',
                    null,
                    ago(['yesterday', 'week'].includes(c.kind) ? c.saved : c.at) + ' · ' + some(c.heroes, 3),
                  ),
                ),
                button('Look inside', () => look(heroes.lookAt(c), kinds[c.kind]), 'metal.small'),
              ),
            ),
          )
        : make(
          'p.keep-empty',
          null,
          'There are none yet, or this browser keeps no copies. A file is the best copy of all.',
        ),
      foot(button('Back to your heroes', list)),
    );
  }

  // ——— When something goes wrong ———
  const take = (text = 'Download all in one file') => button(text, download, 'primary');
  // The hero in play went on in another window. `p` is the one from here.
  const parted = (another) =>
    trouble('another tab', [
      button(
        'Keep both',
        () => (another(), closePanel(), message('Both are safe. You go on as a second hero.')),
        'primary',
      ),
      button('Download', download),
    ]);
  // A hero who is safe in one place is worth a line, not a window in the middle of a fight.
  const fails = (why) => (why.endsWith('but kept') ? message(words[why][1]) : lost(why));
  const lost = (why) => trouble(why, [take(), button('Play on', closePanel)]);
  // Another window has this hero.
  const elsewhere = (name, again) => {
    const here = button('Play here instead', again, 'primary'),
      content = trouble('playing', [here, button('Cancel', closePanel)]);
    content.firstChild.textContent =
      name + ' is being played in another window. If you go on here, that one saves and stops.';
  };
  const taken = (again, leave) =>
    trouble('taken', [button('Play here again', again, 'primary'), button('To the main menu', leave)]);

  // A quiet word at the edge of the world, never in a fight; that is for the caller to know. It goes by
  // itself.
  // Answers false while a window is open or a banner is up, to be asked again a little later.
  function remind(kind) {
    if (document.querySelector('#desk .window, #panel[open], .fanfare, #boss:not([hidden])')) return false;
    document.querySelector('.keep-word-aside')?.remove();
    const note = make(
      'aside.keep-word-aside',
      { role: 'status' },
      scroll(),
      make(
        'div',
        null,
        make('strong', null, kind === 'first' ? 'Keep a copy' : 'Time for a new copy'),
        make(
          'p',
          null,
          kind === 'first'
            ? 'This hero lives only in this browser.'
            : 'You have come far since the last one.',
        ),
        make(
          'div',
          null,
          button('Download', async () => (await download()) && note.remove(), 'metal.small'),
          button('Later', () => note.remove(), 'keep-link'),
        ),
      ),
    );
    ($('#play').hidden ? document.body : $('#play')).append(note);
    setTimeout(() => note.remove(), 30000);
    return true;
  }
  // A file dropped anywhere on the page of the heroes is a file chosen.
  function welcome(page) {
    const has = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
    page.addEventListener('dragover', (e) => {
      if (!has(e)) return;
      e.preventDefault();
      page.classList.add('keep-drop');
    });
    for (const end of ['dragleave', 'drop']) page.addEventListener(
      end,
      () => page.classList.remove('keep-drop'),
    );
    page.addEventListener('drop', (e) => {
      if (!has(e)) return;
      e.preventDefault();
      load(e.dataTransfer.files[0]);
    });
  }
  return { list, choose, load, download, copies, fails, parted, elsewhere, taken, remind, welcome };
}
