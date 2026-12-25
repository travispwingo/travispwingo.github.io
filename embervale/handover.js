// Shapes whose numbers leave the memory of the page as soon as they lie on the card.

// What stops the lens has to keep its corners and its faces (cover.js).
export function handOver(geometry, blocks = false) {
  for (const [name, a] of Object.entries({ ...geometry.attributes, index: geometry.index }))
    if (!blocks || (name !== 'position' && name !== 'index')) (a?.data ?? a)?.onUpload(letGo);
  return geometry;
}
function letGo() {
  this.array = new this.array.constructor(0);
}
// The mesh of a yard that is drawn once. What moves in it holds on to its yard for good, so the yard gives back
// the room it was drawn in.
export function finished(yard, material, light = false) {
  const mesh = yard.mesh(material, light);
  handOver(mesh.geometry, true);
  for (const key of ['points', 'bends', 'dyes', 'coords', 'trimmings', 'fittings', 'loose', 'under', 'indices',
    'distant', 'told']) yard[key] = null;
  return mesh;
}
