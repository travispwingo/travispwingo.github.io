// Locally served ES modules from @xterm/xterm 6.0.0, @xterm/addon-fit
// 0.11.0 and @xterm/addon-web-links 0.12.0. Licenses live alongside them.
import { Terminal } from './lib/xterm.js';
import { FitAddon } from './lib/addon-fit.js';
import { WebLinksAddon } from './lib/addon-web-links.js';
import { loadSite } from './files.js';
import { Shell } from './shell.js';

// Terminal control sequences belong only to this renderer. Neither content
// nor pasted input can supply escapes, device control strings or commands.
const clean = text => text.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '').replaceAll('\t', '    ');
const accent = text => '\x1b[1;36m' + clean(text) + '\x1b[0m';
const muted = text => '\x1b[90m' + clean(text) + '\x1b[0m';
const erase = '\r\x1b[2K';

function theme() {
  const style = getComputedStyle(document.documentElement);
  const color = property => {
    // Resolve light-dark() through the browser before passing it to xterm.
    const probe = document.createElement('span');
    probe.style.color = 'var(--' + property + ')';
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  const accent = color('terminal-accent');
  return {
    foreground: style.color, background: style.backgroundColor,
    cursor: style.color, cursorAccent: style.backgroundColor,
    selectionBackground: color('terminal-selection'),
    cyan: accent, brightCyan: accent,
    brightBlack: color('muted'),
    red: color('terminal-error'),
  };
}

function wrap(text, cols) {
  const lines = [];
  for (let line of clean(text).split('\n')) {
    while (line.length > cols) {
      let cut = line.lastIndexOf(' ', cols);
      // Let xterm soft-wrap unbroken words. A newline inside a URL makes
      // the link detector treat the first row as the entire destination.
      if (cut <= 0) cut = line.indexOf(' ', cols);
      if (cut < 0) break;
      lines.push(line.slice(0, cut));
      line = line.slice(cut).trimStart();
    }
    lines.push(line);
  }
  return lines;
}

function openLink(event, url) {
  if (/^https?:\/\//i.test(url)) window.open(url, '_blank', 'noopener,noreferrer');
}

// The pager must count physical rows. Give each piece of a long link the
// full OSC 8 destination, even if the rest is on a different page.
function pagerRows(text, cols) {
  const rows = [];
  for (const line of wrap(text, cols)) {
    if (line.length <= cols) {
      rows.push({ text: line, display: line });
      continue;
    }
    const url = line.match(/https?:\/\/[^\s<>"()]+/i)?.[0].replace(/[.,!?]+$/, '');
    for (let start = 0; start < line.length; start += cols) {
      const part = line.slice(start, start + cols);
      const display = url ? '\x1b]8;;' + url + '\x07' + part + '\x1b]8;;\x07' : part;
      rows.push({ text: part, display });
    }
  }
  return rows;
}

export async function mount(screen, exit) {
  const shell = new Shell(await loadSite(), location.pathname + location.hash);
  const term = new Terminal({
    theme: theme(), fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
    fontSize: 15, lineHeight: 1.35, cursorBlink: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    convertEol: true, scrollback: 15000, screenReaderMode: true,
    linkHandler: { activate: openLink },
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.loadAddon(new WebLinksAddon(openLink));
  screen.replaceChildren();
  term.open(screen);
  term.textarea.setAttribute('aria-label', 'Site terminal. Type help for commands. Escape returns to web view.');
  term.textarea.setAttribute('autocapitalize', 'off');
  term.textarea.setAttribute('autocorrect', 'off');
  term.textarea.style.fontSize = '16px';

  let line = '', cursor = 0, historyIndex = 0, draft = '', page;
  function resize() {
    if (screen.parentElement.hidden) return;
    const height = window.visualViewport?.height ?? window.innerHeight;
    document.body.style.setProperty('--screen-height', height + 'px');
    term.options.fontSize = screen.clientWidth < 540 ? 13 : 15;
    fit.fit();
  }
  resize();
  new ResizeObserver(resize).observe(screen);
  window.visualViewport?.addEventListener('resize', resize);
  const updateTheme = () => { term.options.theme = theme(); };
  new MutationObserver(updateTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateTheme);
  document.querySelector('.theme-toggle').addEventListener('click', () => {
    if (!screen.parentElement.hidden) term.focus();
  });

  function prompt(submit = false) {
    // Horizontally scroll a long command while editing. Echo the full line
    // on submit so reflow never overwrites output at a narrow pane width.
    const path = shell.cwd === '/' ? '~' : '~' + shell.cwd;
    const label = path.length > term.cols / 2 ? '…/' + path.split('/').pop() : path;
    const width = Math.max(5, term.cols - label.length - 4);
    const start = submit ? 0 : Math.max(0, cursor - width + 1);
    const visible = submit ? line : line.slice(start, start + width);
    const back = submit ? 0 : visible.length - (cursor - start);
    term.write(erase + accent(label) + ' $ ' + clean(visible) + (back ? '\x1b[' + back + 'D' : ''));
    if (submit) term.write('\n');
  }

  function edit(text, pos = text.length) {
    line = text;
    cursor = Math.max(0, Math.min(line.length, pos));
    prompt();
  }

  function complete() {
    const before = line.slice(0, cursor);
    const candidates = shell.complete(before);
    if (!candidates.length) return;
    let common = candidates[0];
    for (const word of candidates) {
      while (!word.startsWith(common)) common = common.slice(0, -1);
    }
    const prefix = before.split(/[\s|]/).pop();
    if (candidates.length === 1 && !common.endsWith('/')) common += ' ';
    if (common === prefix && candidates.length > 1) {
      prompt(true);
      term.writeln(clean(candidates.join('  ')));
    }
    const rest = common.slice(prefix.length);
    edit(before + rest + line.slice(cursor), cursor + rest.length);
  }

  function drawPage() {
    const rows = term.rows - 1;
    page.offset = Math.max(0, Math.min(page.offset, page.lines.length - rows));
    const slice = page.lines.slice(page.offset, page.offset + rows);
    const progress = (page.offset + slice.length) + '/' + page.lines.length;
    const info = page.query !== null ? '/' + page.query : progress + '  ↑↓ scroll  / find  q quit';
    term.write('\x1b[H\x1b[2J' + slice.map(row => row.display).join('\n') + '\x1b[' + term.rows + ';1H\x1b[7m' +
      clean(info).slice(0, term.cols - 1) + '\x1b[0m');
  }

  function pageKey(key) {
    if (page.query !== null && key !== '\x03') {
      if (key === '\x1b') page.query = null;
      else if (key === '\r') {
        page.term = page.query.toLowerCase();
        page.query = null;
        return pageKey('n');
      } else if (key === '\x7f') page.query = page.query.slice(0, -1);
      else page.query += clean(key);
    } else if (['q', '\x03', '\x1b'].includes(key)) {
      page = null;
      term.write('\x1b[?1049l\x1b[?25h');
      prompt();
      return;
    } else if (key === '/') page.query = '';
    else if (key === 'n' && page.term) {
      for (let i = 1; i <= page.lines.length; i++) {
        const next = (page.offset + i) % page.lines.length;
        if (page.lines[next].text.toLowerCase().includes(page.term)) { page.offset = next; break; }
      }
    } else if ([' ', 'f', '\x1b[6~'].includes(key)) page.offset += term.rows - 2;
    else if (['b', '\x1b[5~'].includes(key)) page.offset -= term.rows - 2;
    else if (['j', '\r', '\x1b[B'].includes(key)) page.offset++;
    else if (['k', '\x1b[A'].includes(key)) page.offset--;
    else if (key === 'g') page.offset = 0;
    else if (key === 'G') page.offset = page.lines.length;
    drawPage();
  }

  function submit() {
    const command = line.trim();
    prompt(true);
    line = draft = '';
    cursor = 0;
    try {
      if (command) {
        const { action, text } = shell.run(command);
        if (action === 'exit') exit();
        else if (action === 'open') {
          exit();
          location.assign(text);
        } else if (action === 'clear') term.write('\x1b[2J\x1b[3J\x1b[H');
        else if (action === 'less') {
          page = { text, lines: pagerRows(text, term.cols), offset: 0, query: null };
          term.write('\x1b[?1049h\x1b[?25l');
          drawPage();
        } else if (text) term.writeln(wrap(text, term.cols).join('\n'));
      }
    } catch (error) {
      term.writeln('\x1b[31m' + clean(error.message) + '\x1b[0m');
    }
    historyIndex = shell.history.length;
    if (!page) prompt();
  }

  function input(key) {
    if (page) return pageKey(key);
    switch (key) {
      case '\r': return submit();
      case '\t': return complete();
      case '\x1b': return exit();
      case '\x04': if (!line) return exit();
      // fall through to delete
      case '\x1b[3~': return edit(line.slice(0, cursor) + line.slice(cursor + 1), cursor);
      case '\x7f': case '\b':
        if (cursor) edit(line.slice(0, cursor - 1) + line.slice(cursor), cursor - 1);
        return;
      case '\x01': case '\x1b[H': return edit(line, 0);
      case '\x05': case '\x1b[F': return edit(line);
      case '\x02': case '\x1b[D': return edit(line, cursor - 1);
      case '\x06': case '\x1b[C': return edit(line, cursor + 1);
      case '\x15': return edit(line.slice(cursor), 0);
      case '\x0b': return edit(line.slice(0, cursor));
      case '\x17': {
        const left = line.slice(0, cursor).replace(/\S+\s*$/, '');
        return edit(left + line.slice(cursor), left.length);
      }
      case '\x1b[A': case '\x1b[B': {
        const history = shell.history;
        if (historyIndex === history.length) draft = line;
        historyIndex = Math.min(history.length, Math.max(0, historyIndex + (key.endsWith('A') ? -1 : 1)));
        return edit(history[historyIndex] ?? draft);
      }
      case '\x03':
        term.writeln('^C');
        historyIndex = shell.history.length;
        return edit('');
      case '\x0c':
        term.write('\x1b[2J\x1b[3J\x1b[H');
        return prompt();
      default: {
        if (key.startsWith('\x1b')) return;
        const chunk = clean(key.replace(/[\n\r\t]+/g, ' ')).slice(0, 4096 - line.length);
        if (chunk) edit(line.slice(0, cursor) + chunk + line.slice(cursor), cursor + chunk.length);
      }
    }
  }

  term.onData(input);
  term.onResize(() => {
    if (!page) return prompt();
    page.lines = pagerRows(page.text, term.cols);
    drawPage();
  });
  term.attachCustomKeyEventHandler(event => {
    if (event.key === 'Tab' && event.shiftKey) return false;
    if (event.key === 'c' && event.ctrlKey && term.hasSelection()) return false;
    return true;
  });
  const keys = { tab: '\t', up: '\x1b[A', down: '\x1b[B', cancel: '\x03', clear: '\x0c' };
  for (const button of document.querySelectorAll('.shortcuts button')) {
    button.addEventListener('click', () => {
      term.focus();
      if (button.dataset.key === 'help') {
        if (page) pageKey('q');
        edit('help');
        submit();
      } else input(keys[button.dataset.key]);
    });
  }

  term.writeln(accent('traviswingo.com') + muted('  /  public archive'));
  term.writeln('');
  term.writeln('Browse with ls, cd and cat. Type help for commands.');
  if (shell.current.path !== '/') term.writeln('Type here to read the current page.');
  term.writeln('');
  term.writeln(accent('~') + ' $ ls');
  for (const file of shell.children('/')) {
    const name = file.name + (file.dir ? '/' : '');
    term.writeln(accent(name.padEnd(16)) + muted(file.title));
  }
  term.writeln('');
  prompt();
  return {
    focus() {
      shell.setCurrent(location.pathname + location.hash);
      resize();
      term.focus();
    },
  };
}
