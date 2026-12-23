import { races, classes, zoneAt, xpFor } from './realm.js';
import { validName, newHero, roster, store, upload, saveWarning, saveConflict } from './save.js';
import { $, icon, face, message, openPanel, action, closePanel } from './ui.js';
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
  ]).then(async ([{ play }, { openGallery }, { fillWardrobe }, { rehearsal }]) => {
    await openGallery();
    return { play, fillWardrobe, rehearsal };
  });
  // Whatever failed can be tried again.
  gathering.catch(() => (gathering = null));
  return gathering;
}
// While somebody chooses a hero, the paint is mixed and the land around that hero is built, in the gaps
// between frames. Another choice begins with another land, and whoever enters takes over what there is.
let rehearsing;
async function rehearse() {
  const p = selected ?? draft(),
    wanted = () => rehearsing === p;
  rehearsing = p;
  try {
    const { fillWardrobe, rehearsal } = await gather();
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
async function enter(p, replacing) {
  if ($('#enter').disabled) return;
  clearTimeout(still);
  rehearsing = null;
  unlock();
  $('#enter').disabled = true;
  $('#enter').textContent = 'Entering…';
  $('#crossing').classList.toggle('plain', !painted(p));
  // Paintings that are still downloading should not leave the player looking at a button.
  const patience = game ? 0 : setTimeout(() => lowerCurtain(zoneAt(p.x, p.z), p.race), 250);
  try {
    const { play, fillWardrobe } = await gather();
    fillCurtain(0.08);
    await fillWardrobe(30);
    fillCurtain(0.18);
    // The same hero again: the world is only built anew around him, whether he can be saved or not.
    const anew = game?.hero === p;
    // Keep the live game paused and exportable until the handoff is safe.
    if (game && !anew && !game.save()) return game.warn(saveWarning(game.hero));
    const saved = store(p, { replacing });
    if (!saved && !anew && saveConflict(p)) {
      const warning = 'The saved hero changed in another tab. Review the latest save before trying again.';
      if (game) return game.warn(warning);
      closePanel();
      heroes();
      message(warning);
      return;
    }
    if (!saved && !anew && game) {
      return game.warn('Import cancelled. Storage unavailable. Your current session is still open.');
    }
    closePanel();
    stage.dismiss();
    await lowerCurtain(zoneAt(p.x, p.z), p.race);
    game?.stop();
    game = null;
    fillCurtain(0.2);
    game = await play(p, { leave, chooseFile, again: enter });
    $('#creator').hidden = true;
    $('#play').classList.add('arriving');
    $('#play').hidden = false;
    await game.ready;
    if (!saved) message(saveWarning(p));
  } catch (error) {
    console.error(error);
    if (game) return game.warn('Import failed. Your current session is still open.');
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
  game.stop();
  game = null;
  $('#play').hidden = true;
  $('#creator').hidden = false;
  heroes();
}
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
    const zone = zoneAt(p.x, p.z);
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
  list.firstElementChild.click();
  list.scrollTop = 0;
}
function chooseFile() {
  $('#file').click();
}
$('.import').onclick = chooseFile;
$('#file').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const p = await upload(file);
    const existing = game?.hero.seed === p.seed ? game.hero : roster().find((h) => h.seed === p.seed);
    const panel = openPanel('Import save');
    panel.innerHTML =
      '<p>' +
      p.name +
      ' · Level ' +
      p.level +
      ' ' +
      classes[p.job][0] +
      '</p>' +
      (existing ? '<p>This replaces the saved version of this hero.</p>' : '');
    action('Continue as ' + p.name, () => enter(p, existing), 'primary');
    action('Cancel', closePanel);
  } catch (error) {
    const panel = openPanel('Import failed');
    panel.textContent = error.message;
    action('Choose another file', chooseFile);
  }
};
$('#roster').onclick = heroes;
pose();
heroes();
if (!thrifty) gather().catch(() => {}); // it is tried again on entering
