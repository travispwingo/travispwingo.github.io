// Only Jekyll's public index can supply URLs. Commands never become requests.
export async function loadSite() {
  const response = await fetch(new URL('./index.json', import.meta.url));
  if (!response.ok) throw Error('Missing site index');
  const { base, author, posts, pages, activity } = await response.json();
  const entries = new Map();
  function add(path, title, url, text = '', date = '') {
    const dir = path.endsWith('/');
    path = path.replace(/\/$/, '') || '/';
    const file = { path, name: path.split('/').pop(), title, url, text, dir, date };
    entries.set(path, file);
    return file;
  }

  function html(source) {
    // Template contents remain inert. Never attach the parsed nodes to the page.
    const template = document.createElement('template');
    template.innerHTML = source;
    return template.content;
  }
  function read(node, url) {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('script, style, button, .print-only, nav').forEach(el => el.remove());
    const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode;
      if (text.parentElement?.closest('pre')) continue;
      text.data = text.data.trim() ? text.data.replace(/\s+/g, ' ') : text.data.includes('\n') ? '' : ' ';
    }
    copy.querySelectorAll('img').forEach(img => img.replaceWith('[' + (img.alt || 'Image') + ']'));
    copy.querySelectorAll('a[href]').forEach(a => {
      const link = new URL(a.getAttribute('href'), new URL(url, location.origin));
      if (['https:', 'http:', 'mailto:'].includes(link.protocol) && a.textContent !== link.href) {
        a.append(' (' + link.href + ')');
      }
    });
    copy.querySelectorAll('li').forEach(li => {
      if (!li.closest('.timeline')) li.prepend('• ');
    });
    copy.querySelectorAll('th, td').forEach(el => el.append('  '));
    copy.querySelectorAll('.period span').forEach(el => el.prepend(' · '));
    copy.querySelectorAll('br, li, tr, h3, .period, .role').forEach(el => el.after('\n'));
    copy.querySelectorAll('p:not(.role), h1, h2, pre, table, ul, header, section, blockquote').forEach(el => el.after('\n\n'));
    return copy.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n\s*\n/g, '\n\n').trim();
  }

  const intro = 'Travis Wingo\n\n' + read(html(author), base);
  add('/', 'Home', base, intro);
  add('/about.txt', 'About Travis', base, intro);
  add('/posts/', 'Writing', base, posts.map(p => p.date + '  ' + p.title).join('\n'));
  for (const post of posts) {
    add('/posts/' + post.slug + '.md', post.title, post.url,
      [post.title, post.date, '', read(html(post.html), post.url)].join('\n'), post.date);
  }

  // Use the published pages so layout-generated text (e.g. the resume
  // timeline) matches the web view without maintaining a second copy.
  const documents = await Promise.all(pages.map(async page => {
    const name = page.url.slice(base.length).replace(/\/$|\.html$/g, '');
    if (name === 'hacker-news' && activity?.length) return { ...page, name };
    const response = await fetch(page.url);
    if (!response.ok) throw Error('Missing page ' + page.url);
    const main = html(await response.text()).querySelector('main');
    return { ...page, main, name };
  }));
  for (const { main, url, title, name } of documents) {
    if (name === 'projects') {
      add('/projects/', title, url, read(main, url));
      for (const heading of main.querySelectorAll('.project-list h2')) {
        const project = document.createDocumentFragment();
        for (let el = heading; el && (el === heading || el.tagName !== 'H2'); el = el.nextElementSibling) {
          project.append(el.cloneNode(true));
        }
        add('/projects/' + heading.id + '.md', heading.textContent, url + '#' + heading.id, read(project, url));
      }
    } else if (name === 'hacker-news') {
      add('/hacker-news/', title, url, main ? read(main, url) :
        'Hacker News\n\n' + activity.length + ' entries. Use ls -l comments or ls -l submissions inside this directory.');
      for (const kind of ['submission', 'comment']) {
        const items = (activity || []).filter(item => item.kind === kind);
        const dir = '/hacker-news/' + kind + 's/';
        add(dir, items.length + ' ' + kind + 's', url, items.map(i => i.id + '  ' + i.title).join('\n'));
        for (const item of items) {
          const date = item.date.slice(0, 10);
          const text = [item.title, date, item.text, item.url,
            'https://news.ycombinator.com/item?id=' + item.id].filter(Boolean).join('\n\n');
          add(dir + item.id + '.txt', item.title, url + '#hn-' + item.id, text, date);
        }
      }
    } else {
      add('/' + name + '.md', title, url, read(main, url));
    }
  }
  add('/mario/', 'Browser game', base + 'mario/', 'Play with open /mario. Move with the arrow keys, jump with Z and run with X.');
  add('/embervale/', 'Embervale', base + 'embervale/', 'Play with open /embervale. Move with WASD, interact with F and open the map with M.');
  add('/feed.xml', 'RSS feed', base + 'feed.xml', posts.map(p => p.title + '\n' + new URL(p.url, location.origin)).join('\n\n'));
  return entries;
}
