// How much room things take, and what stands in every inn. The towns of the heart (plots.js) and those of the
// made lands (land/settlement.js) are laid out with the same circles, in metres.
const { abs, floor } = Math;
const ceil = (n) => -floor(-n);

// How much room each thing takes: circles of [x, z, radius, height], measured from its own spot. The height
// is what blocks the camera. Whatever is thinner than a hand's width blocks feet only.
export const bulk = {
  fountain: [[0, 0, 2.55, 2.6]],
  harvestpole: [[0, 0, 0.75, 0.6]],
  mill: [[0, 0, 2.85, 12]],
  rick: [[0, 0, 1.45, 2.8]],
  wagon: [[0, -0.6, 0.95, 2], [0, 0.6, 0.95, 2]],
  wakelight: [[0, 0, 1.75, 1.2]],
  furnace: [[0, 0, 1.75, 4.4]],
  anvil: [[0, 0, 0.6, 0.9]],
  ballista: [[0, 0, 1.3, 1.8]],
  rack: [[0, 0, 0.7, 1.6]],
  orrery: [[0, 0, 1.5, 3.4]],
  starpool: [[0, 0, 1.75, 0.8]],
  statue: [[0, 0, 1.75, 6.5]],
  snowman: [[0, 0, 0.6, 1.5]],
  sledge: [[0, 0, 0.9, 1.2]],
  woodpile: [[-0.7, 0, 0.6, 1.2], [0.7, 0, 0.6, 1.2]],
  tree: [[0, 0, 0.8, 5]],
  arch: [[0, 0, 1, 6]],
  well: [[0, 0, 1.1, 2]],
  stall: [[-0.7, 0, 1.05, 2.4], [0.7, 0, 1.05, 2.4]],
  smithy: [[0, 0, 1.5, 3]],
  roost: [[0, 0, 1.05, 3.4]],
  trough: [[-0.5, 0, 0.45, 0.6], [0.5, 0, 0.45, 0.6]],
  hay: [[0, 0, 0.65, 0.7]],
  board: [[-0.5, 0, 0.35, 2.2], [0.5, 0, 0.35, 2.2]],
  bench: [[-0.6, 0, 0.4, 0.5], [0.6, 0, 0.4, 0.5]],
  post: [[0, 0, 0.25, 0]],
  washing: [[-1.95, 0, 0.2, 0], [1.95, 0, 0.2, 0]],
  fire: [[0, 0, 0.9, 0.6]],
  crates: [[0, 0, 0.85, 1.2]],
  boat: [[0, -0.9, 0.7, 0.7], [0, 0.9, 0.7, 0.7]],
};

export const doorway = 1.7, // half of it, from post to post
  ceiling = 3.7;
// What stands in every inn: the counter on the left as you come in, the hearth, tables, chairs and beds.
export const fittings = ({ w, d }) => {
  const x = w / 2,
    z = d / 2;
  if (d > 12)
    // The great hall: long tables on both sides of the trench, and a high seat at the far end.
    return {
      keeper: [-x + 1.2, z - 3.9],
      counter: { x: -x + 2.75, from: z - 5.6, to: z - 2.2 },
      trench: { x: 0, from: -3.4, to: 2.6 },
      tables: [[-3, -2.6, 0, 'long'], [3, -2.6, 0, 'long'], [3, 2.8, 0, 'long']],
      seat: [0, -z + 1.5],
      beds: [[x - 0.9, z - 1.5, 0], [-x + 0.9, -z + 1.6, 0]],
    };
  return {
    keeper: [-x + 1.2, -1.2],
    counter: { x: -x + 2.75, from: -z + 0.4, to: 0.5 },
    hearth: [0.9, -z + 0.55],
    tables: [[3.1, 1.5, 0.3, 'round'], [-3.2, 2.8, 0, 'round']],
    chairs: [[-0.5, -2, 0.9], [2.4, -2, -0.9]],
    beds: [[x - 0.85, -z + 1.5, 0]],
  };
};
// Every circle that stops a walker in an inn, as [x, z, radius, height], told in the frame of its room: x to
// its left hand, z out of its front door.
export function walls(inn) {
  const { w, d } = inn,
    list = [];
  const row = (x0, z0, x1, z1) => {
    const n = ceil((abs(x1 - x0) + abs(z1 - z0)) / 0.7);
    for (let i = 0; i <= n; i++) list.push(
      [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.45, ceiling, true]
    );
  };
  const x = w / 2 + 0.15,
    z = d / 2 + 0.15;
  row(-x, -z, x, -z);
  row(-x, -z, -x, z);
  row(x, -z, x, z);
  row(-x, z, -doorway, z);
  row(doorway, z, x, z);
  const { counter: c, hearth, tables, chairs = [], beds, trench, seat } = fittings(inn);
  for (let b = c.from; b <= c.to + 0.01; b += 0.6) list.push([c.x, b, 0.42, 1]);
  if (hearth) for (const s of [-0.7, 0, 0.7]) list.push([hearth[0] + s, hearth[1], 0.7, 1]);
  if (trench) for (let b = trench.from; b <= trench.to + 0.01; b += 0.75) list.push([trench.x, b, 0.72, 0.4]);
  if (seat) list.push([...seat, 1.1, 1]);
  for (const [a, b, , kind] of tables)
    if (kind === 'long') for (const s of [-1.5, -0.75, 0, 0.75, 1.5]) list.push([a, b + s, 0.75, 0.9]);
    else list.push([a, b, 0.95, 0.9]);
  for (const [a, b] of chairs) list.push([a, b, 0.45, 0.8]);
  if (inn.turret) list.push([inn.turret[0], inn.turret[1], inn.turret[2] + 0.1, 11]);
  for (const [a, b] of beds) list.push([a, b - 0.5, 0.65, 0.8], [a, b + 0.5, 0.65, 0.8]);
  return list;
}
