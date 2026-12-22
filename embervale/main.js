import { races, classes, zoneAt, xpFor } from './realm.js';
import { validName, newHero, roster, store, upload, saveWarning, saveConflict } from './save.js';
import { $, icon, face, message, openPanel, action, closePanel } from './ui.js';
import { unlock, sound } from './audio.js';
import { lowerCurtain, liftCurtain } from './crossing.js';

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
      if (isRace) {
        race = i;
        $('#figure').dataset.race = i;
        $('#figure').style.setProperty('--offset', (i * 100) / 3 + '%');
      } else job = i;
    };
    $(sel + ' div').append(b);
    if (i === 0) b.click();
  });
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
  enter(newHero(name, race, job));
};
// The first touch of this page means that somebody wants to play. The world's code and paintings are fetched then,
// and the paint for everybody's clothes is mixed while the hero is being chosen.
let gathering;
function gather() {
  gathering ??= Promise.all([import('./game.js'), import('./gallery.js'), import('./wardrobe.js')]).then(
    async ([{ play }, { openGallery }, { fillWardrobe }]) => {
      await openGallery();
      return { play, fillWardrobe };
    },
  );
  // Whatever failed can be tried again.
  gathering.catch(() => (gathering = null));
  return gathering;
}
for (const sign of ['pointerdown', 'keydown', 'focusin'])
  $('#creator').addEventListener(
    sign,
    () =>
      gather()
        .then(({ fillWardrobe }) => fillWardrobe(6))
        .catch(() => {}),
    { once: true },
  );
async function enter(p, replacing) {
  if ($('#enter').disabled) return;
  unlock();
  $('#enter').disabled = true;
  $('#enter').textContent = 'Entering…';
  // Paintings that are still downloading should not leave the player looking at a button.
  const patience = game ? 0 : setTimeout(() => lowerCurtain(zoneAt(p.x, p.z), p.race), 250);
  try {
    const { play, fillWardrobe } = await gather();
    await fillWardrobe();
    // Keep the live game paused and exportable until the handoff is safe.
    if (game && !game.save()) return game.warn(saveWarning(game.hero));
    const saved = store(p, { replacing });
    if (!saved && saveConflict(p)) {
      const warning = 'The saved hero changed in another tab. Review the latest save before trying again.';
      if (game) return game.warn(warning);
      closePanel();
      heroes();
      message(warning);
      return;
    }
    if (!saved && game) {
      return game.warn('Import cancelled. Storage unavailable. Your current session is still open.');
    }
    closePanel();
    await lowerCurtain(zoneAt(p.x, p.z), p.race);
    game?.stop();
    game = null;
    game = play(p, { leave, chooseFile });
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
  for (const sel of ['#races', '#classes', '#start label', '.nameplate']) $(sel).hidden = selecting;
  $('#name').disabled = selecting;
  $('#roster').hidden = selecting || !roster().length;
}
$('#create').onclick = () => {
  selected = null;
  setMode(false);
  $('#name').value = '';
  $('#races button[aria-pressed=true]').click();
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
        $('#figure').dataset.race = p.race;
        $('#figure').style.setProperty('--offset', (p.race * 100) / 3 + '%');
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
heroes();
