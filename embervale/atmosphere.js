import * as T from './lib/three.module.min.js';
import { random, zones } from './realm.js';

// Cylindrical sky layers share a seam at the back of the dome. The ridge
// painter encodes distance in red, brush lights in green and snow in blue.
function layer(width, height, paint) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  paint(c.getContext('2d'), width, height);
  const map = new T.CanvasTexture(c);
  map.wrapS = T.RepeatWrapping;
  return map;
}

function mountains(c, w, h) {
  const roll = random(34278);
  const path = (color, coords) => {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    c.closePath();
    c.fill();
  };
  for (let range = 0; range < 4; range++) {
    const v = 42 + range * 62;
    const pigment = (shade, snow = 0) => 'rgb(' + v + ',' + Math.round(shade) + ',' + snow + ')';
    const ridge = new Float32Array(w + 1);
    for (let i = 0; i < w; i++) {
      const a = (i * 2 * Math.PI) / w;
      ridge[i] =
        h *
        (0.426 +
          0.118 * range -
          0.061 * Math.cos(13 * a + 2 * range) +
          0.042 * Math.sin(a * 7 + range) +
          0.058 * Math.abs(Math.sin(36 * a + range * 4)));
    }
    // Periodic midpoint displacement, with broad peaks under finer striations.
    for (let step = 256; step >= 2; step >>= 1) {
      let next;
      const first = (roll() - 0.5) * step * 0.41;
      for (let x = 0; x < w; x += step) {
        const prior = x === 0 ? first : next;
        next = x + step === w ? first : (roll() - 0.5) * step * 0.41;
        for (let j = 0; j < step; j++)
          ridge[x + j] += (prior + ((next - prior) * j) / step) * (1 - range * 0.16);
      }
    }
    ridge[w] = ridge[0];
    // Small keeps along the far crest share the ridge's depth palette.
    // Each silhouette gets a lit face, pennant, and narrow amber windows.
    if (range === 0)
      for (const center of [372, 1330, 2084, 2780, 3447]) {
        const base = ridge[center] + 9;
        const tower = (x, y, width, rise) => {
          const stone = 'rgb(133,127,0)',
            shade = 'rgb(147,66,0)',
            slate = 'rgb(122,42,0)';
          path(stone, [x - width, base + 33, x - width, y, x + width, y, x + width, base + 33]);
          path(shade, [x, base + 33, x - 1, y, x + width, y, x + width, base + 33]);
          path(slate, [
            x - width - 1,
            y,
            x - width * 0.49,
            y - rise * 0.28,
            x,
            y - rise,
            x + width * 0.43,
            y - rise * 0.35,
            x + width + 2,
            y,
          ]);
          path(stone, [x - width - 1, y, x, y - rise, x - 1, y - 1]);
          if (width > 4) {
            path('rgb(165,55,0)', [
              x,
              y - rise,
              x,
              y - rise - 6,
              x + 11,
              y - rise - 4,
              x + 5,
              y - rise - 2,
              x + 1,
              y - rise - 3,
            ]);
            for (let j = 0; j < 3; j++) {
              c.fillStyle = 'rgb(245,204,255)';
              c.fillRect(x + 1, y + 4 + j * 6, 1.4, 2.7);
            }
          }
        };
        tower(center, base - 43, 7, 24);
        for (const s of [-1, 1]) {
          tower(center + 8 * s, base - 25, 4, 17);
          tower(center + 14 * s, base - 19, 3.6, 10);
          tower(center + 19 * s, base - 14, 3.6, 15);
        }
      }
    const brush = c.createLinearGradient(0, 0, 0, h);
    brush.addColorStop(0, pigment(162));
    brush.addColorStop(1, pigment(76));
    const line = [];
    for (let x = 0; x <= w; x++) line.push(x, ridge[x]);
    path(brush, [0, h, ...line, w, h]);
    c.save();
    c.clip();
    for (let i = 1; i < w; i++) {
      if (roll() > 0.51) continue;
      const y = ridge[i],
        dx = 5 + roll() * 31,
        dy = 17 + roll() * 123;
      const lit = ridge[i - 1] < y;
      const color = pigment(lit ? 134 + roll() * 58 : 55 + roll() * 54);
      path(color, [i - 2, y - 1, i + dx * 0.4, y + dy * 0.18, i - dx, y + dy, i - dx * 0.48, y + dy * 0.27]);
      if (y < 135 && range < 2) {
        const fall = Math.max(3, (149 - y) * (0.25 + roll() * 0.54));
        path(pigment(lit ? 225 : 120, lit ? 209 : 88), [
          i - 2,
          y - 5,
          i + 6,
          y - 4,
          i + 3,
          y + fall * 0.21,
          i - dx * 0.7,
          y + fall,
          i - 4,
          y + fall * 0.31,
        ]);
      }
    }
    c.restore();
    if (range >= 2) {
      for (let x = 0; x < w; x += 2) {
        const y = ridge[x] + 2,
          sy = (6 + roll() * 18) * (range - 1) * 0.69;
        const col = pigment(59 + roll() * 40);
        for (let j = 0; j < 3; j++) {
          const top = y - sy * (1 - j * 0.24),
            r = sy * (0.103 + j * 0.04);
          path(col, [x, top, x + r, top + sy * 0.55, x, top + sy * 0.46, x - r, top + sy * 0.55]);
        }
      }
    }
  }
}

// A tile of billowing clouds. Painted luminance and lifted edges drift at
// different speeds, so no fractal noise loop is needed in the fragment shader.
function weather(c, w, h) {
  const r = random(9914);
  const field = new Float32Array(w * h);
  for (let n = 4; n <= 256; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => r() - 0.5);
    const amplitude = 0.54 * (4 / n) ** 0.81;
    for (let y = 0; y < h; y++) {
      const v = (y * n) / h,
        iy = Math.floor(v),
        row = iy * n,
        next = ((iy + 1) % n) * n;
      let fy = v - iy;
      fy *= fy * (3 - 2 * fy);
      for (let x = 0; x < w; x++) {
        const u = (x * n) / w,
          a = Math.floor(u),
          b = (a + 1) % n;
        let fx = u - a;
        fx *= fx * (3 - 2 * fx);
        const low = grid[row + a] * (1 - fx) + grid[row + b] * fx;
        const high = grid[next + a] * (1 - fx) + grid[next + b] * fx;
        field[y * w + x] += amplitude * (low + (high - low) * fy);
      }
    }
  }
  const paint = c.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    paint.data[i * 4] = 128 + field[i] * 459;
    paint.data[i * 4 + 1] = 126 + (field[i] - field[(i + 5 * w + 3) % field.length]) * 1083;
    paint.data[i * 4 + 2] = r() > 0.997 ? r() * 255 : 0;
    paint.data[i * 4 + 3] = 255;
  }
  c.putImageData(paint, 0, 0);
}
// The towns are laid out on a 180 m grid. Smooth weights overlap in
// both directions, including the corners crossed by diagonal flight paths.
const tone = (hex, scale = 1) => new T.Color(hex).multiplyScalar(scale);
const climates = [
  {
    // Hearthvale — green pastoral village (preserves #ffcf87 sun and #5b7cfa / #2b2438 hemi)
    zenith: tone(0x1e4fae, 0.96),
    mid: tone(0x4a82c8, 1.02),
    horizon: tone(0xe8b882, 1.14),
    fog: tone(0x87a3ba),
    nightFog: tone(0x253d6e),
    sun: tone(0xffcf87),
    nightSun: tone(0x95b9ff),
    hemiSky: tone(0x5b7cfa),
    hemiGround: tone(0x2b2438),
    nightSky: tone(0x89aeff),
    nightGround: tone(0x554578),
    fill: tone(0xfce0b6),
    nightFill: tone(0x6e91d6),
    cloudDark: tone(0x4a5d8a, 0.92),
    cloudLight: tone(0xffdfba, 1.3),
    rim: tone(0xffbe78, 1.04),
    halo: tone(0xf29f56, 0.82),
    ridgeFar: tone(0x4b6596, 0.95),
    ridgeNear: tone(0x193740, 0.92),
    ridgeCap: tone(0xf2e7da, 1.02),
    nightZenith: tone(0x07112e),
    nightHorizon: tone(0x23447d, 1.08),
    density: 0.0082,
    sunPower: 3.24,
    hemiPower: 2.32,
    fillPower: 1.36,
    snow: 0.85,
    cover: 0,
    mist: 0.36,
    stars: 0,
  },
  {
    // Amberwood — gold autumn with cooler slate-cerulean depth
    zenith: tone(0x183c8e, 0.94),
    mid: tone(0x3d6ca6, 0.98),
    horizon: tone(0xf09340, 1.24),
    fog: tone(0x667fa6),
    nightFog: tone(0x21355c),
    sun: tone(0xffbf68),
    nightSun: tone(0xa4bcff),
    hemiSky: tone(0x4d78e6),
    hemiGround: tone(0x302030),
    nightSky: tone(0x6e91e8),
    nightGround: tone(0x382848),
    fill: tone(0xf0c99c),
    nightFill: tone(0x6b88cc),
    cloudDark: tone(0x394773, 0.9),
    cloudLight: tone(0xffca85, 1.36),
    rim: tone(0xff9d42, 1.14),
    halo: tone(0xef7a26, 0.92),
    ridgeFar: tone(0x3b5387, 0.95),
    ridgeNear: tone(0x152840, 0.94),
    ridgeCap: tone(0xf6cea6, 1.0),
    nightZenith: tone(0x08102b),
    nightHorizon: tone(0x283e6e, 1.06),
    density: 0.009,
    sunPower: 3.34,
    hemiPower: 2.22,
    fillPower: 1.34,
    snow: 0.78,
    cover: 0.018,
    mist: 0.48,
    stars: 0,
  },
  {
    // Mistfen — dusk cool teal marsh
    zenith: tone(0x0c2c3d, 0.92),
    mid: tone(0x1d5661, 0.96),
    horizon: tone(0x58a2a1, 1.06),
    fog: tone(0x45747b),
    nightFog: tone(0x16333b),
    sun: tone(0xbbe6df),
    nightSun: tone(0x7ad0d4),
    hemiSky: tone(0x3ea2aa),
    hemiGround: tone(0x15272d),
    nightSky: tone(0x3d99a1),
    nightGround: tone(0x13262c),
    fill: tone(0x94cdd0),
    nightFill: tone(0x529ba1),
    cloudDark: tone(0x163843, 0.92),
    cloudLight: tone(0x8ed3ce, 1.18),
    rim: tone(0x6dc8c3, 0.92),
    halo: tone(0x5ab7b3, 0.72),
    ridgeFar: tone(0x25535c, 0.94),
    ridgeNear: tone(0x0b232a, 0.94),
    ridgeCap: tone(0x9ad0ce, 0.86),
    nightZenith: tone(0x04151e),
    nightHorizon: tone(0x1b4852, 1.04),
    density: 0.0118,
    sunPower: 2.38,
    hemiPower: 2.14,
    fillPower: 1.24,
    snow: 0.4,
    cover: 0.052,
    mist: 0.66,
    stars: 0.08,
  },
  {
    // The Ash March — fiery smoldering volcanic frontier
    zenith: tone(0x26121c, 0.95),
    mid: tone(0x612628, 0.98),
    horizon: tone(0xf05822, 1.34),
    fog: tone(0x73433b),
    nightFog: tone(0x381b1c),
    sun: tone(0xff9c59),
    nightSun: tone(0xd98a73),
    hemiSky: tone(0xc8634b),
    hemiGround: tone(0x241217),
    nightSky: tone(0x9c483d),
    nightGround: tone(0x221016),
    fill: tone(0xe89872),
    nightFill: tone(0x9e5c4e),
    cloudDark: tone(0x28161c, 0.94),
    cloudLight: tone(0xff7b38, 1.35),
    rim: tone(0xff591c, 1.26),
    halo: tone(0xea4715, 1.04),
    ridgeFar: tone(0x5c2828, 0.96),
    ridgeNear: tone(0x1d0e13, 0.96),
    ridgeCap: tone(0xff7632, 1.12),
    nightZenith: tone(0x14080e),
    nightHorizon: tone(0x6b2517, 1.12),
    density: 0.0104,
    sunPower: 3.14,
    hemiPower: 1.98,
    fillPower: 1.26,
    snow: 0.58,
    cover: 0.062,
    mist: 0.52,
    stars: 0.04,
  },
  {
    // Violet Reach — deep velvety plum violet
    zenith: tone(0x21124b, 0.95),
    mid: tone(0x50307b, 0.98),
    horizon: tone(0xc66aa6, 1.18),
    fog: tone(0x664e85),
    nightFog: tone(0x281a47),
    sun: tone(0xf6c2e6),
    nightSun: tone(0xc49eff),
    hemiSky: tone(0x8a69ef),
    hemiGround: tone(0x221533),
    nightSky: tone(0x8662e6),
    nightGround: tone(0x24143b),
    fill: tone(0xd7b5ef),
    nightFill: tone(0x7f63ba),
    cloudDark: tone(0x301d52, 0.92),
    cloudLight: tone(0xe9a3db, 1.28),
    rim: tone(0xd874c7, 1.08),
    halo: tone(0xc65bb7, 0.86),
    ridgeFar: tone(0x4d3473, 0.95),
    ridgeNear: tone(0x1b1031, 0.95),
    ridgeCap: tone(0xe2c7f4, 0.98),
    nightZenith: tone(0x0d0724),
    nightHorizon: tone(0x492973, 1.1),
    density: 0.0098,
    sunPower: 2.86,
    hemiPower: 2.16,
    fillPower: 1.28,
    snow: 0.72,
    cover: 0.024,
    mist: 0.5,
    stars: 0.16,
  },
  {
    // Frostcrown — crisp glacial alpine
    zenith: tone(0x13449a, 0.95),
    mid: tone(0x3e83c8, 1.0),
    horizon: tone(0xb9e3f7, 1.14),
    fog: tone(0x8eb8d3),
    nightFog: tone(0x1f3d61),
    sun: tone(0xfff0d8),
    nightSun: tone(0xaad4ff),
    hemiSky: tone(0x62a5ff),
    hemiGround: tone(0x1c3350),
    nightSky: tone(0x70b4ff),
    nightGround: tone(0x1a304d),
    fill: tone(0xd1e8ff),
    nightFill: tone(0x6ca2d9),
    cloudDark: tone(0x436c9d, 0.92),
    cloudLight: tone(0xf2fbff, 1.28),
    rim: tone(0xc7edff, 1.04),
    halo: tone(0x98d3f4, 0.78),
    ridgeFar: tone(0x4573a5, 0.96),
    ridgeNear: tone(0x143149, 0.95),
    ridgeCap: tone(0xf3faff, 1.1),
    nightZenith: tone(0x06132b),
    nightHorizon: tone(0x25537a, 1.1),
    density: 0.0066,
    sunPower: 2.76,
    hemiPower: 2.16,
    fillPower: 1.2,
    snow: 1.36,
    cover: -0.034,
    mist: 0.3,
    stars: 0.05,
  },
];

// Clamp to the ring of outer towns so the total influence is always one,
// including at the four corners of the playable map.
export function regionWeight(region, x, z, radius) {
  const axis = (d) => 1 - T.MathUtils.smoothstep(Math.abs(d), 90 - radius, 90 + radius);
  return axis(T.MathUtils.clamp(x, 0, 360) - region.x) * axis(T.MathUtils.clamp(z, -180, 0) - region.z);
}

export const skyBlendRadius = 42;
function regionalLight(scene, { sky, sun, hemi, fill }) {
  const u = sky.material.uniforms;
  const weights = new Float32Array(zones.length);
  let dusk, lastTime;
  const blendColor = (target, dayKey, nightKey, n) => {
    let r = 0,
      g = 0,
      b = 0;
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i];
      if (w <= 0) continue;
      const c = climates[i],
        d = c[dayKey],
        m = c[nightKey];
      r += (d.r + (m.r - d.r) * n) * w;
      g += (d.g + (m.g - d.g) * n) * w;
      b += (d.b + (m.b - d.b) * n) * w;
    }
    target.setRGB(r, g, b);
  };
  return (player, yaw, { night: dark, time, altitude }) => {
    const dt = lastTime === undefined ? 0 : Math.max(0, time - lastTime);
    lastTime = time;
    u.clock.value = time;
    u.altitude.value = altitude || 0;
    const goal = Number(Boolean(dark));
    dusk = dusk === undefined ? goal : dusk + (goal - dusk) * (1 - Math.exp(-dt * 14));
    if (Math.abs(goal - dusk) < 0.001) dusk = goal;
    const n = dusk;
    u.night.value = n;
    let density = 0,
      sunPower = 0,
      hemiPower = 0,
      fillPower = 0,
      snow = 0,
      cover = 0,
      mist = 0,
      stars = 0;
    for (const region of zones) {
      const i = region.id;
      const w = regionWeight(region, player.x, player.z, skyBlendRadius);
      weights[i] = w;
      if (w <= 0) continue;
      const c = climates[i];
      density += w * c.density;
      sunPower += w * c.sunPower;
      hemiPower += w * c.hemiPower;
      fillPower += w * c.fillPower;
      snow += w * c.snow;
      cover += w * c.cover;
      mist += w * c.mist;
      stars += w * c.stars;
    }
    blendColor(u.zenith.value, 'zenith', 'nightZenith', n);
    blendColor(u.horizon.value, 'horizon', 'nightHorizon', n);
    blendColor(u.mistTint.value, 'fog', 'nightFog', n);
    blendColor(sun.color, 'sun', 'nightSun', n);
    blendColor(hemi.color, 'hemiSky', 'nightSky', n);
    blendColor(hemi.groundColor, 'hemiGround', 'nightGround', n);
    blendColor(fill.color, 'fill', 'nightFill', n);

    blendColor(u.midSky.value, 'mid', 'nightHorizon', n * 0.88);
    u.midSky.value.lerp(u.zenith.value, n * 0.46);
    blendColor(u.cloudDark.value, 'cloudDark', 'nightZenith', n * 0.82);
    blendColor(u.cloudLight.value, 'cloudLight', 'nightSky', n * 0.78);
    u.cloudLight.value.multiplyScalar(1 - 0.56 * n);
    blendColor(u.rimTint.value, 'rim', 'nightHorizon', n * 0.8);
    u.rimTint.value.multiplyScalar(1 - 0.45 * n);
    blendColor(u.haloTint.value, 'halo', 'nightSky', n * 0.86);
    u.haloTint.value.multiplyScalar(1 - 0.48 * n);
    blendColor(u.ridgeFar.value, 'ridgeFar', 'nightFog', n * 0.84);
    blendColor(u.ridgeNear.value, 'ridgeNear', 'nightZenith', n * 0.78);
    blendColor(u.ridgeCap.value, 'ridgeCap', 'nightSky', n * 0.72);
    u.ridgeCap.value.multiplyScalar(1 - 0.52 * n);

    u.snowAmount.value = snow;
    u.cloudCover.value = cover;
    u.valleyMist.value = mist * (1 + 0.18 * n);
    u.starlight.value = stars * (1 - n) + 2.15 * n;

    scene.fog.color.copy(u.mistTint.value);
    const flightClear = 1 - 0.18 * Math.min(1, (u.altitude.value || 0) / 36);
    scene.fog.density = density * (1 + 0.24 * n) * flightClear;
    hemi.intensity = hemiPower + (1.04 - hemiPower) * n;
    sun.intensity = sunPower + (1.46 - sunPower) * n;

    // The fill follows a fraction of the orbit, including the flight camera.
    fill.intensity = fillPower + (0.68 - fillPower) * n;
    fill.position.set(22 - Math.sin(yaw) * 11, 18, 54 + Math.cos(yaw) * 11);
  };
}

export function atmosphere(scene) {
  const ridge = layer(4096, 384, mountains);
  const mist = layer(512, 512, weather);
  mist.wrapT = T.RepeatWrapping;
  scene.userData.skyTextures = [ridge, mist];
  const sky = new T.Mesh(
    new T.SphereGeometry(248, 48, 24),
    new T.ShaderMaterial({
      uniforms: {
        clock: { value: 0 },
        night: { value: 0 },
        altitude: { value: 0 },
        snowAmount: { value: 0.85 },
        cloudCover: { value: 0 },
        valleyMist: { value: 0.36 },
        starlight: { value: 0 },
        zenith: { value: new T.Color() },
        midSky: { value: new T.Color() },
        horizon: { value: new T.Color() },
        mistTint: { value: new T.Color() },
        cloudDark: { value: new T.Color() },
        cloudLight: { value: new T.Color() },
        rimTint: { value: new T.Color() },
        haloTint: { value: new T.Color() },
        ridgeFar: { value: new T.Color() },
        ridgeNear: { value: new T.Color() },
        ridgeCap: { value: new T.Color() },
        ridge: { value: ridge },
        mist: { value: mist },
      },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
      varying vec3 ray;
      uniform sampler2D ridge,mist;
      uniform float night,clock,altitude,snowAmount,cloudCover,valleyMist,starlight;
      uniform vec3 zenith,midSky,horizon,mistTint,cloudDark,cloudLight,rimTint,haloTint,ridgeFar,ridgeNear,ridgeCap;
      // Longitude wraps at the back of the dome. Derivatives there must
      // use the short distance across the seam for mip selection.
      vec4 panorama(sampler2D imageMap,vec2 uv){
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=round(dx.x);
        dy.x-=round(dy.x);
        return textureGrad(imageMap,uv,dx,dy);
      }
      void main(){
        // Look down into a second layer of valleys from the flight route.
        vec3 d=normalize(normalize(ray)+vec3(0.,altitude*.0084,0.));
        float u=atan(d.x,-d.z)*.15915494+.5;
        float h=max(d.y,0.);
        float lowBand=1.-smoothstep(.014,.25,h);
        float highBand=smoothstep(.11,.70,h);
        vec3 col=mix(midSky,zenith,highBand);
        col=mix(col,horizon,lowBand*lowBand);
        vec3 sunDir=normalize(vec3(-.18,.229,-1.));
        float sun=distance(d,sunDir);
        float halo=exp(-sun*4.8);
        float sunward=pow(max(dot(d.xz,vec2(-.17715,-.98418)),0.),3.);
        col+=haloTint*sunward*(1.-smoothstep(.0,.42,h))*.18;
        vec2 wind=vec2(u*5.,h*2.6);
        vec3 a=panorama(mist,wind+vec2(clock*.0028,.13)).rgb;
        vec2 b=panorama(mist,wind*2.+vec2(clock*.0048,.04)).rg;
        float density=.82*a.r+.18*b.r+cloudCover;
        float veil=smoothstep(.01,.085,h)*(1.-smoothstep(.67,.96,h));
        float cloud=smoothstep(.43,.545,density)*veil;
        float light=clamp(.32+a.g*.62+b.g*.19-.53*(density-cloudCover),0.,1.);
        vec3 tint=mix(cloudDark,cloudLight,smoothstep(.04,.96,light*light+halo*.24));
        col=mix(col,tint,cloud*.85);
        float rim=(1.-smoothstep(.0,.044,abs(density-.482)))*veil;
        col+=rimTint*rim*(.15+halo*.88);
        float disk=1.-smoothstep(.0315,.034,sun);
        float eclipse=smoothstep(.028,.03,distance(d,normalize(vec3(-.165,.241,-1.))));
        float stars=panorama(mist,vec2(u*3.,h*.71)).b;
        col+=starlight*(1.-cloud)*smoothstep(.075,.42,h)*stars;
        col+=haloTint*(halo*.86+exp(-sun*14.)*.34)*(1.-cloud*.38);
        col+=mix(vec3(4.6,3.42,1.86),vec3(3.1,3.55,4.5),night)*disk*mix(1.,eclipse,night)*(1.-cloud*.52);
        vec4 peak=panorama(ridge,vec2(u,.17+d.y*2.68));
        float window=smoothstep(.855,.974,peak.b);
        float cap=clamp(peak.b*1.2,0.,1.)*(1.-window);
        float alpine=smoothstep(.56,.92,peak.g)*smoothstep(.034,.096,d.y)*max(0.,snowAmount-1.);
        float snowMask=clamp(cap*min(snowAmount,1.12)+alpine*.74,0.,1.);
        vec3 stone=mix(ridgeFar,ridgeNear,peak.r);
        stone*=.44+1.18*peak.g;
        stone=mix(stone,ridgeCap*(.62+.52*peak.g),snowMask);
        float trough=(1.-smoothstep(-.012,.076+.036*(1.-peak.r),d.y))*(.34+.66*(1.-peak.r));
        stone=mix(stone,mix(mistTint,horizon,.18),clamp(trough*valleyMist,0.,.82));
        stone+=vec3(1.04,.52,.13)*window*(.34+.98*night);
        col=mix(col,stone,peak.a);
        // The ground recedes below the rider. Carry the same fog color up
        // the skyline until the valley and the distant ridge meet in haze.
        float lift=clamp(altitude/36.,0.,1.);
        float low=1.-smoothstep(-.076+.142*lift,.072+.108*lift,d.y);
        col=mix(col,mistTint,low);
        gl_FragColor=vec4(col,1.);
      }
    `,
    }),
  );
  sky.renderOrder = 100;
  const hemi = new T.HemisphereLight(0x5b7cfa, 0x2b2438, 2.32);
  const sun = new T.DirectionalLight(0xffcf87, 3.24);
  const fill = new T.DirectionalLight(0xfce0b6, 1.36);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 760 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 8, far: 168 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.00018;
  sun.shadow.radius = 2;
  scene.fog = new T.FogExp2(0x87a3ba, 0.0082);
  scene.add(sky, sun, sun.target, fill, fill.target, hemi);
  return { sky, sun, lighting: regionalLight(scene, { sky, sun, hemi, fill }) };
}
