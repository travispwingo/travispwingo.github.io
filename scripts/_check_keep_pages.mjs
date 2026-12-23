// The keep in real browsers: Chromium and WebKit, their own stores, two windows, a full disk, closed stores,
// a page that dies while writing, and the windows themselves pressed by a hand.
//   BASE_URL=http://127.0.0.1:4173 node scripts/_check_keep_pages.mjs [chromium] [webkit] [--round ...]
// WEBKIT is the program of that browser, and WEBKIT_PLAYWRIGHT the module that can speak to it, when they are
// not the usual ones. Both browsers in one run also carry the file from the one into the other.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';

const { WEBKIT, WEBKIT_PLAYWRIGHT = 'playwright' } = process.env,
  need = createRequire(import.meta.url),
  start = (engine) =>
    engine === 'webkit'
      ? need(WEBKIT_PLAYWRIGHT).webkit.launch({ executablePath: WEBKIT })
      : need('playwright')[engine].launch(),
  base = process.env.BASE_URL ?? 'http://127.0.0.1:4173',
  saves = new URL('./saves/', import.meta.url),
  names = readdirSync(saves).filter((f) => /^\d.*\.json$/.test(f)).sort(),
  old = names.map((f) => JSON.parse(readFileSync(new URL(f, saves))));
const flags = process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2)),
  chosen = process.argv.slice(2).filter((a) => !a.startsWith('--')),
  engines = chosen.length ? chosen : ['chromium', 'webkit'];

// An empty page on the address of the game, with the stores of the game and nothing else.
const blank = base + '/embervale/blank.html';
async function fresh(browser, script, options = {}) {
  const context = await browser.newContext(options);
  await context.route(
    '**/blank.html',
    (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Keep</title>' }),
  );
  if (script) await context.addInitScript(script);
  return context;
}
async function open(context) {
  const page = await context.newPage();
  page.on('pageerror', (e) => {
    throw Error('The page fell over: ' + e.message);
  });
  await page.goto(blank);
  return page;
}
// The door of the game, as the game opens it.
const wake = (page) =>
  page.evaluate(async () => {
    const door = await import('./heroes.js');
    globalThis.told = [];
    door.onTrouble((why) => told.push(why));
    Object.assign(globalThis, door);
    globalThis.all = () => heroes.list().map((e) => e.hero).sort((a, b) => (a.id < b.id ? -1 : 1));
    return heroes.ready;
  });
const seeded = async (context, rows = old, settings = {}) => {
  const page = await open(context);
  await page.evaluate(
    ([rows, settings]) => {
      localStorage.setItem('embervale.heroes.1', JSON.stringify(rows));
      for (const [k, v] of Object.entries(settings)) localStorage.setItem('embervale.' + k, v);
    },
    [rows, settings],
  );
  await wake(page);
  return page;
};
const again = async (page) => {
  await page.goto(blank);
  return wake(page);
};
const everybody = (page) => page.evaluate(() => all());
const outside = (page) =>
  page.evaluate(async () => {
    const { blob, name } = await heroes.file(),
      bytes = new Uint8Array(await blob.arrayBuffer());
    return { name, size: bytes.length, text: await blob.text() };
  });
const inside = (page, text, settings = true) =>
  page.evaluate(
    async ([text, withSettings]) => {
      const seen = await heroes.look(new Blob([text]));
      return seen.fault ? seen : heroes.take(seen, { withSettings });
    },
    [text, settings],
  );
const files = {};
const sections = {
  // One file out, every store emptied, the file in, and the same heroes to the last field.
  async round(browser, engine) {
    const settings = { options: '{"size":110}', 'volume.music': '40', keys: '{"jump":"KeyJ"}' },
      context = await fresh(browser),
      page = await seeded(context, old, settings),
      before = await everybody(page);
    assert.equal(before.length, 20);
    const file = await outside(page);
    files[engine] = { ...file, before };
    // A cleaned browser: nothing in either store.
    await page.evaluate(async () => {
      localStorage.clear();
      for (const { name } of await indexedDB.databases()) indexedDB.deleteDatabase(name);
    });
    await page.close();
    const next = await open(context);
    assert.equal(await next.evaluate(() => localStorage.length), 0);
    await wake(next);
    assert.deepEqual(await everybody(next), [], 'the browser is empty');
    assert((await inside(next, file.text)).ok);
    assert.deepEqual(await everybody(next), before);
    await again(next);
    assert.deepEqual(await everybody(next), before, 'and after a reload');
    const kept = await next.evaluate(
      () => Object.fromEntries(
        ['options', 'volume.music', 'keys'].map((k) => [k, localStorage['embervale.' + k]]),
      ),
    );
    assert.deepEqual(kept, settings);
    await context.close();
    // The file of the one browser in the other.
    let both = '';
    for (const [name, theirs] of Object.entries(files)) {
      if (name === engine) continue;
      const guest = await fresh(browser),
        there = await open(guest);
      await wake(there);
      assert((await inside(there, theirs.text)).ok);
      assert.deepEqual(await everybody(there), theirs.before, name + ' to ' + engine);
      await guest.close();
      both = ', and from ' + name + ' to ' + engine;
    }
    return `20 heroes in ${(file.size / 1000).toFixed(1)} KB, to the last field${both}`;
  },
  // Either store wiped alone: the other brings everybody back.
  async wiped(browser) {
    const context = await fresh(browser),
      page = await seeded(context),
      before = await everybody(page);
    await page.waitForTimeout(200);
    await page.evaluate(() => localStorage.clear());
    await again(page);
    assert.deepEqual(await everybody(page), before, 'localStorage wiped');
    assert((await page.evaluate(() => localStorage.length)) >= 20, 'and filled again');
    await page.goto(blank);
    await page.evaluate(
      () => new Promise((done) => (indexedDB.deleteDatabase('embervale-vault').onsuccess = done)),
    );
    await again(page);
    assert.deepEqual(await everybody(page), before, 'IndexedDB wiped');
    // Wiped while the game is open: the next save puts all of them back.
    const count = await page.evaluate(() => {
      localStorage.clear();
      const p = all()[0];
      heroes.save({ ...p, played: 9 }, { important: true });
      return Object.keys(localStorage).filter((k) => /\.hero\./.test(k)).length;
    });
    assert(count >= 20, 'put back at once, ' + count);
    await context.close();
    return 'localStorage alone, IndexedDB alone, and under our hands';
  },
  async tabs(browser) {
    const context = await fresh(browser),
      a = await seeded(context, old.slice(0, 2)),
      b = await open(context);
    await wake(b);
    const id = (await everybody(a))[0].id;
    const locks = await a.evaluate(() => !!navigator.locks);
    const held = await a.evaluate(async (id) => {
      globalThis.marks = [];
      const got = await heroes.hold(id, {
        onLost: () => marks.push('lost'),
        onSave: () => {
          marks.push('asked');
          heroes.save({ ...heroes.hero(id), coin: 777, played: 50 }, { important: true });
        },
      });
      return got.ok;
    }, id);
    assert(held);
    assert.deepEqual(await b.evaluate((id) => heroes.hold(id), id), { ok: false, why: 'playing' });
    // "Play here instead": the first window saves, stops and hears of it, the second goes on from there.
    const got = await b.evaluate(async (id) => (await heroes.hold(id, { steal: true })).hero.coin, id);
    assert.equal(got, 777);
    await a.waitForFunction(() => marks.length === 2);
    assert.deepEqual(await a.evaluate(() => marks), ['asked', 'lost']);
    const late = await a.evaluate((id) => heroes.save({ ...heroes.hero(id), coin: 1, played: 60 }), id);
    assert.deepEqual(late, { ok: false, why: 'taken' });
    assert.equal(
      await b.evaluate((id) => heroes.save({ ...heroes.hero(id), coin: 900, played: 70 }).ok, id),
      true,
    );
    // A window that closes lets go of its hero.
    await b.close();
    await a.waitForTimeout(100);
    const back = await a.evaluate(async (id) => (await heroes.hold(id)).hero.coin, id);
    assert.equal(back, 900);
    await context.close();
    // Without locks the running number is the second guard: nobody writes over what he has not seen.
    const bare = await fresh(browser, () => Object.defineProperty(navigator, 'locks', { value: undefined })),
      c = await seeded(bare, old.slice(0, 1)),
      d = await open(bare);
    await wake(d);
    const one = (await everybody(c))[0].id,
      step = (page, coin) =>
        page.evaluate(([id, coin]) => heroes.save({ ...heroes.hero(id), coin, played: coin }), [one, coin]);
    assert((await step(c, 10)).ok);
    assert.deepEqual(await step(d, 20), { ok: false, why: 'another tab' });
    assert.deepEqual(await d.evaluate(() => told), ['another tab']);
    assert(
      await d.evaluate((id) => heroes.saveAsAnother({ ...heroes.hero(id), coin: 20, played: 20 }).ok, one),
    );
    await again(c);
    assert.deepEqual((await everybody(c)).map((p) => p.coin).sort(), [10, 20], 'both evenings are there');
    await bare.close();
    return locks ? 'locks, asking, stealing, and the number alone' : 'no locks here: the number alone';
  },
  // Not one letter more fits: the large store takes over, the player is told, and it passes.
  async full(browser, engine) {
    const context = await fresh(browser),
      page = await seeded(context, old.slice(0, 3));
    const fill = (page) =>
      page.evaluate(() => {
        let n = 0;
        for (let size = 1 << 20; size >= 1; size = size > 1 ? size >> 1 : 0)
          try {
            for (;;) localStorage.setItem('junk' + n, 'x'.repeat(size)), n++;
          } catch {}
      });
    const step = (page, coin) =>
      page.evaluate(async (coin) => {
        const p = all()[0],
          bags = Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['note' + i + '_' + coin, coin]));
        const done = heroes.save({ ...p, ...bags, coin, played: p.played + 1 }, { important: true });
        await new Promise((ok) => setTimeout(ok, 300));
        return done;
      }, coin);
    await fill(page);
    assert.deepEqual(await step(page, 4321), { ok: true });
    assert.deepEqual(await page.evaluate(() => told), ['full, but kept']);
    await again(page);
    assert.equal((await everybody(page))[0].coin, 4321, 'found again after a reload');
    await page.evaluate(
      () => Object.keys(localStorage).filter((k) => k.startsWith('junk')).forEach(
        (k) => localStorage.removeItem(k),
      ),
    );
    assert.deepEqual(await step(page, 5432), { ok: true });
    assert.equal(await page.evaluate(() => heroes.trouble), null, 'well again');
    let both = '';
    if (engine === 'chromium') {
      // No room in either store. The hero cannot be kept, and that is said; he can still be put into a file.
      const tight = await fresh(browser),
        poor = await open(tight),
        cdp = await tight.newCDPSession(poor);
      await cdp.send('Storage.overrideQuotaForOrigin', { origin: new URL(base).origin, quotaSize: 1 });
      await poor.evaluate(
        (rows) => localStorage.setItem('embervale.heroes.1', JSON.stringify(rows)),
        old.slice(0, 3),
      );
      await wake(poor);
      await step(poor, 5432);
      await fill(poor);
      await poor.evaluate(() => told.splice(0));
      assert.deepEqual(await step(poor, 6543), { ok: false, why: 'full' });
      assert.deepEqual(await poor.evaluate(() => told), ['full']);
      const { text } = await outside(poor),
        other = await fresh(browser),
        there = await open(other);
      await wake(there);
      await inside(there, text);
      assert.equal((await everybody(there))[0].coin, 6543, 'the file has the evening');
      await other.close();
      await again(poor);
      assert.equal((await everybody(poor))[0].coin, 5432, 'and the last good save stands');
      await tight.close();
      both = ', and both at once';
    }
    await context.close();
    return 'localStorage' + both;
  },
  // Stores that are closed, silent or forbidden, one by one and together.
  async blocked(browser) {
    const refuse = () =>
      (IDBFactory.prototype.open = () => { throw new DOMException('denied', 'SecurityError'); }),
      silent = () => (IDBFactory.prototype.open = () => new EventTarget()),
      forbid = () => Object.defineProperty(
        window,
        'localStorage',
        { get() { throw new DOMException('denied', 'SecurityError'); } },
      );
    for (const [name, script] of Object.entries({ refuse, silent })) {
      const context = await fresh(browser, script),
        page = await seeded(context, old.slice(0, 4)),
        before = await everybody(page);
      assert.equal(before.length, 4, name);
      assert(
        await page.evaluate(() => heroes.save({ ...all()[0], coin: 99, played: 5 }, { important: true }).ok),
      );
      await page.waitForFunction(() => told.length, null, { timeout: 9000 });
      assert.deepEqual(await page.evaluate(() => told), ['blocked, but kept'], name);
      const { text } = await outside(page);
      await again(page);
      assert.equal((await everybody(page))[0].coin, 99, name);
      assert.equal(JSON.parse(text).heroes.length, 4, name);
      await context.close();
    }
    // localStorage alone is forbidden: the large store carries everything.
    const context = await fresh(browser, forbid),
      page = await open(context);
    await wake(page);
    const text = JSON.stringify(old[8]);
    assert((await inside(page, text)).ok);
    const [p] = await everybody(page);
    await page.evaluate(async () => {
      heroes.save({ ...all()[0], coin: 31, played: 5 }, { important: true });
      await new Promise((ok) => setTimeout(ok, 200));
    });
    await again(page);
    assert.deepEqual((await everybody(page)).map((h) => [h.id, h.coin]), [[p.id, 31]]);
    await context.close();
    // Both forbidden: one may play, is told at once, and the file still works.
    const none = await fresh(browser, `(${forbid})();(${refuse})()`),
      there = await open(none);
    await wake(there);
    assert.deepEqual(await there.evaluate(() => told), ['blocked']);
    const alive = await there.evaluate(async (text) => {
      const seen = await heroes.look(new Blob([text])),
        p = seen.rows[0].hero;
      heroes.save({ ...p, coin: 12 });
      return (await (await heroes.file()).blob.text()).includes(p.id) || heroes.list()[0].hero.coin;
    }, text);
    assert(alive);
    await none.close();
    return 'refused, silent, forbidden, and all together';
  },
  // A browser from before 2023 has nothing to pack with. It writes plain, and still reads what others packed.
  async plain(browser) {
    const context = await fresh(browser, () => {
      delete globalThis.CompressionStream;
      delete globalThis.DecompressionStream;
    });
    const page = await seeded(context, old),
      before = await everybody(page),
      { text } = await outside(page);
    assert(JSON.parse(text).plain && !JSON.parse(text).gz);
    await context.close();
    const other = await fresh(browser),
      there = await open(other);
    await wake(there);
    await inside(there, text);
    assert.deepEqual(await everybody(there), before);
    const packed = (await outside(there)).text;
    assert(JSON.parse(packed).gz);
    await other.close();
    const last = await fresh(browser, () => delete globalThis.DecompressionStream),
      end = await open(last);
    await wake(end);
    await inside(end, packed);
    assert.deepEqual(await everybody(end), before);
    await last.close();
    return 'written without packing, unpacked by hand';
  },
  // Copies in the real large store, over a fortnight of visits.
  async copies(browser) {
    const context = await fresh(browser),
      page = await open(context);
    const kinds = await page.evaluate(async (rows) => {
      const { openStore } = await import('./keep/store.js'),
        { rules } = await import('./heroes.js'),
        DAY = 864e5;
      let time = new Date(2026, 2, 1, 20).getTime();
      const visit = async (job) => {
        const store = openStore({ rules, prefix: 'fortnight', now: () => time, locks: null, Channel: null });
        await store.ready;
        await job?.(store);
        await new Promise((done) => setTimeout(done, 40));
        return store;
      };
      localStorage.setItem('fortnight.heroes.1', JSON.stringify(rows));
      await visit();
      for (let day = 1; day <= 14; day++) {
        time += DAY;
        await visit((s) => {
          const [e] = s.list();
          s.save({ ...e.hero, coin: day, played: day * 3600 }, { important: true });
        });
      }
      const last = await visit(async (s) => {
        const file = await s.file();
        s.save({ ...s.list()[0].hero, coin: 5000, played: 60000 }, { important: true });
        const seen = await s.look(file.blob);
        for (const r of seen.rows) if (r.choices.includes('replace')) r.choice = 'replace';
        await s.take(seen);
        await s.undo();
      });
      const list = await last.copies(),
        coin = (c) => c.rows.toSorted((a, b) => (b.played ?? 0) - (a.played ?? 0))[0].coin;
      return { list: list.map((c) => [c.kind, coin(c)]), now: last.list()[0].hero.coin };
    }, old.slice(5, 7));
    const of = (kind) => kinds.list.filter((c) => c[0] === kind);
    for (const kind of ['start', 'yesterday', 'week', 'file', 'undo', 'upgrade']) assert(
      of(kind).length,
      kind + ' ' + JSON.stringify(kinds.list),
    );
    assert.equal(kinds.now, 5000, 'undo brought the evening back');
    assert.equal(of('file')[0][1], 5000, 'the copy before the file has it too');
    assert.equal(
      of('yesterday')[0][1],
      13,
      'the day before stays the day before, however often one comes back',
    );
    // A new day makes one copy of the day before, and a week one of the week: not one for every visit.
    assert(of('yesterday').length === 1 && of('week').length === 2, JSON.stringify(kinds.list));
    await context.close();
    return kinds.list.length + ' copies after a fortnight';
  },
  // The large store by itself: two rows for each hero, the older one stands in for a damaged one, a smaller
  // number never wins, and each kind of copy keeps its own few.
  async vault(browser) {
    const context = await fresh(browser),
      page = await open(context);
    const got = await page.evaluate(async () => {
      const { openVault } = await import('./keep/vault.js'),
        v = openVault({ name: 'alone' }),
        out = {};
      const db = () =>
        new Promise((done) => (indexedDB.open('alone').onsuccess = (e) => done(e.target.result)));
      out.first = [
        await v.write('h', 1, 'one'),
        await v.write('h', 1, 'one'),
        await v.write('h', 1, 'other'),
      ];
      out.later = [await v.write('h', 2, 'two'), await v.write('h', 1, 'one')];
      const raw = await db(),
        rows = await new Promise(
          (done) => (
            raw.transaction('heroes').objectStore('heroes').getAll().onsuccess = (e) => done(e.target.result)
          ),
        );
      out.slots = rows.map((r) => r.slot + r.rev).sort();
      const store = raw.transaction('heroes', 'readwrite').objectStore('heroes');
      await new Promise(
        (done) => (store.put({ ...rows.find((r) => r.rev === 2), body: 'tw' }).onsuccess = done),
      );
      raw.close();
      out.damaged = (await v.read('h')).row.body;
      for (const kind of ['start', 'yesterday', 'week', 'file', 'undo', 'upgrade'])
        for (let n = 0; n < 9; n++) await v.copy(kind, [['h', kind + n]], { at: n });
      const all = (await v.copies()).copies;
      out.newest = all.filter((c) => c.kind === 'file').map((c) => c.bodies[0][1])[0];
      out.count = all.length;
      out.kinds = {};
      for (const { kind } of all) out.kinds[kind] = (out.kinds[kind] ?? 0) + 1;
      return out;
    });
    const no = { ok: false, why: 'another tab' };
    assert.deepEqual(got.first, [{ ok: true }, { ok: true }, no]);
    assert.deepEqual(got.later, [{ ok: true }, no]);
    assert.deepEqual(got.slots, ['a1', 'b2'], 'the last one stays while the next is written');
    assert.equal(got.damaged, 'one');
    assert.equal(got.newest, 'file8');
    assert.deepEqual(got.kinds, { start: 2, yesterday: 1, week: 2, file: 6, undo: 2, upgrade: 4 });
    await context.close();
    return got.count + ' copies at most';
  },
  // The page dies in the middle of a storm of writes, ten times. The hero is always whole and never older
  // than the last save that was answered.
  async crash(browser, engine) {
    const context = await fresh(browser);
    let page = await seeded(context, old.slice(10, 11)),
      known = 0;
    for (let k = 0; k < 10; k++) {
      let seen = known;
      page.on('console', (m) => (seen = Math.max(seen, +m.text() || 0)));
      await page.evaluate((from) => {
        let n = from;
        const storm = () => {
          const end = performance.now() + 5;
          while (performance.now() < end) if (heroes.save(
            { ...all()[0], coin: ++n, played: n },
            { important: n % 7 === 0 },
          ).ok) console.log(n);
          setTimeout(storm, 0);
        };
        storm();
      }, known);
      await page.waitForTimeout(60 + k * 9);
      if (engine === 'chromium') {
        const cdp = await context.newCDPSession(page);
        cdp.send('Page.crash').catch(() => {});
        await page.waitForEvent('crash');
      }
      await page.close();
      page = await open(context);
      await wake(page);
      const [p] = await everybody(page);
      assert(p.coin >= seen, `${p.coin} is older than ${seen}`);
      assert.equal(p.coin, p.played);
      known = p.coin;
    }
    await context.close();
    return known + ' saves, ten sudden ends';
  },
  // The windows, pressed by a hand: out through the browser's own download, in through its own file window.
  async windows(browser, engine) {
    const url = base + '/embervale/_studio/spikes/keep.html';
    for (const phone of [false, true]) {
      const small = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: engine !== 'webkit' },
        context = await browser.newContext(phone ? small : {}),
        page = await context.newPage(),
        errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      // No sheet for sharing in a test: a phone without one falls back to the download.
      await page.addInitScript(() => (Navigator.prototype.canShare = undefined));
      await page.goto(url);
      await page.waitForSelector('html[data-ready]', { state: 'attached' });
      const names = () =>
        page.evaluate(() => heroes.list().map((e) => e.name + ' ' + (e.hero?.level ?? '-')).sort().join()),
        press = (text) => page.locator('dialog button', { hasText: text }).first().click(),
        title = (text) =>
          page.waitForFunction((t) => document.querySelector('#panel h2').textContent === t, text);
      const before = await names();
      const [download] = await Promise.all(
        [page.waitForEvent('download'), press('Download all in one file')],
      );
      assert.match(download.suggestedFilename(), /^Embervale.*\.json$/);
      const path = await download.path();
      assert.equal(
        await page.locator('.keep-gem[data-gem=amber]').count(),
        0,
        'all are green after a download',
      );
      // The same file again: everybody is here already, nothing to do.
      const pick = async (file) => {
        const [chooser] = await Promise.all([page.waitForEvent('filechooser'), press('Upload a file')]);
        await chooser.setFiles(file);
        await title('A Look Inside');
      };
      await pick(path);
      assert(await page.locator('dialog .primary').isDisabled());
      await press('Cancel');
      await page.evaluate(() => box.list());
      // An old single hero of version 1 comes in, and goes again.
      await pick(new URL('01-human-warrior-beginner.json', saves).pathname);
      await page.locator('dialog .primary').click();
      await title('Welcome Back');
      assert.notEqual(await names(), before);
      await press('Undo');
      await title('Your Heroes');
      assert.equal(await names(), before);
      await press('Older copies');
      await title('Older Copies');
      await press('Look inside');
      await page.waitForFunction(() => document.querySelector('.keep-list .segmented, .keep-list .found'));
      // Nothing sticks out of any window, at any size.
      const wide = await page.evaluate(
        () => document.querySelector('#content').scrollWidth - document.querySelector('#content').clientWidth,
      );
      assert(wide <= 1, 'too wide by ' + wide);
      // The reminder never lies over a window that somebody has opened.
      const remind = () => page.evaluate(() => box.remind('first'));
      assert.equal(await remind(), false);
      assert.equal(await page.locator('.keep-word-aside').count(), 0);
      await page.locator('#panel .shut').click();
      assert.equal(await remind(), true);
      await page.locator('.keep-word-aside button', { hasText: 'Later' }).click();
      assert.equal(await page.locator('.keep-word-aside').count(), 0);
      assert.deepEqual(errors, []);
      await context.close();
    }
    return 'download, upload, undo and copies, desktop and phone';
  },
};

const wanted = Object.entries(sections).filter(([name]) => !flags.length || flags.includes(name));
for (const engine of engines) {
  const browser = await start(engine);
  try {
    for (const [name, job] of wanted) {
      const began = Date.now(),
        said = await job(browser, engine);
      console.log(`${engine.padEnd(9)} ${name.padEnd(8)} passed · ${said} · ${Date.now() - began} ms`);
    }
  } finally {
    await browser.close();
  }
}
