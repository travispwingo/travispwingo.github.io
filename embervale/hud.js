// Everything on screen while the world runs: frames, auras, action bars, quest tracker, banners and loot.
import { $, make, threat, clock } from './ui.js';
import { art, auraArt, itemArt, tile } from './icons.js';
import { tip, spellTip, goodTip, auraTip, textTip, itemTip, coins, powerOf } from './tooltip.js';
import { abilities, talentPoints } from './abilities.js';
import { gear } from './items.js';
import { goods, materials } from './crafts.js';
import { stats, xpFor, classes, races, dist, clamp } from './realm.js';
import { bust } from './trim.js';

const roles = { tank: 'Guardian', healer: 'Healer', damage: 'Fighter' };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fill = (el, share) => el.style.setProperty('--fill', clamp(share * 100, 0, 100) + '%');
function bar(el, value, max, words = Math.ceil(value) + ' / ' + max) {
  fill(el, value / max);
  if (el.textContent !== words) el.textContent = words;
}
const text = (el, words) => {
  if (el.textContent !== words) el.textContent = words;
};
// A row of aura icons that only touches the page when an aura comes or goes.
function auraRow(root, g, unit, pick) {
  const shown = new Map();
  return () => {
    const owner = unit(),
      list = owner ? g.aurasOf(owner).filter(pick) : [];
    for (const [a, el] of shown)
      if (!list.includes(a)) {
        el.remove();
        shown.delete(a);
      }
    for (const a of list) {
      let el = shown.get(a);
      if (!el) {
        el = make('span.aura' + (a.good ? '' : '.bad'), {
          html: tile(auraArt(a)) + '<em></em>',
          tabIndex: -1,
        });
        el.setAttribute('aria-label', a.name);
        tip(el, () => auraTip(a, g.time));
        root.append(el);
        shown.set(a, el);
      }
      text(el.lastChild, clock(a.until - g.time));
      el.classList.toggle('fading', a.until - g.time < 4);
    }
  };
}
export function heads(g, { studio, menu, cast }) {
  const { p } = g;
  const actions = $('#actions'),
    tools = $('#tools');
  for (const sel of [
    '#actions',
    '#tools',
    '#buffs',
    '#debuffs',
    '#party',
    '#toasts',
    '#banner',
    '#targetAuras',
  ])
    $(sel).replaceChildren();
  $('#play').dataset.job = p.job;
  $('#portrait').replaceChildren(make('img', { src: bust(p.race), alt: '' }));
  $('#info b').textContent = p.name;
  $('#play').style.setProperty('--resource', g.resource.color);

  // ——— Action bars ———
  const utility = [
    ['potion', 'Health Potion', '9', 'potion'],
    ['mana', 'Clearwater Potion', '0', 'mana'],
    ['mount', 'Mount', 'R', 'mount'],
    ['fish', 'Fish', 'G', 'fish'],
    ['hearth', 'Hearth', 'H', 'hearth'],
  ];
  const helps = {
    mount: 'Ride your mount. You cannot ride in combat or underground.',
    fish: 'Cast a line beside a village pond, then press again when it splashes.',
    hearth: 'Return to the settlement your hearthstone is bound to.',
  };
  function key(parent, id, name, cap, url, content) {
    const b = make('button', {
      onclick: () => cast(id),
      html: tile(url) + '<s></s><kbd>' + cap + '</kbd><em></em>',
    });
    b.setAttribute('aria-label', name);
    b.dataset.id = id;
    tip(b, content);
    parent.append(b);
    return { id, b, count: b.querySelector('em'), was: '' };
  }
  const spells = make('div.spells'),
    kit = make('div.kit');
  actions.append(spells, kit);
  const keys = [
    ...g.spells.map((a, i) =>
      key(spells, a.id, a.name, i + 1, art(a.id), () => spellTip(a.id, p, powerOf(g))),
    ),
    ...utility.map(([id, name, cap, icon]) =>
      key(kit, id, name, cap, art(icon === 'mount' ? 'mount' + p.mount : icon), () =>
        helps[id] ? textTip(name, helps[id]) : goodTip(id, g.owned(id)),
      ),
    ),
  ];
  let mount = p.mount;
  const windows = [
    ['Character', 'plate', 'C', 'Your equipment, attributes and feats.'],
    ['Bag', 'bag', 'B', 'Everything you carry.'],
    ['Spells', 'book', 'K', 'What your class can do.'],
    ['Talents', 'tree', 'N', 'Shape your class from level 4.'],
    ['Quests', 'scroll', 'L', 'Promises made and kept.'],
    ['Crafting', 'anvil', 'J', 'Turn gathered goods into something better.'],
    ['Party', 'banner', 'O', 'Travel with friends.'],
    ['World map', 'map', 'M', 'See the realm.'],
    ...(p.job === 1 ? [['Pets', 'paw', 'P', 'Call, train and command companions.']] : []),
    ['Game menu', 'cog', 'Esc', 'Settings, saving and help.'],
  ];
  const micro = {};
  for (const [name, icon, cap, about] of windows) {
    const b = make('button', {
      onclick: () => menu.show(name),
      html: tile(art(icon)) + '<kbd>' + cap + '</kbd>',
    });
    b.setAttribute('aria-label', name);
    b.append(make('span', null, name));
    tip(b, () => textTip(name + ' (' + cap + ')', about));
    tools.append(b);
    micro[name] = b;
  }
  const more = $('#more');
  more.onclick = () => {
    const open = tools.classList.toggle('open');
    more.setAttribute('aria-expanded', open);
  };
  tools.onclick = () => {
    tools.classList.remove('open');
    more.setAttribute('aria-expanded', false);
  };
  tools.classList.remove('open');

  function drawBars() {
    if (mount !== p.mount) {
      mount = p.mount;
      keys.find((k) => k.id === 'mount').b.firstChild.style.backgroundImage =
        'url(' + art('mount' + mount) + ')';
    }
    for (const k of keys) {
      const { left, share, known, afford, inRange } = g.readiness(k.id === 'mana' ? 'goodmana' : k.id);
      const a = abilities[k.id];
      const count = k.id === 'potion' ? p.potions : k.id === 'mana' ? p.goods.mana : null;
      const busy =
        k.id === 'mount'
          ? p.riding
          : k.id === 'fish'
            ? g.fishing
            : k.id === 'hearth'
              ? g.casting?.hearth
              : g.casting?.id === k.id;
      const state = [
        !known && 'locked',
        left > 0 && 'cool',
        known && !afford && 'dry',
        known && !inRange && 'far',
        busy && 'active',
        count === 0 && 'empty',
      ]
        .filter(Boolean)
        .join(' ');
      if (k.was !== state) k.b.className = k.was = state;
      k.b.style.setProperty('--share', share.toFixed(3));
      text(
        k.count,
        !known
          ? 'Lv ' + a.level
          : left > 1.05
            ? clock(left).replace('s', '')
            : count === null
              ? ''
              : String(count),
      );
      k.b.disabled = !!p.corpse || !!g.flight;
    }
    micro.Talents.classList.toggle('ready', g.freePoints > 0);
  }

  // ——— Frames ———
  const target = $('#target'),
    boss = $('#boss');
  let focus;
  const rows = [
    auraRow(
      $('#buffs'),
      g,
      () => p,
      (a) => a.good,
    ),
    auraRow(
      $('#debuffs'),
      g,
      () => p,
      (a) => !a.good,
    ),
    auraRow(
      $('#targetAuras'),
      g,
      () => focus,
      () => true,
    ),
  ];
  function face(el, url) {
    if (url && el.dataset.src !== url) {
      el.dataset.src = url;
      el.style.backgroundImage = 'url(' + url + ')';
    } else if (!url && el.dataset.src) {
      delete el.dataset.src;
      el.style.backgroundImage = '';
    }
  }
  function drawTarget() {
    const e = g.focus;
    focus = e && !p.corpse && ['enemy', 'player', 'npc'].includes(e.kind) && g.live(e) ? e : null;
    target.hidden = !focus;
    if (!focus) return;
    const foe = focus.kind === 'enemy',
      level = focus.level ?? '';
    const state = foe
      ? (focus.rank === 'world' ? 'boss' : focus.rank === 'guard' ? 'elite' : focus.rank) +
        ' foe ' +
        threat(level - p.level) +
        (g.auto ? ' auto' : '')
      : 'friend';
    if (target.className !== state) target.className = state;
    text(target.querySelector('b'), focus.name);
    text($('#targetLevel'), foe && level - p.level >= 10 ? '??' : String(level || '•'));
    text(
      target.querySelector('small'),
      foe
        ? { normal: '', elite: 'Elite', rare: 'Rare', guard: 'Elite', boss: 'Boss', world: 'World boss' }[
            focus.rank
          ]
        : focus.kind === 'npc'
          ? focus.role
          : races[focus.race][0] + ' ' + classes[focus.job][0],
    );
    if (focus.max) bar(target.querySelector('.bar'), focus.hp, focus.max);
    else bar(target.querySelector('.bar'), 1, 1, 'Friendly');
    face($('#targetFace'), studio.portrait(focus));
  }
  const members = new Map();
  function unitFrame(name, role, click) {
    const el = make('button.member', { onclick: click });
    el.append(
      make('i.face'),
      make('span', null, make('b', null, name), make('span.bar'), make('small', null, role)),
    );
    return el;
  }
  function drawParty() {
    const list = [...(p.pet >= 0 && !p.corpse ? [g.pet] : []), ...g.party];
    for (const [m, el] of members)
      if (!list.includes(m) || (m === g.pet && el.dataset.pet !== String(p.pet))) {
        el.remove();
        members.delete(m);
      }
    for (const m of list) {
      let el = members.get(m);
      if (!el) {
        el = unitFrame(m.name || 'Companion', m === g.pet ? 'Pet' : roles[m.role], () => {
          if (m !== g.pet) g.focus = m;
          else menu.show('Pets');
        });
        el.dataset.role = m === g.pet ? 'pet' : m.role;
        el.dataset.pet = p.pet;
        members.set(m, el);
        if (m === g.pet) $('#party').prepend(el);
        else $('#party').append(el);
      }
      text(el.querySelector('b'), m.name || 'Companion');
      bar(
        el.querySelector('.bar'),
        m.down ? 0 : m.hp,
        m.max,
        m.down ? 'Fallen' : Math.ceil((m.hp / m.max) * 100) + '%',
      );
      el.classList.toggle('down', !!m.down);
      el.classList.toggle('low', !m.down && m.hp / m.max < 0.35);
      el.classList.toggle('chosen', g.focus === m);
      face(
        el.querySelector('.face'),
        m === g.pet ? studio.beast(m.name || 'Timber wolf') : studio.portrait(m),
      );
    }
  }
  let chief;
  function drawBoss() {
    chief = p.corpse
      ? null
      : (g.fighters || []).find((e) => g.live(e) && (e.rank === 'boss' || e.rank === 'world'));
    boss.hidden = !chief;
    if (!chief) return;
    text(boss.querySelector('b'), chief.name);
    bar(boss.querySelector('.bar'), chief.hp, chief.max, Math.ceil((chief.hp / chief.max) * 100) + '%');
    face($('#bossFace'), studio.portrait(chief));
  }
  // Cast bars move with every frame so their timing can be trusted.
  const bars = [
    [$('#targetCast'), () => focus?.casting],
    [$('#bossCast'), () => chief?.casting],
    [$('#casting'), () => g.casting],
  ].map(([el, get]) => ({ el, get, last: null }));
  let broken = -9;
  function drawCasts() {
    for (const b of bars) {
      const c = b.get(),
        mine = b.el.id === 'casting';
      if (c && c.end > c.start) {
        const share = clamp((g.time - c.start) / (c.end - c.start), 0, 1);
        b.last = c;
        b.el.className = 'castbar' + (c.channel ? ' channel' : '');
        b.el.hidden = false;
        b.el.dataset.school = c.school || 'arcane';
        fill(b.el, c.channel ? 1 - share : share);
        text(b.el.querySelector('span'), c.name);
        text(b.el.querySelector('em'), Math.max(0, c.end - g.time).toFixed(1));
        b.gone = 0;
      } else if (b.last) {
        // Hold the bar for a moment: gold when the spell lands, red when it was cut short.
        const cut = mine ? g.time - broken < 0.2 : g.time < b.last.end - 0.12;
        b.last = null;
        b.gone = g.time + 0.65;
        b.el.classList.add(cut ? 'cut' : 'landed');
        if (cut) text(b.el.querySelector('span'), 'Interrupted');
        text(b.el.querySelector('em'), '');
      } else if (!b.gone || g.time > b.gone) b.el.hidden = true;
    }
  }

  // ——— Quests ———
  const tracker = $('#tracker');
  let tracked = '';
  function drawTracker() {
    const list = p.corpse
      ? []
      : g.active.slice().sort((a, b) => (g.zone.id === b.zone) - (g.zone.id === a.zone));
    const state = p.corpse ? 'corpse' : list.map((q) => q.id + ':' + g.progress(q)).join();
    // With nothing to do, a quiet line points at the closest person with work.
    const patron = state || g.flight ? null : g.nearest((e) => g.questMark(e) === '!', 60);
    const now = state || 'idle' + (patron?.name || '');
    if (now === tracked) return;
    tracked = now;
    tracker.replaceChildren();
    if (patron)
      tracker.append(
        make(
          'button.hint',
          { onclick: () => g.route(patron, true) },
          make('i', null, '!'),
          patron.name + ' has work for you',
        ),
      );
    if (!state) return;
    tracker.append(
      make('button.log', { onclick: () => menu.show('Quests') }, p.corpse ? 'Spirit' : 'Quests'),
    );
    if (p.corpse)
      tracker.append(
        make(
          'button.goal',
          { onclick: () => g.route(p.corpse) },
          make('b', null, 'Find your body'),
          make('small', null, 'Tap to travel'),
        ),
      );
    for (const q of list.slice(0, 4)) {
      const n = g.progress(q),
        ready = n >= q.need;
      const b = make(
        'button.goal' + (ready ? '.ready' : ''),
        {
          onclick() {
            const goal = g.objective(q);
            if (goal) g.route(goal, true);
            else g.say('Nothing like that is nearby. Try again soon.');
          },
        },
        make('b', null, q.name),
        make('small', null, ready ? 'Return to ' + q.receiver.name : n + '/' + q.need + ' ' + short(q)),
      );
      tip(b, () => textTip(q.name, q.task, 'Click to travel there'));
      tracker.append(b);
    }
    if (list.length > 4)
      tracker.append(
        make('button.log', { onclick: () => menu.show('Quests') }, '+' + (list.length - 4) + ' more'),
      );
  }

  // ——— Celebrations ———
  const announcements = [];
  let playing = false;
  // Praise can wait until the fight is over. Bosses and new levels cannot.
  function next() {
    if (playing || $('#zoneTitle').getAnimations().length) return;
    const i = announcements.findIndex((x) => !g.fighting || x.kind === 'boss' || x.kind === 'level');
    if (i < 0) return;
    playing = true;
    const [entry] = announcements.splice(i, 1);
    const { kind, over, title, lines = [], icon } = entry;
    const el = make(
      'div.fanfare.' + kind,
      { role: 'status' },
      icon && make('div.medal', { html: tile(icon) }),
      make('small', null, over),
      make('strong', null, title),
      lines.map((x) => make('p', null, x)),
    );
    $('#banner').replaceChildren(el);
    const time = kind === 'boss' ? 3200 : 3800;
    if (!calm.matches)
      el.animate(
        [
          { opacity: 0, transform: 'scale(1.25)' },
          { opacity: 1, transform: 'scale(1)', offset: 0.08 },
          { opacity: 1, transform: 'scale(1)', offset: 0.85 },
          { opacity: 0, transform: 'translateY(-18px)' },
        ],
        { duration: time, easing: 'ease-out', fill: 'forwards' },
      );
    setTimeout(() => {
      el.remove();
      playing = false;
    }, time);
  }
  function toast(url, name, note, quality) {
    const el = make(
      'div.toast.q' + quality,
      { html: tile(url) },
      make('span', null, make('small', null, note), make('b', null, name)),
    );
    $('#toasts').append(el);
    if ($('#toasts').childElementCount > 4) $('#toasts').firstChild.remove();
    setTimeout(() => el.remove(), quality >= 3 ? 6000 : 3600);
  }

  // ——— Loot ———
  const loot = $('#loot');
  let fallen;
  const nameOf = (d) =>
    d.item
      ? gear(d.item).name
      : d.good === 'potion'
        ? 'Health Potion'
        : (goods[d.good] || materials[d.good]).name;
  function closeLoot() {
    fallen = null;
    loot.hidden = true;
  }
  function openLoot(e, at) {
    fallen = e;
    loot.hidden = false;
    loot.querySelector('b').textContent = e.name;
    fillLoot();
    if (loot.hidden) return;
    const { offsetWidth: w, offsetHeight: h } = loot;
    const small = innerWidth < 841 || innerHeight < 541 || !at;
    loot.style.left = clamp(small ? (innerWidth - w) / 2 : at.x + 24, 8, innerWidth - w - 8) + 'px';
    loot.style.top =
      clamp(small ? innerHeight * 0.3 : at.y - 40, 70, Math.max(70, innerHeight - h - 130)) + 'px';
  }
  function takeLoot(i) {
    if (!fallen) return;
    g.take(fallen, i);
    if (fallen.drops) fillLoot();
    else closeLoot();
  }
  function fillLoot() {
    const { coin, list } = fallen.drops,
      body = loot.querySelector('div');
    body.replaceChildren();
    if (coin)
      body.append(
        make('button.q1', { html: tile(art('coin')), onclick: () => takeLoot(list.length) }, coins(coin)),
      );
    list.forEach((d, i) => {
      const quality = d.item ? gear(d.item).quality : 1;
      const b = make(
        'button.q' + quality,
        { html: tile(d.item ? itemArt(d.item) : art(d.good)), onclick: () => takeLoot(i) },
        make('span', null, nameOf(d) + (d.n > 1 ? ' ×' + d.n : '')),
      );
      tip(b, () => (d.item ? itemTip(d.item, p) : goodTip(d.good, g.owned(d.good))));
      body.append(b);
    });
    if (!coin && !list.length) closeLoot();
  }
  $('#lootAll').onclick = () => takeLoot();
  $('#lootClose').onclick = closeLoot;
  closeLoot();

  // Names in the world never show through the frames that lie on top of them.
  const covers = ['#tracker', '#mapButton', '#unit', '#target', '#party', '#boss'].map((sel) => $(sel));
  function clearNames() {
    const boxes = covers.map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height);
    for (const name of $('#tags').children) {
      const r = name.getBoundingClientRect();
      const behind = boxes.some(
        (b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top,
      );
      name.style.visibility = behind ? 'hidden' : '';
    }
  }
  function update() {
    const s = stats(p);
    text($('#level'), String(p.level));
    bar($('#health'), p.hp, s.health);
    bar($('#mana'), p.mana, s.mana);
    const need = xpFor(p.level),
      xp = $('#experience');
    const full = p.level === 20;
    fill(xp, full ? 1 : p.xp / need);
    xp.style.setProperty('--rest', (full ? 0 : clamp(((p.xp + p.rested) / need) * 100, 0, 100)) + '%');
    $('#unit').classList.toggle('fighting', g.fighting);
    $('#unit').classList.toggle('low', !p.corpse && p.hp / s.health < 0.25);
    drawTarget();
    drawParty();
    drawBoss();
    drawBars();
    drawTracker();
    clearNames();
    next();
    for (const row of rows) row();
    if (fallen && (!g.lootable(fallen) || dist(fallen, p) > 6 || p.corpse)) closeLoot();
  }
  tip($('#experience'), () =>
    p.level === 20
      ? textTip('Level 20', 'There is nothing left to prove. There is plenty left to do.')
      : textTip(
          'Experience',
          p.xp + ' / ' + xpFor(p.level) + ' to level ' + (p.level + 1),
          p.rested
            ? 'Rested: the next ' + p.rested + ' XP from foes counts double.'
            : 'Spend time in town to feel rested.',
        ),
  );
  return {
    update,
    frame: drawCasts,
    openLoot,
    // F empties an open loot window, and Escape puts it away.
    loot(key) {
      if (!fallen) return false;
      if (key === 'f') takeLoot();
      else closeLoot();
      return true;
    },
    events: {
      interrupted: () => (broken = g.time),
      item(item) {
        const it = gear(item);
        toast(
          itemArt(item),
          it.name,
          it.score > (p.worn[it.slot] ? gear(p.worn[it.slot]).score : 0) && g.usable(item)
            ? 'New item · an upgrade'
            : 'New item',
          it.quality,
        );
      },
      level(level) {
        const learned = g.spells.filter((a) => a.level === level);
        announcements.push({
          kind: 'level',
          over: 'You have reached',
          title: 'Level ' + level,
          icon: learned[0] && art(learned[0].id),
          lines: [
            ...learned.map((a) => 'New ability: ' + a.name),
            ...(talentPoints(level) > talentPoints(level - 1) ? ['A talent point awaits (N)'] : []),
          ],
        });
      },
      done: (q) =>
        announcements.push({
          kind: 'quest',
          over: 'Quest complete',
          title: q.name,
          lines: ['+' + q.xp + ' experience'],
        }),
      feat: (f) =>
        announcements.push({
          kind: 'feat',
          over: 'Feat earned',
          title: f.name,
          icon: art('feat'),
          lines: [f.text],
        }),
      boss: (e) =>
        announcements.push({
          kind: 'boss',
          over: e.rank === 'world' ? 'World boss' : g.zone.name,
          title: e.name,
        }),
    },
    stop() {
      announcements.length = 0;
      closeLoot();
    },
  };
}
// A few words for the tracker: what is being counted.
function short(q) {
  if (q.trophy) return q.trophy;
  if (q.kind === 'visit') return 'Speak with ' + q.receiver.name;
  if (q.kind === 'beacon') return 'Beacon relit';
  if (q.kind === 'herb') return 'Plants gathered';
  if (q.kind === 'goods') return q.goods === 'fish' ? 'Silverfin' : materials[q.goods].name;
  return q.task
    .replace(/^Defeat (\d+ )?/, '')
    .replace(/ (in|outside) .*$/, '')
    .replace(/^./, (x) => x.toUpperCase());
}
