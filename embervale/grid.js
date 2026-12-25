// Circles that stop a walker, sorted into squares of eight metres, so that only a handful is looked at. One
// is { x, z, r, h, wall } and in the open land also `y`, the height of its foot: `h` counts from there, or
// else from the ground.
const WIDE = 8;
export class Grid {
  constructor(list = []) {
    this.cells = new Map();
    this.held = new Map(); // key of a square of the open land -> the cells its circles lie in
    this.add(list);
  }
  // With a `key` they can be taken away again.
  add(list, key) {
    const touched = new Set();
    for (const s of list) {
      const r = s.r + 1;
      if (key !== undefined) s.of = key;
      for (let x = Math.floor((s.x - r) / WIDE); x <= Math.floor((s.x + r) / WIDE); x++)
        for (let z = Math.floor((s.z - r) / WIDE); z <= Math.floor((s.z + r) / WIDE); z++) {
          const at = x * 4096 + z;
          if (!this.cells.has(at)) this.cells.set(at, []);
          this.cells.get(at).push(s);
          touched.add(at);
        }
    }
    if (key !== undefined) this.held.set(key, touched);
  }
  remove(key) {
    for (const at of this.held.get(key) ?? []) {
      const left = this.cells.get(at).filter((s) => s.of !== key);
      if (left.length) this.cells.set(at, left);
      else this.cells.delete(at);
    }
    this.held.delete(key);
  }
  near(x, z) {
    return this.cells.get(Math.floor(x / WIDE) * 4096 + Math.floor(z / WIDE)) || none;
  }
}
const none = [];
