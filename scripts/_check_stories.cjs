// The stories of the made lands, on the page: a chapter is taken from Mara with the key for everything, stands in the
// log and beside the map, is handed in to somebody who lives in the land, and the next step waits with him. Then
// somebody of the same village asks for something of his own. Every step is asked of the saved hero as well.
const assert = require('node:assert/strict');

module.exports = (tools, now) => {
  const { begin, key, title, win, says, saved, closeAll, shot } = tools;
  // Every new hero gets a page of his own, so the page is asked for each time.
  const press = (name) => now().page.getByRole('button', { name, exact: true }).click();
  const take = async (name) => {
    const { page } = now();
    await key('f');
    await page.waitForSelector('#desk .window');
    const option = page.locator('.option').filter({ hasText: name });
    if (await option.count()) await option.first().click();
    await says('#desk .content', name);
  };
  return {
    async stories() {
      const { Realm } = await import('../embervale/simulation.js'),
        { offersOf } = await import('../embervale/story/offers.js');
      // What this hero will be asked, thought up here with the same rules.
      const think = (hero) => {
        const g = new Realm(hero, { say() {}, error() {}, sound() {}, talk() {}, done: () => 0, save() {}, tale() {} });
        g.world.join();
        return g;
      };
      // A step beside somebody, on the side where nobody else of the village is nearer.
      const beside = (world, who, land) => {
        const others = world.village(land).folk.filter((x) => x.id !== who.id),
          room = (p) => Math.min(...others.map((x) => Math.hypot(x.x - p.x, x.z - p.z)));
        return Array.from({ length: 12 }, (_, k) => ({ x: who.x + 1.5 * Math.sin(k / 1.91), z: who.z + 1.5 * Math.cos(k / 1.91) }))
          .sort((a, b) => room(b) - room(a))[0];
      };
      await begin({ level: 4, x: -4, z: 0.6 });
      await says('#interact', 'Mara', 40000);
      // Mara has old errands of her own to give; the chapter is one entry more.
      await take('I have not asked');
      await says('#desk .content', 'The First Fires');
      await shot('chapter');
      await press('Accept Quest');
      await says('#tracker', 'I have not asked');
      const hero = await saved(),
        [job] = Object.keys(hero.story.open);
      assert.equal(job, 'e:0:first-fires:0:0');
      await closeAll();
      await key('l');
      await title('Quests');
      assert.match(await win('Quests').textContent(), /I have not asked/);
      await closeAll();
      console.log('The first chapter is taken from Mara and stands in the log');

      // Whom she means lives in the village out of the west gate.
      const mind = think(structuredClone(hero)),
        told = mind.errands[0].receiver;
      await begin({ ...hero, ...beside(mind.world, told, 0) });
      await says('#interact', told.name.split(' ')[0], 40000);
      await take('I have not asked');
      await press('Complete Quest');
      await now().page.waitForTimeout(600);
      const after = await saved();
      assert(!(job in after.story.open), 'The step is still open');
      assert.equal(after.story.deal[0].find((pin) => pin[0] === 'first-fires')[2], 1, 'The next step does not wait');
      assert(after.xp > hero.xp || after.level > hero.level, 'Nobody has thanked the hero');
      await closeAll();
      console.log('It is handed in to', told.name, 'and goes on with the next step');

      // And the people of the village need somebody for themselves.
      const land = 'g:0',
        offer = offersOf(think(structuredClone(after)).world, land, structuredClone(after))
          .find((q) => q.giver.kind === 'npc' && q.giver.id !== told.id);
      assert(offer, 'Nobody else asks for anything');
      await begin({ ...after, ...beside(mind.world, offer.giver, 0) });
      await says('#interact', offer.giver.name.split(' ')[0], 40000);
      await take(offer.name);
      await shot('errand');
      await press('Accept Quest');
      await says('#tracker', offer.name);
      assert(offer.id in (await saved()).story.open, 'The errand is not in the save');
      console.log(offer.giver.name, 'asked for', JSON.stringify(offer.name));
    },
    // The First Fires is told to its end, and from then on a flame burns on Candle Tor: by night, on the road out of
    // Bellwick, nothing in the west is as bright, and it is there again when the hero comes back from his save.
    async beacon() {
      const ends = { v: 1, day: 0, last: '', arcs: [], done: [], loose: [], people: {}, trouble: {}, told: {}, sides: {},
          open: {}, deal: {} },
        tor = [-829, 73],
        hero = { level: 6, hour: 23, x: -112, z: 3 },
        way = Math.atan2(tor[0] - hero.x, hero.z - tor[1]);
      // Whoever comes into the world looks to the north. He turns to the hill with the mouse.
      const turn = async () => {
        const { mouse } = now().page;
        await mouse.move(1000, 420);
        await mouse.down({ button: 'right' });
        await mouse.move(1000 + way / 0.006, 420, { steps: 12 });
        await mouse.up({ button: 'right' });
      };
      // Warm and bright dots of the picture in the middle of the west, above the wood and between the frames.
      const glow = async () => {
        const { page } = now();
        await turn();
        await page.waitForTimeout(5000);
        const png = await page.screenshot();
        return page.evaluate(async (from) => {
          const picture = await createImageBitmap(await (await fetch('data:image/png;base64,' + from)).blob()),
            c = new OffscreenCanvas(picture.width, picture.height).getContext('2d');
          c.drawImage(picture, 0, 0);
          const { data } = c.getImageData(picture.width / 2 - 60, 20, 120, 300);
          let warm = 0;
          for (let i = 0; i < data.length; i += 4) if (data[i] > 225 && data[i + 1] > 130 && data[i + 2] < 175) warm++;
          return warm;
        }, png.toString('base64'));
      };
      await begin({ ...hero, story: { ...ends, main: {} } });
      const dark = await glow();
      await begin({ ...hero, story: { ...ends, main: { 'first-fires': 0 } } });
      const lit = await glow();
      await shot('beacon');
      assert(lit > 220 && lit > dark * 4, `The fire on Candle Tor is ${lit} dots, and without it there are ${dark}`);
      await now().page.reload();
      await now().page.click('#enter');
      await now().page.waitForSelector('#play:not([hidden])');
      const again = await glow();
      assert(again > 220, `After the save the fire is ${again} dots`);
      console.log(`The fire on Candle Tor: ${lit} bright dots in the west by night, ${again} after a save, ${dark} before`);
    },
  };
};
