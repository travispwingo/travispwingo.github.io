// One colossal landmark rises beyond each region: a painted card that always faces the hero. The cards stand
// far outside the map, so walking barely shifts them, and dissolve as the hero crosses into another land.
// Where the wide land lies around the six regions they keep their bearing and their size, and stand behind its
// hills (decision 38). Whoever walks out towards one sees it melt into the air long before he could reach it.
import * as T from './lib/three.module.min.js';
import { bounds, zones } from './realm.js';
import { regionWeight } from './atmosphere.js';
import { air as weather } from './climate.js';
import { mattes } from './mattes.js';
import { outside } from './world.js';

const remote = 900,
  blend = 30,
  // How far from the lens a card is hung. The sizes below are meant for the first of the two.
  NEAR = 205,
  FAR = 1700,
  // Out in the open it is gone between so many metres before the edge of the six regions.
  LEAVE = [30, 330];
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

// `wide` is there when real hills lie around: wide(x, z, out) writes the colour of the air low over the horizon
// in a direction.
export function skyline(scene, { sky }, wide = null) {
  const reach = wide ? FAR : NEAR,
    times = reach / NEAR;
  const card = new T.PlaneGeometry(1, 2 / 3).translate(0, 1 / 3, 0);
  const giants = zones.map((zone, i) => {
    const [turn, width, sunk, air, shine, lumen] = stands[i];
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        map: { value: null },
        haze: { value: wide ? new T.Color() : scene.fog.color },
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
      defines: wide ? { WIDE: '' } : {},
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
          #ifdef WIDE
            // Real hills stand before its feet, and it rises out of the mist behind them.
            float alpha=paint.a*edge*foot*smoothstep(low-.03,low+.06,rise)*presence*(1.-.6*veil);
          #else
          // Below that lie the last hills before the horizon, drowned in the same haze. They are solid, or
          // the sky would show under the giant's feet wherever a pass looks out.
          float x=place.x*31.;
          float hills=low+.075+.02*sin(x)+.014*sin(x*2.3+1.)+.007*abs(sin(x*3.7));
          float land=smoothstep(.006,-.006,rise-hills)*smoothstep(low-.08,low-.03,rise)
            *smoothstep(0.,.3,place.x)*smoothstep(1.,.7,place.x);
          col=mix(col,min(haze*mix(1.,.86,smoothstep(hills-.05,hills,rise)),vec3(.9)),land);
          float alpha=max(paint.a*edge*foot,land)*presence*(1.-.6*veil);
          #endif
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
    return { mesh, zone, turn, width, sunk, matte: mattes[i], dry: 0 };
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
  // `shown` is false in the halls under the earth.
  function update(camera, player, shown) {
    // High in the air the lens looks down, and a smaller painting keeps its summit in the picture.
    const size = 1 - 0.24 * T.MathUtils.smoothstep(camera.position.y, 18, 44);
    const waiting = giants.find((giant) => giant.matte);
    if (waiting) hang(waiting, 2);
    for (const giant of giants) {
      const weight = shown ? regionWeight(giant.zone, player.x, player.z, blend) : 0;
      giant.mesh.visible = weight > 0.02;
      if (!giant.mesh.visible) continue;
      if (giant.matte) hang(giant);
      stand(giant, camera.position, camera.position, size, weight);
    }
  }
  // Hang a card before the lens as it is seen from a place `at`.
  function stand({ mesh, zone, turn, width, sunk }, lens, at, size, weight) {
    const x = zone.x + Math.sin(turn) * remote - at.x,
      z = zone.z - Math.cos(turn) * remote - at.z,
      d = Math.hypot(x, z);
    mesh.position.set(
      lens.x + (x / d) * reach,
      lens.y - (lens.y * 0.3 + sunk * size) * times,
      lens.z + (z / d) * reach,
    );
    mesh.rotation.y = Math.atan2(-x, -z);
    mesh.scale.setScalar((size * width * times * remote) / d);
    mesh.material.uniforms.presence.value = weight;
  }
  // The same with the wide land around. Nobody waits for a painting there: it is begun when he comes near home,
  // and comes out of the air when it is dry.
  const spot = { x: 0, z: 0 };
  function rise(camera, player, shown, dt) {
    const { position } = camera,
      size = 1 - 0.24 * T.MathUtils.smoothstep(position.y - player.y, 14, 40),
      away = outside(player.x, player.z),
      left = 1 - T.MathUtils.smoothstep(away, ...LEAVE);
    begin(away);
    // Beyond the edge they neither grow nor turn, for by then nobody shall come nearer.
    spot.x = T.MathUtils.clamp(position.x, bounds.left, bounds.right);
    spot.z = T.MathUtils.clamp(position.z, bounds.top, bounds.bottom);
    for (const giant of giants) {
      const { mesh, zone } = giant,
        weight = shown ? left * regionWeight(zone, player.x, player.z, blend) : 0,
        { map, haze } = mesh.material.uniforms;
      if (weight > 0.02 && giant.matte) hang(giant, 3);
      giant.dry = Math.min(1, giant.dry + (giant.matte ? 0 : dt * 0.8));
      mesh.visible = weight * giant.dry > 0.02;
      // Far from home the card has no use for them.
      if (away > 3 * LEAVE[1] && giant.dry) {
        map.value.dispose();
        giant.dry = 0;
      }
      if (!mesh.visible) continue;
      stand(giant, position, spot, size, weight * giant.dry);
      // Mostly the colour of the land, as everything in it: before the setting sun the air alone would melt it away.
      wide(mesh.position.x - position.x, mesh.position.z - position.z, haze.value);
      haze.value.lerp(scene.fog.color, 0.9);
    }
  }
  // Paint the giant that is seen from here in steps, before anybody looks.
  function* around(at) {
    if (wide) begin(outside(at.x, at.z));
    for (const giant of giants)
      while (giant.matte && regionWeight(giant.zone, at.x, at.z, blend) > 0.02) {
        hang(giant, 10);
        yield;
      }
  }
  // Paint them all in the pauses of the page.
  const idle = globalThis.requestIdleCallback ?? ((fn) => setTimeout(fn, 60)),
    ahead = () => {
      if (mattes.some((matte) => !matte(4))) idle(ahead);
    };
  // Whoever is far from home needs none of them, and their sketches weigh more than all the houses in sight.
  let begun = false;
  function begin(away) {
    if (begun || away > 3 * LEAVE[1]) return;
    begun = true;
    idle(ahead);
  }
  return { update: wide ? rise : update, around };
}
