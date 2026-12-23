// Painted leaves for whatever a yard builds. They are alpha-cut cards in world space, merged into one mesh
// beside the masonry because they need the woodland's material.
import * as T from './lib/three.module.min.js';
import { sprite, spriteUV } from './foliage.js';

// Leaves under hoar frost.
const frosted = new T.Color(1.6, 1.7, 4.8);
// Creepers borrow the painted spray that is closest to the dye they are asked for.
const hue = {};
const sprays = new Map();
export function sprayFor(color) {
  if (!sprays.has(color)) {
    const dye = new T.Color(color);
    const { h, s, l } = dye.getHSL(hue, T.SRGBColorSpace);
    const [cut, natural] =
      // Near white, even a faint blue counts as fully saturated, so snow is told by its lightness alone.
      l > 0.8 || (s < 0.35 && l > 0.7)
        ? ['oak', frosted]
        : h > 0.62 && h < 0.92
          ? ['violet', 0xffffff]
          : h < 0.13 || h > 0.92
            ? ['maple', 0xffffff]
            : ['oak', h > 0.3 ? 0xa8e6cc : 0xe4ffd0];
    const tint = new T.Color(natural).multiplyScalar(0.45 + 1.15 * l);
    sprays.set(color, { cut: sprite[cut], tint });
  }
  return sprays.get(color);
}
export class Canopy {
  constructor() {
    this.data = { position: [], normal: [], color: [], uv: [], flex: [] };
    this.index = [];
    // Creepers hug their walls. Only whole crowns are worth a shadow.
    this.shady = false;
  }
  card(foot, right, rise, cut, normal, tones, sway, light) {
    const { position, normal: normals, color, uv, flex } = this.data;
    const start = position.length / 3;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        for (const k of ['x', 'y', 'z']) {
          position.push(foot[k] + right[k] * (i - 0.5) + rise[k] * j);
          normals.push(normal[k]);
        }
        color.push(tones[j].r, tones[j].g, tones[j].b);
        uv.push(...spriteUV(cut, i, j));
        flex.push(sway[j], light);
      }
    this.index.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
  }
  mesh(material) {
    const g = new T.BufferGeometry();
    for (const [key, list] of Object.entries(this.data))
      g.setAttribute(key, new T.Float32BufferAttribute(list, { uv: 2, flex: 2 }[key] || 3));
    g.setIndex(this.index);
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = this.shady;
    mesh.receiveShadow = true;
    return mesh;
  }
}
