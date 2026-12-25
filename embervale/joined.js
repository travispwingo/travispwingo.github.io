// Scripts for workers. A worker cannot use an import map, and the offline page has no files beside it, so the
// modules it needs are read as text and put together into one plain script, which starts from a blob in every
// browser.

// Modules without circles, joined into one classic script. `read` gives the text of a module by its name.
export async function classic(entry, read) {
  const done = new Map(),
    busy = new Set(),
    out = [];
  const pairs = (list) =>
    list.split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.split(/\s+as\s+/));
  const within = (name, path) => {
    if (!path.startsWith('.')) return path.replace(/^embervale\//, '');
    const parts = name.split('/').slice(0, -1);
    for (const p of path.split('/'))
      if (p === '..') parts.pop();
      else if (p !== '.') parts.push(p);
    return parts.join('/');
  };
  // All are fetched at once, each as soon as somebody names it. One after the other they would have to wait
  // for a breath of the busy page sixty times.
  const texts = new Map(),
    form = /^import\s*(?:(?:\*\s*as\s+(\w+)|\{([^}]*)\})\s*from\s*)?['"]([^'"]+)['"];?/gm;
  async function gather(name) {
    if (texts.has(name)) return;
    texts.set(name, '');
    const text = await read(name);
    texts.set(name, text);
    await Promise.all([...text.matchAll(form)].map(([, , , path]) => gather(within(name, path))));
  }
  await gather(entry);
  function add(name) {
    if (busy.has(name)) throw Error('Modules of the worker go round in a circle at ' + name);
    if (done.has(name)) return done.get(name);
    busy.add(name);
    const head = [],
      names = [];
    let text = texts.get(name);
    for (const [all, star, list, path] of text.matchAll(form)) {
      const id = add(within(name, path));
      if (star || list) head.push(star ? `const ${star}=${id};`
        : `const {${pairs(list).map(([a, b = a]) => a + ':' + b)}}=${id};`);
      text = text.replace(all, '');
    }
    // `export const { a, b } = c`, `export const a = 1, b = 2;` and lists at the end are the forms in use.
    text = text
      .replace(/^export\s+const\s*\{([^}]*)\}/gm, (_, list) => {
        names.push(...pairs(list.replace(/(\w+)\s*:\s*(\w+)/g, '$1 as $2')).map(([a, b = a]) => b));
        return 'const {' + list + '}';
      })
      .replace(/^export\s*\{([^}]*)\};?/gm, (_, list) => {
        names.push(...pairs(list).map(([a, b = a]) => (a === b ? a : b + ':' + a)));
        return '';
      })
      .replace(/^export\s+((?:const|let)\s[^;]*;)/gm, (_, rest) => {
        names.push(...declared(rest));
        return rest;
      })
      .replace(/^export\s+((?:async\s+)?function\*?|class)\s*(\w+)/gm, (_, kind, n) => {
        names.push(n);
        return kind + ' ' + n;
      });
    if (/^\s*(import|export)\b/m.test(text)) throw Error('The worker cannot take in a form used in ' + name);
    const id = 'm' + out.length;
    done.set(name, id);
    busy.delete(name);
    out.push(`const ${id}=(()=>{${head.join('')}\n${text}\nreturn{${names}};})();`);
    return id;
  }
  return { last: add(entry), text: '"use strict";\n' + out.join('\n') };
}
// The names in `const a = 1, b = f(2, 3);`: whatever stands before an equals sign outside all brackets.
function declared(text) {
  const names = [];
  let deep = 0,
    fresh = true;
  const body = text.replace(/^(const|let)\s/, '').replace(/\/\/[^\n]*/g, '')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''");
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if ('([{'.includes(c)) deep++;
    else if (')]}'.includes(c)) deep--;
    else if (!deep && c === ',') fresh = true;
    else if (!deep && fresh && /\w/.test(c)) {
      const [name] = body.slice(i).match(/^\w+/);
      names.push(name);
      i += name.length - 1;
      fresh = false;
    }
  }
  return names;
}

// Where the text of our modules is: in the import map of the offline page, or beside this file.
export function reader() {
  const map = document.querySelector('script[type=importmap]'),
    imports = map ? JSON.parse(map.textContent).imports ?? {} : {};
  return async (name) => {
    const inside = imports['embervale/' + name];
    if (inside) {
      const bytes = Uint8Array.from(atob(inside.slice(inside.indexOf(',') + 1)), (c) => c.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    }
    const answer = await fetch(new URL('./' + name, import.meta.url));
    if (!answer.ok) throw Error('No module ' + name);
    return answer.text();
  };
}

// A worker who does what such a script says. The address is never taken back: some browsers read it later
// than one would think.
export const staffed = (script) =>
  new Worker(URL.createObjectURL(new Blob([script], { type: 'text/javascript' })));
