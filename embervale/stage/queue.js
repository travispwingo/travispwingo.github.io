// One line for all work that would make a frame long: squares of ground, plants, houses, bodies. A piece of
// work is a generator that yields wherever it may be interrupted. Low ranks go first, and in one frame the
// line works on until its time is up, two milliseconds as a rule.
// A piece of work that has to wait for the next picture yields LATER, and the others go on without it.
export const LATER = Symbol('later');
export function makeQueue({ budget = 2 } = {}) {
  const jobs = [];
  let sorted = true;
  function push(rank, name, steps) {
    jobs.push({ rank, name, steps });
    sorted = false;
  }
  // Rank may change while something waits: `rank(name, old)` answers the new one.
  function rerank(rank) {
    for (const job of jobs) job.rank = rank(job.name, job.rank);
    sorted = false;
  }
  function cancel(name) {
    for (let i = jobs.length; i--; )
      if (jobs[i].name === name) {
        jobs[i].steps.return?.();
        jobs.splice(i, 1);
      }
  }
  // Returns the milliseconds that were spent.
  function run(most = budget) {
    if (!jobs.length) return 0;
    const start = performance.now();
    let spent = 0;
    if (!sorted) {
      jobs.sort((a, b) => a.rank - b.rank);
      sorted = true;
    }
    let turn = 0;
    while (turn < jobs.length && spent < most) {
      const job = jobs[turn];
      let done = true,
        value;
      try {
        ({ done, value } = job.steps.next());
      } catch (error) {
        // One broken piece must not stop all that wait behind it.
        console.error(job.name, error);
      }
      const i = done ? jobs.indexOf(job) : -1;
      if (i >= 0) jobs.splice(i, 1);
      else if (value === LATER) turn++;
      spent = performance.now() - start;
      if (!sorted) break;
    }
    return spent;
  }
  return {
    push, rerank, cancel, run,
    has: (name) => jobs.some((job) => job.name === name),
    get length() { return jobs.length; },
  };
}
