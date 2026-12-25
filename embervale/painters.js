// What the painters do who work beside the page (beside.js). They know nothing of three.js: a painting comes in
// as a copy, and finished paint goes back as plain bytes.
//   { what: 'art', art }       copies of the paintings, by name
//   { what: 'cell', name }     one cell of the wardrobe sheet (pages.js)
//   { what: 'coat', name }     one tile of the coats of animals (hidepaint.js)
//   { what: 'skin', name }     one tile of the skins of monsters (monsterpaint.js)
import { lend } from './gallery.js';
import { knownCells, paintCell } from './pages.js';
import { bytesOf } from './brushwork.js';
import { layers, paintCoat } from './hidepaint.js';
import { paint, paintSkin } from './monsterpaint.js';
import './garments.js';
import './homespun.js';
import './liondress.js';
import './runedress.js';
import './bonedress.js';
import './leafdress.js';

const hands = {
  cell: (name) => bytesOf(paintCell(name)),
  coat: (name) => ({ data: paintCoat(name) }),
  skin: paintSkin,
};
export function answer({ what, name, art }) {
  if (what === 'art') return void lend(art);
  const { data, width, height } = hands[what](name);
  return { data, width, height };
}
// All that can be ordered, so that whoever asks for something else hears so at once.
export const known = () => [
  ...knownCells().map((name) => 'cell ' + name),
  ...layers.map((name) => 'coat ' + name),
  ...Object.keys(paint).map((name) => 'skin ' + name),
];
