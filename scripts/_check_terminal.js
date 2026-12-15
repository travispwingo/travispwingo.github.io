// Run checkTerminal(page) with a Playwright page on the local Jekyll server.
async function checkTerminal(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const origin = new URL(page.url()).origin;
  const visit = path => page.goto(origin + path);
  const assert = (value, why) => { if (!value) throw Error(why); };
  const toggle = () => page.locator('.terminal-toggle').click({ timeout: 3000 });
  const key = value => page.keyboard.press(value);
  const send = async command => {
    await page.keyboard.type(command);
    await key('Enter');
  };
  const output = text => page.waitForFunction(value =>
    document.querySelector('.xterm-rows')?.textContent.replace(/\s+/g, ' ').includes(value),
    text, { timeout: 3000 });
  await page.setViewportSize({ width: 1080, height: 800 });
  await visit('/');
  assert(!await page.locator('.xterm').count(), 'Terminal loaded before activation');
  await toggle();
  await output('about.txt');
  await page.keyboard.type('cd po');
  await key('Tab');
  await key('Enter');
  await send('pwd');
  await output('/posts');
  await send('ls -l | head -3');
  await output('Why You Should Do Hard Things');
  await key('ArrowUp');
  await key('Enter');
  await send('history');
  await output('3 ls -l | head -3');
  await send('tree -L 1 /projects');
  await output('postcard-bot.md');
  await send('tree /posts -L 1');
  await output('pale-blue-dot.md');
  await page.keyboard.type('less why');
  await key('Tab');
  await key('Enter');
  await output('q quit');
  await key('Space');
  await key('q');
  await send('grep -ril investing .');
  await output('/posts/worst-case-wealthy');
  await send('cat ../projects/agentenv.md');
  await output('UseHandoff/agentenv');
  await send('cat /resume | grep Splunk');
  await output('Splunk');
  await send('open pale-blue-dot');
  await page.waitForURL('**/pale-blue-dot.html', { timeout: 3000 });
  await toggle();
  await output('Type here');
  await send('here | head -1');
  await output('A Pale Blue Dot');
  await send('exit');
  await page.locator('#main').waitFor({ state: 'visible', timeout: 3000 });
  await page.setViewportSize({ width: 358, height: 780 });
  await visit('/projects/');
  await toggle();
  await output('about.txt');
  await send('cd projects');
  await send('ls');
  await output('postcard-bot.md');
  await page.locator('[data-key="up"]').click();
  await output('~/projects $ ls');
  await key('Enter');
  await page.locator('.theme-toggle').click();
  await send('cat ../about');
  await output('software engineer');
  await send('open agentenv');
  await page.waitForURL('**/projects/#agentenv', { timeout: 3000 });
  await toggle();
  await send('clear');
  await send('here');
  await output('UseHandoff/agentenv');
  await send('links');
  await output('/projects/#agentenv');

  // Exercise xterm's actual link detection without navigating off-site.
  const url = 'https://news.ycombinator.com/item?id=50905763';
  await page.evaluate(() => { window.open = url => { window.clickedURL = url; }; });
  for (const pipe of ['', ' | less']) {
    await page.evaluate(() => { window.clickedURL = null; });
    await send('echo ' + url + pipe);
    const link = page.locator('.xterm-rows > div').filter({ hasText: /^https:\/\/news\.ycombinator/ }).first();
    if (pipe) await output('q quit');
    const row = await link.boundingBox({ timeout: 3000 });
    await page.mouse.click(row.x + 30, row.y + 8);
    assert(await page.evaluate(() => window.clickedURL) === url, 'Truncated link in ' + (pipe || 'normal output'));
    if (pipe) await key('q');
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Phone layout overflow');
  await key('Escape');
  await page.locator('#main').waitFor({ state: 'visible', timeout: 3000 });
  await toggle();
  await send('pwd');
  await output('/projects');
  await send('open /mario');
  await page.waitForURL('**/mario/', { timeout: 3500 });
  assert(!errors.length, errors.join('\n'));
  return 'Desktop navigation, paging, post links, phone controls, theme, history, and game launch passed.';
}
