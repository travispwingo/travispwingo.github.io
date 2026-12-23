import * as T from './lib/three.module.min.js';
import { everyCell, sheet, spot } from './pages.js';
import { bleed } from './brushwork.js';
import { depth, even } from './forge.js';
import './garments.js';
import './homespun.js';

// Paint coordinates for a cell, measured from its top left corner.
export function cell(name) {
  const [x, y, w, h] = spot(name);
  return { x: (x + 0.5) / sheet.w, y: 1 - (y + 0.5) / sheet.h, w: (w - 1) / sheet.w, h: (1 - h) / sheet.h };
}

// How the shader should treat a patch of paint. `gilt`, `forge` and `stone` ignore the sheet layout and tile
// a patch over any shape's own coordinates. The last three are for rich cells: armour on a first dye of
// metal, dress on one of cloth, leather, hair or skin, and gems that shine by themselves.
const mode = {
  raw: 0, plate: 1, cloth: 2, skin: 3, glow: 4, gilt: 5, forge: 6, stone: 7, armour: 8, dress: 9, gem: 10,
};
export const metals = {
  steel: 0x343c55,
  iron: 0x2f3143,
  bronze: 0x43372f,
  ivory: 0xb9ab8c,
  ice: 0x6496bc,
  ember: 0x4c2f2b,
  dusk: 0x463a6c,
  verdant: 0x254f2a,
};
// Each trim is mixed from three paints: the crease, the body and the lit edge.
const trims = {
  gold: [0x2c1406, 0x97642a, 0xf0c983],
  brass: [0x25140a, 0x7a522a, 0xcfa668],
  verdant: [0x0d2a12, 0x47883a, 0xd2f09a],
  sapphire: [0x0b1a4a, 0x2c5fb8, 0xb0dcff],
  amethyst: [0x260a4a, 0x7638bc, 0xe6bcff],
  rust: [0x1d110a, 0x7d5c3a, 0xd6b98c],
  iron: [0x17151d, 0x5e5c6a, 0xc4c6d4],
  silver: [0x232a3a, 0x93a4c0, 0xf6fbff],
  blood: [0x2c0808, 0x8c2a20, 0xd88a68],
};
// The same trims as a painter sees them, for rich cells, which bring their own creases and edges.
const leaves = {
  gold: 0xc38f5a,
  brass: 0xa57a50,
  verdant: 0x6fa860,
  sapphire: 0x5f8fd0,
  amethyst: 0xa070d4,
  rust: 0x8a6a50,
  iron: 0x77747f,
  silver: 0xb4c0d2,
  blood: 0xa04a3c,
};
const trimNames = Object.keys(trims);
export const paint = (kind, trim = 'gold') => 32 + mode[kind] + 16 * trimNames.indexOf(trim);

// The painted sheet, bottom row first. It is made once and shared by every renderer.
let pixels, waiting;
function paintNext() {
  const { at, paint } = waiting.pop(),
    [x, y] = at,
    art = paint(),
    { data, width, height } = art.data ? art : art.getContext('2d').getImageData(0, 0, art.width, art.height);
  for (let r = 0; r < height; r++)
    pixels.set(
      data.subarray(r * width * 4, (r + 1) * width * 4),
      ((sheet.h - 1 - (y - bleed + r)) * sheet.w + x - bleed) * 4,
    );
}
function begin() {
  if (pixels) return;
  pixels = new Uint8Array(sheet.w * sheet.h * 4);
  waiting = everyCell().reverse();
}
// Paint the sheet a few cells at a time, for `slice` milliseconds each, so that the page never stops moving.
// A message lets the page draw in between and comes back at once. A timer would sleep for four milliseconds.
export async function fillWardrobe(slice = 14) {
  begin();
  const { port1, port2 } = new MessageChannel();
  while (waiting.length) {
    const until = performance.now() + slice;
    while (waiting.length && performance.now() < until) paintNext();
    await new Promise((done) => {
      port1.onmessage = done;
      port2.postMessage(0);
    });
  }
  port1.close();
}
export function wardrobeMap() {
  begin();
  while (waiting.length) paintNext();
  const map = new T.DataTexture(pixels, sheet.w, sheet.h);
  map.name = 'Embervale wardrobe';
  map.colorSpace = T.NoColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

const patch = (name) => {
  const { x, y, w, h } = cell(name);
  return 'vec4(' + [x, y, w, h].map((n) => n.toFixed(5)).join() + ')';
};
const color = new T.Color();
const list = (hexes) =>
  hexes.map((hex) => 'vec3(' + color.set(hex).toArray().map((n) => n.toFixed(4)).join() + ')').join();
const stopsAt = (i) => list(Object.values(trims).map((stops) => stops[i]));
// Coloured light from a zone washes over people and beasts, but never drowns the dye beneath it.
export const localColour = (strength) => `
  vec3 pure=min(diffuseColor.rgb/max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),.02),vec3(3.2));
  outgoingLight=mix(outgoingLight,dot(outgoingLight,vec3(.3,.59,.11))*pure,${strength});
`;
// Turns the sheet's light and masks into paint, then hands steel, gold and skin to the shared material
// response in paint.js. `second` carries the second dye and, in w, light painted on the mesh itself.
export function wardrobeShader(shader, map) {
  shader.uniforms.wardrobe = { value: map };
  shader.vertexShader =
    'attribute vec4 second; varying vec4 other; varying vec4 dye;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      other=second;
      dye=vec4(color,normal.y*.5+.5);
      if(paintUV.z<32.) vColor*=second.w;
    `,
    );
  shader.fragmentShader =
    `uniform sampler2D wardrobe;
    varying vec4 other;
    varying vec4 dye;
    const vec3 creases[9]=vec3[9](${stopsAt(0)});
    const vec3 bodies[9]=vec3[9](${stopsAt(1)});
    const vec3 edges[9]=vec3[9](${stopsAt(2)});
    const vec3 leaves[9]=vec3[9](${list(Object.values(leaves))});
    vec3 seen(vec3 c){return pow(c,vec3(${(1 / depth).toFixed(4)}));}
    float peak(vec3 c){return max(c.r,max(c.g,c.b));}
    // Shadows sink into a cooler, purer version of the dye and lights bleach towards the sun.
    vec3 brushed(vec3 body,float v,float shine){
      float top=max(peak(body),.004);
      vec3 crease=pow(body/top,vec3(1.5))*top*mix(vec3(.1,.08,.12),vec3(.1,.074,.082),shine);
      vec3 edge=mix(body,vec3(1.,.93,.8)*max(top,.24),mix(.3,.55,shine))*mix(1.3,1.6,shine);
      return v<.5?mix(crease,body,pow(clamp(v*2.,0.,1.),1.25)):mix(body,edge,pow(min(v*2.-1.,1.3),1.35));
    }
    vec3 stops(vec3 crease,vec3 body,vec3 edge,float v){
      return v<.5?mix(crease,body,pow(clamp(v*2.,0.,1.),1.25)):mix(body,edge,pow(min(v*2.-1.,1.2),1.35));
    }
    ` +
    shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
    float ember=0.,silk=1.;
    if(tile>=32.){
      float code=tile-32.;
      float trimIndex=floor(code/16.);
      float treat=code-trimIndex*16.;
      vec2 spot=brush.xy;
      bool tiled=treat>4.&&treat<8.;
      if(tiled){
        vec4 cell=treat==5.?${patch('gilt')}:treat==6.?${patch('forge')}:${patch('stone')};
        spot=cell.xy+cell.zw*(1.-abs(1.-mod(brush.xy,2.)));
      }
      vec4 paints=texture2D(wardrobe,spot);
      vec3 art=paints.rgb;
      if(!gl_FrontFacing&&treat<8.) art.r*=.45;
      // Light from the sky, painted in: warm on top, cool and dim beneath.
      vec3 sky=mix(vec3(.6,.64,.82),vec3(1.1,1.05,.97),smoothstep(.1,.9,dye.w));
      // Years of wear: broad patches of polish and dirt that run across every piece at one scale.
      vec2 span=vec2(${(sheet.w / 300).toFixed(2)},${(sheet.h / 300).toFixed(2)});
      vec2 rub=brush.xy*(tiled?vec2(.5,.8):span);
      vec4 worn=${patch('wear')};
      float age=texture2D(wardrobe,worn.xy+worn.zw*(1.-abs(1.-mod(rub,2.)))).r;
      float v=art.r*other.w*mix(.7,1.05,dye.w)*(treat==3.?1.:.7+.6*age);
      vec2 px=vec2(1.5/${sheet.w}.,0.),py=vec2(0.,1.5/${sheet.h}.);
      vec2 relief=vec2(texture2D(wardrobe,spot+px).r,texture2D(wardrobe,spot+py).r)-art.r;
      detailMap=vec4(vec2(128./255.)-clamp(relief*.5,-.2,.2),.8,1.);
      tile=31.;
      vec3 crease=creases[int(trimIndex)],body=bodies[int(trimIndex)],edge=edges[int(trimIndex)];
      if(treat==0.){
        diffuseColor.rgb=pow(art,vec3(1.75))*dye.rgb*other.w*other.w*mix(vec3(1.),sky,.6);
        detailMap.rg=vec2(128./255.);
        tile=30.;
      }
      else if(treat>7.){
        // forge.js explains how rich cells are stored. The painting brings light and shade of its own, so the
        // mesh and the sky only lean on it.
        float leaf=clamp(paints.a*2.-1.,0.,1.),plain=1.-abs(paints.a*2.-1.);
        vec3 dyed=seen(leaves[int(trimIndex)])*leaf+seen(dye.rgb)*plain+seen(other.rgb)*(1.-leaf-plain);
        float value=dot(art,vec3(.3,.59,.11));
        vec3 color=max(dyed*value/${even}+art-value,0.)*mix(1.,other.w,.8)*mix(.84,1.04,dye.w);
        // Deeper than the picture, because the sun of the game bleaches what the painter already lit.
        diffuseColor.rgb=pow(color,vec3(2.25))*mix(vec3(1.),sky,.3);
        vec2 slope=vec2(
          dot(texture2D(wardrobe,spot+px).rgb,vec3(.33)),
          dot(texture2D(wardrobe,spot+py).rgb,vec3(.33))
        )-dot(art,vec3(.33));
        detailMap.rg=vec2(128./255.)-clamp(slope*.35,-.14,.14);
        float metal=treat==8.?plain:0.;
        goldLeaf=leaf*.7;
        silk=.3+.7*max(metal,leaf);
        if(metal>.5) tile=6.;
        detailMap.b=mix(mix(.9,.6,metal),.5,leaf);
        if(treat==10.){ ember=.55; detailMap.b=.3; }
      }
      else if(treat==3.){ diffuseColor.rgb=brushed(dye.rgb,v,0.)*sky; tile=30.; }
      else if(treat==4.){ diffuseColor.rgb=dye.rgb; ember=1.; }
      else if(treat==7.) diffuseColor.rgb=brushed(vec3(.42,.42,.46)*(.4+1.6*dye.rgb),v,0.);
      else if(treat==6.){ diffuseColor.rgb=brushed(dye.rgb*.72,v,1.)*sky; detailMap.b=.42; tile=6.; }
      else if(treat==5.){
        diffuseColor.rgb=stops(crease,body,edge,v)*(.35+.65*peak(dye.rgb)/.86)*sky;
        goldLeaf=1.;
        detailMap.b=.48;
      }
      else {
        float shine=treat==1.?1.:0.;
        vec3 base=brushed(dye.rgb,v,shine);
        base=mix(base,brushed(other.rgb,v,0.),art.b);
        diffuseColor.rgb=mix(base,stops(crease,body,edge,v),art.g)*sky;
        goldLeaf=art.g*.85;
        float metal=shine*(1.-art.b)*(1.-art.g);
        silk=1.-.7*(1.-metal)*(1.-art.g);
        if(metal>.5) tile=6.;
        detailMap.b=mix(mix(.88,.62,metal),.52,art.g);
      }
    }
    #include <roughnessmap_fragment>
  `,
    );
  // Woven cloth takes almost none of the polished rim light.
  shader.fragmentShader = shader.fragmentShader
    .replace('rimTint*fresnelTerm*', 'rimTint*silk*fresnelTerm*')
    .replace(
      '#include <opaque_fragment>',
      `float core=dot(normalize(vViewPosition),normal);
    ${localColour('.38')}
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*(.32+.8*core*core),ember);
    #include <opaque_fragment>`,
    );
}
