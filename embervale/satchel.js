// The bag: forty places for gear, and a pouch where gathered goods lie in stacks of twenty. The rules only count what
// a hero owns. Where each thing lies is the player's own affair, and is remembered on this device.
import { make, message } from './ui.js';
import { art, itemArt, tile } from './icons.js';
import { itemTip, goodTip, goodInfo, whyNot, coins } from './cards.js';
import { tip, hideTip } from './tooltip.js';
import { gear } from './items.js';
import { goods, materials } from './crafts.js';

const ROOM = 40,
  STACK = 20,
  POUCH = 16;
const shelf = 'embervale.bags';
const kept = () => {
  try {
    return JSON.parse(localStorage.getItem(shelf)) || {};
  } catch {
    return {};
  }
};
export function satchel(g, kit) {
  const { p } = g;
  // places: an item, or null. stacks: { key, n }, or null.
  let places = Array(ROOM).fill(null),
    stacks = Array(POUCH).fill(null);
  const order = ['potion', ...Object.keys(goods), 'fish', ...Object.keys(materials)];
  try {
    const old = kept()[p.seed];
    old?.gear?.forEach((n, i) => i < ROOM && (places[i] = p.bag[n] ?? null));
    if (Array.isArray(old?.goods))
      stacks = old.goods.map((s) =>
        s && order.includes(s[0]) && s[1] > 0 ? { key: s[0], n: Math.min(STACK, Math.floor(s[1])) } : null,
      );
  } catch {}
  function keep() {
    const all = kept();
    all[p.seed] = {
      gear: places.map((x) => (x ? p.bag.indexOf(x) : -1)),
      goods: stacks.map((s) => s && [s.key, s.n]),
    };
    try {
      localStorage.setItem(shelf, JSON.stringify(all));
    } catch {}
  }
  // Bring the places in line with what the hero really owns.
  function settle() {
    const owned = new Set(p.bag),
      seen = new Set();
    places = places.map((x) => (x && owned.has(x) && !seen.has(x) && seen.add(x) ? x : null));
    for (const item of p.bag) if (!seen.has(item)) places[places.indexOf(null)] = item;
    for (const key of order) {
      const mine = stacks.filter((s) => s?.key === key);
      let more = g.owned(key) - mine.reduce((n, s) => n + s.n, 0);
      for (const s of mine) {
        const n = more > 0 ? Math.min(STACK - s.n, more) : 0;
        s.n += n;
        more -= n;
      }
      for (const s of mine.reverse()) {
        const n = more < 0 ? Math.min(s.n, -more) : 0;
        s.n -= n;
        more += n;
        if (!s.n) stacks[stacks.indexOf(s)] = null;
      }
      while (more > 0) {
        const n = Math.min(STACK, more),
          free = stacks.indexOf(null);
        stacks[free < 0 ? stacks.length : free] = { key, n };
        more -= n;
      }
    }
    // The pouch grows by whole rows, and shrinks again when its last rows are empty.
    while (stacks.length > POUCH && stacks.slice(-8).every((s) => !s)) stacks.length -= 8;
    while (stacks.length % 8) stacks.push(null);
  }
  function sort() {
    places = [...p.bag].sort((a, b) => {
      const x = gear(a),
        y = gear(b);
      return y.quality - x.quality || x.slot - y.slot || y.score - x.score;
    });
    while (places.length < ROOM) places.push(null);
    stacks = Array(POUCH).fill(null);
    settle();
    keep();
  }
  // Lay one thing down where another lies: like goods join, anything else changes places.
  function move(list, from, to) {
    const a = list[from],
      b = list[to];
    if (from === to || !a) return;
    if (b && a.key && a.key === b.key) {
      const n = Math.min(STACK - b.n, a.n);
      b.n += n;
      a.n -= n;
      if (!a.n) list[from] = null;
      if (n) return keep();
    }
    [list[from], list[to]] = [b, a];
    keep();
  }
  function split(from, n) {
    const s = stacks[from];
    let free = stacks.indexOf(null);
    if (free < 0) {
      free = stacks.length;
      stacks.push(...Array(8).fill(null));
    }
    s.n -= n;
    stacks[free] = { key: s.key, n };
    keep();
  }
  const better = (item) => {
    const it = gear(item),
      old = p.worn[it.slot];
    return g.usable(item) && it.score > (old ? gear(old).score : 0);
  };

  // ——— Carrying things with the mouse or a finger ———
  function carry(b, list, i, redraw) {
    b.dataset.place = i;
    b.dataset.list = list === stacks ? 'goods' : 'gear';
    if (!list[i]) return;
    b.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const { clientX: x, clientY: y } = e;
      let ghost;
      const follow = (m) => {
        if (!ghost && Math.hypot(m.clientX - x, m.clientY - y) < 7) return;
        if (!ghost) {
          hideTip();
          b.setPointerCapture(e.pointerId);
          ghost = make('div.lifted', { html: tile(list === stacks ? art(list[i].key) : itemArt(list[i])) });
          document.body.append(ghost);
          b.classList.add('carried');
        }
        ghost.style.transform = 'translate(' + m.clientX + 'px,' + m.clientY + 'px)';
      };
      const drop = (m) => {
        b.removeEventListener('pointermove', follow);
        b.removeEventListener('pointerup', drop);
        b.removeEventListener('pointercancel', drop);
        b.classList.remove('carried');
        if (!ghost) return;
        ghost.remove();
        // The press that ends here was no click.
        b.addEventListener('click', (c) => c.stopImmediatePropagation(), { capture: true, once: true });
        setTimeout(() => {
          if (m.type === 'pointerup') land(document.elementFromPoint(m.clientX, m.clientY), list, i);
          redraw();
        });
      };
      b.addEventListener('pointermove', follow);
      b.addEventListener('pointerup', drop);
      b.addEventListener('pointercancel', drop);
    });
  }
  function land(under, list, i) {
    const to = under?.closest('[data-place]');
    if (to && to.dataset.list === (list === stacks ? 'goods' : 'gear'))
      move(list, i, Number(to.dataset.place));
    else if (list === places && under?.closest('.doll')) g.equip(p.bag.indexOf(list[i]));
    else if (list === places && under?.closest('[data-kind~=shop]')) kit.sell(list[i]);
  }

  // A press on a piece of gear: speak of it in the chat, sell it to an open shop, or put it on.
  function press(item, e) {
    if (e?.shiftKey) return kit.mention(item);
    if (kit.selling()) return kit.sell(item);
    g.equip(p.bag.indexOf(item));
  }
  const gearHint = (item) =>
    kit.selling() ? 'Click to sell' : whyNot(item, p) ? 'Drag to move' : 'Click to wear · drag to move';
  function backpack(redraw) {
    const grid = make('div.grid');
    places.forEach((item, i) => {
      if (!item) {
        const empty = make('span.slot.void');
        carry(empty, places, i, redraw);
        return grid.append(empty);
      }
      const it = gear(item);
      const b = kit.slotOf(
        itemArt(item),
        it.quality,
        it.name,
        0,
        (e) => (press(item, e), redraw()),
        () => itemTip(item, p, { hint: gearHint(item) }),
      );
      b.oncontextmenu = (e) => {
        e.preventDefault();
        press(item);
        redraw();
      };
      if (['class', 'kind', 'level'].includes(whyNot(item, p))) b.classList.add('wrong');
      else if (better(item)) b.append(make('u', { title: 'Upgrade' }, '▲'));
      if (it.broken) b.classList.add('broken');
      carry(b, places, i, redraw);
      grid.append(b);
    });
    return grid;
  }
  // How many of a stack: a small card with a slider and two buttons.
  let asking = null,
    // On a phone there is no Shift: the button makes the next touch divide a stack.
    splitting = false;
  function askSplit(i, redraw) {
    asking = { i, n: Math.ceil(stacks[i].n / 2) };
    redraw();
  }
  function splitter(redraw) {
    const s = stacks[asking.i];
    if (!s || s.n < 2) return (asking = null);
    asking.n = Math.min(asking.n, s.n - 1);
    const shown = make('b', null, String(asking.n)),
      slider = make('input', {
        type: 'range',
        min: 1,
        max: s.n - 1,
        value: asking.n,
        oninput: () => (shown.textContent = asking.n = Number(slider.value)),
      });
    slider.setAttribute('aria-label', 'How many');
    const done = (fn) => () => {
      const { i, n } = asking;
      asking = null;
      fn?.(i, n);
      redraw();
    };
    const card = make(
      'div.splitter',
      { html: tile(art(s.key)) },
      shown,
      slider,
      kit.selling()
        ? kit.small(
            'Sell',
            done((i, n) => sellSome(i, n)),
            !sellable(s.key),
          )
        : kit.small('Split', done(split)),
      kit.small('Cancel', done()),
    );
    return card;
  }
  const sellable = (key) => key === 'fish' || key in materials;
  function sellSome(i, n) {
    const s = stacks[i];
    if (!sellable(s.key)) return message('Nobody buys that back.');
    s.n -= n;
    if (!s.n) stacks[i] = null;
    g.sellGoods(s.key, n);
  }
  function pouch(redraw) {
    const grid = make('div.grid.supplies');
    stacks.forEach((s, i) => {
      if (!s) {
        const empty = make('span.slot.void');
        carry(empty, stacks, i, redraw);
        return grid.append(empty);
      }
      const use = s.key === 'potion' || s.key in goods,
        hint = kit.selling() ? (sellable(s.key) ? 'Click to sell the stack' : '') : use ? 'Click to use' : '';
      const b = kit.slotOf(
        art(s.key),
        1,
        goodInfo(s.key).name,
        s.n,
        (e) => {
          if ((e.shiftKey || splitting) && s.n > 1) {
            splitting = false;
            return askSplit(i, redraw);
          }
          if (kit.selling()) sellSome(i, s.n);
          else if (use) g.use(s.key);
          redraw();
        },
        () =>
          goodTip(
            s.key,
            g.owned(s.key),
            [hint, s.n > 1 && 'Shift-click to split'].filter(Boolean).join(' · '),
          ),
      );
      b.oncontextmenu = (e) => {
        e.preventDefault();
        if (use && !kit.selling()) g.use(s.key);
        redraw();
      };
      carry(b, stacks, i, redraw);
      grid.append(b);
    });
    return grid;
  }
  return {
    watch: () =>
      [
        p.bag.length,
        p.coin,
        p.level,
        kit.selling(),
        order.map((k) => g.owned(k)),
        p.worn.map((x) => (x ? gear(x).score : 0)),
      ].join() + p.bag.map((x) => gear(x).name).join(),
    draw(el) {
      const redraw = kit.again('Bag');
      settle();
      const divide = kit.small('Split', () => {
        splitting = !splitting;
        redraw();
      });
      divide.setAttribute('aria-pressed', splitting);
      if (!stacks.some((s) => s?.n > 1)) divide.disabled = true;
      el.append(
        backpack(redraw),
        make(
          'h3',
          null,
          'Pouch',
          make('small', null, splitting ? 'Touch the stack to divide' : 'gathered goods and supplies'),
        ),
        pouch(redraw),
      );
      if (asking) el.append(splitter(redraw) || '');
      el.append(
        make(
          'div.foot',
          null,
          make('span', null, p.bag.length + ' / ' + ROOM),
          kit.small('Sort', () => {
            sort();
            redraw();
          }),
          divide,
          coins(p.coin),
        ),
      );
    },
  };
}
