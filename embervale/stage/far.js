// Everything that makes distance: the haze that swallows the land in the colour of the sky behind it, the
// light and the sky over whatever land one stands in, and the shadows that mountains throw across their
// valleys.
import * as T from '../lib/three.module.min.js';
import { regionWeight, skyBlendRadius } from '../atmosphere.js';
import { air as weather, aloft, climates } from '../climate.js';
import { SOILS } from '../tables/soils.js';
import { bounds, random, zones } from '../realm.js';
import { KINDS, SEA, survey } from '../world.js';
import { skyline } from '../skyline.js';
import { openSky } from './sky.js';

// How far one sees. Behind it there is only the sky, down to the line where the land ends.
export const SIGHT = { near: 0.25, far: 5200 };

/* Haze */

const RING = 16,
  WIDE = RING * 4,
  // The veil between the houses and trees of each land of the heart, by number: how thick it gets, and how high
  // it reaches. It never hides more than that, so what lies beyond the walls stays in sight. In the marsh it is
  // mist, and the crowns stand out of it.
  VEILS = [[0.34, 60], [0.36, 60], [0.95, 13], [0.42, 60], [0.26, 60], [0.12, 60]],
  MARSH = 2,
  BURNT = 3,
  FROSTY = 5,
  SMOKE = 1.7,
  THICKEST = 2.4,
  ease = T.MathUtils.smoothstep;
// The colours of the sky in sixteen directions: low over the horizon, and at the foot of the painted
// mountains, where the land ends. Every material shares them. three.js gives each material a copy of a
// vector, but not of a list.
const haze = {
  hazeRing: { value: new Float32Array(RING * 3) },
  hazeFoot: { value: new Float32Array(RING * 3) },
  hazeSet: { value: Float32Array.of(0, 0.00059, 0.05, 0) },
  hazeSun: { value: Float32Array.of(0, 1, 0, 0) }, // the last: how thick the veil is
  hazeGlow: { value: Float32Array.of(0, 0, 0, 13) }, // the last: how high it reaches
  // The smoke of the burnt land: how thick, and from where to where it closes. Seen from there no strange crown and
  // no green hill shines behind the black trees.
  hazeSmoke: { value: Float32Array.of(0, 110, 320) },
};
T.ShaderChunk.fog_pars_fragment = `
  #ifdef USE_FOG
    uniform vec3 fogColor;
    varying float vFogDepth;
    #ifdef FOG_EXP2
      uniform float fogDensity;
    #else
      uniform float fogNear,fogFar;
    #endif
    uniform vec3 hazeRing[${RING}],hazeFoot[${RING}];
    uniform vec4 hazeSet,hazeSun,hazeGlow;
    uniform vec3 hazeSmoke;
    // An end of 0 is the light low over the horizon, 1 the foot of the painted mountains.
    vec3 skyAlong(vec3 way,float end){
      float a=(atan(way.x,-way.z)*.15915494+.5)*${RING}.-.5;
      int i=int(floor(a)),j=(i+1)%${RING};
      i=(i+${RING})%${RING};
      return mix(mix(hazeRing[i],hazeRing[j],fract(a)),mix(hazeFoot[i],hazeFoot[j],fract(a)),end);
    }
  #endif
`;
T.ShaderChunk.fog_fragment = `
  #ifdef USE_FOG
  if(hazeSet.x<.5){
    // Halls under the earth have no sky. There the mist is that of the heart alone (atmosphere.js): it has one
    // colour and stays near the ground.
    ${T.ShaderChunk.fog_fragment}
  }else{
    float hazeFar=vFogDepth;
    vec3 hazeWay=vec3(0.,0.,-1.);
    #if defined(STANDARD) || defined(LAMBERT) || defined(PHONG)
      hazeFar=length(vViewPosition);
      hazeWay=-(vec4(vViewPosition/max(hazeFar,.001),0.)*viewMatrix).xyz;
    #endif
    // The air is thickest over the valley floors. What a ray passes through on its way up or down is summed
    // up exactly.
    float climb=hazeWay.y*hazeFar/300.;
    float low_=exp(-max(cameraPosition.y,-2.)/300.);
    float thick=low_*(abs(climb)<.02?1.-.5*climb:(1.-exp(-climb))/climb);
    float hazeSum=hazeSet.y*hazeFar*thick;
    // A little violet shade even close by, and mist that gathers in the hollows.
    float foot=cameraPosition.y+hazeWay.y*hazeFar;
    hazeSum+=hazeSet.w*smoothstep(26.,-1.,foot)*smoothstep(20.,260.,hazeFar)*min(1.,hazeFar*.0016);
    // The veil of the land itself, here thicker and there thinner.
    float veil=0.;
    if(hazeSun.w>.01){
      vec2 at=cameraPosition.xz+hazeWay.xz*hazeFar;
      float bank=.78+.22*sin(at.x*.043+1.3*sin(at.y*.021))*sin(at.y*.037+2.*sin(at.x*.017));
      veil=hazeSun.w*bank*smoothstep(hazeGlow.w,-1.,foot-min(cameraPosition.y-4.5,30.))
        *(1.-exp(-max(0.,hazeFar-16.)*.013));
    }
    float smoke=hazeSmoke.x*smoothstep(hazeSmoke.y,hazeSmoke.z,hazeFar)*(1.-.45*smoothstep(30.,150.,foot));
    hazeSum+=veil+smoke;
    // From a high place the air is thin. The last stretch goes over into the sky all the same, or the land
    // would end in a hard line.
    float hazeWide=hazeFar/hazeSet.x;
    float hazeEnd=smoothstep(.62,.97,hazeWide);
    // Low ground fades into the foot of the painted mountains. What rises above that has the sky behind it:
    // it turns violet like the mountains there, and keeps a little of its form.
    float hazeLow=smoothstep(.2,.9,hazeWide),peak=hazeLow*smoothstep(-.01,.05,hazeWay.y+hazeSet.z);
    float hazeShare=(1.-exp(-hazeSum)*(1.-hazeEnd))*(1.-.16*peak);
    vec3 hazeTint=skyAlong(hazeWay,mix(hazeLow,.45,peak));
    // Over the valleys the air is blue and green, as in the painting of the menu, and only its last stretch has
    // the colour of the sky behind it. Where that is fire, the air glows as well.
    float valley=(1.-smoothstep(.5,.95,hazeWide))*(1.-.85*peak)
      *smoothstep(.35,.85,hazeTint.b/max(hazeTint.r,.01));
    hazeTint=mix(hazeTint,dot(hazeTint,vec3(.3,.55,.15))*vec3(.26,1.12,1.34),.85*valley);
    hazeTint*=mix(vec3(1.),vec3(.76,.68,.96),peak);
    float toSun=max(0.,dot(hazeWay,hazeSun.xyz));
    // The veil wears the colour of its land at every hour, whatever the sky behind it does. Smoke is browner
    // than that, for there is fire below it.
    hazeTint=mix(hazeTint,fogColor*mix(vec3(1.),vec3(1.12,.76,.62),smoke/max(veil+smoke,.001)),
      .96*(1.-hazeEnd)*(veil+smoke)/max(hazeSum,.001));
    // The low sun shines through clear air, but hardly through smoke, or near trees would be paler than the giants.
    hazeTint+=hazeGlow.rgb*(toSun*toSun*toSun*.12)*smoothstep(.05,.7,hazeShare)*(1.-hazeEnd)
      *(1.-.8*(veil+smoke)/max(hazeSum,.001));
    hazeTint*=mix(vec3(.56,.68,.92),vec3(1.),smoothstep(.08,.8,hazeShare));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeTint,hazeShare);
  }
  #endif
`;
Object.assign(T.UniformsLib.fog, haze);
for (const { uniforms } of Object.values(T.ShaderLib)) if (uniforms?.fogColor) Object.assign(uniforms, haze);

// What the eye is led to stands clearer than the land behind it: while `mesh` is drawn there is only a share
// of the haze, and it ends farther out. The mesh needs a material that nothing else wears, for the numbers
// are sent when the material changes.
export function clearer(mesh, share = 0.5) {
  const air = haze.hazeSet.value,
    kept = new Float32Array(4);
  mesh.onBeforeRender = () => {
    kept.set(air);
    air[0] *= 1.7;
    air[1] *= share;
    air[3] *= share;
  };
  mesh.onAfterRender = () => air.set(kept);
}

/* Clouds: four soft patterns in one small tile, for all that is patchy */

function cloudTile(size = 256) {
  const data = new Uint8Array(size * size * 4),
    rand = random(4177);
  for (let k = 0; k < 4; k++) {
    const sum = new Float32Array(size * size);
    for (let n = 4 + k, amp = 1; n <= 128; n *= 2, amp *= 0.56) {
      const grid = Float32Array.from({ length: n * n }, () => rand() - 0.5);
      for (let y = 0; y < size; y++) {
        const v = (y * n) / size,
          row = Math.floor(v) * n,
          next = ((Math.floor(v) + 1) % n) * n,
          fy = T.MathUtils.smoothstep(v % 1, 0, 1);
        for (let x = 0; x < size; x++) {
          const u = (x * n) / size,
            a = Math.floor(u),
            b = (a + 1) % n,
            fx = T.MathUtils.smoothstep(u - a, 0, 1),
            up = grid[row + a] + (grid[row + b] - grid[row + a]) * fx,
            down = grid[next + a] + (grid[next + b] - grid[next + a]) * fx;
          sum[y * size + x] += amp * (up + (down - up) * fy);
        }
      }
    }
    for (let i = 0; i < sum.length; i++) data[i * 4 + k] = Math.min(255, Math.max(0, 127.5 + sum[i] * 150));
  }
  const map = new T.DataTexture(data, size, size, T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

/* Shadows of mountains */

// A picture of the whole continent from above: how much sun reaches each place, and how open the sky is over
// it. It is painted anew only when the sun has moved on.
function shadeOf({ card, n, cell }, corner, size) {
  const heights = new T.DataTexture(Uint16Array.from(card, T.DataUtils.toHalfFloat), n, n, T.RedFormat,
    T.HalfFloatType);
  heights.minFilter = heights.magFilter = T.LinearFilter;
  heights.needsUpdate = true;
  const target = new T.WebGLRenderTarget(size, size, { depthBuffer: false, format: T.RGFormat });
  target.texture.name = 'land shade';
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { heights: { value: heights }, way: { value: new T.Vector3() },
      home: { value: new T.Vector4((bounds.left + bounds.right) / 2, (bounds.top + bounds.bottom) / 2,
        (bounds.right - bounds.left) / 2, (bounds.bottom - bounds.top) / 2) } },
    vertexShader: 'varying vec2 at; void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      precision highp float; precision highp sampler2D;
      varying vec2 at; uniform sampler2D heights; uniform vec3 way; uniform vec4 home;
      float rise(vec2 c){
        c=clamp(c-.5,vec2(0.),vec2(${n - 2}.));
        ivec2 i=ivec2(c); vec2 f=c-vec2(i);
        return mix(mix(texelFetch(heights,i,0).r,texelFetch(heights,i+ivec2(1,0),0).r,f.x),
          mix(texelFetch(heights,i+ivec2(0,1),0).r,texelFetch(heights,i+ivec2(1,1),0).r,f.x),f.y);
      }
      void main(){
        vec2 c=at*${n}.;
        float own=rise(c),light=1.;
        float flat_=length(way.xz),climb=way.y/max(flat_,.05)*${cell}.;
        vec2 to=way.xz/max(flat_,.001);
        for(int i=1;i<44;i++){
          float s=float(i)*(.8+float(i)*.045);
          float over=own+3.+s*climb-rise(c+to*s);
          light=min(light,.5+over/(2.+s*1.7));
        }
        float open=0.;
        for(int i=0;i<12;i++){
          float a=float(i)*.5236;
          vec2 d=vec2(cos(a),sin(a));
          float near_=max(0.,rise(c+d*1.6)-own)/(1.6*${cell}.),far_=max(0.,rise(c+d*5.)-own)/(5.*${cell}.);
          open+=1.-min(1.,max(near_,far_)*1.5);
        }
        // Over the towns of the heart the sun is held above the roofs (see atmosphere.js), so no ridge outside
        // takes the evening gold from their streets.
        vec2 out_=max(abs(c*${cell}.+vec2(${corner[0]}.,${corner[1]}.)-home.xy)-home.zw,vec2(0.));
        light=mix(1.,light,smoothstep(0.,260.,length(out_)));
        gl_FragColor=vec4(smoothstep(0.,1.,light),clamp(open/12.*1.06,0.,1.),0.,1.);
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const shown = new T.Vector3();
  return {
    map: target.texture,
    heights,
    box: new T.Vector4(corner[0], corner[1], 1 / (n * cell), 0),
    draw(renderer, way, camera) {
      if (shown.angleTo(way) < 0.006) return;
      shown.copy(way);
      material.uniforms.way.value.copy(way);
      renderer.setRenderTarget(target);
      renderer.render(quad, camera);
      renderer.setRenderTarget(null);
    },
    dispose() {
      heights.dispose();
      target.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}

/* Sky, sun and air */

const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// `reach` is where the land ends. `thick` 1 suits a view of 4.8 km, and who sees less far needs denser air.
// `air` is what atmosphere() has hung up in the scene.
export function makeFar(scene, renderer, { shadowReach = 60, thick = 1, reach = 4800, air }) {
  const { sky, sun, fill, hemi, lantern, lighting } = air;
  sky.scale.setScalar(SIGHT.far * 0.96);
  sky.frustumCulled = false;
  const heaven = openSky(sky, renderer),
    // The giants on the skyline of the heart, in the colour that the sky has low behind them.
    giants = skyline(scene, air, (x, z, out) => {
      const a = ((Math.atan2(x, -z) / 6.2831853 + 0.5) * RING - 0.5 + RING) % RING,
        i = Math.floor(a) * 3,
        j = (i + 3) % (RING * 3),
        row = haze.hazeRing.value;
      out.fromArray(row, i).lerp(next.fromArray(row, j), a % 1);
    }),
    next = new T.Color();
  // In a hall under the earth the sun is a lamp that hangs close by.
  let roofed = null;
  function shelter(on) {
    if (roofed === on) return;
    roofed = on;
    const r = on ? 30 : shadowReach;
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 8, far: on ? 172 : 400 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = on ? 0.045 : 0.07;
  }
  shelter(false);

  // The sky all round in three rows: where the land ends, low over the horizon, and higher up. The picture is
  // read back without waiting for it, a few times a second.
  const foot = { value: 0.1 },
    ring = new T.WebGLRenderTarget(WIDE, 3, { depthBuffer: false, type: T.HalfFloatType }),
    looking = new T.Mesh(
      new T.PlaneGeometry(2, 2, WIDE, 6),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { ...sky.material.uniforms, foot },
        vertexShader: `varying vec3 ray; uniform float foot;
          void main(){
            float a=position.x*3.14159265,up=position.y<-.5?-foot:position.y<.5?.065:.5;
            ray=vec3(sin(a)*cos(up),sin(up),-cos(a)*cos(up));
            gl_Position=vec4(position.xy,0.,1.);
          }`,
        fragmentShader: sky.material.fragmentShader,
      }),
    );
  looking.frustumCulled = false;
  const gl = renderer.getContext(),
    pixels = new Float32Array(WIDE * 3 * 4),
    basket = gl.createBuffer(),
    // What was read last. The shown colours follow it slowly, so no step is ever seen.
    fresh = { foot: new Float32Array(RING * 3), low: new Float32Array(RING * 3), high: new T.Color() },
    skyGlow = { value: new T.Color() },
    sunGlow = { value: new T.Color() },
    sunWay = { value: new T.Vector3(0, 1, 0) };
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, basket);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, pixels.byteLength, gl.STREAM_READ);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  let fence = null,
    lookedAt = -9,
    first = true;
  function sort() {
    [fresh.foot, fresh.low].forEach((row, k) => {
      row.fill(0);
      for (let i = 0; i < WIDE; i++)
        for (let e = 0; e < 3; e++) row[Math.floor(i / 4) * 3 + e] += pixels[(k * WIDE + i) * 4 + e] / 4;
    });
    fresh.high.setScalar(0);
    for (let o = WIDE * 8; o < WIDE * 12; o += 4) {
      fresh.high.r += pixels[o] / WIDE;
      fresh.high.g += pixels[o + 1] / WIDE;
      fresh.high.b += pixels[o + 2] / WIDE;
    }
  }
  function follow(share) {
    for (const [shown, row] of [[haze.hazeFoot.value, fresh.foot], [haze.hazeRing.value, fresh.low]])
      for (let i = 0; i < RING * 3; i++) shown[i] += (row[i] - shown[i]) * share;
    skyGlow.value.lerp(fresh.high, share);
    haze.hazeSet.value[0] = reach;
  }
  // three.js can read a picture back as well, but it asks the card a question each time, and on a busy
  // machine the whole page waits for the answer. Here the card puts the colours into a basket and we look
  // into it later.
  function look(time) {
    if (fence && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) {
      gl.deleteSync(fence);
      fence = null;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, basket);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pixels);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      if (!first) sort();
    }
    if (!first && (fence || Math.abs(time - lookedAt) < 0.8)) return;
    lookedAt = time;
    renderer.setRenderTarget(ring);
    renderer.render(looking, flat);
    if (first) {
      gl.readPixels(0, 0, WIDE, 3, gl.RGBA, gl.FLOAT, pixels);
      sort();
      follow(1);
      first = false;
    } else {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, basket);
      gl.readPixels(0, 0, WIDE, 3, gl.RGBA, gl.FLOAT, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    }
    renderer.setRenderTarget(null);
  }

  // How much of each land of the heart is in the light. Out in the open it is the one whose climate is most
  // like the country around the hero.
  const shares = new Float32Array(zones.length),
    toLight = new T.Vector3(),
    across = new T.Vector3(),
    above = new T.Vector3(),
    focus = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    texel = (shadowReach * 2) / sun.shadow.mapSize.x,
    snap = (n) => Math.round(n / texel) * texel;
  let shade = null,
    abroad = 0,
    under = 0,
    // Whether the sky is still that of the heart, whose land runs out beyond the walls in tongues.
    homely = false,
    steps = 0;
  const cloud = { value: cloudTile() },
    clock = { value: 0 },
    shadeMap = { value: null },
    // The heights of the whole land, for whatever mirrors itself in the water. It lies like shadeMap.
    landMap = { value: null },
    shadeBox = { value: new T.Vector4() };
  shadeMap.value = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  shadeMap.value.needsUpdate = true;

  return {
    sky,
    sun,
    uniforms: { cloudMap: cloud, shadeMap, landMap, shadeBox, clock, sunWay, sunGlow, skyGlow, wet: weather.wet,
      night: sky.material.uniforms.night },
    // `made` is the answer to 'begin' (see land/answer.js), `corner` where the continent starts.
    open(made, corner, size = 768) {
      shade?.dispose();
      shade = shadeOf(made, corner, size);
      shadeMap.value.dispose?.();
      shadeMap.value = shade.map;
      landMap.value = shade.heights;
      shadeBox.value.copy(shade.box);
    },
    // `like` is the land of the heart whose light fits here, or null inside the heart, `northern` how much
    // northern light its nights have. `eye` is the camera, `hero` the place it looks at, `roof` how closed the
    // crowns are over it, 0 to 1.
    update(game, eye, hero, yaw, like, northern, dt, roof = 0, kind = 0) {
      const hall = !!game.dungeon,
        part = steps++ < 2 ? 1 : 1 - Math.exp(-dt * 0.45);
      shelter(hall);
      // Past the walls the light of a region goes on for as long as its woods do.
      const near = like === null || !game.world?.made ? null : survey(game.world.made).runout(hero.x, hero.z);
      zones.forEach((zone, k) => {
        const share = near ? near.all * near.share[k] + (1 - near.all) * Number(like === k)
          : regionWeight(zone, hero.x, hero.z, skyBlendRadius);
        shares[k] += (share - shares[k]) * part;
      });
      aloft.like = null;
      aloft.white = 1;
      if (near && !hall) {
        const { snow: line } = SOILS[KINDS[kind].key],
          lies = Math.max(ease(near.snow, 0.35, 0.7), ease(hero.y - SEA, line - 22, line + 26));
        aloft.white = lies;
        aloft.like = near.all > 0.5 ? near.share.indexOf(Math.max(...near.share)) : like;
        if (near.all > 0.5) kind = near.kinds[aloft.like];
        // Dark woods below the snow have the air of the mild country, not frost that glitters.
        if (aloft.like === FROSTY && lies < 0.5) aloft.like = 0;
      }
      lighting(hero, yaw, game, shares);
      if (hall) {
        // An end at 0 says that there is no far.
        haze.hazeSet.value[0] = 0;
        giants.update({ position: eye }, hero, false, dt);
        sky.position.copy(eye);
        clock.value = game.time;
        return;
      }
      // The streets of the heart are never quite dark. Out in the wild the night belongs to the stars, to fires
      // and to whoever has left a lamp burning.
      abroad += (Number(like !== null) - abroad) * part;
      const dusky = sky.material.uniforms.night.value * abroad;
      sun.intensity *= 1 - 0.3 * dusky;
      // Under a closed roof of crowns the eye opens: what light the sky sends down there grows.
      under += (roof - under) * Math.min(1, dt * 0.9);
      for (const l of [fill, hemi]) l.intensity *= (1 - 0.36 * dusky) * (1 + 0.95 * under * (1 - dusky));
      // It stays what it is until he is well inside or well outside of a tongue, or it would turn with every step.
      homely = near?.all > (homely ? 0.3 : 0.7);
      heaven.follow(like !== null && !homely, northern, game.time, { hour: game.p.hour, played: game.p.played, kind, dt });
      clock.value = game.time;

      toLight.subVectors(sun.position, sun.target.position).normalize();
      focus.set(hero.x + Math.sin(yaw) * shadowReach * 0.55, hero.y,
        hero.z - Math.cos(yaw) * shadowReach * 0.55);
      across.crossVectors(up, toLight).normalize();
      above.crossVectors(toLight, across);
      const a = focus.dot(across),
        b = focus.dot(above);
      focus.addScaledVector(across, snap(a) - a).addScaledVector(above, snap(b) - b);
      sun.target.position.copy(focus);
      sun.position.copy(focus).addScaledVector(toLight, 220);
      sun.target.updateMatrixWorld();

      const u = sky.material.uniforms,
        disc = u.sunward.value,
        day = 1 - u.night.value;
      sky.position.copy(eye);
      // The higher one stands, the lower the land ends. The painted mountains come down with it, and
      // the haze takes the colour of their foot.
      const dip = Math.max(0, eye.y - SEA) / reach;
      u.altitude.value = Math.max(0, dip - 0.03) / 0.0042;
      foot.value = Math.max(0.05, dip + 0.015);
      haze.hazeSet.value[2] = foot.value;
      // The sun itself, but never so low that all valleys drown, or the moon.
      sunWay.value.copy(day > 0.5 ? disc : toLight);
      sunWay.value.y = Math.max(sunWay.value.y, 0.13);
      sunWay.value.normalize();
      sunGlow.value.copy(sun.color).multiplyScalar(sun.intensity * 0.5);
      sunWay.value.toArray(haze.hazeSun.value);
      // Marshes out in the country have their mist as well. The other veils belong to the heart and to the woods that
      // run out of it, and from the air all of them are thin.
      const wide = abroad * (1 - (near?.all ?? 0)),
        flying = 1 - 0.8 * Math.min(1, (game.altitude ?? 0) / 25);
      // The veils are measured at noon. In the evening the air grows thicker, and with it they do; the mist of the marsh
      // climbs into the crowns as well.
      const clear = Math.max(0.004, climates.reduce((sum, { day }, k) => sum + day.density * shares[k], 0)),
        grown = Math.min(THICKEST, (scene.fog.density / clear) ** 2);
      let thickness = 0,
        height = 0;
      VEILS.forEach(([most, tall], k) => {
        const much = most * shares[k] * (k === MARSH ? 1 : 1 - wide);
        thickness += much;
        height += much * (k === MARSH ? tall * grown ** 3 : tall);
      });
      haze.hazeSun.value[3] = thickness * flying * grown;
      haze.hazeSmoke.value[0] = SMOKE * shares[BURNT] * (1 - wide) * flying;
      sunGlow.value.toArray(haze.hazeGlow.value);
      if (thickness > 0.001) haze.hazeGlow.value[3] = height / thickness;
      for (let e = 0; e < 3; e++) haze.hazeGlow.value[e] *= day;
      const dense = scene.fog.density / 0.0082;
      haze.hazeSet.value[1] = 0.00052 * thick * (0.55 + 0.45 * dense) + 0.0011 * Math.max(0, dense - 1.4);
      haze.hazeSet.value[3] = 0.16 + 0.5 * Math.max(0, dense - 1);
      renderer.autoClear = true;
      look(game.time);
      follow(Math.min(1, dt * 1.6));
      giants.update({ position: eye }, hero, true, dt);
      shade?.draw(renderer, sunWay.value, flat);
    },
    // The next picture of the sky is waited for: after a leap to another place or another hour.
    // Shows the sky of another day.
    turn: heaven.turn,
    leap() {
      steps = 0;
      heaven.leap();
      first = true;
      lookedAt = -9;
    },
    dispose() {
      shade?.dispose();
      ring.dispose();
      looking.geometry.dispose();
      looking.material.dispose();
      cloud.value.dispose();
      gl.deleteBuffer(basket);
      if (fence) gl.deleteSync(fence);
    },
  };
}
