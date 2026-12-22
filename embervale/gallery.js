import * as T from './lib/three.module.min.js';

// The painted artwork is declared once in index.html, so the offline packer inlines it with the page.
// Nothing downloads until somebody touches the page that makes a hero.
const names = ['materials', 'heroes', 'horizon', 'moonrise', 'icons'];
const images = {};
export async function openGallery() {
  await Promise.all(
    names.map(async (name) => {
      const img = document.querySelector('#paintings [data-art=' + name + ']');
      img.loading = 'eager';
      await img.decode();
      images[name] = img;
    }),
  );
}
export const painting = (name) => images[name];
// One colour texture made from a rectangle of a painting: x, y, w and h are fractions measured from the top left.
export function canvasOf(name, [x, y, w, h] = [0, 0, 1, 1], width, height) {
  const img = images[name],
    canvas = document.createElement('canvas');
  canvas.width = width || Math.round(img.naturalWidth * w);
  canvas.height = height || Math.round(img.naturalHeight * h);
  canvas
    .getContext('2d')
    .drawImage(
      img,
      x * img.naturalWidth,
      y * img.naturalHeight,
      w * img.naturalWidth,
      h * img.naturalHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  return canvas;
}
export function painted(name, rect, { width, height, repeat = false } = {}) {
  const map = new T.CanvasTexture(canvasOf(name, rect, width, height));
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
