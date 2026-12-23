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
  }
  return {
    now() {
      while (!done) next();
      return value;
    },
    *steps() {
      while (!done) {
        next();
        yield;
      }
      return value;
    },
    // How many steps have been taken so far.
    get taken() {
      return taken;
    },
  };
}
// A message comes back at once. A timer would sleep for four milliseconds.
function breath() {
  const { port1, port2 } = new MessageChannel();
  return new Promise((done) => {
    port1.onmessage = () => {
      port1.close();
      done();
    };
    port2.postMessage(0);
  });
}
// In slices of some milliseconds, and the page may breathe after each one. `told` hears how many steps are
// done. A step may hand back a promise to wait for.
export async function inSteps(work, told = () => {}, slice = 30) {
  let until = performance.now() + slice;
  for (let done = 1; ; done++) {
    const step = work.next();
    if (step.done) return step.value;
    told(done);
    if (!step.value && performance.now() < until) continue;
    await (step.value ?? breath());
    until = performance.now() + slice;
  }
}
// In the gaps between frames, for as long as `wanted` says so.
const idle = globalThis.requestIdleCallback
  ? (fn) => requestIdleCallback(fn, { timeout: 250 })
  : (fn) => setTimeout(() => fn({ timeRemaining: () => 0 }), 30);
export async function atLeisure(work, wanted) {
  while (wanted()) {
    const gap = await new Promise(idle);
    do if (work.next().done) return;
    while (gap.timeRemaining() > 6);
  }
}
