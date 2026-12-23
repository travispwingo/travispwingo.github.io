// One colossal landmark rises beyond each region: a painted card that always faces the hero. The cards stand
// far outside the map, so walking barely shifts them, and dissolve as the hero crosses into another land.
import * as T from './lib/three.module.min.js';
import { zones } from './realm.js';
import { regionWeight } from './atmosphere.js';
import { air as weather } from './climate.js';
import { mattes } from './mattes.js';

const reach = 205,
  remote = 900,
  blend = 30;
// Bearing from the town gate in radians east of north, width in metres at the card's distance, how far its
// foot is sunk below the horizon, how much of it the air hides, how strongly its warm strokes shine after
// dark, and how much light the whole of it gives off then.
const stands = [
  [-0.03, 164, 31, 0.08, 1.7, 0.08],
  [0.03, 126, 13, 0.22, 0.8, 0.22],
  [0.02, 128, 21, 0.12, 0.2, 0],
  [0.0, 150, 22, 0.1, 1.7, 0],
  [0.02, 130, 18, 0.1, 0.6, 0.5],
  [0.03, 150, 18, 0.12, 0.3, 0.05],
];

export function skyline(scene, { sky }) {
  const card = new T.PlaneGeometry(1, 2 / 3).translate(0, 1 / 3, 0);
  const giants = zones.map((zone, i) => {
    const [turn, width, sunk, air, shine, lumen] = stands[i];
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        map: { value: null },
        haze: { value: scene.fog.color },
        key: { value: sky.material.uniforms.sunTint.value },
        night: sky.material.uniforms.night,
        presence: { value: 0 },
        air: { value: air },
        shine: { value: shine },
        lumen: { value: lumen },
        veil: weather.veil,
      },
      vertexShader: `
        varying vec2 place;
        varying float rise;
        void main(){
          place=uv;
          rise=((modelMatrix*vec4(position,1.)).y-cameraPosition.y)/${reach.toFixed(1)};
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        varying vec2 place;
        varying float rise;
        uniform sampler2D map;
        uniform vec3 haze,key;
        uniform float night,presence,air,shine,lumen,veil;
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
          // Mist fills the valley at its feet and thins towards the summit. It is thick up to where the last
          // trees end, or they would stand before the painting as pale holes. From the air they lie lower.
          float high=smoothstep(14.,44.,cameraPosition.y),low=.03-.14*high;
          float mist=air+(1.-air)*pow(1.-smoothstep(low,low+.24-.08*high,rise),1.4);
          // Rain, snow and ash hide the whole of it.
          mist=mix(mist,1.,veil);
          col=mix(col,min(haze*1.05,vec3(.9)),mist);
          float edge=smoothstep(0.,.13,place.x)*smoothstep(1.,.87,place.x);
          float foot=smoothstep(.02,.24,place.y)*smoothstep(low-.05,low+.09,rise);
          // Below that lie the last hills before the horizon, drowned in the same haze. They are solid, or
          // the sky would show under the giant's feet wherever a pass looks out.
          float x=place.x*31.;
          float hills=low+.075+.02*sin(x)+.014*sin(x*2.3+1.)+.007*abs(sin(x*3.7));
          float land=smoothstep(.006,-.006,rise-hills)*smoothstep(low-.08,low-.03,rise)
            *smoothstep(0.,.3,place.x)*smoothstep(1.,.7,place.x);
          col=mix(col,min(haze*mix(1.,.86,smoothstep(hills-.05,hills,rise)),vec3(.9)),land);
          float alpha=max(paint.a*edge*foot,land)*presence*(1.-.6*veil);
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
    return { mesh, zone, turn, width, sunk, matte: mattes[i] };
  });
  // The giant in sight is painted at once, the others little by little while the hero is on his way.
  const hang = (giant, time) => {
    const canvas = giant.matte(time);
    if (!canvas) return;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    giant.mesh.material.uniforms.map.value = map;
    giant.matte = null;
  };
  function update(camera, player) {
    // High in the air the lens looks down, and a smaller painting keeps its summit in the picture.
    const size = 1 - 0.24 * T.MathUtils.smoothstep(camera.position.y, 18, 44);
    const waiting = giants.find((giant) => giant.matte);
    if (waiting) hang(waiting, 2);
    for (const giant of giants) {
      const { mesh, zone, turn, width, sunk } = giant;
      const weight = player.x > 700 ? 0 : regionWeight(zone, player.x, player.z, blend);
      mesh.visible = weight > 0.02;
      if (!mesh.visible) continue;
      if (giant.matte) hang(giant);
      const x = zone.x + Math.sin(turn) * remote - camera.position.x,
        z = zone.z - Math.cos(turn) * remote - camera.position.z,
        d = Math.hypot(x, z);
      mesh.position.set(
        camera.position.x + (x / d) * reach,
        camera.position.y * 0.7 - sunk * size,
        camera.position.z + (z / d) * reach,
      );
      mesh.rotation.y = Math.atan2(-x, -z);
      mesh.scale.setScalar((size * width * remote) / d);
      mesh.material.uniforms.presence.value = weight;
    }
  }
  // Paint the giant that is seen from here in steps, before anybody looks.
  function* around(at) {
    for (const giant of giants)
      while (giant.matte && at.x < 700 && regionWeight(giant.zone, at.x, at.z, blend) > 0.02) {
        hang(giant, 10);
        yield;
      }
  }
  return { update, around };
}
