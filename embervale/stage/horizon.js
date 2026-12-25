// What the hills hide. All around the lens goes a fan of rays, and each one keeps how steeply the ground has
// risen by every distance: whatever lies behind and stays below that line cannot be seen. In a valley that is a
// third of the land. The fan is laid a few rays at a time while the hero walks on, and every guess is made in
// favour of drawing: ridges count lower than they are, and squares higher and nearer. Plain numbers only, so
// that node can prove that nothing visible is ever left out.
const TURNS = 360, // rays all around
  FIRST = 100,
  GROW = 1.12,
  STEPS = 36, // out to five kilometres
  STEP = 1.5, // metres the lens may move before the next fan is begun
  SLACK = 4, // while that one is laid, the lens moves on
  LIFT = 4,
  SPARE = 3; // rays to either side, for the same reason
const { PI, abs, atan2, ceil, cos, floor, hypot, log, max, min, round, sin } = Math;
const far = Array.from({ length: STEPS }, (_, k) => FIRST * GROW ** k);
const ways = Array.from({ length: TURNS }, (_, a) => [sin((a / TURNS) * 2 * PI), -cos((a / TURNS) * 2 * PI)]);

// `land(x, z)` answers the height of the ground as it is drawn, or null where nothing is known.
export function hills(land) {
  const fan = () => ({ x: 1e9, y: 0, z: 0, rise: new Float32Array(TURNS * STEPS) });
  let done = fan(),
    next = fan(),
    laid = TURNS;
  function ray({ x, y, z, rise }, a) {
    const [dx, dz] = ways[a];
    let steepest = -9;
    for (let k = 0; k < STEPS; k++) {
      const d = far[k],
        h = land(x + dx * d, z + dz * d);
      if (h !== null) {
        // Ground far off is drawn from few corners, and a ridge may lie lower there than we are told.
        const over = h - 3 - d * 0.01 - y;
        steepest = max(steepest, over / (over > 0 ? d + SLACK : d - SLACK));
      }
      rise[a * STEPS + k] = steepest;
    }
  }
  const from = (f, x, z) => hypot(f.x - x, f.z - z);
  return {
    // Once a frame, with the place of the lens and how many rays may be laid.
    look(x, y, z, rays = 60) {
      const stale = from(done, x, z) > STEP || y > done.y - LIFT / 2 || y < done.y - LIFT * 4;
      if (laid === TURNS && !stale) return;
      // Seen from higher up than the lens is, less is hidden.
      if (laid === TURNS || from(next, x, z) > SLACK) {
        Object.assign(next, { x, y: y + LIFT, z });
        laid = 0;
      }
      for (const end = min(TURNS, laid + rays); laid < end; laid++) ray(next, laid);
      if (laid === TURNS) [done, next] = [next, done];
    },
    // Whether hills stand before all of the box that begins at (left, top) and is `wide` metres wide and `high`
    // high, for a lens at (x, y, z).
    hides(left, top, wide, high, x, y, z) {
      const f = done;
      if (from(f, x, z) > SLACK || y > f.y) return false;
      const near = hypot(max(left - f.x, 0, f.x - left - wide), max(top - f.z, 0, f.z - top - wide)) - SLACK;
      if (near < FIRST) return false;
      const k = min(STEPS - 1, floor(log(near / FIRST) / log(GROW)));
      const over = high - f.y,
        steep = over / (over > 0 ? near : near + wide * 1.5 + 2 * SLACK),
        middle = atan2(left + wide / 2 - f.x, -(top + wide / 2 - f.z));
      let half = 0;
      for (let i = 0; i < 4; i++) {
        const turn = atan2(left + (i & 1) * wide - f.x, -(top + (i >> 1) * wide - f.z)) - middle;
        half = max(half, abs(turn - 2 * PI * round(turn / 2 / PI)));
      }
      const one = TURNS / 2 / PI;
      for (let a = floor((middle - half) * one) - SPARE; a <= ceil((middle + half) * one) + SPARE; a++)
        if (f.rise[(((a % TURNS) + TURNS) % TURNS) * STEPS + k] < steep) return false;
      return true;
    },
  };
}
