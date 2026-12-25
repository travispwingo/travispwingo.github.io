import * as T from './lib/three.module.min.js';
import { canvasOf } from './gallery.js';
import { blend, breathe, emptyMood, interiors, overcast } from './climate.js';
import { setVitals } from './grade.js';
import { random, zones } from './realm.js';

// Fog is laid down inside every lit material, so mist, valley and sun glow stay attached to the
// geometry. Near haze is violet shade; far haze becomes the luminous colour of the horizon.
T.ShaderChunk.fog_fragment = `
  #ifdef USE_FOG
    float fogReach=fogDensity*vFogDepth;
    vec3 fogTint=fogColor;
    #if defined(STANDARD) || defined(LAMBERT) || defined(PHONG)
      float fogRise=cameraPosition.y-dot(viewMatrix[1].xyz,vViewPosition);
      // Mist pools in the hollows and thins over the hilltops.
      fogReach*=1.+.62*(1.-smoothstep(-2.,9.,fogRise));
      #if NUM_DIR_LIGHTS > 0
        float fogSun=max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction));
        fogTint+=directionalLights[0].color*.045*fogSun*fogSun*fogSun*smoothstep(0.,1.,fogReach);
      #endif
    #endif
    float fogFactor=1.-exp(-fogReach*fogReach-.22*fogReach);
    fogTint*=mix(vec3(.5,.62,.86),vec3(1.),smoothstep(.1,.85,fogFactor));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogTint,fogFactor);
  #endif
`;

// A tile of billowing vapour: density in red, lit edges in green, loose stars in blue.
// It drives the drifting clouds, the aurora and the twinkle, so the shader needs no noise loop.
function weather(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d'),
    r = random(9914),
    field = new Float32Array(size * size);
  for (let n = 4; n <= 256; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => r() - 0.5);
    const amplitude = 0.54 * (4 / n) ** 0.81;
    for (let y = 0; y < size; y++) {
      const v = (y * n) / size,
        row = Math.floor(v) * n,
        next = ((Math.floor(v) + 1) % n) * n,
        fy = T.MathUtils.smoothstep(v % 1, 0, 1);
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size,
          a = Math.floor(u),
          b = (a + 1) % n,
          fx = T.MathUtils.smoothstep(u - a, 0, 1);
        const low = grid[row + a] * (1 - fx) + grid[row + b] * fx;
        const high = grid[next + a] * (1 - fx) + grid[next + b] * fx;
        field[y * size + x] += amplitude * (low + (high - low) * fy);
      }
    }
  }
  const paint = c.createImageData(size, size);
  for (let i = 0; i < field.length; i++) {
    paint.data[i * 4] = 128 + field[i] * 459;
    paint.data[i * 4 + 1] = 126 + (field[i] - field[(i + 5 * size + 3) % field.length]) * 1083;
    paint.data[i * 4 + 2] = r() > 0.997 ? r() * 255 : 0;
    paint.data[i * 4 + 3] = 255;
  }
  c.putImageData(paint, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

function panorama(name) {
  const canvas = canvasOf(name);
  // The real sun moves, so cover the painted disk with the glowing sky from just beside it.
  if (name === 'horizon') patch(canvas, 0.628, 0.654, 0.022, 0.066, -0.036);
  // The great lantern tree belongs to Amberwood alone. Fill its place with the stars beside it, then put
  // the moon back where the two overlap.
  if (name === 'moonrise') {
    patch(canvas, 0.3, 0.38, 0.135, 0.32, 0.3);
    patch(canvas, 0.17, 0.26, 0.036, 0.1, 0, canvasOf(name));
  }
  joinEnds(canvas, 0.1);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
// The left edge grows out of a reflection of the right one, so the painting closes into a circle.
function joinEnds(canvas, reach) {
  const { width: w, height: h } = canvas,
    r = Math.round(reach * w),
    tail = document.createElement('canvas'),
    c = tail.getContext('2d');
  tail.width = r;
  tail.height = h;
  c.scale(-1, 1);
  c.drawImage(canvas, w - r, 0, r, h, -r, 0, r, h);
  c.resetTransform();
  const soft = c.createLinearGradient(0, 0, r, 0);
  soft.addColorStop(0.05, '#000');
  soft.addColorStop(1, '#0000');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = soft;
  c.fillRect(0, 0, r, h);
  canvas.getContext('2d').drawImage(tail, 0, 0);
}
// Stamp a soft oval over a painting, taken from beside the same place. Measures are fractions of the canvas.
function patch(canvas, x, y, across, down, shift, from = canvas) {
  const { width: w, height: h } = canvas,
    a = Math.round(across * w),
    b = Math.round(down * h),
    stamp = document.createElement('canvas'),
    c = stamp.getContext('2d');
  stamp.width = a * 2;
  stamp.height = b * 2;
  c.drawImage(from, (x + shift) * w - a, y * h - b, a * 2, b * 2, 0, 0, a * 2, b * 2);
  c.scale(a, b);
  const soft = c.createRadialGradient(1, 1, 0.6, 1, 1, 1);
  soft.addColorStop(0, '#000');
  soft.addColorStop(1, '#0000');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = soft;
  c.fillRect(0, 0, 2, 2);
  canvas.getContext('2d').drawImage(stamp, x * w - a, y * h - b);
}

// How each land walks around the two paintings, as strips of (bearing where it starts, place in the painting,
// direction). One painting covers 120 degrees. The first strip always holds the real sunset or the moon, and
// the citadel is left to Hearthvale's own landmark.
const wheel = 3;
const horizons = [
  [
    [-22, 0.276, 1],
    [62, 0.98, -1],
    [101, 0.28, 1],
    [140, 0.68, 1],
    [-180, 0.59, -1],
    [-140, 0.66, 1],
    [-101, 0.95, -1],
    [-61, 0.32, 1],
  ],
  [
    [-21, 0.972, -1],
    [62, 0.3, 1],
    [102, 0.96, -1],
    [142, 0.27, 1],
    [-178, 0.68, 1],
    [-138, 0.58, -1],
    [-99, 0.7, 1],
    [-60, 0.59, -1],
  ],
  [
    [-9, 0.384, 1],
    [62, 0.7, 1],
    [98, 0.58, -1],
    [136, 0.97, -1],
    [175, 0.3, 1],
    [-146, 0.68, 1],
    [-108, 0.96, -1],
    [-62, 0.58, 1],
  ],
  [
    [-12, 0.897, -1],
    [60, 0.98, -1],
    [99, 0.3, 1],
    [138, 0.66, 1],
    [-179, 0.58, -1],
    [-141, 0.94, -1],
    [-100, 0.28, 1],
    [-58, 0.64, -1],
  ],
  [
    [-16, 0.3255, 1],
    [58, 0.28, 1],
    [97, 0.97, -1],
    [135, 0.58, -1],
    [173, 0.67, 1],
    [-147, 0.3, 1],
    [-107, 0.64, 1],
    [-62, 0.96, -1],
  ],
  [
    [-21, 0.972, -1],
    [45, 0.7, 1],
    [84, 0.96, -1],
    [122, 0.28, 1],
    [161, 0.98, -1],
    [-160, 0.3, 1],
    [-120, 0.6, 1],
    [-70, 0.98, -1],
  ],
];
const nights = [
  [-27, 0.0137, 1],
  [40, 0.44, 1],
  [84, 0.98, -1],
  [120, 0.5, 1],
  [160, 0.7, -1],
  [-165, 0.76, 1],
  [-130, 0.98, -1],
  [-78, 0.42, 1],
];
const strips = (list) =>
  list
    .map(([bearing, start, way]) => new T.Vector3((bearing / 360 + 0.5) * wheel, start, way))
    .sort((a, b) => a.x - b.x);
const scenes = horizons.map(strips);

// The towns are laid out on a 180 m grid. Smooth weights overlap in both directions, including the
// corners crossed by diagonal flight paths. Clamping to the outer towns keeps the total at one.
export function regionWeight(region, x, z, radius) {
  const axis = (d) => 1 - T.MathUtils.smoothstep(Math.abs(d), 90 - radius, 90 + radius);
  return axis(T.MathUtils.clamp(x, 0, 360) - region.x) * axis(T.MathUtils.clamp(z, -180, 0) - region.z);
}

export const skyBlendRadius = 42;
// The parts of a mood that the sky shader reads directly.
const dyes = ['cool', 'warm', 'zenith', 'ember', 'fog', 'aurora', 'azure', 'veil', 'cloud', 'under', 'pall'];
const strengths = ['noon', 'remap', 'gain', 'haze', 'clouds', 'stars', 'curtains', 'cover'];
const degree = Math.PI / 180;
// Degrees right of north and above the horizon, as a direction.
const bearing = (out, azimuth, height) =>
  out.set(
    Math.sin(azimuth * degree) * Math.cos(height * degree),
    Math.sin(height * degree),
    -Math.cos(azimuth * degree) * Math.cos(height * degree),
  );
const moon = { azimuth: -8, height: 44 };
// A place over the camera's left shoulder.
const behind = (out, player, yaw, reach, height) =>
  out.set(
    player.x - Math.sin(yaw + 0.55) * reach,
    player.y + height,
    player.z + Math.cos(yaw + 0.55) * reach,
  );
const step = (n, size) => Math.round(n / size) * size;
// In the evening the sun sinks along a fixed line into the painted sunset, a little right of north.
const dusk = 17.2;
function sinking(out, hour) {
  const u = (hour - 5.6) / 13.7,
    height = Math.sin(Math.PI * u);
  return bearing(
    out,
    T.MathUtils.lerp(-17.9, 20.3, T.MathUtils.clamp(u, 0, 1)),
    52 * Math.sign(height) * Math.abs(height) ** 1.25,
  );
}
// Before that it crosses the whole sky on one great circle: up in the south soon after six, high in the east
// at noon and on over the hero's shoulder, so that shadows turn from morning to evening.
const handing = sinking(new T.Vector3(), dusk),
  noonday = bearing(new T.Vector3(), 104, 67),
  axle = new T.Vector3().crossVectors(handing, noonday).normalize(),
  hourly = handing.angleTo(noonday) / (dusk - 12.3);
function sunward(out, hour) {
  if (hour >= dusk || hour < 3) return sinking(out, hour);
  return out.copy(handing).applyAxisAngle(axle, (dusk - hour) * hourly);
}

function weatherwatch(scene, { sky, sun, hemi, fill, lantern }) {
  const u = sky.material.uniforms,
    weights = new Float32Array(zones.length),
    outside = emptyMood(),
    disc = new T.Vector3(),
    toLight = new T.Vector3(),
    across = new T.Vector3(),
    above = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    focus = new T.Vector3(),
    texel = (sun.shadow.camera.right * 2) / sun.shadow.mapSize.x;
  let shownHour,
    last = 0,
    land = null,
    place = null;
  // The panorama turns into the next one over a few seconds, once the hero is truly in another land. Only
  // whoever has come there by a leap finds it hanging already.
  function turnPanorama(time, leapt) {
    const next = weights.indexOf(Math.max(...weights));
    if (land === null || leapt) {
      land = { from: next, to: next, since: -9 };
    } else if (next !== land.to && weights[next] > 0.6 && u.turning.value === 1) {
      land = { from: land.to, to: next, since: time };
    }
    u.turning.value = T.MathUtils.clamp((time - land.since) / 4, 0, 1);
    u.oldLand.value = scenes[land.from];
    u.newLand.value = scenes[land.to];
  }
  // `shares` says how much of each land is in the light, where the place of the hero does not tell.
  return (player, yaw, game, shares) => {
    const { p, zone, time } = game,
      cave = interiors[zone.id],
      leapt = place && Math.hypot(player.x - place.x, player.z - place.z) > 40;
    place = { x: player.x, z: player.z };
    // Changing the clock in the menu sweeps quickly through the hours instead of cutting.
    if (shownHour === undefined) shownHour = p.hour;
    const gap = ((p.hour - shownHour + 36) % 24) - 12;
    shownHour = Math.abs(gap) < 0.05 ? p.hour : (shownHour + gap * 0.045 + 24) % 24;
    const hour = shownHour;
    for (const region of zones)
      weights[region.id] = shares?.[region.id] ?? regionWeight(region, player.x, player.z, skyBlendRadius);
    if (cave) weights.fill(0);
    breathe(game, weights, T.MathUtils.clamp(time - last, 0, 0.5));
    last = time;
    let night = 1;
    if (!cave) {
      night = blend(outside, weights, hour).night;
      overcast(outside, night);
      turnPanorama(time, leapt);
    }
    const mood = cave || outside;

    sunward(disc, hour);
    const moonlit = hour < 5.1 || hour > 19.8,
      height = Math.asin(disc.y) / degree;
    u.clock.value = time;
    u.night.value = night;
    u.altitude.value = game.altitude || 0;
    u.indoors.value = Number(!!cave);
    u.sunward.value.copy(disc);
    for (const key of dyes) u[key].value.copy(mood[key]);
    for (const key of strengths) u[key].value = mood[key];
    u.sunTint.value.copy(mood.sun);

    // Lift the key above the rooftops, then turn it in steps too small to notice. The light is at its
    // faintest when it changes hands between the sun and the moon.
    const key = cave
      ? { azimuth: -24, height: 66 }
      : moonlit
        ? moon
        : { azimuth: Math.atan2(disc.x, -disc.z) / degree, height };
    bearing(toLight, step(key.azimuth, 0.1), step(Math.max(33, key.height), 0.1));
    const change = Math.min(Math.abs(hour - 5.1), Math.abs(hour - 19.8));
    const handover = cave ? 1 : 0.3 + 0.7 * T.MathUtils.smoothstep(change, 0, 0.9);
    // Look a little ahead of the hero and move by whole shadow texels, so edges never crawl.
    focus.set(player.x + Math.sin(yaw) * 9, player.y, player.z - Math.cos(yaw) * 9);
    across.crossVectors(up, toLight).normalize();
    above.crossVectors(toLight, across);
    const a = focus.dot(across),
      b = focus.dot(above);
    focus.addScaledVector(across, step(a, texel) - a).addScaledVector(above, step(b, texel) - b);
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(toLight, 90);
    sun.color.copy(mood.sun);
    sun.intensity = mood.sunPower * handover;
    hemi.color.copy(mood.sky);
    hemi.groundColor.copy(mood.ground);
    hemi.intensity = mood.hemiPower;
    // A broad reflector behind the camera keeps faces and cloaks readable against the sunset.
    fill.color.copy(mood.fill);
    fill.intensity = mood.fillPower;
    behind(fill.position, player, yaw, 40, 17);
    fill.target.position.copy(player);
    lantern.color.copy(mood.fill);
    lantern.intensity = mood.lamp;
    behind(lantern.position, player, yaw, 1.9, 3.3);

    scene.fog.color.copy(mood.fog);
    // From the saddle of a skywing the valley should open up, not vanish.
    scene.fog.density = mood.density * (1 - 0.3 * Math.min(1, u.altitude.value / 36));
    const { look } = scene.userData;
    for (const key of ['shade', 'dye']) look[key].copy(mood[key]);
    look.rein = mood.rein;
    look.noon = mood.noon;
    const rays = scene.userData.sunlight;
    rays.direction.copy(disc);
    rays.color.copy(mood.sun);
    rays.strength = cave ? 0 : mood.haze * (1 - night) * T.MathUtils.smoothstep(height, -3, 3);
    setVitals({ health: p.corpse ? 1 : p.hp / game.maxOf(p), ghost: !!p.corpse, time });
  };
}

const skyVertex = `
  varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const skyFragment = `
  varying vec3 ray;
  uniform sampler2D dusk,moonrise,mist;
  uniform float turning,night,clock,altitude,indoors,noon,remap,gain,haze,clouds,stars,curtains,cover;
  uniform vec3 oldLand[8],newLand[8],midnight[8];
  uniform vec3 cool,warm,zenith,ember,fog,sunTint,aurora,sunward,azure,veil,cloud,under,pall;
  vec3 brush(sampler2D canvas,float s,vec3 strip,float v,vec2 dx,vec2 dy){
    return textureGrad(canvas,vec2(strip.y+(s-strip.x)*strip.z,v),dx,dy).rgb;
  }
  vec3 mural(sampler2D canvas,vec3 strips[8],float s,float v,vec2 dx,vec2 dy,float wander){
    // The first strip starts a little after the back of the circle, where the last one still runs on.
    if(s+wander<strips[0].x)s+=${wheel}.;
    int k=0;
    for(int i=1;i<8;i++)if(s+wander>strips[i].x)k=i;
    v=min(v,.985);
    vec3 col=brush(canvas,s,strips[k],v,dx,dy);
    // Neighbouring strips dissolve into each other along a wandering edge.
    vec3 above=strips[(k+1)%8],below=strips[(k+7)%8];
    if(k==7)above.x+=${wheel}.;
    if(k==0)below.x-=${wheel}.;
    float after=above.x-s-wander,before=s+wander-strips[k].x,gap=min(after,before);
    if(gap<.06)col=mix(col,brush(canvas,s,after<before?above:below,v,dx,dy),.5-.5*smoothstep(0.,.06,gap));
    return col;
  }
  // Recolour by temperature: blue strokes take one dye and sunlit ones the other, keeping their value.
  vec3 regrade(vec3 c){
    float heat=smoothstep(-.72,.12,(c.r-c.b)/(c.r+c.b+.03));
    float value=pow(dot(c,vec3(.3,.52,.18)),.84);
    vec3 dye=mix(cool*1.5,warm*1.12,heat);
    return mix(c,dye*(value*.94+.02)+.12*c,remap)*gain;
  }
  // The same brushwork under a high sun. Warm strokes are cloud, and turn white over blue. Low down their
  // warmth is only the glow of evening, so there it fades into haze. The land below keeps its paint without
  // the sunset.
  vec3 daylit(vec3 c,float rise){
    c=sqrt(c);
    float value=dot(c,vec3(.3,.52,.18));
    float heat=smoothstep(-.36,.12,(c.r-c.b)/(c.r+c.b+.03));
    float low=1.-smoothstep(2.,9.5,rise);
    float billow=heat*(1.-low*(1.-.55*smoothstep(.62,.86,value)));
    vec3 open=mix(sqrt(veil),sqrt(azure),smoothstep(-2.,13.,rise))*(.82+.3*value);
    vec3 day=mix(open,mix(sqrt(under),sqrt(cloud),smoothstep(.42,.8,value)),billow);
    vec3 earth=vec3(c.r*.8+.02,c.g+.03,c.b*.94+.02);
    earth=mix(earth,value*vec3(.8,.98,1.06),min(1.,.35+.84*max(0.,c.r-c.b)));
    day=clamp(mix(earth,day,smoothstep(.2,2.6,rise)),0.,1.);
    return day*day;
  }
  void main(){
    if(indoors>.5){gl_FragColor=vec4(fog*.7,1.);return;}
    // Look down into a second layer of valleys from the flight route.
    vec3 d=normalize(normalize(ray)+vec3(0.,altitude*.0042,0.));
    float around=atan(d.x,-d.z)*.15915494;
    float rise=asin(clamp(d.y,-1.,1.))*57.29578;
    // Longitude jumps at the back of the dome, so take the short way round when choosing a mip level.
    vec2 dx=vec2(dFdx(around),dFdx(rise)),dy=vec2(dFdy(around),dFdy(rise));
    dx.x-=round(dx.x);
    dy.x-=round(dy.x);
    vec4 vapour=textureGrad(mist,vec2(around*3.+clock*.0011,rise*.021),dx*vec2(3.,.021),dy*vec2(3.,.021));
    // The painted clouds breathe very slightly.
    float churn=(vapour.r-.5)*smoothstep(8.,20.,rise);
    float wander=.05*(vapour.g-.5)+.02*sin(rise*.35);
    vec3 col=vec3(0.);
    float s=(around+.5)*${wheel}.;
    if(night<1.){
      vec2 scale=vec2(${wheel}.,1./34.);
      float drift=s+churn*.006*sin(clock*.05),v=.32+(rise-1.5)/34.;
      if(turning<1.)col=mural(dusk,oldLand,drift,v,dx*scale,dy*scale,wander);
      if(turning>0.)col=mix(col,mural(dusk,newLand,drift,v,dx*scale,dy*scale,wander),turning);
    }
    if(night>0.){
      vec2 scale=vec2(${wheel}.,1./36.);
      float v=.3+(rise-1.)/36.;
      vec3 dark=mural(moonrise,midnight,s,v,dx*scale,dy*scale,wander);
      // Painted stars are points brighter than their surroundings. Let those shimmer, each in its own time.
      vec3 blurred=mural(moonrise,midnight,s,v,dx*scale*9.,dy*scale*9.,wander);
      float spark=clamp(dot(dark-blurred,vec3(1.6)),0.,1.)*smoothstep(8.,14.,rise);
      dark*=1.+spark*sin(clock*2.6+s*160.+rise*2.);
      dark=mix(dark,vec3(.006,.018,.1),smoothstep(17.,25.,rise));
      col=mix(col,dark,night);
    }
    vec3 paint=clamp(col,0.,1.);
    col=regrade(paint);
    // By day the sky deepens towards the zenith, and burns low down on the side where the sun will set.
    float sunset=.45+.55*max(0.,cos(around*6.2831853-.35));
    vec3 deep=mix(vec3(1.),zenith,smoothstep(3.,17.,rise));
    vec3 flare=ember*sunset*smoothstep(12.,3.,rise);
    col=mix(1.-(1.-col*deep)*(1.-flare),col,night);
    col=mix(col,zenith*zenith*.42,.7*smoothstep(15.,28.,rise)*(1.-night));
    if(noon>0.){
      vec3 bright=daylit(paint,rise);
      // The painting ends some 24 degrees up. Above it the open sky goes on, with only the drifting cloud.
      bright=mix(bright,mix(azure,veil,.08)*mix(.86,.56,smoothstep(20.,70.,rise)),smoothstep(14.,23.5,rise));
      col=mix(col,bright,noon);
    }
    // Bad weather draws a ragged grey lid over the painting and leaves only the shapes of its clouds.
    if(cover>0.){
      float heap=mix(dot(sqrt(paint),vec3(.3,.52,.18)),.55,smoothstep(14.,23.5,rise))+.9*(vapour.r-.5);
      vec3 lid=pall*mix(.5,1.12,smoothstep(.2,.9,heap));
      col=mix(col,mix(lid,pall,smoothstep(12.,0.,rise)*.6),cover);
    }
    col=mix(col,fog,.5*smoothstep(3.5,0.,rise));

    // A high thin layer of cloud drifts over the painting on its own plane.
    vec2 plane=d.xz/(max(d.y,0.)+.16);
    vec2 a=texture2D(mist,plane*.055+vec2(clock*.0013,clock*.0006)).rg;
    vec2 b=texture2D(mist,plane*.14-vec2(clock*.0009,0.)).rg;
    float wisp=smoothstep(.47,.72,a.r*.72+b.r*.3)*smoothstep(5.,18.,rise);
    vec3 lit=mix(
      mix(cool*.5,under,noon),
      mix(warm,cloud,noon),
      clamp(.2+a.g*.7,0.,1.)
    )*mix(.8+.2*noon,.2,night);
    float towards=max(0.,dot(d,sunward));
    col=mix(col,lit*(1.+.5*pow(towards,6.)),wisp*clouds*mix(.5,1.5,noon)*(1.-cover));

    float high=smoothstep(9.,24.,rise);
    float star=texture2D(mist,plane*.9).b;
    col+=star*star*stars*high*(1.-wisp)*(.55+.45*sin(clock*3.+star*90.))*vec3(.8,.9,1.);

    // Aurora: ribbons with a crisp lower hem and rays that fade upward.
    if(curtains>0.){
      vec3 glow=vec3(0.);
      for(int i=0;i<3;i++){
        float f=float(i);
        float sway=texture2D(mist,vec2(around*(2.+f)+f*.37+clock*.0016,.21*f+clock*.0009)).r-.5;
        float hem=9.+f*7.+34.*sway;
        float rays=texture2D(mist,vec2(around*26.+sway*3.+clock*.004*(f-1.),.13+f*.3)).r;
        float body=smoothstep(hem-1.4,hem+1.2,rise)*exp(-max(0.,rise-hem)*(.07+.05*f));
        float patchy=smoothstep(.34,.62,texture2D(mist,vec2(around*2.-clock*.0012,.7+f*.17)).r);
        glow+=mix(vec3(.12,1.,.68),aurora,smoothstep(0.,14.,rise-hem+3.*f))*body*patchy*(.35+1.1*rays);
      }
      col+=glow*curtains*.3;
    }

    // The sun itself, its corona, and warm air banked up along the horizon beneath it.
    float off=acos(clamp(dot(d,sunward),-1.,1.))*57.29578;
    float day=1.-night;
    float below=smoothstep(1.4,2.6,rise);
    col+=sunTint*day*haze*(.16*exp(-off*.05)*smoothstep(-6.,6.,rise)+.55*exp(-off*.17));
    col=min(col,vec3(.965));
    // Undo the finishing curve, so the brushwork reaches the screen as it was painted.
    col=-log(1.-col)/1.25;
    float disc=(1.-smoothstep(1.45,1.7,off))*below*day*(1.-smoothstep(.1,.7,cover));
    col=mix(col,vec3(5.4,4.6,3.2)*mix(vec3(1.),sunTint,.6),disc);
    col=mix(col,fog,smoothstep(1.5,-5.,rise));
    gl_FragColor=vec4(col,1.);
  }
`;

export function atmosphere(scene) {
  const maps = [panorama('horizon'), panorama('moonrise'), weather(512)];
  scene.userData.skyTextures = maps;
  // The finishing pass reads this to cast shafts when the sun is in view.
  scene.userData.sunlight = { direction: new T.Vector3(0, 1, 0), color: new T.Color(), strength: 0 };
  // It also holds back the colour this land is steeped in, and mixes another into the darks.
  scene.userData.look = { shade: new T.Color(), dye: new T.Color(), rein: 0, noon: 0 };
  const uniforms = { dusk: { value: maps[0] }, moonrise: { value: maps[1] }, mist: { value: maps[2] } };
  for (const key of ['night', 'clock', 'altitude', 'indoors', ...strengths]) uniforms[key] = { value: 0 };
  for (const key of [...dyes, 'sunTint']) uniforms[key] = { value: new T.Color() };
  uniforms.midnight = { value: strips(nights) };
  uniforms.oldLand = { value: scenes[0] };
  uniforms.newLand = { value: scenes[0] };
  uniforms.turning = { value: 1 };
  uniforms.sunward = { value: new T.Vector3() };
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 48, 24),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    }),
  );
  sky.scale.setScalar(248);
  sky.renderOrder = 100;
  const hemi = new T.HemisphereLight(),
    sun = new T.DirectionalLight(),
    fill = new T.DirectionalLight(),
    // Keeps the hero readable at night and underground. It is always present, because adding a light
    // later would recompile every material.
    lantern = new T.PointLight(0xffffff, 0, 17, 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 760 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 8, far: 172 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.045;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 2.4;
  scene.fog = new T.FogExp2(0x87a3ba, 0.0082);
  scene.add(sky, sun, sun.target, fill, fill.target, hemi, lantern);
  return { sky, sun, fill, hemi, lantern, lighting: weatherwatch(scene, { sky, sun, hemi, fill, lantern }) };
}
