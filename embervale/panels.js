import { zones, gear, classes, races, stats, slots, mounts, petKinds, dist, clamp, xpFor } from './realm.js';
import { download, saveWarning } from './save.js';
import { direction } from './simulation.js';
import { $, action, openPanel, closePanel, icon, face, message } from './ui.js';
import { levels, volume } from './audio.js';

export function menus(g, api, draw) {
  const p = g.p;
  const button = (text, fn, primary = false) => action(text, fn, primary ? 'primary' : 'metal');
  const done = (fn) => () => {
    closePanel();
    fn();
    g.save();
  };
  function row(parent, picture, title, detail, verb, fn) {
    const el = document.createElement('div');
    el.className = 'row';
    el.innerHTML = picture + '<span>' + title + '<small>' + detail + '</small></span>';
    if (verb) action(verb, fn, 'metal', el);
    parent.append(el);
    return el;
  }
  function purchase(cost, fn) {
    if (p.coin < cost) {
      const error = $('#content .error') || document.createElement('p');
      error.className = 'error';
      error.textContent = 'You need ' + (cost - p.coin) + ' more coins.';
      $('#content').prepend(error);
      return;
    }
    p.coin -= cost;
    fn();
    g.save();
  }
  function go(e, interact = false) {
    closePanel();
    g.route(e, interact);
  }
  function talk(e) {
    const q = g.jobs[e.quest],
      state = p.quests[e.quest];
    const el = openPanel(e.name);
    el.innerHTML = '<h3>' + (e.role || '') + '</h3>';
    if (e.kind === 'player') {
      el.innerHTML =
        '<p>Level ' +
        e.level +
        ' ' +
        races[e.race][0] +
        ' ' +
        classes[e.job][0] +
        '</p><p>“I heard the path north is dangerous. Keep your hearthstone close.”</p>';
      button(
        'Wave',
        done(() => {
          e.speech = 'Hello, ' + p.name + '!';
          e.speaking = g.time + 5;
          g.log('[' + e.name + '] Safe travels!');
        }),
      );
    } else if (q) {
      const reward = gear(q.gear);
      if (state === -2) {
        el.innerHTML += '<p>“You’ve done us a good turn, ' + p.name + '. Safe travels.”</p>';
        button('Farewell', closePanel);
        return;
      }
      el.innerHTML +=
        '<h3>' +
        q.name +
        '</h3><p>' +
        q.task +
        '</p><p>Reward · ' +
        q.xp +
        ' XP · ' +
        q.coin +
        ' coins<br>' +
        reward.name +
        ' (+' +
        reward.bonus +
        ' ' +
        reward.stat +
        ')</p>';
      if (state === -1)
        button(
          'Accept Quest',
          done(() => g.quest(q)),
          true,
        );
      else if (state === q.need)
        button(
          'Complete Quest',
          done(() => g.quest(q)),
          true,
        );
      else button('Find objective · ' + state + ' / ' + q.need, () => go(g.objective(q)));
    } else if (e.role === 'Flight trainer') {
      el.innerHTML += '<p>Five coins for a skywing ride. You have ' + p.coin + ' coins.</p>';
      for (const z of zones)
        if (z !== g.zone) {
          row(
            el,
            icon(1),
            z.town,
            z.name + ' · Lv ' + z.level + '–' + z.high,
            'Fly · 5',
            done(() => g.fly(z.id)),
          );
        }
    } else if (e.role === 'Fishing trainer') {
      el.innerHTML +=
        '<p>Cast by any village pond. When the splash appears, reel in within three seconds. Hunters can offer fish to spirit animals.</p>';
      if (!p.fishing)
        button(
          'Learn Fishing · 2 coins',
          () =>
            purchase(2, () => {
              p.fishing = 1;
              closePanel();
              g.say('Fishing learned · cast beside the pond.');
            }),
          true,
        );
      else
        button(
          'Cast a line',
          done(() => g.cast(5)),
          true,
        );
      if (p.fish)
        button(
          'Sell silverfin · ' + 3 * p.fish + ' coins',
          done(() => {
            p.coin += 3 * p.fish;
            p.fish = 0;
          }),
        );
    } else if (e.role === 'Stable master') {
      el.innerHTML += '<p>Change riding mounts in Character. You have ' + p.coin + ' coins.</p>';
      mounts.forEach((name, i) => {
        const owned = p.stable.includes(i),
          cost = i * 38;
        row(el, icon(8), name, 12 + 2 * i + ' m/s', owned ? 'Equip' : 'Buy · ' + cost, () =>
          purchase(owned ? 0 : cost, () => {
            if (!owned) p.stable.push(i);
            p.mount = i;
            closePanel();
            g.say(name + ' equipped.');
          }),
        );
      });
    } else if (e.role === 'Quartermaster') {
      el.innerHTML += '<p>' + p.coin + ' coins · ' + p.potions + ' potions</p>';
      button('Buy a potion · 3 coins', () =>
        purchase(3, () => {
          p.potions++;
          talk(e);
        }),
      );
      for (let i = 0; i < 4; i++) {
        const id = (g.zone.level - 1) * 4 + i,
          item = gear(id),
          cost = 8 + item.tier;
        row(el, icon(item.icon), item.name, '+' + item.bonus + ' ' + item.stat, 'Buy · ' + cost, () => {
          if (p.bag.length === 40) return;
          purchase(cost, () => {
            p.bag.push(id);
            talk(e);
          });
        });
      }
      button('Sell spare gear', () => show('Bag'));
    } else if (e.kind === 'shrine') {
      button(
        'Set hearth to ' + g.zone.town,
        done(() => {
          p.hearth = g.zone.id;
          g.say('Hearthstone bound to ' + g.zone.town);
        }),
      );
    }
  }
  function show(title, warning) {
    if (p.corpse && ['Character', 'Bag', 'Pets'].includes(title)) {
      message('Recover your body first.');
      return;
    }
    const el = openPanel(title);
    if (title === 'Game menu') {
      el.innerHTML =
        '<p>' + p.name + ' · Level ' + p.level + ' ' + classes[p.job][0] + ' · ' + g.zone.name + '</p>';
      if (warning) {
        const status = el.querySelector('p');
        status.className = 'error';
        status.textContent = warning;
      }
      button('Resume', closePanel, true);
      button('Return to Main Menu', () => {
        if (g.save()) api.leave();
        else show('Game menu', saveWarning(p));
      });
      button(g.night ? 'Switch to Day' : 'Switch to Night', () => {
        g.night = !g.night;
        try {
          localStorage.setItem('embervale.night', String(g.night));
        } catch {}
        closePanel();
      });
      button('Controls & help', () => show('Controls'));
      for (const key of Object.keys(levels)) {
        const label = document.createElement('label');
        label.className = 'row';
        label.textContent = key;
        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = 0;
        slider.max = 100;
        slider.value = levels[key];
        slider.oninput = () => volume(key, slider.value);
        label.append(slider);
        el.append(label);
      }
      button('Export Save File', () => download(g.snapshot()));
      button('Import Save File', api.chooseFile);
      const link = document.createElement('a');
      link.href = $('#creator nav a').href;
      link.textContent = '‹ Back to Projects';
      el.append(link);
    } else if (title === 'Controls') {
      el.innerHTML =
        '<p>Move with WASD, arrow keys, the thumbstick, or tap the ground. Drag to look around. Scroll or pinch to zoom. Space jumps.</p><p>Tap a character or press F to interact. Look for a gold ? to accept a quest. Tap the quest tracker to travel to objectives and return to the giver with a gold ! for rewards.</p><p>Tab targets a foe. 1 starts automatic attacks, 2 uses your class skill, 3 heals, 4 drinks a potion. Esc pauses.</p><p>R rides, G fishes, H returns home. B opens your bag, C your character, L your quests, M your map. Hunters use P for pets.</p><p>Press Enter or / to chat. Type /help for commands. Nearby villagers and travelers are simulated locally. The game saves on this device. Export a copy before clearing browser data.</p>';
      button('Back', () => show('Game menu'));
    } else if (title === 'World map') {
      el.innerHTML =
        '<canvas width="1080" height="720" id="atlas"></canvas><p>▲ You &nbsp; ✦ Flight &nbsp; ? Quest &nbsp; ! Return &nbsp; ☠ Body<br>Choose a point to run there. Move manually to stop.</p>';
      const atlas = $('#atlas');
      draw(atlas, true);
      atlas.onclick = (e) => {
        const r = atlas.getBoundingClientRect();
        go({
          x: clamp(((e.clientX - r.left) / r.width) * 540 - 90, -88, 448),
          z: clamp(((e.clientY - r.top) / r.height) * 360 - 270, -268, 88),
        });
      };
      if (p.corpse) button('Travel to your body', () => go(p.corpse), true);
      else
        button('Find nearest flight trainer', () =>
          go(
            g.nearest((e) => e.role === 'Flight trainer'),
            true,
          ),
        );
    } else if (title === 'Character') {
      const s = stats(p);
      row(el, face(p.race), p.name, 'Level ' + p.level + ' ' + races[p.race][0] + ' ' + classes[p.job][0]);
      el.insertAdjacentHTML(
        'beforeend',
        '<p>Health ' +
          s.health +
          ' · Mana ' +
          s.mana +
          ' · Power ' +
          s.power +
          ' · Armor ' +
          s.armor +
          '<br>' +
          p.xp +
          ' / ' +
          xpFor(p.level) +
          ' XP · ' +
          p.coin +
          ' coins</p>',
      );
      p.worn.forEach((id, i) => {
        if (id === null) {
          row(el, '', slots[i], 'Empty');
          return;
        }
        const item = gear(id);
        row(el, icon(item.icon), item.name, '+' + item.bonus + ' ' + item.stat, 'Remove', () => {
          if (p.bag.length >= 40) return;
          p.bag.push(id);
          p.worn[i] = null;
          p.hp = Math.min(p.hp, stats(p).health);
          p.mana = Math.min(p.mana, stats(p).mana);
          g.save();
          show(title);
        });
      });
      button('Open bag', () => show('Bag'));
      for (const i of p.stable)
        row(
          el,
          icon(8),
          mounts[i],
          i === p.mount ? 'Equipped' : 'Mount',
          i === p.mount ? 'Ride' : 'Equip',
          () => {
            if (p.mount === i) {
              closePanel();
              if (!p.riding) g.cast(4);
            } else {
              p.mount = i;
              g.save();
              show(title);
            }
          },
        );
      row(
        el,
        icon(9),
        'Fishing',
        p.fishing ? 'Skill ' + p.fishing + ' · ' + p.fish + ' silverfin' : 'Untrained',
        'Trainer',
        () =>
          go(
            g.nearest((e) => e.role === 'Fishing trainer'),
            true,
          ),
      );
      if (p.job === 1) button('Pets', () => show('Pets'));
    } else if (title === 'Bag') {
      el.innerHTML =
        '<p>' +
        p.coin +
        ' coins · ' +
        p.bag.length +
        ' / 40 items · ' +
        p.potions +
        ' potions · ' +
        p.fish +
        ' fish</p>';
      for (const [i, id] of p.bag.entries()) {
        const a = gear(id),
          old = p.worn[a.slot],
          delta = a.bonus - (old === null ? 0 : gear(old).bonus);
        const line = row(
          el,
          icon(a.icon),
          a.name,
          '+' + a.bonus + ' ' + a.stat + ' (' + (delta >= 0 ? '+' : '') + delta + ')',
          'Equip',
          () => {
            g.equip(i);
            show(title);
          },
        );
        action(
          'Sell ' + a.tier,
          () => {
            p.coin += a.tier;
            p.bag.splice(i, 1);
            g.save();
            show(title);
          },
          'metal',
          line,
        );
      }
      button('Character', () => show('Character'));
    } else if (title === 'Quests') {
      el.innerHTML =
        '<p>Completed ' +
        p.quests.filter((q) => q === -2).length +
        ' / 18 · Select an objective to travel.</p>';
      for (const q of g.active) {
        const ready = p.quests[q.id] === q.need;
        row(
          el,
          icon(13),
          q.name + ' · ' + p.quests[q.id] + '/' + q.need,
          ready ? 'Return to ' + q.giver.name : q.task,
          ready ? 'Return' : 'Go',
          () => go(g.objective(q), true),
        );
      }
      const nearby = g.nearest((e) => e.quest !== undefined && p.quests[e.quest] === -1);
      if (nearby) button('Find next quest · ' + nearby.name, () => go(nearby, true));
      if (!g.active.length)
        el.insertAdjacentHTML(
          'beforeend',
          '<p>Wardens and herbalists live in town. A pathfinder camps northwest of each village.</p>',
        );
    } else if (title === 'Pets' && p.job === 1) {
      el.innerHTML =
        '<p>Train a pet with 1 silverfin and 3 coins. Each rank adds 2 power. You have ' +
        p.fish +
        ' fish and ' +
        p.coin +
        ' coins.</p><p>Assist defends you. Attack sends your pet after a selected enemy. Passive keeps it by your side.</p>';
      for (const [i, rank] of p.pets.entries())
        if (rank) {
          const line = row(
            el,
            icon(i >= 2 ? 7 : 8),
            petKinds[i],
            'Rank ' + rank + ' / 10',
            i === p.pet ? 'Dismiss' : 'Call',
            () => {
              p.pet = p.pet === i ? -1 : i;
              g.save();
              show(title);
            },
          );
          if (rank < 10)
            action(
              'Train',
              () => {
                if (!p.fish) {
                  show(title);
                  el.prepend('Catch a silverfin first. ');
                  return;
                }
                purchase(3, () => {
                  p.pets[i]++;
                  p.fish--;
                  show(title);
                });
              },
              'metal',
              line,
            );
        }
      for (const [i, cmd] of ['Assist', 'Attack', 'Passive'].entries())
        button((p.command === i ? '✓ ' : '') + cmd, () => {
          p.command = i;
          g.save();
          show(title);
        });
      const spirit = g.nearest((e) => e.kind === 'wild' && e.pet >= 2);
      const common = g.nearest((e) => e.kind === 'wild' && e.pet < 2);
      if (common) button('Track a ' + common.name, () => go(common, true));
      if (spirit) {
        el.insertAdjacentHTML(
          'beforeend',
          '<p>A rare spirit stirs in ' +
            zones[spirit.zone].name +
            ', ' +
            direction(p, spirit) +
            ' of here. Bring a fish and follow its blue dot on the minimap.</p>',
        );
        button('Follow spirit tracks', () => go({ x: spirit.home.x + 10, z: spirit.home.z - 12 }));
      } else el.insertAdjacentHTML('beforeend', '<p>The spirit of this realm has bonded with you.</p>');
    }
  }
  return { show, talk };
}
