// Painted surfaces for the dungeon interiors. Every wall, statue and banner samples one texture array,
// so a whole room of different materials still draws in a single call.
import * as T from './lib/three.module.min.js';
import { canvasOf } from './gallery.js';
import { random } from './realm.js';

const size = 512;
// A material is a layer of the array, the metres one tile covers, a tint and how much it shines.
const surface = (layer, metres, tint = 0xffffff, gloss = 0) => ({ layer, metres, tint, gloss });
export const paint = {
  castle: surface(0, 3.4),
  slab: surface(1, 4),
  carved: surface(2, 2.6, 0x756c96),
  basalt: surface(3, 4.4),
  basaltSlab: surface(4, 4),
  steel: surface(5, 1.9, 0xffffff, 0.7),
  timber: surface(6, 2.1),
  crest: surface(7, 1),
  crimson: surface(8, 1),
  ice: surface(9, 5, 0xffffff, 0.6),
  iceSlab: surface(10, 8, 0xffffff, 0.8),
  lava: surface(11, 5),
  gilt: surface(12, 1, 0xffffff, 0.8),
  web: surface(13, 1),
  relief: surface(14, 1),
  frost: surface(15, 1),
};
const tinted = (base, tint, gloss = base.gloss, metres = base.metres) => ({ ...base, tint, gloss, metres });
// The neutral plaster brushwork takes any colour: bone, wax, bronze, iron or snow.
export const daub = (tint, gloss = 0, metres = 1.6) => tinted(paint.carved, tint, gloss, metres);
export const dye = (base, tint) => tinted(base, tint);

const tile = (col, row) => [col / 3 + 0.004, row / 3 + 0.004, 1 / 3 - 0.008, 1 / 3 - 0.008];
const swatches = {
  castle: tile(2, 0),
  bark: tile(0, 1),
  plaster: tile(2, 1),
  steel: tile(0, 2),
  cloak: tile(1, 2),
};
function blank() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas.getContext('2d', { willReadFrequently: true });
}
const read = (name) => {
  const c = blank();
  c.drawImage(canvasOf('materials', swatches[name], size, size), 0, 0);
  return c;
};
const hex = (h) => [h >> 16, (h >> 8) & 255, h & 255];
// Repaint a picture through a palette ordered from its shadows to its highlights.
// `low` and `high` are the brightness values which reach the two ends.
function palette(source, low, high, colours) {
  const from = source.getImageData(0, 0, size, size),
    out = blank(),
    to = out.createImageData(size, size);
  const ramp = Array.from({ length: 256 }, (_, i) => {
    const v = Math.min(0.9999, Math.max(0, (i / 255 - low) / (high - low))) * (colours.length - 1);
    const k = Math.floor(v),
      a = hex(colours[k]),
      b = hex(colours[k + 1]);
    return a.map((c, j) => c + (b[j] - c) * (v - k));
  });
  for (let i = 0; i < from.data.length; i += 4) {
    const d = from.data,
      v = Math.round(d[i] * 0.33 + d[i + 1] * 0.5 + d[i + 2] * 0.17);
    to.data.set(ramp[v], i);
    to.data[i + 3] = d[i + 3];
  }
  out.putImageData(to, 0, 0);
  return out;
}
// Let some of the original pigment back through: moss, lichen and warm flecks.
function over(base, original, strength) {
  base.globalAlpha = strength;
  base.drawImage(original.canvas, 0, 0);
  base.globalAlpha = 1;
  return base;
}
// Large worn paving, cut from the plaster painting so each stone keeps real brushwork.
function paving(plaster, seed) {
  const c = blank(),
    roll = random(seed);
  c.fillStyle = '#1b1b1b';
  c.fillRect(0, 0, size, size);
  let y = 0;
  for (const tall of [148, 108, 142, 114]) {
    let x = -roll() * 90;
    const end = x + size;
    while (x < end - 1) {
      let wide = 104 + roll() * 92;
      if (end - x - wide < 84) wide = end - x;
      const shade = 0.62 + roll() * 0.34,
        nicks = Array.from({ length: 8 }, () => 3 + roll() * 6),
        [ox, oy] = [roll() * size, roll() * size],
        crack = roll() < 0.42 && [roll(), roll(), roll()];
      for (const wrap of [0, size]) stone(x + wrap, y, wide, tall, shade, nicks, ox, oy, crack);
      x += wide;
    }
    y += tall;
  }
  function stone(x, y, w, h, shade, n, ox, oy, crack) {
    const l = x + 3,
      r = x + w - 3,
      t = y + 3,
      b = y + h - 3;
    const outline = [
      [l + n[0], t],
      [r - n[1], t],
      [r, t + n[2]],
      [r, b - n[3]],
      [r - n[4], b],
      [l + n[5], b],
      [l, b - n[6]],
      [l, t + n[7]],
    ];
    const trace = () => {
      c.beginPath();
      for (const p of outline) c.lineTo(...p);
      c.closePath();
    };
    c.save();
    trace();
    c.clip();
    c.translate(-ox, -oy);
    c.fillStyle = plaster;
    c.fillRect(x + ox, y + oy, w, h);
    c.translate(ox, oy);
    c.fillStyle = 'rgba(0,0,0,' + (1 - shade) + ')';
    c.fillRect(x, y, w, h);
    // Light falls from the upper left, as it does across the painted masonry.
    const wash = c.createLinearGradient(x, y, x + w * 0.4, y + h);
    wash.addColorStop(0, 'rgba(255,255,255,.2)');
    wash.addColorStop(0.5, 'rgba(255,255,255,0)');
    wash.addColorStop(1, 'rgba(0,0,0,.24)');
    c.fillStyle = wash;
    c.fillRect(x, y, w, h);
    c.lineJoin = 'round';
    for (const [dx, dy, style, width] of [
      [-2, -3, 'rgba(0,0,0,.34)', 9],
      [2, 3, 'rgba(255,255,255,.26)', 5],
    ]) {
      c.save();
      c.translate(dx, dy);
      trace();
      c.strokeStyle = style;
      c.lineWidth = width;
      c.stroke();
      c.restore();
    }
    if (crack) {
      const cx = x + w * (0.25 + crack[0] * 0.5);
      for (const [shift, style] of [
        [0, 'rgba(0,0,0,.7)'],
        [2.5, 'rgba(255,255,255,.3)'],
      ]) {
        c.beginPath();
        c.moveTo(cx + shift, y);
        c.lineTo(cx - 12 + crack[1] * 24 + shift, y + h * 0.3);
        c.lineTo(cx + 14 - crack[2] * 30 + shift, y + h * 0.62);
        c.lineTo(cx + 4 + shift, y + h * 0.8);
        c.strokeStyle = style;
        c.lineWidth = 3;
        c.stroke();
      }
    }
    c.restore();
  }
  return c;
}
// Masonry seen through a thick skin of ice.
function glacier(castle, plaster) {
  const c = palette(castle, 0.08, 0.86, [0x0b0c2e, 0x17275f, 0x255592, 0x4c93c0, 0xc8f3ff]);
  return over(
    c,
    palette(plaster, 0.45, 0.95, [0xe9fcff, 0x4a8fc4, 0x1d3f86, 0x1a2f70, 0x2a62a4, 0x9fe0f2]),
    0.52,
  );
}
// Black lake ice: the plaster's cracks turn white, with a few long fractures running through.
function lakeIce(plaster) {
  const c = palette(plaster, 0.42, 0.94, [0xb9ecff, 0x3a82c4, 0x14397c, 0x0d2662, 0x15408a, 0x3178bb]),
    roll = random(73);
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    const start = [roll() * size, roll() * size],
      heading = roll() * 6.3,
      path = [start];
    for (let k = 0; k < 13; k++) {
      const [x, y] = path.at(-1),
        a = heading + (roll() - 0.5) * 2.1;
      path.push([x + Math.cos(a) * 21, y + Math.sin(a) * 21]);
    }
    for (const [width, style] of [
      [9, 'rgba(120,200,240,.12)'],
      [2.6, 'rgba(170,228,255,.4)'],
      [1, 'rgba(244,254,255,.7)'],
    ])
      for (const ox of [-size, 0, size])
        for (const oy of [-size, 0, size]) {
          c.beginPath();
          for (const [x, y] of path) c.lineTo(x + ox, y + oy);
          c.lineWidth = width;
          c.strokeStyle = style;
          c.stroke();
        }
  }
  return c;
}
// Moth-eaten edges. Transparent pixels keep their colour so the blended fringe stays rich.
function tattered(source, seed) {
  const roll = random(seed),
    c = blank();
  c.drawImage(source.canvas, 0, 0);
  c.globalCompositeOperation = 'destination-out';
  for (let x = 0; x < size; ) {
    const w = 16 + roll() * 46,
      h = 24 + roll() ** 2 * 170;
    c.beginPath();
    c.moveTo(x - 6, size);
    c.lineTo(x + w * 0.35, size - h);
    c.lineTo(x + w * 0.6, size - h * 0.55);
    c.lineTo(x + w + 6, size);
    c.fill();
    x += w;
  }
  for (let i = 0; i < 13; i++) {
    c.beginPath();
    const x = roll() * size,
      y = size * (0.35 + roll() * 0.6),
      r = 4 + roll() * 15;
    for (let k = 0; k < 7; k++) {
      const a = (k * Math.PI * 2) / 7,
        d = r * (0.5 + roll());
      c.lineTo(x + Math.cos(a) * d * 0.6, y + Math.sin(a) * d * 1.7);
    }
    c.fill();
  }
  return c;
}
function cobweb() {
  const c = blank(),
    roll = random(61);
  c.strokeStyle = '#dfe6ff';
  c.lineCap = 'round';
  // Spokes fan out of the top left corner with sagging threads between them.
  const spokes = Array.from({ length: 9 }, (_, i) => [(i / 8) * Math.PI * 0.5, 350 + roll() * 150]);
  for (const [a, r] of spokes) {
    c.lineWidth = 3.4;
    c.globalAlpha = 0.8;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    c.stroke();
  }
  for (let k = 1; k < 11; k++)
    for (let i = 0; i < 8; i++) {
      if (roll() < 0.13) continue;
      const [a, ra] = spokes[i],
        [b, rb] = spokes[i + 1],
        u = (k / 11) ** 1.15,
        sag = 0.84;
      c.lineWidth = 2.2;
      c.globalAlpha = 0.75 - u * 0.4;
      c.beginPath();
      c.moveTo(Math.cos(a) * ra * u, Math.sin(a) * ra * u);
      const m = (a + b) / 2,
        r = ((ra + rb) / 2) * u * sag;
      c.quadraticCurveTo(Math.cos(m) * r, Math.sin(m) * r, Math.cos(b) * rb * u, Math.sin(b) * rb * u);
      c.stroke();
    }
  const haze = c.createRadialGradient(0, 0, 0, 0, 0, 400);
  haze.addColorStop(0, 'rgba(214,222,255,.6)');
  haze.addColorStop(1, 'rgba(214,222,255,0)');
  c.globalAlpha = 0.6;
  c.fillStyle = haze;
  c.fillRect(0, 0, size, size);
  return c;
}
// The gold scrollwork along the cloak's border, turned on its side as a strip of metal inlay.
function scrollwork(cloak) {
  const c = blank();
  c.rotate(-Math.PI / 2);
  c.drawImage(cloak.canvas, size * 0.004, 0, size * 0.122, size, -size, 0, size, size);
  return c;
}
// Lava is painted as cooled plates floating on light. The gaps between the flagstones become the glow.
function molten() {
  // Painted at half size: it is always in motion.
  const side = size / 2,
    c = blank();
  c.drawImage(canvasOf('materials', tile(2, 1), side, side), 0, 0);
  const pixels = c.getImageData(0, 0, side, side),
    roll = random(77);
  const seeds = Array.from({ length: 26 }, () => [roll() * side, roll() * side, roll()]);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const i = (y * side + x) * 4,
        grain = pixels.data[i + 1] / 255;
      const wx = x + 8 * Math.sin((y * Math.PI * 6) / side) + grain * 23,
        wy = y + 8 * Math.sin((x * Math.PI * 4) / side) + grain * 20;
      let near = 1e9,
        next = 1e9,
        crust = 0;
      for (const [sx, sy, tone] of seeds) {
        let dx = Math.abs(wx - sx) % side,
          dy = Math.abs(wy - sy) % side;
        dx = Math.min(dx, side - dx);
        dy = Math.min(dy, side - dy);
        const d = Math.hypot(dx, dy);
        if (d < near) {
          next = near;
          near = d;
          crust = tone;
        } else if (d < next) next = d;
      }
      const heat = Math.max(0, 1 - (next - near) / (15 + crust * 22)) ** 0.8;
      const v = Math.min(255, 255 * (heat * 0.94 + 0.13 * grain * (1 - heat)));
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v;
      pixels.data[i + 3] = 255;
    }
  c.putImageData(pixels, 0, 0);
  c.drawImage(c.canvas, 0, 0, side, side, 0, 0, size, size);
  return palette(c, 0.03, 0.97, [0x160a10, 0x3d0f16, 0xa3200a, 0xee4a06, 0xff8a14, 0xffd45a]);
}
function layers() {
  const castle = read('castle'),
    plaster = read('plaster'),
    cloak = read('cloak'),
    steel = read('steel'),
    scroll = scrollwork(cloak);
  const brush = blank().createPattern(
    palette(plaster, 0.4, 0.95, [0x3a3a3a, 0xa8a8a8, 0xffffff]).canvas,
    'repeat',
  );
  const crest = (colours, low = 0.08, high = 0.72) => palette(cloak, low, high, colours);
  return [
    over(palette(castle, 0.1, 0.76, [0x0f0c1c, 0x332c58, 0x5f568a, 0x9088ae, 0xd6c4bb]), castle, 0.5),
    palette(paving(brush, 41), 0.06, 0.92, [0x0f0d1c, 0x322e57, 0x5e5889, 0x9189ab, 0xdcc9b6]),
    palette(plaster, 0.38, 0.94, [0x6d6d6d, 0xc4c4c4, 0xffffff]),
    palette(castle, 0.1, 0.8, [0x09070d, 0x211b28, 0x3f3540, 0x64525a, 0xa27c72]),
    palette(paving(brush, 57), 0.06, 0.92, [0x0b070b, 0x241c26, 0x4c3f49, 0x826c69, 0xd9a27e]),
    steel,
    read('bark'),
    tattered(cloak, 12),
    tattered(crest([0x20040c, 0x6e0d1c, 0xb82a1e, 0xf5b04a, 0xffe7a0]), 23),
    glacier(castle, plaster),
    lakeIce(plaster),
    molten(),
    palette(scroll, 0.1, 0.8, [0x1a0f1c, 0x5b2f1d, 0xbf7a26, 0xf6c04a, 0xfff0b0]),
    cobweb(),
    crest([0x3a3a3a, 0x7a7a7a, 0xc4c4c4, 0xffffff]),
    tattered(crest([0x0a1f55, 0x1a4f9c, 0x57a8dc, 0xd6f8ff, 0xffffff]), 34),
  ];
}
function pigments() {
  const all = layers(),
    data = new Uint8Array(size * size * 4 * all.length);
  all.forEach((c, i) => data.set(c.getImageData(0, 0, size, size).data, i * size * size * 4));
  const map = new T.DataArrayTexture(data, size, size, all.length);
  Object.assign(map, {
    colorSpace: T.SRGBColorSpace,
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
    magFilter: T.LinearFilter,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    anisotropy: 8,
    needsUpdate: true,
  });
  return map;
}

// Shared by every surface below. `sight` is the camera's distance from the hero.
export const mood = {
  clock: { value: 0 },
  sight: { value: 8 },
  sheen: { value: new T.Color() },
  haze: { value: 0.015 },
};
// Surfaces inside the cone from the camera to the hero dissolve, so no wall or pillar can hide a fight.
// Floors stay whole.
const dissolve = `
  float nearHero=1.-smoothstep(sight-1.1,sight-.2,vViewPosition.z);
  float middle=1.-smoothstep(1.8,3.,length(vViewPosition.xy*vec2(1.,.8))*sight/vViewPosition.z);
  // Nothing may loom right in front of the lens either.
  if(vRise>=.6) middle=max(nearHero*middle,1.-smoothstep(1.2,2.8,vViewPosition.z));
  else middle=0.;
  if(middle>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))+.01) discard;
`;
// Fittings leave with their wall once the camera is behind it.
const behind = `
  if(dot(plane.xyz,cameraPosition-vec3(modelMatrix[3].x,0.,modelMatrix[3].z))<plane.w) gl_Position=vec4(0.,0.,9.,1.);
`;
// Interiors ignore the sky's lamps. Firelight is baked per vertex, the moving lamps add their flicker,
// and the one directional shadow map still grounds the actors.
function interior(material, sway, glass) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mood);
    shader.vertexShader =
      `attribute vec4 paint;
      attribute vec3 bake;
      attribute vec4 plane;
      varying vec4 vPaint;
      varying vec3 vBake;
      varying float vRise;
      uniform float clock;
      ` +
      shader.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>' + behind).replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPaint=paint;
        vBake=bake;
        vRise=position.y;
        ${sway ? 'transformed+=normal*paint.w*(sin(clock*1.5+position.x+position.z+position.y*1.4)+.4*sin(clock*3.7+position.y*3.1+position.x*2.));' : ''}`,
      );
    shader.fragmentShader =
      `varying vec4 vPaint;
      varying vec3 vBake;
      varying float vRise;
      uniform float clock,sight;
      uniform vec3 sheen;
      ` +
      shader.fragmentShader
        .replace('#include <map_pars_fragment>', 'uniform mediump sampler2DArray map;')
        // Lambert shading leaves the shadow helper out.
        .replace('void main() {', T.ShaderChunk.shadowmask_pars_fragment + '\nvoid main() {')
        .replace('#include <clipping_planes_fragment>', dissolve)
        .replace(
          '#include <map_fragment>',
          `
          bool lava=vPaint.z>10.5&&vPaint.z<11.5;
          if(lava){
            float pace=clock*vPaint.w;
            vec2 bend=.035*vec2(sin(clock*.6+vPaint.y*9.),cos(clock*.5+vPaint.x*8.));
            vec3 slow=texture(map,vec3(vPaint.xy+bend-vec2(0.,pace),11.)).rgb;
            vec3 fast=texture(map,vec3(vPaint.yx*vec2(.63,-.71)+bend.yx+vec2(pace*.8,.37),11.)).rgb;
            vec3 heat=max(slow,fast*fast);
            totalEmissiveRadiance+=(heat*.85+heat*heat*1.25)*vBake*(.93+.09*sin(clock*2.1+vPaint.y*4.));
            diffuseColor.rgb=vec3(0.);
          } else diffuseColor*=texture(map,vPaint.xyz);
          // Glass keeps one opacity for a lake floor. Ice around a frozen guard is far clearer.
          ${glass ? 'if(vPaint.z<9.5) diffuseColor.a*=.36;' : ''}
        `,
        )
        .replace(
          '#include <lights_fragment_begin>',
          `
          vec3 eye=normalize(vViewPosition);
          float gloss=${sway ? '0.' : 'lava?0.:vPaint.w'};
          vec3 spill=vec3(0.),glint=vec3(0.);
          #if NUM_POINT_LIGHTS > 0
            IncidentLight lamp;
            for(int i=0;i<NUM_POINT_LIGHTS;i++){
              getPointLightInfo(pointLights[i],-vViewPosition,lamp);
              spill+=lamp.color*max(0.,dot(normal,lamp.direction));
              if(gloss>0.) glint+=lamp.color*pow(max(0.,dot(normal,normalize(lamp.direction+eye))),42.);
            }
          #endif
          float shade=mix(.36,1.,getShadowMask());
          vec3 glow=vBake*shade+spill*.085;
          reflectedLight.directDiffuse=diffuseColor.rgb*glow;
          if(gloss>0.){
            vec3 sky=reflect(-eye,normal);
            float up=dot(sky,viewMatrix[1].xyz);
            float rim=pow(1.-max(0.,dot(normal,eye)),3.);
            float band=smoothstep(-.15,.35,up)*(1.-.6*smoothstep(.45,.8,up));
            float worn=.3+dot(diffuseColor.rgb,vec3(.6));
            reflectedLight.directDiffuse+=gloss*worn*(sheen*(band*.5+rim)*(.35+.65*glow)+glint*.06);
          }
        `,
        )
        .replace('#include <lights_fragment_maps>', '')
        .replace('#include <lights_fragment_end>', '');
  };
  material.customProgramCacheKey = () => 'interior' + sway + glass;
  return material;
}
// Flames, haze, shafts of light and aurora. Vertices of the first two turn to face the camera.
const radiance = () =>
  new T.ShaderMaterial({
    uniforms: mood,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 reach;
      attribute vec3 tint;
      attribute vec2 kind;
      attribute vec4 plane;
      varying vec2 vAt;
      varying vec3 vTint;
      varying vec2 vKind;
      varying float vFade;
      uniform float haze,sight;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        if(kind.x<1.5){
          // A flame stands upright and only turns about its wick.
          vec2 upright=normalize(viewMatrix[1].xy+vec2(0.,.0001));
          vec2 side=kind.x<.5?vec2(upright.y,-upright.x):vec2(1.,0.);
          vec2 rise=kind.x<.5?viewMatrix[1].xy:vec2(0.,1.);
          eye.xy+=side*reach.x*reach.z+rise*reach.y*reach.w;
        }
        vAt=reach.xy;
        vTint=tint;
        vKind=kind;
        // Flames vanish along with the candle or brazier that hides the hero.
        float near=1.-smoothstep(sight-1.1,sight-.2,-eye.z);
        float middle=1.-smoothstep(1.8,3.,length(eye.xy*vec2(1.,.8))*sight/max(.1,-eye.z));
        float depth=length(eye.xyz)*haze;
        // Haze beside the lens would veil the whole picture.
        vFade=exp(-depth*depth)*(kind.x>.5&&kind.x<1.5?smoothstep(2.,11.,-eye.z):smoothstep(.5,2.5,-eye.z))*(1.-near*middle);
        gl_Position=projectionMatrix*eye;
        ${behind}
      }
    `,
    fragmentShader: `
      varying vec2 vAt;
      varying vec3 vTint;
      varying vec2 vKind;
      varying float vFade;
      uniform float clock;
      void main(){
        vec3 col;
        float t=clock+vKind.y;
        // Multisampling can carry a value just past the edge, where pow() would not be a number.
        float up=clamp(vAt.y,0.,1.);
        if(vKind.x<.5){
          float y=vAt.y;
          float x=vAt.x+y*(.2*sin(t*5.3+y*5.)+.13*sin(t*9.1+y*9.));
          float body=.7*pow(max(0.,1.-y),.72)*smoothstep(-.03,.2,y)*(1.+.16*sin(t*11.+y*13.+x*4.));
          float d=abs(x)/max(.001,body);
          float skin=1.-smoothstep(.62,1.,d);
          float core=1.-smoothstep(.0,.66,d+y*.5);
          col=(vTint*skin*(1.1-.35*y)+mix(vTint,vec3(1.),.62)*core*1.7)*(.93+.12*sin(t*13.));
        } else if(vKind.x<1.5){
          float r=dot(vAt,vAt);
          col=vTint*max(0.,exp(-r*3.2)-.041)*(.94+.07*sin(t*3.3));
        } else if(vKind.x<2.5){
          float side=1.-vAt.x*vAt.x;
          col=vTint*side*side*pow(up,1.4)*(.82+.18*sin(t*.5+vAt.x*7.));
        } else {
          float fold=.5+.5*sin(vAt.x*43.+sin(t*.31+vAt.x*11.)*2.6+t*.23);
          float ray=pow(fold,2.2)*.8+.2;
          float hem=smoothstep(0.,.14,up)*pow(1.-up,1.7);
          float ends=smoothstep(0.,.13,vAt.x)*smoothstep(1.,.87,vAt.x);
          col=mix(vTint,vTint.bgr*vec3(1.15,.55,1.),smoothstep(.15,.95,vAt.y+.2*sin(vAt.x*8.+t*.2)))*ray*hem*ends;
        }
        gl_FragColor=vec4(col*vFade,1.);
      }
    `,
  });
export function surfaces() {
  const map = pigments(),
    lambert = (options, sway, glass) =>
      interior(new T.MeshLambertMaterial({ map, vertexColors: true, ...options }), sway, glass);
  return {
    solid: lambert({}, false, false),
    // Still water and lake ice let the mirrored room show through.
    glass: lambert({ transparent: true, opacity: 0.66 }, false, true),
    cloth: lambert({ transparent: true, side: T.DoubleSide, depthWrite: false }, true, false),
    light: radiance(),
  };
}
