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
// Copies of some of them, for painters who work beside the page and have no document (painters.js). A copy
// knows its size by another name than the picture did.
export function lend(copies) {
  for (const [name, copy] of Object.entries(copies))
    images[name] = Object.assign(copy, { naturalWidth: copy.width, naturalHeight: copy.height });
}
// One colour texture made from a rectangle of a painting: x, y, w and h are fractions measured from the top
// left.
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
