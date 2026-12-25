// The small window with what a fallen enemy carried.
import { $, make } from './ui.js';
import { art, itemArt, tile } from './icons.js';
import { tip, hideTip } from './tooltip.js';
import { itemTip, goodTip, coins } from './cards.js';
import { goodInfo } from './crafts.js';
import { gear } from './items.js';
import { dist, clamp } from './realm.js';
import { options, capOf } from './settings.js';
import { narrow } from './desk.js';

export function lootWindow(g) {
  const { p } = g,
    box = $('#loot'),
    all = $('#lootAll');
  let fallen;
  function close() {
    if (fallen) {
      hideTip();
      g.sound('unbag');
    }
    fallen = null;
    box.hidden = true;
  }
  function open(e, at) {
    if (options.autoLoot) return g.take(e);
    if (!fallen) g.sound('bag');
    fallen = e;
    box.hidden = false;
    box.querySelector('b').textContent = e.name;
    all.textContent = 'Take all' + (matchMedia('(hover: hover)').matches ? ' · ' + capOf('interact') : '');
    fill();
    if (box.hidden) return;
    // Everything is measured in the pixels of the window itself, which may be drawn larger or smaller.
    const { offsetWidth: w, offsetHeight: h } = box,
      zoom = box.getBoundingClientRect().width / w,
      [wide, high] = [innerWidth / zoom, innerHeight / zoom],
      small = narrow.matches || !at,
      // On a phone it leaves the messages above the chat in view.
      top = small ? Math.min(high * 0.3, high - h - 370) : at.y / zoom - 40;
    box.style.left = clamp(small ? (wide - w) / 2 : at.x / zoom + 24, 8, wide - w - 8) + 'px';
    box.style.top = clamp(top, 70, Math.max(70, high - h - 130)) + 'px';
  }
  function take(i) {
    if (!fallen) return;
    g.take(fallen, i);
    hideTip();
    if (fallen.drops) fill();
    else close();
  }
  function fill() {
    const { coin, list } = fallen.drops,
      body = box.querySelector('div');
    body.replaceChildren();
    if (coin)
      body.append(
        make('button.q1', { html: tile(art('coin')), onclick: () => take(list.length) }, coins(coin)),
      );
    list.forEach((d, i) => {
      const it = d.item && gear(d.item);
      const b = make(
        'button.q' + (it ? it.quality : 1),
        { html: tile(it ? itemArt(d.item) : art(d.good)), onclick: () => take(i) },
        make('span', null, (it ? it.name : goodInfo(d.good).name) + (d.n > 1 ? ' ×' + d.n : '')),
      );
      tip(b, () => (it ? itemTip(d.item, p) : goodTip(d.good, g.owned(d.good))));
      body.append(b);
    });
    if (!coin && !list.length) close();
  }
  // Whatever else lies fallen here is emptied along with it.
  function takeAll() {
    if (fallen) g.takeAll();
    close();
  }
  all.onclick = takeAll;
  $('#lootClose').onclick = close;
  close();
  return {
    open,
    close,
    takeAll,
    get showing() {
      return !!fallen;
    },
    update() {
      if (fallen && (!g.lootable(fallen) || dist(fallen, p) > 6 || p.corpse)) close();
    },
  };
}
