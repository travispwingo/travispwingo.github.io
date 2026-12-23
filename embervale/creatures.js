import { beasts } from './beasts.js';
import { fiends } from './fiends.js';
import { tempered } from './tempers.js';

export const kinds = [...Object.keys(beasts), ...Object.keys(fiends)];
// `tint` dyes the main coat of a rare variant.
export function animal(name, tint) {
  return tempered(name, (beasts[name] || fiends[name])(tint));
}
