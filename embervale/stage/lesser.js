// The painted materials for a small screen: 256 points to a side of each painting instead of 384. A phone
// shows no more than that of one, and it saves more than half of what the paintings weigh on the card.
import * as T from '../lib/three.module.min.js';
import { coat } from '../paint.js';
import { shrunk, size } from '../workshop.js';

// The carving that belongs to a set of paintings. paint.js hands it out only together with a coat of paint.
const carvings = new WeakMap();
export function carvingOf(atlas) {
  if (!carvings.has(atlas)) {
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
    coat(shader, atlas);
    carvings.set(atlas, shader.uniforms.reliefMap.value);
  }
  return carvings.get(atlas);
}

// What only the card needs is let go as soon as it lies there. When a card is lost the world is built afresh,
// and such a picture with it.
export function letGo(texture) {
  texture.onUpdate = () => {
    texture.onUpdate = null;
    for (const part of [texture.image, ...texture.mipmaps]) part.data = null;
  };
  return texture;
}

function* smaller(map) {
  const { data, width: was, depth } = map.image,
    wide = (was * 2) / 3,
    out = yield* shrunk(data, was, depth);
  const less = new T.DataArrayTexture(out, wide, wide, depth);
  for (const key of ['name', 'format', 'colorSpace', 'wrapS', 'wrapT', 'minFilter', 'magFilter', 'generateMipmaps',
    'anisotropy']) less[key] = map[key];
  less.needsUpdate = true;
  return letGo(less);
}
// On a phone held upright paint.js has made them small already, and everybody shares them.
export function* lesserPaint(atlas) {
  if (atlas.image.width < size) return atlas;
  const paint = yield* smaller(atlas);
  carvings.set(paint, yield* smaller(carvingOf(atlas)));
  return paint;
}
// The painted skies, a quarter smaller: a phone draws them softer than they are in any case. Has to be done
// before they first go to the card.
export function lesserSky({ userData }) {
  for (const map of userData.skyTextures) {
    const { image } = map,
      canvas = document.createElement('canvas'),
      c = canvas.getContext('2d');
    // The clouds that drift before them are square and small.
    if (image.width === image.height) continue;
    canvas.width = image.width * 0.75;
    canvas.height = image.height * 0.75;
    c.imageSmoothingQuality = 'high';
    c.drawImage(image, 0, 0, canvas.width, canvas.height);
    map.image = canvas;
  }
}
