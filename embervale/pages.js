// THE SHEET
//
// One picture holds the paint of everything people wear. The top left belongs to everybody. Each race has a page
// of its own, so four painters can fill theirs without ever pushing one another aside.
//
// A cell is painted in one of two ways. A `light` cell stores how bright the brush was, with marks for trim and
// for a second dye, and the shader mixes every colour. A `rich` cell stores the colours themselves, and in place
// of transparency what each point is made of. wardrobe.js turns both into paint.
export const sheet = { w: 4096, h: 4096 };
const pages = {
  common: [0, 0, 2048, 2048],
  human: [0, 2048, 2048, 2048],
  elf: [2048, 0, 2048, 1364],
  orc: [2048, 1364, 2048, 1364],
  dwarf: [2048, 2728, 2048, 1368],
};
const shelves = Object.fromEntries(
  Object.keys(pages).map((page) => [page, { cells: new Map(), placed: null }]),
);
const homes = new Map();
// Put a cell on a page. `draw` returns a canvas or image data that runs `bleed` pixels past every edge.
export function shelve(page, name, size, draw) {
  const shelf = shelves[page];
  if (homes.has(name)) throw new Error('Two cells are called ' + name);
  if (shelf.placed) throw new Error(name + ' comes too late: the page ' + page + ' is already in use');
  homes.set(name, page);
  shelf.cells.set(name, { size, draw });
}
// Shelves are filled tallest first, and each cell goes in the first column with room for it. It runs on the
// sizes alone, before anything is painted.
function pack(page) {
  const [left, top, width, height] = pages[page],
    placed = {},
    gap = 6,
    columns = [];
  let x = 0,
    y = 0,
    shelf = 0;
  for (const [name, { size }] of [...shelves[page].cells].sort((a, b) => b[1].size[1] - a[1].size[1])) {
    const [w, h] = size.map((n) => n + gap);
    // Under a shorter neighbour on a shelf already begun.
    let spot = columns.find((c) => c.w >= w && c.y + h <= c.end);
    if (!spot) {
      if (x + w > width) {
        columns.push({ x, y, w: width - x, end: y + shelf });
        x = 0;
        y += shelf;
        shelf = 0;
      }
      shelf = Math.max(shelf, h);
      columns.push((spot = { x, y, w, end: y + shelf }));
      x += w;
    }
    // What is left beside a narrower cell can still hold another.
    if (spot.w - w > 60) columns.push({ x: spot.x + w, y: spot.y, w: spot.w - w, end: spot.y + h });
    placed[name] = [left + spot.x + gap / 2, top + spot.y + gap / 2, ...size];
    spot.y += h;
  }
  if (y + shelf > height) throw new Error('The page ' + page + ' is full: ' + (y + shelf) + ' of ' + height);
  return placed;
}
export function spot(name) {
  const page = homes.get(name);
  if (!page) throw new Error('No cell is called ' + name);
  return (shelves[page].placed ??= pack(page))[name];
}
// Every cell by name, and its picture.
export const knownCells = () => [...homes.keys()];
export function paintCell(name) {
  const { size, draw } = shelves[homes.get(name)].cells.get(name);
  return draw(...size);
}

// Paint coordinates for a cell, measured from its top left corner.
export function cell(name) {
  const [x, y, w, h] = spot(name);
  return { x: (x + 0.5) / sheet.w, y: 1 - (y + 0.5) / sheet.h, w: (w - 1) / sheet.w, h: (1 - h) / sheet.h };
}

// How the shader should treat a patch of paint. `gilt`, `forge` and `stone` ignore the sheet layout and tile
// a patch over any shape's own coordinates. The last three are for rich cells: armour on a first dye of
// metal, dress on one of cloth, leather, hair or skin, and gems that shine by themselves.
const mode = {
  raw: 0, plate: 1, cloth: 2, skin: 3, glow: 4, gilt: 5, forge: 6, stone: 7, armour: 8, dress: 9, gem: 10,
};
const trims = ['gold', 'brass', 'verdant', 'sapphire', 'amethyst', 'rust', 'iron', 'silver', 'blood'];
export const paint = (kind, trim = 'gold') => 32 + mode[kind] + 16 * trims.indexOf(trim);
