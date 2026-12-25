// The six hand-made regions by themselves, when nobody raises the land around them: sheets of ground, the wooded
// hills that close the map, the southern sea, one painted landmark for each region, and a sky of its own over
// each. In the shape of raising.js, so that view.js draws the one world like the other.
import { borderland } from './borderland.js';
import { ground, shadeGround, soilMaterial } from './groundwork.js';
import { skyline } from './skyline.js';

export const SIGHT = { near: 0.12, far: 310 };
// Everything here is made on the page, and as fast as it can be.
export const seedbed = ({ seed }) => ({ seed, *read() {}, stop() {} });
// The ground of the regions and the hills on their rim, for terrain.js.
export function earth(seed, height, atlas) {
  const soil = soilMaterial(atlas);
  return {
    lay: (zone, rand) => ground(height, soil, { x: zone.x, z: zone.z, wide: 180, deep: 180, step: 1.5, rand }),
    shade: shadeGround,
    beyond: (tools) => borderland(seed, { ...tools, height, soil: soilMaterial(atlas, true) }),
  };
}
export function* openCountry(scene, renderer, { air, height }) {
  const { sky, lighting } = air,
    horizon = skyline(scene, air);
  yield;
  return {
    SIGHT,
    meet() {},
    update({ camera, hero, yaw, game }) {
      sky.position.copy(camera.position);
      lighting(hero, yaw, game);
      horizon.update(camera, hero, !game.dungeon);
    },
    settling: (x, z) => horizon.around({ x, z }),
    wake() {},
    footing: () => height.land,
    leadsOn: () => false,
    dispose() {},
  };
}
