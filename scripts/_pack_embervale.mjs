// node scripts/_pack_embervale.mjs [output.html]
// Make a double-clickable HTML copy. Import maps let each bundled module appear only once.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, extname, posix } from 'node:path';
import { tmpdir } from 'node:os';
const out = process.argv[2] || join(tmpdir(), 'Embervale.html');
const file = (name) => readFileSync(new URL('../embervale/' + name, import.meta.url));
const text = (name) => file(name).toString('utf8');
const imports = {};
const data = (type, buffer) => 'data:' + type + ';base64,' + buffer.toString('base64');
function collect(name) {
  const key = 'embervale/' + name;
  if (key in imports) return key;
  imports[key] = '';
  const source = text(name).replace(
    /(\bfrom\s*|\bimport\(?\s*)(['"])(\.\.?\/[^'"]+\.js)\2/g,
    (_, prefix, q, path) => prefix + q + collect(posix.join(posix.dirname(name), path)) + q,
  );
  imports[key] = data('text/javascript', Buffer.from(source));
  return key;
}
const entry = collect('main.js');
const css = (sheet) =>
  text(sheet).replace(
    /url\(['"]?(art\/[^'")]+)['"]?\)/g,
    (_, name) => 'url(' + data(extname(name) === '.woff2' ? 'font/woff2' : 'image/webp', file(name)) + ')',
  );
const html = text('index.html')
  .replace(/src="\.\/(art\/\w+\.webp)"/g, (_, name) => 'src="' + data('image/webp', file(name)) + '"')
  .replace(/<link rel="stylesheet" href="\.\/([\w-]+\.css)">/g, (_, sheet) => '<style>' + css(sheet) + '</style>')
  .replace(/<link rel="modulepreload".*?>/, '')
  .replace('./crest.svg', data('image/svg+xml', file('crest.svg')))
  .replaceAll('../projects/', 'https://traviswingo.com/projects/')
  .replace(
    /<script type="module" src="main.js"><\/script>/,
    () =>
      '<script type="importmap">' +
      JSON.stringify({ imports }) +
      '</script><script type="module">import "' +
      entry +
      '";</script>',
  )
  .replace(
    '</body>',
    () => '<!--\n' + text('lib/LICENSE.txt') + '\n' + text('art/Cinzel-LICENSE.txt') + '\n-->\n</body>',
  );
if (/<link rel="stylesheet"/.test(html)) throw Error('A style sheet was left outside the packed page.');
writeFileSync(out, html);
console.log(
  out,
  Object.keys(imports).length + ' modules, ' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB',
);
