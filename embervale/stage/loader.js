// Keeps the squares of the land that matter on the card. The card has a fixed number of places, `slots`;
// nothing is ever made or thrown away for a square but its numbers. Knows neither three.js nor the worker:
// `ask(square)` orders one, `put(square)` lays an answer on the card, `drop(square)` hears that its place was
// given to another. `hands()` says how many orders may be open.
export function makeLoader({ quilt, slots, hands = () => 4, ahead = 2, ask, put, drop }) {
  const free = Array.from({ length: slots }, (_, i) => slots - 1 - i),
    held = [],
    arrived = [];
  let list = [],
    open = 0,
    aimed = null,
    changed = false;
  // `way` is the speed over the ground in metres a second, east and south.
  function aim(x, z, wayX = 0, wayZ = 0) {
    if (aimed && Math.hypot(x - aimed[0], z - aimed[1]) < 6 && !changed) return;
    aimed = [x, z];
    changed = false;
    list = quilt.wanted([[x, z], [x + wayX * ahead, z + wayZ * ahead]]);
    list.sort((a, b) => a.rank - b.rank);
  }
  const wantedNow = (t) => t.seen === quilt.turn;
  function receive(t, tile) {
    open--;
    t.asked = false;
    // Whoever is no longer wanted when the answer comes is let go.
    if (!tile || !wantedNow(t)) return;
    t.tile = tile;
    arrived.push(t);
  }
  // A place on the card: a free one, or that of the square which has been out of use longest. Children go
  // before their parents, because they take their far look from them.
  function room() {
    if (free.length) return free.pop();
    let old = null;
    for (const t of held)
      if (!wantedNow(t) && (!old || t.level < old.level ||
        (t.level === old.level && t.seen < old.seen))) old = t;
    if (!old) return -1;
    held.splice(held.indexOf(old), 1);
    const { slot } = old;
    old.slot = -1;
    old.tile = null;
    drop?.(old);
    return slot;
  }
  // One frame: lay at most `most` squares on the card, then order the next ones. Returns how many were laid.
  function step(most = 1) {
    let laid = 0;
    if (arrived.length) arrived.sort((a, b) => a.rank - b.rank);
    while (laid < most && arrived.length) {
      const t = arrived[0];
      if (!wantedNow(t)) {
        t.tile = null;
        arrived.shift();
        continue;
      }
      const parent = quilt.parentOf(t);
      // Its parent is on its way back. That one goes first.
      if (parent && parent.slot < 0) {
        const i = arrived.indexOf(parent);
        if (i < 0) {
          t.tile = null;
          arrived.shift();
          continue;
        }
        arrived.unshift(...arrived.splice(i, 1));
        continue;
      }
      const slot = room();
      if (slot < 0) break;
      arrived.shift();
      t.slot = slot;
      held.push(t);
      put(t);
      laid++;
    }
    // Answers that wait to be laid count as open orders, or a fast worker would bury a slow page.
    const allowed = hands();
    if (open + arrived.length < allowed)
      for (const t of list) {
        if (open + arrived.length >= allowed) break;
        if (t.slot >= 0 || t.asked || t.tile) continue;
        t.asked = true;
        open++;
        ask(t);
      }
    return laid;
  }
  // How many of the wanted squares are still missing, nearer than `rank` widths of their own.
  const missing = (rank = Infinity) => list.reduce((n, t) => n + (t.slot < 0 && t.rank <= rank), 0);
  // Some of the wanted squares are more urgent than all others. The wide ones come before those within them.
  function first(squares) {
    if (!squares.some((t) => t.rank >= 0)) return;
    for (const t of squares) t.rank = -1 - t.level;
    list.sort((a, b) => a.rank - b.rank);
  }
  return {
    aim,
    receive,
    step,
    missing,
    first,
    again() { changed = true; },
    get held() { return held.length; },
    get wanted() { return list.length; },
  };
}
