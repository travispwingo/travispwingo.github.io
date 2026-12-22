import { beasts } from './beasts.js';
import { fiends } from './fiends.js';

export const kinds = [...Object.keys(beasts), ...Object.keys(fiends)];
// `tint` dyes the main coat of a rare variant.
export function animal(name, tint) {
  return (beasts[name] || fiends[name])(tint);
}
