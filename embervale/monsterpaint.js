import * as T from './lib/three.module.min.js';
import { canvasOf, painting } from './gallery.js';
import { hash } from './carving.js';
import { localColour } from './wardrobe.js';

// Sixteen brushed surfaces share one texture, so a whole creature is a single draw.
// Most are the title painting's own brushwork, recoloured by brightness.
export const paint = {
  plate: 0,
  steel: 1,
  gold: 2,
  bone: 3,
  cloth: 4,
  banner: 5,
  fur: 6,
  bark: 7,
  rock: 8,
  magma: 9,
  ice: 10,
  leaf: 11,
  hide: 12,
  rust: 13,
  rune: 14,
  leather: 15,
};
const cell = 384;
const tile = (column, row, trim = 0.004) => [
  column / 3 + trim,
  row / 3 + trim,
  1 / 3 - 2 * trim,
  1 / 3 - 2 * trim,
];
const rgb = (hex) => [hex >> 16, (hex >> 8) & 255, hex & 255];

// Map the light and dark of a painting onto a new palette, dark to pale.
function recolour(canvas, palette) {
  const ctx = canvas.getContext('2d'),
    image = ctx.getImageData(0, 0, canvas.width, canvas.height),
    { data } = image;
  const value = new Float32Array(data.length / 4);
  for (let i = 0; i < value.length; i++)
    value[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  const sorted = Float32Array.from(value).sort(),
    low = sorted[Math.floor(sorted.length * 0.02)],
    high = sorted[Math.floor(sorted.length * 0.985)];
  const stops = palette.map(rgb);
  for (let i = 0; i < value.length; i++) {
    const u = Math.min(0.9999, Math.max(0, (value[i] - low) / (high - low))) * (stops.length - 1),
      k = Math.floor(u);
    for (let c = 0; c < 3; c++) data[i * 4 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * (u - k);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
const plaster = (palette, rect = tile(2, 1)) => recolour(canvasOf('materials', rect, cell, cell), palette);
const strokes = (ctx, count, draw) => {
  for (let i = 0; i < count; i++) {
    ctx.save();
    draw((n) => hash(i * 13.7 + n * 3.3), i);
    ctx.restore();
  }
};

// Broken cells with a bright or molten seam between them.
function shattered(canvas, cells, colour) {
  const ctx = canvas.getContext('2d'),
    image = ctx.getImageData(0, 0, cell, cell),
    { data } = image;
  const seeds = Array.from({ length: cells }, (_, i) => [
    hash(i + 0.3) * cell,
    hash(i + 71.9) * cell,
    hash(i + 9.1),
  ]);
  for (let y = 0; y < cell; y++)
    for (let x = 0; x < cell; x++) {
      const px = x + 9 * Math.sin(y * 0.061) + 4 * Math.sin(y * 0.23),
        py = y + 9 * Math.sin(x * 0.053) + 4 * Math.cos(x * 0.19);
      let a = 1e9,
        b = 1e9,
        face = 0,
        across = 0;
      for (const [sx, sy, id] of seeds) {
        const d = (px - sx) ** 2 + (py - sy) ** 2;
        if (d < a) {
          b = a;
          a = d;
          face = id;
          across = (px - sx + py - sy) / 60;
        } else if (d < b) b = d;
      }
      const i = (y * cell + x) * 4;
      colour(data, i, Math.sqrt(b) - Math.sqrt(a), face, across);
    }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function oakLeaf(ctx, length, inner, outer) {
  const edge = [
    [0, 0.05],
    [0.16, 0.1],
    [0.24, 0.27],
    [0.34, 0.15],
    [0.46, 0.36],
    [0.57, 0.18],
    [0.7, 0.31],
    [0.8, 0.13],
    [1, 0],
  ];
  const shade = ctx.createLinearGradient(0, 0, length, 0);
  shade.addColorStop(0, inner);
  shade.addColorStop(1, outer);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (const s of [1, -1]) {
    const run = s > 0 ? edge : [...edge].reverse();
    for (const [x, y] of run) ctx.lineTo(x * length, y * length * s * 0.9);
  }
  ctx.closePath();
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(66,14,18,.75)';
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,226,120,.3)';
  ctx.fillRect(0, -length * 0.4, length, length * 0.4);
  ctx.strokeStyle = 'rgba(255,220,130,.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-length * 0.1, 0);
  ctx.lineTo(length, 0);
  for (const x of [0.2, 0.42, 0.62])
    for (const s of [1, -1]) {
      ctx.moveTo(x * length, 0);
      ctx.lineTo((x + 0.14) * length, 0.24 * length * s);
    }
  ctx.stroke();
}

const recipes = {
  // The gilded panel sits dark and cold so the scrollwork carries the light.
  plate() {
    const canvas = canvasOf('materials', tile(0, 2), cell, cell),
      ctx = canvas.getContext('2d'),
      image = ctx.getImageData(0, 0, cell, cell),
      { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = data.subarray(i, i + 3),
        gilt = Math.min(1, Math.max(0, (r - b - 28) / 50)),
        v = (r + g + b) / 765,
        steel = [18 + 168 * v * v + 24 * v, 18 + 158 * v * v + 32 * v, 38 + 160 * v * v + 62 * v];
      for (let k = 0; k < 3; k++)
        data[i + k] = steel[k] + (Math.min(255, data[i + k] * 1.08) - steel[k]) * gilt;
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  },
  steel() {
    const canvas = plaster([0x23253a, 0x4b526b, 0x79839c, 0xa4aec2, 0xe4e8ee]),
      ctx = canvas.getContext('2d');
    strokes(ctx, 90, (r) => {
      ctx.globalAlpha = 0.12 + 0.3 * r(1);
      ctx.strokeStyle = r(2) > 0.45 ? '#e9f0ff' : '#1c1d30';
      ctx.lineWidth = 0.8 + 2.2 * r(3);
      ctx.translate(r(4) * cell, r(5) * cell);
      ctx.rotate(0.9 + r(6) * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(20 + 70 * r(7), 5);
      ctx.stroke();
    });
    return canvas;
  },
  gold: () => plaster([0x2e1012, 0x8a4212, 0xd98a18, 0xffc23c, 0xfff0a8]),
  bone: () => plaster([0x6b4238, 0xa87f5e, 0xdcbb88, 0xf4e0b2, 0xfffbe2]),
  cloth: () => plaster([0x40404c, 0x767482, 0xaaa6b0, 0xd8d3d6, 0xffffff], [0.385, 0.9, 0.062, 0.085]),
  // Grave cloth for the dead courts: a crowned skull in tarnished gold between two worked borders.
  banner() {
    const canvas = plaster([0x140a24, 0x2c1748, 0x4a2a72, 0x6e4698, 0x9468b8], [0.385, 0.9, 0.062, 0.085]),
      ctx = canvas.getContext('2d');
    const border = recolour(
      canvasOf('materials', [0.342, 0.672, 0.038, 0.322], 40, cell),
      [0x120820, 0x3a2030, 0x9a6420, 0xe8b048, 0xffe9a8],
    );
    ctx.drawImage(border, 0, 0);
    ctx.drawImage(border, cell - 40, 0);
    const half = [
      'M0 -30Q44 -32 48 6Q48 26 32 34L30 52L18 46L12 58L0 50Z',
      'M0 -40H46L58 -92L36 -66L24 -104L12 -70L0 -116Z',
      'M0 66L16 84L0 132Z',
      'M22 74Q52 66 66 34Q72 78 34 96Z',
    ];
    const holes = ['M8 4Q20 -8 34 4Q32 22 16 20Z', 'M0 22L7 36H0Z'];
    // Shadow, lit upper lip, then beaten gold cut from the same painting as every other fitting.
    const beaten = ctx.createPattern(recipes.gold(), 'repeat');
    for (const [drop, tone, line] of [
      [3, '#0a0414', 9],
      [-2, '#fff0b4', 0],
      [0, beaten, 0],
    ])
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cell / 2, cell * 0.48 + drop);
        ctx.scale(side * 1.05, 1.05);
        ctx.fillStyle = ctx.strokeStyle = tone;
        ctx.lineWidth = line;
        for (const d of half) {
          const path = new Path2D(d);
          if (line) ctx.stroke(path);
          ctx.fill(path);
        }
        ctx.fillStyle = '#1a0c2c';
        if (tone === beaten) for (const d of holes) ctx.fill(new Path2D(d));
        ctx.restore();
      }
    return canvas;
  },
  fur() {
    const canvas = plaster([0x3b3440, 0x5a4f5b, 0x7b6d73]),
      ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    strokes(ctx, 1500, (r, i) => {
      const y = ((i / 1500) * 1.15 - 0.1) * cell,
        light = r(1);
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle =
        light > 0.72 ? '#fff6e6' : light > 0.42 ? '#c3b4b0' : light > 0.18 ? '#87777f' : '#443949';
      ctx.lineWidth = 2 + 3.4 * r(2);
      ctx.beginPath();
      ctx.moveTo(r(3) * cell, y);
      ctx.quadraticCurveTo(r(3) * cell + 8, y + 16, r(3) * cell + 26 * (r(4) - 0.5), y + 28 + 24 * r(5));
      ctx.stroke();
    });
    return canvas;
  },
  bark: () =>
    recolour(
      canvasOf('materials', tile(0, 1), cell, cell),
      [0x1c1018, 0x4a2a24, 0x80513a, 0xb98658, 0xf0cf96],
    ),
  rock: () =>
    plaster([0x2a2438, 0x57506c, 0x86809c, 0xaba6ba, 0xdcd8df], [2 / 3 + 0.01, 1 / 3 + 0.01, 0.2, 0.2]),
  magma: () =>
    shattered(plaster([0x120b14, 0x2a1b22, 0x46303a, 0x6b4c4c]), 17, (d, i, seam, face) => {
      const hot = Math.max(0, 1 - seam / 8),
        warm = Math.max(0, 1 - seam / 26);
      const lit = [255, 60 + 190 * hot ** 1.5, 12 + 110 * hot ** 4];
      for (let k = 0; k < 3; k++) {
        const stone = d[i + k] * (0.75 + 0.5 * face) + warm * warm * [92, 18, 0][k];
        d[i + k] = hot > 0 ? stone + (lit[k] - stone) * Math.min(1, hot * 1.9) : stone;
      }
    }),
  ice: () =>
    shattered(plaster([0x6f86b8, 0x9fbce0, 0xc6e2f4, 0xf2fcff]), 24, (d, i, seam, face, across) => {
      const edge = Math.max(0, 1 - seam / 5),
        k = 0.62 + 0.42 * face + 0.26 * across;
      for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * k + (255 - d[i + c] * k) * edge * 0.75);
    }),
  leaf() {
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d');
    canvas.width = canvas.height = cell;
    const hues = ['#8e1f1a', '#c23a17', '#de6a1b', '#a92a1c', '#ec9a2c', '#d4511a'];
    strokes(ctx, 26, (r, i) => {
      const a = i * 2.4,
        reach = (1 - i / 26) * cell * 0.27;
      ctx.translate(cell / 2 + Math.cos(a) * reach, cell / 2 + Math.sin(a) * reach);
      ctx.rotate(a + r(1) - 0.5);
      oakLeaf(ctx, cell * (0.18 + 0.08 * r(2)), '#5a1420', hues[i % hues.length]);
    });
    return canvas;
  },
  hide: () => {
    const canvas = plaster(
        [0x6a5560, 0xa08d8e, 0xc4b7ae, 0xdcd3c6, 0xf6f0e2],
        [2 / 3 + 0.02, 0.5, 0.15, 0.15],
      ),
      ctx = canvas.getContext('2d');
    strokes(ctx, 60, (r) => {
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = r(1) > 0.5 ? '#6b3246' : '#fff8dd';
      ctx.beginPath();
      ctx.ellipse(r(2) * cell, r(3) * cell, 8 + 26 * r(4), 5 + 14 * r(5), r(6) * 3, 0, 7);
      ctx.fill();
    });
    return canvas;
  },
  rust() {
    const canvas = plaster([0x17141e, 0x33303c, 0x55515b, 0x777077, 0xb0a69c]),
      ctx = canvas.getContext('2d');
    strokes(ctx, 60, (r) => {
      const [x, y, s] = [r(1) * cell, r(2) * cell, 14 + 62 * r(3) ** 2];
      const stain = ctx.createRadialGradient(x, y, 0, x, y, s);
      stain.addColorStop(0, r(4) > 0.5 ? 'rgba(168,84,38,.6)' : 'rgba(88,44,34,.7)');
      stain.addColorStop(0.6, 'rgba(120,60,36,.3)');
      stain.addColorStop(1, 'rgba(120,60,36,0)');
      ctx.fillStyle = stain;
      ctx.fillRect(x - s, y - s, s * 2, s * 2);
    });
    return canvas;
  },
  // A sword laid along the tile: dark fuller, bright bevels and letters that the shader sets alight.
  rune() {
    const canvas = plaster([0x23273a, 0x363c55, 0x4b5470, 0x606a86]),
      ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(8,8,24,.6)';
    ctx.fillRect(cell * 0.34, 0, cell * 0.32, cell);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const glyphs = [
      [0, 0, 0, 4, 0, 1, 2, 0, 0, 2, 2, 3],
      [0, 0, 1, 2, 2, 0, 1, 2, 1, 4],
      [0, 0, 0, 4, 2, 0, 2, 4, 0, 2, 2, 2],
      [0, 1, 1, 0, 2, 1, 1, 0, 1, 4, 0, 3, 2, 3],
      [0, 0, 2, 2, 2, 2, 0, 4, 1, 1, 1, 3],
      [0, 4, 1, 0, 2, 4, 1, 0, 0, 2, 2, 2],
    ];
    glyphs.forEach((g, n) => {
      ctx.beginPath();
      for (let i = 0; i < g.length; i += 4) {
        const at = (x, y) => [cell * (0.42 + 0.08 * x), (cell * (n + 0.18 + y * 0.155)) / 6];
        if (g[i + 2] === undefined) continue;
        ctx.moveTo(...at(g[i], g[i + 1]));
        ctx.lineTo(...at(g[i + 2], g[i + 3]));
      }
      ctx.stroke();
    });
    return canvas;
  },
  leather: () =>
    recolour(
      canvasOf('materials', [0.02, 0.36, 0.12, 0.12], cell, cell),
      [0x1d1015, 0x3e2320, 0x68402f, 0x9c6a45],
    ),
};

// Node checks build the same figures without a page, so the paint is mixed only when there is a canvas to mix it on.
let atlas, pending;
// One job for each surface, to be done all at once or spread over quiet frames.
export function pigmentWork() {
  if (atlas) return [];
  if (pending) return pending;
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d');
  canvas.width = canvas.height = cell * 4;
  let left = Object.keys(paint).length;
  pending = Object.entries(paint).map(([name, i]) => {
    let done = false;
    return () => {
      if (done) return;
      done = true;
      ctx.drawImage(recipes[name](), (i % 4) * cell, Math.floor(i / 4) * cell, cell, cell);
      if (--left === 0) atlas = bind(canvas);
    };
  });
  return pending;
}
function pigments() {
  if (atlas || typeof document === 'undefined' || !painting('materials')) return atlas;
  for (const job of pigmentWork()) job();
  return atlas;
}
function bind(canvas) {
  const atlas = new T.CanvasTexture(canvas);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  return atlas;
}

// One clock keeps every flame and hem moving in step with real time.
export const clock = { value: 0 };
const noise = `
  float dots(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float puffs(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(dots(i),dots(i+vec3(1,0,0)),f.x),mix(dots(i+vec3(0,1,0)),dots(i+vec3(1,1,0)),f.x),f.y),
      mix(
        mix(dots(i+vec3(0,0,1)),dots(i+vec3(1,0,1)),f.x), mix(dots(i+vec3(0,1,1)),dots(i+vec3(1,1,1)),f.x),
        f.y
      ),f.z);
  }
`;

export function body(tint, accent, burn = 0x40bfff) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.04,
    side: T.DoubleSide,
    map: pigments() || null,
  });
  // A tint dyes the painted surface but leaves some of its own colour in the highlights.
  const dye = new T.Color(tint ?? 0xffffff),
    ember = new T.Color(accent ?? 0xffffff);
  const peak = Math.max(dye.r, dye.g, dye.b);
  dye.multiplyScalar(peak ** 0.4 / peak).lerp(new T.Color(1, 1, 1), 0.16);
  const fall = { value: 0 };
  material.userData.fall = fall;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      clock,
      fall,
      dye: { value: dye },
      ember: { value: ember },
      burn: { value: new T.Color(accent ?? burn) },
      recast: { value: accent === undefined ? 0 : 1 },
      tinted: { value: tint === undefined ? 0 : 1 },
    });
    shader.vertexShader =
      'attribute vec3 paintUV; attribute vec2 fire; uniform float clock;\n' +
      'varying vec3 vBrush; varying vec3 vClay; varying vec3 vFacet; varying float vFire;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vBrush=paintUV; vClay=position; vFacet=objectNormal; vFire=fire.x;
        float gust=clock*2.6+modelMatrix[3].x*1.7+modelMatrix[3].z;
        transformed+=fire.y*vec3(
          sin(gust+position.y*3.1+position.z*4.),
          .4*sin(gust*1.7+position.x*5.),
          sin(gust*1.23+position.y*3.7+position.x*6.));
      `,
      );
    shader.fragmentShader =
      'uniform float clock,fall,recast,tinted; uniform vec3 dye,ember,burn;\n' +
      'varying vec3 vBrush; varying vec3 vClay; varying vec3 vFacet; varying float vFire;\n' +
      noise +
      'float heat;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_pars_fragment>',
          `
          #include <map_pars_fragment>
          vec4 dab(float id,vec2 uv){
            vec2 m=1.-abs(mod(uv,2.)-1.);
            vec2 cell=vec2(mod(id,4.),floor(id*.25));
            m=mix(vec2(.014),vec2(.986),m);
            return texture2D(map,vec2(cell.x+m.x,4.-cell.y-1.+m.y)*.25);
          }
        `,
        )
        .replace(
          '#include <map_fragment>',
          `
          float id=floor(vBrush.z+.5);
          vec4 texel;
          if(id>=99.5){
            id-=100.;
            // A golem recast in another colour is poured from slag instead of hewn from slate.
            if(id==8.&&recast>.5)id=9.;
            vec3 w=pow(abs(vFacet),vec3(5.)); w/=w.x+w.y+w.z;
            vec3 q=vClay*vBrush.x+vec3(.31,.17,.43);
            texel=dab(id,q.zy)*w.x+dab(id,q.xz)*w.y+dab(id,q.xy)*w.z;
          }else texel=dab(id,vBrush.xy);
          if(id==11.&&texel.a<.45)discard;
          bool metal=id<2.5||id==13.||id==14.;
          // Gilding and molten seams keep their own colour whatever the body is dyed.
          diffuseColor.rgb*=texel.rgb*mix(dye,vec3(1.),id==9.?1.:metal?.7:0.);
          heat=0.;
          float glare=max(texel.r,max(texel.g,texel.b));
          if(id==9.)heat=smoothstep(.2,.75,glare)*1.5;
          if(id==14.)heat=smoothstep(.5,.85,glare)*1.7;
          float ash=puffs(vClay*9.)*.7+puffs(vClay*23.)*.3;
          float gone=.1+fall*.21-ash;
          if(gone>.0&&fall>.001)discard;
        `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          if(metal)roughnessFactor=.46;
          if(id==10.)roughnessFactor=.24;
        `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          vec3 toEye=normalize(vViewPosition);
          float rim=pow(1.-clamp(dot(toEye,normal),0.,1.),3.);
          float near=1.-smoothstep(18.,38.,length(vViewPosition));
          // Cool skylight wraps the silhouette, with a warm edge on the sunward side.
          vec3 halo=mix(vec3(.07,.09,.2),dye*.55,tinted)*(id==11.?0.:1.);
          #if NUM_DIR_LIGHTS > 0
            halo+=directionalLights[0].color*vec3(.11,.09,.07)*smoothstep(
              -.3, .8, dot(normal,directionalLights[0].direction)
            );
          #endif
          totalEmissiveRadiance+=halo*rim*near+diffuseColor.rgb*vec3(.10,.09,.12);
          if(metal){
            vec3 bounce=reflect(-toEye,normal);
            float band=smoothstep(.25,0.,abs(dot(bounce,vec3(-.32,.88,.33))-.42));
            totalEmissiveRadiance+=(diffuseColor.rgb*1.1+.04)*band*near;
          }
          vec3 raw=vColor.rgb;
          float pulse=.88+.12*sin(clock*3.1+vClay.y*5.);
          vec3 lit=mix(raw,ember*max(raw.r,max(raw.g,raw.b)),recast);
          totalEmissiveRadiance+=lit*vFire*pulse*(.35+mix(vec3(glare),texel.rgb,.8));
          if(id==9.)totalEmissiveRadiance+=mix(texel.rgb,ember*glare,recast*.6)*heat*pulse;
          if(id==14.)totalEmissiveRadiance+=mix(vec3(.16,.72,1.),ember,recast)*heat*pulse;
          diffuseColor.rgb*=1.-min(.85,vFire*.6);
          if(fall>.001)totalEmissiveRadiance+=burn*2.*(1.-.7*fall)*smoothstep(-.05,0.,gone);
        `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          outgoingLight-=totalEmissiveRadiance;
          ${localColour('.34')}
          outgoingLight+=totalEmissiveRadiance;
          #include <opaque_fragment>
        `,
        );
  };
  return material;
}

// Premultiplied sprites: flames and halos add light, mist and veils also cover what is behind them.
export function spirit(accent) {
  const fade = { value: 1 };
  const material = new T.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    fog: true,
    side: T.DoubleSide,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ember: { value: new T.Color(accent ?? 0xffffff) },
      recast: { value: accent === undefined ? 0 : 1 },
    },
    vertexShader: `
      attribute vec3 color; attribute vec4 corner; attribute vec3 spark;
      uniform float clock;
      varying vec3 vTone; varying vec2 vSpot; varying vec3 vKind;
      #include <fog_pars_vertex>
      #include <skinning_pars_vertex>
      void main(){
        vec3 transformed=position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        float kind=spark.x,seed=spark.y,size=spark.z;
        float life=fract(clock*corner.w*(.8+.4*seed)+seed*7.);
        float scale=length(modelMatrix[0].xyz);
        // A joint shrunk to nothing puts out the fire it carries.
        #ifdef USE_SKINNING
          size*=length(boneMatX[0].xyz);
        #endif
        vec4 world=modelMatrix*vec4(transformed,1.);
        vSpot=corner.xy; vTone=color;
        if(kind>2.5&&kind<3.5){
          float sweep=corner.y*corner.y*corner.z*scale;
          world.x+=sweep*sin(clock*2.3+seed*20.+corner.y*4.);
          world.z+=sweep*cos(clock*1.9+seed*31.+corner.y*3.4);
          vKind=vec3(kind,seed,corner.y);
          vec4 mvPosition=viewMatrix*world;
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
          return;
        }
        float moving=step(.5,kind);
        world.y+=corner.z*life*scale;
        float drift=(kind>3.5?.34:.1)*life*scale*moving;
        world.x+=drift*sin(clock*3.+seed*40.);
        world.z+=drift*cos(clock*2.6+seed*50.);
        vec4 mvPosition=viewMatrix*world;
        float grow=kind<.5?1.+.07*sin(clock*4.+seed*30.):kind<1.5?sin(3.1416*pow(life,.55))*(1.15-.55*life)
          :kind<2.5?.55+.9*life:(1.-life);
        vec2 arm=corner.xy*size*grow*scale;
        if(kind>.5&&kind<1.5)arm.y*=1.55;
        if(kind>1.5&&kind<2.5){float a=seed*6.+clock*.3;arm=mat2(cos(a),-sin(a),sin(a),cos(a))*arm;}
        mvPosition.xy+=arm;
        // Lift eye-glows clear of the brow that would otherwise cut them off.
        mvPosition.z+=(1.-moving)*size*.45*scale;
        gl_Position=projectionMatrix*mvPosition;
        vKind=vec3(kind,seed,life);
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      uniform float clock,fade,recast; uniform vec3 ember;
      varying vec3 vTone; varying vec2 vSpot; varying vec3 vKind;
      #include <fog_pars_fragment>
      ${noise}
      void main(){
        vec3 tone=mix(vTone,ember*max(vTone.r,max(vTone.g,vTone.b)),recast);
        float kind=vKind.x,seed=vKind.y,life=vKind.z,d=length(vSpot);
        vec3 light=vec3(0.); float cover=0.;
        if(kind<.5){
          light=tone*(.38*exp(-d*d*5.)+.62*exp(-d*d*26.))*(1.-smoothstep(.7,1.,d));
        }else if(kind<1.5){
          // A painted tongue: hot core, coloured body and a dark ragged lip.
          vec2 p=vSpot; p.x*=1.+.55*max(0.,p.y); p.x+=.16*sin(p.y*4.-clock*7.+seed*30.);
          float n=puffs(vec3(p*vec2(2.6,1.7)-vec2(0.,clock*2.4),seed*30.));
          float shape=1.-length(vec2(p.x*1.5,p.y<0.?p.y*1.25:p.y*.95))-(n-.4)*.62*(1.+p.y*.5);
          float edge=smoothstep(.02,.14,shape),core=smoothstep(.24,.62,shape);
          vec3 fire=mix(tone*vec3(.72,.5,.5),tone*1.35,smoothstep(.04,.3,shape));
          // Hotter fire slides along its own hue: red to gold, blue to pale cyan.
          fire=mix(fire,pow(tone,vec3(.42))*1.45,core);
          float show=edge*(1.-smoothstep(.62,1.,life));
          light=fire*show*.9; cover=show*.82;
        }else if(kind<2.5){
          float n=puffs(vec3(vSpot*2.1+seed*9.,clock*.35+seed*17.));
          float show=smoothstep(1.,.15,d+.5*(n-.35))*smoothstep(1.,.7,d)*sin(3.1416*life);
          light=tone*show*(.3+.35*n); cover=show*.24;
        }else if(kind<3.5){
          float streak=puffs(vec3(vSpot.x*4.+seed*20.,life*3.-clock*.9,seed*9.));
          float side=1.-smoothstep(.45,1.,abs(vSpot.x)+(streak-.5)*.6);
          float show=side*pow(clamp(1.-life,0.,1.),.8)*smoothstep(0.,.06,life);
          light=tone*show*(.32+1.05*smoothstep(.45,.85,streak)); cover=show*.42;
        }else{
          float show=smoothstep(1.,.2,abs(vSpot.x)+abs(vSpot.y));
          light=tone*show*2.2;
        }
        gl_FragColor=vec4(light,cover)*fade;
        #ifdef USE_FOG
          float veil=exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
          gl_FragColor*=veil;
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  Object.assign(material.uniforms, { clock, fade });
  material.userData.fade = fade;
  return material;
}
