import * as T from './lib/three.module.min.js';
import { prop } from './models.js';
import { texture } from './paint.js';
import { zones } from './realm.js';

// One animated fire and local light follow the nearest settlement. The surrounding
// ring of stones and logs stays in each town even at flight distance.
export function campsite(scene, g) {
  const { sky, sun, hemi } = scene.userData.terrain;
  const day = sky.material.uniforms.horizon.value,
    moon = texture('moonrise');
  scene.userData.skyTextures = [day, moon];
  const fire = new T.Group();
  const flameLight = new T.PointLight(0xff8428, 32, 13, 1.8);
  flameLight.position.y = 1.53;
  fire.add(flameLight);
  scene.add(fire);
  const locations = zones.map(({ x, z }) => {
    const pit = prop('camp', (p) => {
      for (let i = 0; i < 15; i++) {
        const a = (i * 2 * Math.PI) / 15;
        p(
          'ball',
          i % 2 ? 0x646172 : 0x585267,
          Math.cos(a) * 0.91,
          0.133,
          Math.sin(a) * 0.91,
          0.457,
          0.22 + 0.113 * (i % 3),
          0.363,
          0,
          -a,
        );
      }
      p('drum', 0x302331, 0, 0.052, 0, 1.76, 0.115, 1.76);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        p('drum', 0x563225, 0.371 * Math.cos(a), 0.312, 0.371 * Math.sin(a), 0.216, 0.985, 0.23, 0, -a, 1.01);
      }
    });
    pit.position.set(x + 3.61, g.height(x + 3.61, z - 3), z - 3);
    scene.add(pit);
    return pit.position;
  });
  const flames = new T.InstancedMesh(
    new T.ConeGeometry(0.5, 1, 9),
    new T.MeshBasicMaterial({
      opacity: 0.75,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    32,
  );
  const dummy = new T.Object3D(),
    color = new T.Color();
  flames.frustumCulled = false;
  fire.add(flames);
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow(),
      color: 0xff6c15,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.position.y = 1;
  fire.add(halo);
  let night;
  return (t) => {
    if (night !== g.night) {
      night = g.night;
      sky.material.uniforms.horizon.value = night ? moon : day;
      sky.material.uniforms.night.value = Number(night);
      scene.fog.color.setHex(night ? 0x233e83 : 0xffd6ac);
      scene.fog.density = night ? 0.014 : 0.0089;
      hemi.color.setHex(night ? 0x89aeff : 0xfff1ed);
      hemi.groundColor.setHex(night ? 0x6659b2 : 0x9791d1);
      hemi.intensity = night ? 0.91 : 1.62;
      sun.color.setHex(night ? 0x95b9ff : 0xffdfa8);
      sun.intensity = night ? 1.61 : 2.89;
    }
    fire.position.copy(locations[g.zone.id]);
    const flicker = Math.sin(t * 7) * 0.068 + Math.sin(t * 14) * 0.043;
    flameLight.intensity = (night ? 54 : 22) * (1 + flicker);
    halo.scale.setScalar(4.6 + flicker);
    halo.material.opacity = night ? 0.68 : 0.33;
    for (let i = 0; i < flames.count; i++) {
      const spark = i >= 14,
        phase = (i * 0.789 + t * (spark ? 0.64 : 1.43)) % 1;
      const a = i * 2.39,
        r = (0.35 + 0.15 * Math.sin(i)) * (1 - phase * 0.7);
      dummy.position.set(
        r * Math.cos(a) + 0.15 * Math.sin(phase * 7 + i) * phase,
        0.36 + phase * (spark ? 2.53 : 1.03),
        r * Math.sin(a),
      );
      const size = spark ? 0.047 * (1 - phase) : 0.523 * (1 - phase);
      dummy.scale.set(size, size * (spark ? 1.7 : 2.6 + 0.53 * Math.sin(i)), size);
      dummy.rotation.z = 0.34 * Math.sin(i + phase * 6);
      dummy.updateMatrix();
      flames.setMatrixAt(i, dummy.matrix);
      flames.setColorAt(i, color.setRGB(1, 0.51 * (1 - phase) ** 2 + 0.045, 0.018));
    }
    flames.instanceMatrix.needsUpdate = true;
    flames.instanceColor.needsUpdate = true;
  };
}
function glow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d'),
    radial = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  radial.addColorStop(0, '#fff');
  radial.addColorStop(0.37, '#ffffff4a');
  radial.addColorStop(1, '#ffffff00');
  c.fillStyle = radial;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
