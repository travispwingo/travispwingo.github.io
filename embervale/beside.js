// Painters beside the page. Everything that is worn, grown and walked on is painted by the game itself, and
// that takes longer than all else at the start. So workers paint while the page builds. Where there are none,
// or where they have no canvas, the page paints, as it always could.
import { classic, reader, staffed } from './joined.js';
import { painting } from './gallery.js';

const ENTRY = 'painters.js',
  HANDS = 2, // workers
  AHEAD = 6, // orders that lie before each of them, so that a busy page does not keep them waiting
  PATIENCE = 4000, // milliseconds until the first word
  LINGER = 3000; // and without an order, until they go home
// A worker has no document. All that the painters want of it is a canvas, and one that is read as often as
// drawn on.
const canvases = `self.document={createElement(){const c=new OffscreenCanvas(1,1),get=c.getContext;
  c.getContext=(kind,how)=>get.call(c,kind,{...how,willReadFrequently:true});return c;}};`,
  talk = (last) => `
const known=new Set(document.createElement('canvas').getContext('2d')?${last}.known():[]);
self.postMessage({known:known.size});
self.onmessage=({data:{id,order}})=>{
  try{
    const done=order.art||known.has(order.what+' '+order.name)?${last}.answer(order):null;
    if(id)self.postMessage({id,done},done?[done.data.buffer]:[]);
  }catch{self.postMessage({id,done:null});}
};`;

const line = []; // orders that nobody has begun
let crew = null,
  script = null,
  home = 0,
  hopeless = false;
const able = () => typeof Worker === 'function' && typeof OffscreenCanvas === 'function';
export function prepare() {
  if (able()) script ??= classic(ENTRY, reader()).then(({ last, text }) => canvases + text + talk(last));
  script?.catch(() => (script = null));
  return script;
}
async function hire() {
  const names = ['heroes', 'materials'],
    copies = () => Promise.all(names.map((name) => createImageBitmap(painting(name)))),
    [text, ...arts] = await Promise.all([prepare(), ...Array.from({ length: HANDS }, copies)]);
  return arts.map((art) => {
    const one = { worker: staffed(text), open: new Map(), ready: false };
    one.worker.onmessage = ({ data }) => {
      if (data.known !== undefined) {
        if (!data.known) return dismiss(one);
        one.ready = true;
      } else {
        const { told } = one.open.get(data.id);
        one.open.delete(data.id);
        told(data.done);
      }
      feed();
    };
    one.worker.onerror = () => dismiss(one);
    setTimeout(() => one.ready || dismiss(one), PATIENCE);
    // The copies change hands and are not copied once more.
    const order = { what: 'art', art: Object.fromEntries(names.map((name, i) => [name, art[i]])) };
    one.worker.postMessage({ order }, art);
    return one;
  });
}
// What a worker leaves undone is no longer his. The others take new orders, and the last one gone, the page
// does.
function dismiss(one) {
  one.worker.terminate();
  if (!crew?.includes(one)) return;
  crew = crew.filter((other) => other !== one);
  for (const { told } of one.open.values()) told(null);
  if (!crew.length) giveUp();
}
// From here on the page paints. It is not tried again: what failed once would fail again and cost time.
function giveUp() {
  crew = null;
  hopeless = true;
  for (const { told } of line.splice(0)) told(null);
}
let number = 0;
function feed() {
  for (let k = 0; k < AHEAD; k++)
    for (const one of crew ?? [])
      if (one.ready && one.open.size <= k && line.length) {
        const job = line.shift();
        one.open.set(++number, job);
        one.worker.postMessage({ id: number, order: job.order });
      }
  clearTimeout(home);
  if (crew?.length && !line.length && crew.every(({ open }) => !open.size))
    home = setTimeout(() => {
      for (const { worker } of crew) worker.terminate();
      crew = null;
    }, LINGER);
}
// A promise for what a painter makes of an order, or for null when nobody can do it but the page.
function sent(order) {
  if (hopeless || !able()) return Promise.resolve(null);
  return new Promise((told) => {
    line.push({ order, told });
    if (crew) return feed();
    crew = [];
    hire().then((hired) => ((crew = hired), feed())).catch(giveUp);
  });
}

// Whoever waits for the next answer, whatever it is.
const listeners = [],
  heard = () => listeners.splice(0).forEach((tell) => tell());
// Pieces that make one sheet together: { order, paint(), lay(art) }, or a function that lists them. `done`
// hears when all are laid.
export function easel(pieces, done = () => {}) {
  let left = null, // piece -> whether it is with the painters
    mine = [];
  function lay(one, art) {
    if (!left.delete(one)) return;
    one.lay(art);
    if (!left.size) done();
    heard();
  }
  function begin() {
    if (left) return;
    left = new Map((typeof pieces === 'function' ? pieces() : pieces).map((one) => [one, true]));
    for (const one of left.keys())
      sent(one.order).then((art) => {
        if (art) return lay(one, art);
        if (left.has(one)) mine.push(one);
        heard();
      });
  }
  function* work() {
    begin();
    while (left.size) {
      if (mine.length) {
        const one = mine.shift();
        lay(one, one.paint());
        yield;
      } else yield new Promise((tell) => listeners.push(tell));
    }
  }
  return {
    begin,
    work,
    // All that is missing, at once and by the page.
    now() {
      begin();
      if (left.size) for (const one of [...left.keys()]) lay(one, one.paint());
    },
  };
}
