const usage = {
  ls: 'ls [-latr] [path]   List files. Use -l for titles and dates.',
  cd: 'cd [directory]      Change directory. Try .., ~ or -.',
  pwd: 'pwd                 Show your current path.',
  tree: 'tree [-L n] [dir]   Show a directory and its children.',
  find: 'find [dir] [-type f|d] [-name pattern]   Find paths.',
  cat: 'cat file ...        Read one or more files.',
  less: 'less file           Page through text. Space, arrows, /search, n, q.',
  head: 'head [-n N] file    Print the first N lines.',
  tail: 'tail [-n N] file    Print the last N lines.',
  grep: 'grep [-rinl] text [path]   Match text. Use -r for folders, -i to ignore case.',
  search: 'search words        Search all titles and content.',
  links: 'links file          Show the web address and links in a file.',
  open: 'open [path]         Open a file or directory in web view.',
  here: 'here                Read the page you switched from.',
  wc: 'wc [-lwc] file      Count lines, words or bytes.',
  sort: 'sort [-ru] file     Sort lines. Use -r to reverse, -u for unique.',
  uniq: 'uniq file           Remove adjacent duplicate lines.',
  echo: 'echo text           Print text.',
  history: 'history             Show recent commands.',
  clear: 'clear               Clear the screen.',
  whoami: 'whoami              Show the current user.',
  date: 'date                Show local date and time.',
  help: 'help [command]      Show commands or detailed usage.',
  exit: 'exit                Return to the web page.',
};
const aliases = { man: 'help', more: 'less', web: 'exit', quit: 'exit', dir: 'ls', ll: 'ls' };
const commands = [...Object.keys(usage), ...Object.keys(aliases)];
const help = [
  'Navigate    ls  cd  pwd  tree  find',
  'Read        cat  less  head  tail  links  here  open',
  'Search      grep  search  wc  sort  uniq',
  'Session     history  clear  whoami  date  help  exit',
  '',
  'Try these commands',
  '  ls -l /posts',
  '  cd projects',
  '  cat agentenv.md',
  '  grep -ril "investing" /posts',
  '  ls -l /hacker-news/comments | head -5',
  '  open /mario',
  '',
  'Tab completes paths. ↑ and ↓ recall commands.',
  'Use help <command> for details. File extensions are optional.',
].join('\n');

function parse(line) {
  const pipeline = [[]];
  let quote = '', escape = false, token = '';
  function flush() {
    if (token) pipeline.at(-1).push(token);
    token = '';
  }
  for (const char of line) {
    if (escape) { token += char; escape = false; }
    else if (char === '\\' && quote !== "'") escape = true;
    else if (quote) {
      if (char === quote) quote = '';
      else token += char;
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '|') { flush(); pipeline.push([]); }
    else if (/\s/.test(char)) flush();
    else token += char;
  }
  flush();
  if (quote || escape || pipeline.some(args => !args.length)) throw Error('Incomplete command');
  return pipeline;
}

// Literal shell globs. Never compile visitor input as a regular expression.
function matches(pattern, text) {
  let i = 0, j = 0, star = -1, retry = 0;
  while (j < text.length) {
    if (pattern[i] === '?' || pattern[i] === text[j]) { i++; j++; }
    else if (pattern[i] === '*') { star = i++; retry = j; }
    else if (star >= 0) { i = star + 1; j = ++retry; }
    else return false;
  }
  return !pattern.slice(i).replaceAll('*', '');
}

function parent(path) {
  return path.slice(0, path.lastIndexOf('/')) || '/';
}

export class Shell {
  constructor(entries, currentURL) {
    this.entries = entries;
    this.all = [...entries.values()];
    this.setCurrent(currentURL);
    this.history = [];
    this.cwd = this.previous = '/';
  }

  setCurrent(url) {
    this.current = this.all.find(f => f.url === url) ||
      this.all.find(f => f.url === url.split('#')[0]) || this.entries.get('/');
  }

  path(input) {
    const parts = input.startsWith('/') ? [] : this.cwd.split('/').filter(Boolean);
    for (const part of input.split('/')) {
      if (part === '~') parts.length = 0;
      else if (part === '..') parts.pop();
      else if (part && part !== '.') parts.push(part);
    }
    return '/' + parts.join('/');
  }

  file(input) {
    const path = this.path(input);
    const shortcuts = { '/blog': '/posts', '/hn': '/hacker-news', '/home': '/', '/projects/mario': '/mario', '/projects/embervale': '/embervale' };
    const file = this.entries.get(shortcuts[path] || path) ||
      this.entries.get(path + '.md') || this.entries.get(path + '.txt') ||
      this.entries.get(path.replace(/\.(?:txt|md|html)$/, '')) ||
      this.all.find(f => f.url.replace(/\/$/, '') === path);
    if (!file) throw Error(input + ' — no such file or directory');
    if (input.endsWith('/') && !file.dir) throw Error(input + ' is not a directory');
    return file;
  }

  children(path) {
    return this.all.filter(f => f.path !== '/' && parent(f.path) === path);
  }

  expand(input) {
    if (!/[?*]/.test(input)) return [this.file(input)];
    const path = this.path(input);
    const pattern = path.split('/').pop();
    const found = this.children(this.file(parent(path)).path).filter(f => matches(pattern, f.name));
    if (!found.length) throw Error('No matches for ' + input);
    return found;
  }

  complete(line) {
    const segment = line.split('|').pop().trimStart();
    const word = segment.split(/\s/).pop();
    if (segment === word) return commands.filter(name => name.startsWith(word));
    const prefix = word.slice(0, word.lastIndexOf('/') + 1);
    let dir;
    try { dir = this.file(prefix || '.'); } catch { return []; }
    return this.children(dir.path)
      .filter(f => f.dir || !segment.startsWith('cd '))
      .map(f => prefix + f.name + (f.dir ? '/' : '')).filter(s => s.startsWith(word));
  }

  run(line) {
    if (this.history.at(-1) !== line) this.history.push(line);
    if (this.history.length > 100) this.history.shift();
    const pipeline = parse(line);
    let result;
    for (const args of pipeline) {
      result = this.command(args, result?.text);
      if (result.action && args !== pipeline.at(-1)) throw Error('Use ' + args[0] + ' last in a pipeline');
    }
    return result;
  }

  command([cmd, ...args], input) {
    const name = Object.hasOwn(aliases, cmd) ? aliases[cmd] : cmd;
    if (!Object.hasOwn(usage, name)) throw Error(cmd + ' — command not found. Try help.');
    const out = text => ({ text });
    const action = (action, text = '') => ({ action, text });
    const list = lines => out(lines.join('\n'));
    const flags = args.filter(a => /^-[a-z]+$/i.test(a)).join('');
    const paths = args.filter(a => !/^-[a-z]+$/i.test(a));
    const files = () => paths.flatMap(p => this.expand(p));
    function need(test) { if (!test) throw Error(usage[name]); }
    const read = () => {
      if (input !== undefined && !paths.length) return input;
      need(paths.length);
      return files().map(f => f.text).join('\n\n');
    };
    if (args.includes('--help')) return out(usage[name]);
    switch (name) {
      case 'help': {
        if (!args.length) return out(help);
        const key = args[0];
        if (!Object.hasOwn(usage, key)) throw Error('No help for ' + key);
        return out(usage[key]);
      }
      case 'pwd': return out(this.cwd);
      case 'whoami': return out('guest');
      case 'date': return out(new Date().toString());
      case 'echo': return out(args.join(' '));
      case 'history': return list(this.history.map((line, i) => (i + 1) + '  ' + line));
      case 'clear': case 'exit': return action(name);
      case 'here': return out(this.current.text);
      case 'open': return action('open', this.file(args[0] || '.').url);
      case 'cd': {
        need(args.length <= 1);
        const dest = this.file(args[0] === '-' ? this.previous : args[0] || '/');
        if (!dest.dir) throw Error(dest.path + ' is not a directory');
        this.previous = this.cwd;
        this.cwd = dest.path;
        return out(args[0] === '-' ? this.cwd : '');
      }
      case 'ls': {
        const targets = paths.length ? files() : [this.file('.')];
        const long = flags.includes('l') || cmd === 'll';
        const entries = targets.flatMap(f => f.dir ? this.children(f.path) : [f]);
        if (flags.includes('t')) entries.sort((a, b) => b.date.localeCompare(a.date));
        if (flags.includes('r')) entries.reverse();
        const lines = entries.map(f => (long && f.date ? f.date + '  ' : '') +
          f.name + (f.dir ? '/' : '') + (long ? '  ' + f.title : ''));
        if (flags.includes('a')) lines.unshift('./', '../');
        return list(lines);
      }
      case 'tree': case 'find': {
        const options = [...args];
        const limit = options.indexOf('-L');
        let depth = Infinity;
        if (limit !== -1) {
          const value = options.splice(limit, 2)[1];
          need(/^\d+$/.test(value));
          depth = Number(value);
        }
        if (name === 'tree') need(options.length <= 1 && !options[0]?.startsWith('-'));
        const dir = this.file(options[0] && !options[0].startsWith('-') ? options.shift() : '.');
        const option = key => options.includes(key) ? options[options.indexOf(key) + 1] : undefined;
        const pattern = option('-name') || option('-iname') || '*';
        const type = option('-type');
        const lines = [];
        const visit = (file, level, indent, branch) => {
          if (name === 'tree') lines.push(indent + branch + (file.name || '/') + (file.dir && file.name ? '/' : ''));
          else if ((!type || type === (file.dir ? 'd' : 'f')) && (options.includes('-iname') ?
            matches(pattern.toLowerCase(), file.name.toLowerCase()) : matches(pattern, file.name))) lines.push(file.path);
          if (!file.dir || level >= depth) return;
          const kids = this.children(file.path);
          kids.forEach((child, i) => visit(child, level + 1, indent +
            (level === 0 ? '' : branch === '└── ' ? '    ' : '│   '), i === kids.length - 1 ? '└── ' : '├── '));
        };
        visit(dir, 0, '', '');
        return list(lines);
      }
      case 'links': {
        const file = args.length ? this.file(args[0]) : this.current;
        return list([...new Set([file.url, ...file.text.match(/https?:\/\/[^\s)]+/g) || []])]);
      }
      case 'cat': return out(read());
      case 'less': return action('less', read());
      case 'head': case 'tail': {
        const number = paths[0]?.match(/^-?(\d+)$/);
        const count = number ? Number(number[1]) : 10;
        if (number) paths.shift();
        const lines = read().split('\n');
        return list(!count ? [] : name === 'head' ? lines.slice(0, count) : lines.slice(-count));
      }
      case 'wc': {
        const text = read();
        const values = { l: text ? text.split('\n').length : 0, w: text.match(/\S+/g)?.length || 0,
          c: new TextEncoder().encode(text).length };
        return out(Object.entries(values).filter(([k]) => !flags || flags.includes(k)).map(([, v]) => v).join(' '));
      }
      case 'sort': case 'uniq': {
        let lines = read().split('\n');
        if (name === 'sort') lines.sort();
        if (flags.includes('r')) lines.reverse();
        if (name === 'uniq' || flags.includes('u')) lines = lines.filter((v, i) => !i || v !== lines[i - 1]);
        return list(lines);
      }
      case 'search': case 'grep': {
        const search = name === 'search';
        const needle = search ? args.join(' ') : paths.shift();
        need(needle);
        const fold = s => search || flags.includes('i') ? s.toLowerCase() : s;
        const term = fold(needle);
        const recursive = search || /[rR]/.test(flags);
        let targets;
        if (search) targets = this.all.filter(f => !f.dir || f.path === '/mario' || f.path === '/embervale');
        else if (input !== undefined && !paths.length) targets = [{ text: input, path: '-' }];
        else {
          need(paths.length || recursive);
          const roots = paths.length ? files() : [this.file('.')];
          targets = roots.flatMap(root => {
            if (!root.dir || !recursive) return [root];
            return this.all.filter(f => !f.dir && f.path.startsWith(root.path === '/' ? '/' : root.path + '/'));
          });
        }
        const lines = [];
        for (const file of targets) {
          if (search || flags.includes('l')) {
            if (fold(file.text).includes(term)) lines.push(file.path);
            continue;
          }
          file.text.split('\n').forEach((line, i) => {
            if (fold(line).includes(term)) lines.push((targets.length > 1 ? file.path + ':' : '') +
              (flags.includes('n') ? (i + 1) + ':' : '') + line);
          });
        }
        return list(lines);
      }
    }
  }
}
