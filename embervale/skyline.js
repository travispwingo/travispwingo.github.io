// One colossal landmark rises beyond each region: a painted card that always faces the hero. The cards stand
// far outside the map, so walking barely shifts them, and dissolve as the hero crosses into another land.
import * as T from './lib/three.module.min.js';
import { zones } from './realm.js';
import { regionWeight } from './atmosphere.js';
import { mattes } from './mattes.js';

const reach = 205,
  remote = 900,
  blend = 30;
// Bearing from the town gate in radians east of north, width in metres at the card's distance, how far its
// foot is sunk below the horizon, how much of it the air hides, how strongly its warm strokes shine after
// dark, and how much light the whole of it gives off then.
const stands = [
  [-0.03, 150, 34, 0.08, 1.7, 0.08],
  [0.03, 112, 21, 0.24, 0.8, 0.22],
  [0.02, 116, 27, 0.08, 0.2, 0],
  [0.0, 122, 22, 0.1, 1.7, 0],
  [0.02, 104, 17, 0.1, 0.6, 0.5],
  [0.03, 112, 17, 0.12, 0.3, 0.05],
];

export function skyline(scene, { sky }) {
  const card = new T.PlaneGeometry(1, 2 / 3).translate(0, 1 / 3, 0);
  const giants = zones.map((zone, i) => {
    const [turn, width, sunk, air, shine, lumen] = stands[i];
    const map = new T.CanvasTexture(mattes[i]().canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        map: { value: map },
        haze: { value: scene.fog.color },
        key: { value: sky.material.uniforms.sunTint.value },
        night: sky.material.uniforms.night,
        presence: { value: 0 },
        air: { value: air },
        shine: { value: shine },
        lumen: { value: lumen },
      },
      vertexShader: `
        varying vec2 place;
        void main(){place=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader: `
        varying vec2 place;
        uniform sampler2D map;
        uniform vec3 haze,key;
        uniform float night,presence,air,shine,lumen;
        void main(){
          vec4 paint=texture2D(map,place);
          vec3 col=paint.rgb;
          float value=dot(col,vec3(.3,.55,.15));
          col*=mix(vec3(1.),key*1.12,.3);
          // After dark only the lamps, the fires and the enchanted leaves keep their colour.
          float warm=smoothstep(.05,.5,(paint.r-paint.b)/(paint.r+paint.b+.02))*smoothstep(.1,.42,value);
          vec3 dark=mix(vec3(value),paint.rgb,.35)*vec3(.16,.34,.95)*(.35+.9*value)+vec3(.004,.012,.05);
          dark=mix(dark,paint.rgb,lumen);
          dark=mix(dark,paint.rgb*shine,warm*min(1.,shine));
          col=mix(col,dark,night);
          // Mist fills the valley at its feet and thins towards the summit.
          float mist=air+(.95-air)*pow(1.-smoothstep(.1,.62,place.y),1.6);
          col=mix(col,min(haze*1.05,vec3(.9)),mist);
          float edge=smoothstep(0.,.13,place.x)*smoothstep(1.,.87,place.x);
          edge=mix(edge,1.,smoothstep(.3,.6,place.y));
          float alpha=paint.a*presence*edge*smoothstep(.02,.24,place.y);
          // Undo the finishing curve, as the sky does.
          col=-log(1.-min(col,vec3(.965)))/1.25;
          gl_FragColor=vec4(col,alpha);
        }
      `,
    });
    const mesh = new T.Mesh(card, material);
    mesh.scale.setScalar(width);
    // Measured against the camera every frame, so its true place in the scene never matters.
    mesh.frustumCulled = false;
    // Drawn straight after the sky and before anything else that is see-through.
    mesh.renderOrder = -10;
    scene.add(mesh);
    return { mesh, zone, turn, width, sunk };
  });
  return (camera, player) => {
    for (const { mesh, zone, turn, width, sunk } of giants) {
      const weight = player.x > 700 ? 0 : regionWeight(zone, player.x, player.z, blend);
      mesh.visible = weight > 0.02;
      if (!mesh.visible) continue;
      const x = zone.x + Math.sin(turn) * remote - camera.position.x,
        z = zone.z - Math.cos(turn) * remote - camera.position.z,
        d = Math.hypot(x, z);
      mesh.position.set(
        camera.position.x + (x / d) * reach,
        camera.position.y * 0.6 - sunk,
        camera.position.z + (z / d) * reach,
      );
      mesh.rotation.y = Math.atan2(-x, -z);
      mesh.scale.setScalar((width * remote) / d);
      mesh.material.uniforms.presence.value = weight;
    }
  };
}
