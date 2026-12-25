// The hand that works out the land away from the page. The modules of land/ are put together into one plain
// script for a worker (joined.js). When no worker answers, the page does the same work itself, in slices.
import { answer } from '../world.js';
import { classic, reader, staffed } from '../joined.js';

export { classic };

const ENTRY = 'land/answer.js';

// A worker that has read everything and waits for its first order. Its script is put together only once.
let script = null,
  rested = null;
const hatch = async () => {
  script ??= classic(ENTRY, reader()).then(({ last, text }) => text + `
self.onmessage=({data})=>{
  if(data.what==='ping')return self.postMessage({ping:1});
  try{
    const steps=${last}.answer(data);
    let step=steps.next();
    while(!step.done){if(step.value!==undefined)self.postMessage({id:data.id,share:step.value});
      step=steps.next();}
    const out={...step.value,id:data.id};
    self.postMessage(out,out.move??[]);
  }catch(error){self.postMessage({id:data.id,error:String(error&&error.stack||error)});}
};`);
  script.catch(() => (script = null));
  return staffed(await script);
};
// One worker may be made before anybody has work for it, while the menu is read (opening.js).
export function rest() {
  if (typeof Worker !== 'function') return;
  rested ??= hatch();
  rested.catch(() => (rested = null));
}

// Orders go out through `ask(order)`, a promise for the answer. `told(share)` hears how far a long order has
// come. `alone` keeps the work on the page: for tests, and for browsers without workers.
export function startHand({ alone = false, queue, told, patience = 2500 } = {}) {
  const waiting = new Map();
  let worker = null,
    next = 1,
    way = 'starting',
    stopped = false;
  const early = [],
    listeners = [];
  const wake = () => listeners.splice(0).forEach((heard) => heard());

  function settle(data) {
    const job = waiting.get(data.id);
    if (!job) return;
    if (data.share !== undefined) return told?.(data.share);
    waiting.delete(data.id);
    // The list of what the worker handed over would hold on to it all for as long as the answer is kept.
    data.move = null;
    if (data.error) job.fail(Error(data.error));
    else job.done(data);
    wake();
  }
  // The page itself, a slice at a time.
  function* here(order) {
    const steps = answer(order);
    let step = steps.next();
    while (!step.done) {
      if (step.value !== undefined) settle({ id: order.id, share: step.value });
      yield;
      step = steps.next();
    }
    settle({ ...step.value, id: order.id });
  }
  function send(order) {
    if (way === 'worker') worker.postMessage(order);
    else if (way === 'page') queue.push(order.rank ?? 0, 'land', here(order));
    else early.push(order);
  }
  function decide(chosen) {
    if (way !== 'starting') return;
    way = chosen;
    if (chosen === 'page') {
      worker?.terminate();
      worker = null;
    }
    for (const order of early.splice(0)) send(order);
    wake();
  }
  // A worker that dies later gives its open orders back to the page, which begins the world again first.
  function fallBack() {
    if (way !== 'worker' || stopped) return decide('page');
    worker.terminate();
    worker = null;
    way = 'page';
    if (begun) queue.push(-1, 'land', here({ ...begun, id: 0 }));
    for (const { order } of waiting.values()) if (order !== begun) send(order);
    wake();
  }
  let begun = null;
  async function open() {
    try {
      const ready = rested ?? hatch();
      rested = null;
      const one = await ready;
      if (stopped) return one.terminate();
      worker = one;
      worker.onerror = fallBack;
      worker.onmessage = ({ data }) => (data.ping ? decide('worker') : settle(data));
      worker.postMessage({ what: 'ping' });
      setTimeout(() => decide('page'), patience);
    } catch {
      decide('page');
    }
  }
  if (alone || typeof Worker !== 'function') decide('page');
  else open();
  return {
    ask(order) {
      const id = next++,
        full = { ...order, id };
      if (order.what === 'begin') begun = full;
      return new Promise((done, fail) => {
        waiting.set(id, { order: full, done, fail });
        send(full);
      });
    },
    // The next answer, or that the page has to do the work itself. Comes at once when nothing is on its way.
    news: () => (waiting.size ? new Promise((heard) => listeners.push(heard)) : Promise.resolve()),
    get way() { return way; },
    get open() { return waiting.size; },
    stop() {
      stopped = true;
      worker?.terminate();
      waiting.clear();
      wake();
    },
  };
}
