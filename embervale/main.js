import { races, classes, xpFor } from './realm.js';
import { validName, newHero } from './save.js';
import { heroes as kept, roster, unread, heroOf, landOf, regionOf, enlist } from './heroes.js';
import { hold, save, saveAsAnother, onTrouble } from './heroes.js';
import { strongbox } from './strongbox.js';
import { $, icon, face, message, action, closePanel } from './ui.js';
import { unlock, sound } from './audio.js';
import { lowerCurtain, liftCurtain, fillCurtain } from './crossing.js';
import { sitter, painted } from './sitter.js';
import { usually } from './builds.js';
import { atLeisure } from './steps.js';

document.addEventListener(
  'click',
  (e) => {
    if (e.isTrusted && e.target.closest('button')) {
      unlock();
      sound('click');
    }
  },
  true,
);

let race = 0,
  job = 0,
  sex, // whether a woman was asked for; until somebody chooses, every race is who was painted
  game,
  selected;
for (const [sel, items] of [
  ['#races', races],
  ['#classes', classes],
]) {
  const isRace = items === races;
  items.forEach(([name, info], i) => {
    const b = document.createElement('button');
    b.innerHTML =
      (isRace ? face(i) : icon(i)) + '<span><strong>' + name + '</strong><small>' + info + '</small></span>';
    b.onclick = () => {
      for (const peer of b.parentElement.children) peer.setAttribute('aria-pressed', peer === b);
      if (isRace) race = i;
      else job = i;
      pose();
    };
    $(sel + ' div').append(b);
    b.setAttribute('aria-pressed', i === 0);
  });
}
const sexes = [...document.querySelectorAll('#sexes button')];
sexes.forEach((b, i) => {
  b.onclick = () => {
    sex = i === 1;
    pose();
  };
});
// Whoever would enter the world now. The seed tells the land, which the menu already builds. So it stays the
// same until a hero has gone there.
const someWorld = () => crypto.getRandomValues(new Uint32Array(1))[0];
let seed = someWorld();
const draft = (name = '') => newHero(name, race, job, seed, sex ?? usually(race));
// Show the choice on the stage and in the list of races.
function pose() {
  const p = draft();
  sexes.forEach((b, i) => b.setAttribute('aria-pressed', p.woman === (i === 1)));
  choose(p);
  document
    .querySelectorAll('#races .portrait')
    .forEach((el, i) => stage.portrait(el, { ...p, race: i, woman: sex ?? usually(i) }));
}
$('#glints').innerHTML = Array.from(
  { length: 48 },
  () =>
    '<i style="left:' +
    Math.random() * 100 +
    '%;top:' +
    Math.random() * 110 +
    '%;animation-delay:-' +
    Math.random() * 10 +
    's"></i>',
).join('');
$('#random').onclick = () => {
  const pick = (s) => s.split(' ')[Math.floor(Math.random() * s.split(' ').length)];
  $('#name').value =
    pick('Cor Syl Ael Merr Ori Dain Tor Iri Tyr Val Eil Hal') +
    pick('wyn a dan rin ane ael dor is mon elle en ar');
};
$('#start').onsubmit = (e) => {
  e.preventDefault();
  if (selected) return enter(selected);
  const name = $('#name').value.trim();
  if (!validName(name)) {
    message('Use 2–16 letters, spaces, hyphens or apostrophes.');
    return;
  }
  enter(draft(name));
};
// The world's code and paintings are fetched as soon as the menu stands, unless somebody has to save on data.
const thrifty = navigator.connection?.saveData;
let gathering;
function gather() {
  gathering ??= Promise.all([
    import('./game.js'),
    import('./gallery.js'),
    import('./wardrobe.js'),
    import('./prewarm.js'),
  ]).then(async ([{ play }, { openGallery }, { fillWardrobe }, { rehearsal, mix }]) => {
    await openGallery();
    mix();
    return { play, fillWardrobe, rehearsal };
  });
  // Whatever failed can be tried again.
  gathering.catch(() => (gathering = null));
  return gathering;
}
// The land takes longest, and it needs no paintings. So a worker begins with it as soon as anybody knows
// whose land it will be.
const plough = (p) => import('./view.js').then(({ foresee }) => void foresee(p));
// While somebody chooses a hero, the paint is mixed and the land around that hero is built, in the gaps
// between frames. Another choice begins with another land, and whoever enters takes over what there is.
let rehearsing;
async function rehearse() {
  const p = selected ?? draft(),
    wanted = () => rehearsing === p;
  rehearsing = p;
  try {
    await plough(p);
    const { fillWardrobe, rehearsal } = await gather();
    if (!wanted()) return;
    await fillWardrobe(6);
    await atLeisure(rehearsal(p), wanted);
  } catch {
    // It is tried again with the next choice, and at the latest on entering.
  }
}
// Nobody can sit for a picture before the paint is mixed.
const stage = sitter(async () => {
  const { fillWardrobe } = await gather();
  await fillWardrobe(6);
  return (await import('./studio.js')).studio;
});
let still;
function choose(p) {
  stage.pose(p);
  clearTimeout(still);
  if (!thrifty) still = setTimeout(rehearse, 150);
}
// With `steal` a hero is taken over from another window, which saves him and stops.
let stolen = false;
async function enter(p, steal = false) {
  if ($('#enter').disabled) return;
  clearTimeout(still);
  rehearsing = null;
  unlock();
  $('#enter').disabled = true;
  $('#enter').textContent = 'Entering…';
  $('#crossing').classList.toggle('plain', !painted(p));
  // Paintings that are still downloading should not leave the player looking at a button.
  const patience = game ? 0 : setTimeout(() => lowerCurtain(regionOf(p), p.race), 250);
  try {
    const [{ play }] = await Promise.all([gather(), plough(p)]);
    fillCurtain(0.18);
    // The same hero again: only the world is built anew around him.
    if (game?.hero !== p) {
      const made = p.id ? p : enlist(p),
        got = await hold(made.id, { steal, onSave: () => game?.save(true), onLost: taken });
      if (!got.ok) return box.elsewhere(p.name, () => (closePanel(), enter(p, true)));
      stolen = false;
      // What the browser has is the newest. Somebody new is written down before his first step.
      p = got.hero ?? made;
      if (!got.hero) save(p, { important: true });
    }
    closePanel();
    stage.dismiss();
    await lowerCurtain(regionOf(p), p.race);
    game?.stop();
    game = null;
    fillCurtain(0.2);
    game = await play(p, { leave, saves: box.list, remind, again: enter });
    $('#creator').hidden = true;
    $('#play').classList.add('arriving');
    $('#play').hidden = false;
    await game.ready;
    if (stolen) taken();
  } catch (error) {
    console.error(error);
    kept.release();
    $('#play').hidden = true;
    $('#creator').hidden = false;
    stage.pose(selected ?? p);
    message('The world could not load. Check WebGL 2 support and reload.');
  } finally {
    clearTimeout(patience);
    $('#play').classList.remove('arriving');
    liftCurtain();
    $('#enter').disabled = false;
    $('#enter').textContent = 'Enter World';
  }
}
function leave() {
  closePanel();
  game?.stop();
  game = null;
  kept.release();
  $('#play').hidden = true;
  $('#creator').hidden = false;
  heroes();
}
// Another window goes on with this hero. This one has saved him and steps back.
function taken() {
  stolen = true;
  // While the world is still being built, enter() comes back to this.
  if (!game) return;
  const { id } = game.hero;
  leave();
  box.taken(() => (closePanel(), enter(heroOf(id), true)), closePanel);
}
function remind(p) {
  const kind = kept.reminder(p);
  return !!kind && box.remind(kind);
}
const box = strongbox({
  heroes: kept,
  place: landOf,
  play(id) {
    if (game) leave();
    enter(heroOf(id));
  },
  before: () => game?.save(true),
  // Whoever was replaced while in play must not go on as his older self.
  changed(ids) {
    if (!game) heroes();
    else if (ids.includes(game.hero.id)) leave();
  },
  portrait: (el, p) => stage.portrait(el, p),
});
function setMode(selecting) {
  $('#creator').classList.toggle('selecting', selecting);
  $('#mode').textContent = selecting ? 'Select Character' : 'Create Character';
  for (const sel of ['#heroes', '#journey', '#chosen']) $(sel).hidden = !selecting;
  for (const sel of ['#races', '#classes', '#sexes', '#start label', '.nameplate']) $(sel).hidden = selecting;
  $('#name').disabled = selecting;
  $('#roster').hidden = selecting || !roster().length;
}
$('#create').onclick = () => {
  selected = null;
  seed = someWorld();
  setMode(false);
  $('#name').value = '';
  pose();
};
function heroes() {
  const saved = roster();
  if (!saved.length) {
    if (selected) $('#create').click();
    return;
  }
  setMode(true);
  const list = $('#heroes > div');
  list.replaceChildren();
  for (const p of saved) {
    const title = 'Level ' + p.level + ' · ' + races[p.race][0] + ' ' + classes[p.job][0];
    const zone = regionOf(p);
    const b = action(
      '',
      () => {
        selected = p;
        for (const peer of list.children) peer.setAttribute('aria-pressed', peer === b);
        choose(p);
        $('#chosen').innerHTML =
          '<strong>' + p.name + '</strong><small>' + title + ' · ' + zone.name + '</small>';
        $('#journey > div').innerHTML =
          '<strong>' +
          zone.name +
          '</strong><small>' +
          (p.corpse ? 'Spirit form' : title) +
          '</small>' +
          '<progress aria-label="Experience" value="' +
          p.xp +
          '" max="' +
          xpFor(p.level) +
          '"></progress>' +
          '<small>' +
          p.xp +
          ' / ' +
          xpFor(p.level) +
          ' XP</small><hr>' +
          '<span>Quests completed <b>' +
          p.quests.filter((q) => q === -2).length +
          '</b></span>' +
          '<span>Coins <b>' +
          p.coin +
          '</b></span><span>Fish caught <b>' +
          p.fish +
          '</b></span>';
      },
      '',
      list,
    );
    b.innerHTML = face(p.race) + '<span><strong>' + p.name + '</strong><small>' + title + '</small></span>';
    b.title = title;
    stage.portrait(b.firstChild, p);
  }
  for (const { name } of unread()) {
    const b = action('', box.list, 'lost', list);
    b.innerHTML = face(0) + '<span><strong></strong><small>Cannot be read. Look here</small></span>';
    b.querySelector('strong').textContent = name || 'A hero without a name';
  }
  list.firstElementChild.click();
  list.scrollTop = 0;
}
$('.import').onclick = box.list;
box.welcome($('#creator'));
onTrouble((why) => {
  if (why === 'another tab' && game) box.parted(() => (game.hero.id = saveAsAnother(game.hero).id));
  else box.fails(why);
});
// The large store answers a moment later. After a cleaned browser it brings everybody back.
kept.ready.then(({ changed }) => changed && !game && heroes());
$('#roster').onclick = heroes;
pose();
heroes();
if (!thrifty) gather().catch(() => {}); // it is tried again on entering
