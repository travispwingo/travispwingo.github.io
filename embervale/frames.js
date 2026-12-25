// Portraits on the screen: the hero, the target and whoever the target is after, companions, the pet and a boss.
// Also the cast bars, and the small icons of blessings and afflictions.
import { $, make, threat, clock } from './ui.js';
import { art, auraArt, tile } from './icons.js';
import { tip } from './tooltip.js';
import { auraTip, textTip } from './cards.js';
import { stats, classes, races, dist, clamp } from './realm.js';
import { species } from './bestiary.js';
import { bust } from './trim.js';
import { arrange } from './desk.js';
import { painted } from './sitter.js';
import { usually } from './builds.js';
import { skull } from './plates.js';

export const roles = { tank: 'Guardian', healer: 'Healer', damage: 'Fighter' };
export const fill = (el, share) => el.style.setProperty('--fill', clamp(share * 100, 0, 100) + '%');
export function bar(el, value, max, words = Math.ceil(value) + ' / ' + max) {
  fill(el, value / max);
  if (el.textContent !== words) el.textContent = words;
}
export const text = (el, words) => {
  if (el.textContent !== words) el.textContent = words;
};
const show = (el, on) => {
  if (el.hidden === on) el.hidden = !on;
};
export const standing = { elite: 'Elite', rare: 'Rare', guard: 'Elite', boss: 'Boss', world: 'World boss' };

// A row of aura icons that only touches the page when an aura comes or goes.
// What the angel takes for her help is no spell, but it is shown like one.
const weary = {
  id: 'weary',
  name: 'Weariness',
  school: 'shadow',
  good: false,
  about: 'A quarter of your strength is gone. It comes back.',
};
function auraRow(root, g, unit, pick, most = 40, also = () => null) {
  const shown = new Map();
  return () => {
    const owner = unit(),
      list = owner ? g.aurasOf(owner).filter(pick).slice(0, most) : [];
    const extra = also();
    if (extra) list.push(extra);
    for (const [a, el] of shown)
      if (!list.includes(a)) {
        el.remove();
        shown.delete(a);
      }
    for (const a of list) {
      let el = shown.get(a);
      if (!el) {
        el = make('span.aura' + (a.good ? '' : '.bad'), { html: tile(auraArt(a)) + '<em></em>' });
        el.setAttribute('role', 'img');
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
export function unitFrames(g, { studio, menu }) {
  const { p } = g;
  for (const sel of ['#buffs', '#debuffs', '#party', '#targetAuras']) $(sel).replaceChildren();
  // The painted face, if it is the face of this hero.
  $('#portrait').replaceChildren(...(painted(p) ? [make('img', { src: bust(p.race), alt: '' })] : []));
  $('#info b').textContent = p.name;
  $('#play').style.setProperty('--resource', g.resource.color);

  // A face that is still being painted has a stand-in, so that no ring is ever empty.
  function face(el, unit) {
    const url = (unit && studio.portrait(unit)) || standIn(unit);
    if (el.dataset.src === url) return;
    el.dataset.src = url;
    el.style.backgroundImage = url ? 'url(' + url + ')' : '';
  }
  // Rage, mana or focus of anybody who has some.
  const gauge = (u) =>
    u === p ? { value: p.mana, max: stats(p).mana, color: g.resource.color } : (g.gauge?.(u) ?? null);
  function power(el, unit) {
    const now = gauge(unit);
    show(el, !!now);
    if (!now) return;
    el.style.setProperty('--c', now.color);
    bar(el, now.value, now.max, Math.round(now.value) + ' / ' + Math.round(now.max));
  }

  // ——— The target ———
  const target = $('#target'),
    [life, energy] = target.querySelectorAll('.plaque .bar'),
    after = $('#targetOf');
  let focus, chased, titled, rungs;
  function drawTarget() {
    const e = g.focus;
    focus = e && !p.corpse && ['enemy', 'player', 'npc'].includes(e.kind) && g.live(e) ? e : null;
    if (e === p && !p.corpse) focus = p;
    show(target, !!focus);
    if (!focus) return;
    const foe = focus.kind === 'enemy',
      level = focus.level ?? '',
      rank = focus.rank === 'world' ? 'boss' : focus.rank === 'guard' ? 'elite' : focus.rank;
    const state = foe ? rank + ' foe ' + threat(level - p.level) + (g.auto ? ' auto' : '') : 'friend';
    if (titled !== state + focus.name) {
      const title = target.querySelector('b');
      titled = state + focus.name;
      title.textContent = focus.name;
      // The great have long names. They are written smaller, and if that is not enough in two lines.
      for (const size of ['', ' long', ' long folded']) {
        target.className = state + size;
        if (title.scrollWidth <= title.clientWidth) break;
      }
    }
    // Whoever is far too strong shows a red skull instead of his level.
    const rung = foe && level - p.level >= 10 ? '<span class="deadly">' + skull + '</span>' : String(level || '•');
    if (rung !== rungs) $('#targetLevel').innerHTML = rungs = rung;
    text(
      target.querySelector('small'),
      foe
        ? [standing[focus.rank], kindOf(focus)].filter(Boolean).join(' · ')
        : focus.kind === 'npc'
          ? focus.role
          : races[focus.race][0] + ' ' + classes[focus.job][0],
    );
    const max = focus === p ? stats(p).health : focus.max;
    if (max) bar(life, focus.hp, max);
    else bar(life, 1, 1, 'Friendly');
    power(energy, focus);
    face($('#targetFace'), focus);
    drawChased(foe);
  }
  // Whom the target is after. It turns red when that is you.
  function drawChased(foe) {
    const to = focus.target;
    chased = to && (foe ? focus.engaged : true) && (to === p || to.hp > 0) ? to : null;
    show(after, !!chased);
    if (!chased) return;
    const me = chased === p;
    after.classList.toggle('me', me);
    text(after.querySelector('b'), me ? 'You' : chased.name || 'Your pet');
    fill(after.querySelector('.bar'), chased.hp / (me ? stats(p).health : chased.max || 1));
    after.style.setProperty('--c', chased.kind === 'enemy' ? '#c4332a' : '#26a03c');
    face(after.querySelector('.face'), chased);
  }
  after.onclick = () => chased && chased !== p && chased !== g.pet && choose(chased);
  tip(after, () => textTip(chased === p ? 'It is after you' : 'It is after ' + (chased?.name || 'your pet')));
  // Selecting a friend must not send anybody anywhere.
  function choose(unit) {
    if (g.pick) g.pick(unit);
    else g.focus = unit;
  }

  // ——— Companions and the pet ———
  const party = $('#party'),
    members = new Map();
  let crew = 0;
  function frameFor(m) {
    const pet = m === g.pet;
    const el = make('button.member', {
      onclick() {
        if (!pet) choose(m);
        else menu.show('Pets');
      },
    });
    const row = make('span.woes');
    el.append(
      make('i.face'),
      make('span', null, make('b'), make('span.bar.life'), make('span.bar.power')),
      make('small', null, pet ? 'Pet' : roles[m.role]),
      row,
    );
    el.dataset.role = pet ? 'pet' : m.role;
    tip(el, () =>
      textTip(
        m.name,
        pet ? 'Your companion.' : 'Level ' + m.level + ' ' + races[m.race][0] + ' ' + classes[m.job][0],
        pet ? 'Click for training and stance' : 'Click to select',
      ),
    );
    return {
      el,
      auras: auraRow(
        row,
        g,
        () => m,
        () => true,
        5,
      ),
    };
  }
  function drawParty() {
    const pet = p.pet >= 0 && !p.corpse,
      list = [...(pet ? [g.pet] : []), ...g.party];
    for (const [m, { el }] of members)
      if (!list.includes(m)) {
        el.remove();
        members.delete(m);
      }
    for (const m of list) {
      let row = members.get(m);
      if (!row) {
        members.set(m, (row = frameFor(m)));
        party[m === g.pet ? 'prepend' : 'append'](row.el);
      }
      const { el } = row;
      text(el.querySelector('b'), m.name || 'Companion');
      const [health, energy] = el.querySelectorAll('.bar');
      bar(health, m.down ? 0 : m.hp, m.max, m.down ? 'Fallen' : Math.ceil((m.hp / m.max) * 100) + '%');
      const now = gauge(m);
      show(energy, !!now);
      if (now) {
        energy.style.setProperty('--c', now.color);
        fill(energy, now.value / now.max);
      }
      el.classList.toggle('down', !!m.down);
      el.classList.toggle('low', !m.down && m.hp / m.max < 0.35);
      el.classList.toggle('chosen', g.focus === m);
      el.classList.toggle('away', dist(m, p) > 36);
      face(el.querySelector('.face'), m);
      row.auras();
    }
    if (crew === list.length) return;
    crew = list.length;
    arrange();
  }

  // ——— A boss that is not the target gets a bar of its own. The target's frame says the rest ———
  const boss = $('#boss');
  let chief;
  function drawBoss() {
    chief = p.corpse
      ? null
      : (g.fighters || []).find((e) => e !== focus && g.live(e) && (e.rank === 'boss' || e.rank === 'world'));
    show(boss, !!chief);
    if (!chief) return;
    text(boss.querySelector('b'), chief.name);
    bar(boss.querySelector('.bar'), chief.hp, chief.max, Math.ceil((chief.hp / chief.max) * 100) + '%');
    face($('#bossFace'), chief);
  }

  // ——— Cast bars move with every frame, so that their timing can be trusted ———
  const bars = [
    [$('#targetCast'), () => (focus === p ? null : focus?.casting)],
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
  const good = (a) => a.good,
    bad = (a) => !a.good;
  const rows = [
    auraRow($('#buffs'), g, () => p, good),
    auraRow(
      $('#debuffs'),
      g,
      () => p,
      bad,
      40,
      () => p.weary > 0 && Object.assign(weary, { until: g.time + p.weary }),
    ),
    auraRow(
      $('#targetAuras'),
      g,
      () => focus,
      () => true,
      8,
    ),
  ];

  let nextFace = 0;
  return {
    choose,
    update() {
      if (!painted(p)) face($('#portrait'), p);
      const s = stats(p);
      text($('#level'), String(p.level));
      bar($('#health'), p.hp, s.health);
      bar($('#mana'), p.mana, s.mana);
      $('#unit').classList.toggle('fighting', g.fighting);
      $('#unit').classList.toggle('low', !p.corpse && p.hp / s.health < 0.25);
      drawTarget();
      drawParty();
      drawBoss();
      for (const row of rows) row();
      // Faces of whoever stands nearby are painted one by one, before anybody asks to see them.
      if (g.time > nextFace) {
        nextFace = g.time + 1.5;
        const unseen = g.nearest(
          (e) => ['enemy', 'npc', 'player'].includes(e.kind) && !studio.portrait(e, true),
          45,
        );
        if (unseen) studio.portrait(unseen);
      }
    },
    casts: drawCasts,
    interrupted: () => (broken = g.time),
  };
}
const families = { undead: 'seal-shadow', elemental: 'seal-fire', humanoid: 'seal-steel' };
export const kindOf = (e) => (species[e.species]?.type || '').replace(/^./, (x) => x.toUpperCase());
const busts = new Map();
function standIn(unit) {
  if (!unit) return '';
  const s = unit.species && species[unit.species],
    race = unit.race ?? s?.race;
  if (race === undefined) return art(families[s?.type] || 'paw');
  if (!painted({ race, woman: unit.woman ?? s?.woman ?? usually(race) })) return art(families.humanoid);
  if (!busts.has(race)) busts.set(race, bust(race, 96));
  return busts.get(race);
}
