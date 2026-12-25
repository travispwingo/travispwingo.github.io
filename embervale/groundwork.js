// The ground itself: one fine mesh for every town's land, and four coarser ones for the hills and the coast
// that close the map. Colours are mixed at the corners, and paint.js does the brushwork.
import * as T from './lib/three.module.min.js';
import { zones, clamp, dist, roadDistance, waterAt, sites, trodden } from './realm.js';
import { regionWeight } from './atmosphere.js';
import { groundDye } from './woodland.js';
import { cobbles } from './layout.js';
import { soilPaint } from './paint.js';

// The earth of the roads and squares of each land.
export const roads = [0xa8926c, 0xa08a66, 0x6c8478, 0x8c7a70, 0x868aa8, 0xb8ccdc].map((c) => new T.Color(c));
// The rock under each land: limestone, sandstone, slate, basalt, violet schist and blue granite.
export const bedrock = [
  0xb7a88e,
  0xc08d5c,
  0x76877c,
  0x57505c,
  0x9484b4,
  0x92a5c2,
].map((c) => new T.Color(c));

// `distant` ground melts into the sky before the fog turns it into a pale cut-out.
export function soilMaterial(atlas, distant = false) {
  const soil = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, transparent: distant }),
    avenues = sites.filter((s) => s.kind === 'portal').map((s) => new T.Vector2(s.x, s.z));
  if (distant) soil.defines.DISTANT = '';
  soil.onBeforeCompile = (shader) => soilPaint(shader, atlas, avenues);
  return soil;
}
// Crowns pool cool shade on the ground beneath them. Every plant in the pool is dyed to match.
export const cast = (color, shade) =>
  color.setRGB(color.r * (1 - 0.34 * shade), color.g * (1 - 0.24 * shade), color.b * (1 - 0.12 * shade));

// Lay a sheet of ground around (x, z). `rand` speckles it, `step` is the size of one square.
export function* ground(height, soil, { x, z, wide, deep, step, rand }) {
  const cols = Math.round(wide / step),
    rows = Math.round(deep / step),
    land = new T.PlaneGeometry(wide, deep, cols, rows);
  land.rotateX(-Math.PI / 2);
  const points = land.attributes.position,
    colors = [],
    lay = [],
    stone = [],
    c = new T.Color(),
    s = new T.Color(),
    tint = new T.Color();
  for (let j = 0; j < points.count; j++) {
    if (j % 1500 === 1499) yield;
    const X = points.getX(j) + x,
      Z = points.getZ(j) + z,
      // Neighbouring sheets share the values along their seam.
      seam = Math.abs(points.getX(j)) > wide / 2 - 0.1 || Math.abs(points.getZ(j)) > deep / 2 - 0.1;
    const variation = rand(),
      wear = rand();
    const zone = zones.reduce((best, q) => (dist(q, { x: X, z: Z }) < dist(best, { x: X, z: Z }) ? q : best)),
      d = dist(zone, { x: X, z: Z });
    const weight = clamp(
      Math.max(cobbles[zone.id] - d, 3.15 - roadDistance(X, Z, zone)) + (seam ? 0.5 : wear) * 0.7,
      0,
      1,
    );
    const brightness = 0.77 + 0.12 * Math.sin(X * 0.38 + Z * 0.1) + (seam ? 0.5 : variation) * 0.24;
    c.setRGB(0, 0, 0);
    s.setRGB(0, 0, 0);
    for (const region of zones) {
      const influence = regionWeight(region, X, Z, 16);
      if (influence <= 0) continue;
      c.add(
        groundDye(region, X, Z, tint)
          .multiplyScalar(brightness)
          .lerp(roads[region.id], weight)
          .multiplyScalar(influence),
      );
      s.add(tint.copy(bedrock[region.id]).multiplyScalar(influence * (0.86 + 0.28 * variation)));
    }
    points.setY(j, height.land(X, Z));
    colors.push(c.r, c.g, c.b);
    stone.push(s.r, s.g, s.b);
    lay.push(waterAt(X, Z, 9)?.gap ?? 9, trodden(X, Z));
  }
  land.setAttribute('lay', new T.Float32BufferAttribute(lay, 2));
  land.setAttribute('stone', new T.Float32BufferAttribute(stone, 3));
  land.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  land.computeVertexNormals();
  const mesh = new T.Mesh(land, soil);
  mesh.receiveShadow = true;
  mesh.position.set(x, 0, z);
  return mesh;
}
// Dim the soil under the trees once they all stand.
export function shadeGround(mesh, shadeAt) {
  const { position, color } = mesh.geometry.attributes,
    c = new T.Color();
  for (let j = 0; j < position.count; j++) {
    const shade = shadeAt(position.getX(j) + mesh.position.x, position.getZ(j) + mesh.position.z);
    if (!shade) continue;
    cast(c.fromBufferAttribute(color, j), shade);
    color.setXYZ(j, c.r, c.g, c.b);
  }
}
