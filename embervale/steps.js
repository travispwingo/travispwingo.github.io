// Long work, cut into steps: generators that stop wherever the page may draw a picture in between.

// All of it at once, for whoever cannot wait.
export function atOnce(work) {
  let step;
  do step = work.next();
  while (!step.done);
  return step.value;
}
// Something that is made only once, at once or in steps, by whoever needs it first.
export function once(make) {
  let work,
    value,
    done,
    taken = 0;
  function next() {
    work ??= make();
    taken++;
    const step = work.next();
    if (step.done) [value, done, work] = [step.value, true, null];
    else return step.value;
  }
  return {
    now() {
      while (!done) next();
      return value;
    },
    *steps() {
      while (!done) yield next();
      return value;
    },
    // How many steps have been taken so far.
    get taken() {
      return taken;
    },
  };
}
// Waits for a promise within such work, and answers what it brought.
export function* arrival(promise) {
  let got = null;
  promise.then((value) => (got = { value }), (wrong) => (got = { wrong }));
  while (!got) yield promise;
  if (got.wrong) throw got.wrong;
  return got.value;
}
// A message comes back at once. A timer would sleep for four milliseconds. One channel serves all who wait:
// a new one for each breath would leave half a gigabyte behind by the end of a long start.
const resting = [];
let door = null;
function breath() {
  if (!door) {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => resting.shift()();
    // In node an open channel would keep the program alive.
    port1.unref?.();
    door = port2;
  }
  return new Promise((done) => {
    resting.push(done);
    door.postMessage(0);
  });
}
// In slices of some milliseconds, and the page may breathe after each one. `told` hears how many steps are
// done. A step may hand back a promise to wait for. Meanwhile the page does its `chores`, if it was given any.
export async function inSteps(work, told = () => {}, slice = 30, chores = null) {
  let until = performance.now() + slice;
  for (let done = 1; ; done++) {
    const step = work.next();
    if (step.done) return step.value;
    told(done);
    if (!step.value && performance.now() < until) continue;
    if (step.value && chores) await chores.until(step.value);
    await (step.value ?? breath());
    until = performance.now() + slice;
  }
}
// Work for the time in which other work waits for somebody: a worker, or the shaders of the card.
export function pastime(work) {
  let done = false,
    waits = null; // for what this work waits itself
  function step() {
    const next = work.next();
    done = next.done;
    if (!done && next.value) {
      const held = Promise.resolve(next.value).then(() => waits === held && (waits = null));
      waits = held;
    }
  }
  return {
    // Until the promise is kept, a few milliseconds at a time, so that whoever waited for it goes on soon.
    async until(promise) {
      let there = false;
      const heard = () => (there = true);
      promise.then(heard, heard);
      await breath();
      while (!there && !done) {
        const until = performance.now() + 6;
        while (!done && !waits && performance.now() < until) step();
        await (waits ? Promise.race([promise, waits]) : breath());
      }
    },
    // What is left of it.
    *rest() {
      while (!done) {
        if (!waits) step();
        yield waits;
      }
    },
  };
}
// In the gaps between frames, for as long as `wanted` says so.
const idle = globalThis.requestIdleCallback
  ? (fn) => requestIdleCallback(fn, { timeout: 250 })
  : (fn) => setTimeout(() => fn({ timeRemaining: () => 0 }), 30);
export const gap = () => new Promise(idle);
// Something that takes as long as a whole frame waits for one with little else to do, though not for ever.
export async function lull() {
  const much = globalThis.requestIdleCallback ? 8 : -1;
  for (let tries = 0; tries < 60; tries++) if ((await gap()).timeRemaining() > much) return;
}
// A step may hand back a promise here as well. `spare` milliseconds have to be left of a gap for another one.
export async function atLeisure(work, wanted, spare = 6) {
  while (wanted()) {
    const rest = await gap();
    let step;
    do {
      step = work.next();
      if (step.done) return;
    } while (!step.value && rest.timeRemaining() > spare);
    await step.value;
  }
}
