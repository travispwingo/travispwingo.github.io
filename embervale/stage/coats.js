// The coats of tables/coats.js on the graphics card. Every copy of a shape carries its light in three numbers;
// one that wears a coat carries the number of the coat with the first of them, below zero. So a whole wood of
// green oaks and violet ones is still one call.
import * as T from '../lib/three.module.min.js';
import { BARK, COAT, LEAF, LIES } from '../tables/coats.js';
import { PLANT, TRUNK } from '../tables/plants.js';

const numbers = Object.keys(COAT).map(Number),
  place = new Map();
export const formOf = (kind) => COAT[kind]?.of ?? kind;
// Only trees are seen as far as their cards reach.
const trees = numbers.filter((n) => COAT[n].of in TRUNK);
export const coatOf = (kind) => trees.indexOf(kind) + 1;
export const wearers = (form) => numbers.filter((n) => COAT[n].of === form);

// Packs the coat of `kind` with the light that stands at `at`.
export function wear(kind, out, at) {
  const n = place.get(kind);
  if (n) out[at] = -(n + Math.min(out[at], 3.99) / 4);
}

// Two rows for each coat: the light of its leaves and how far the leaf is moved, the light of its wood and
// what lies on it. Coats that are alike share theirs.
const rows = [new T.Vector4(), new T.Vector4()],
  known = new Map();
for (const n of numbers) {
  const { leaf, tint, bark } = COAT[n],
    key = [...leaf, ...tint, bark].join();
  if (!known.has(key)) {
    known.set(key, rows.length / 2);
    rows.push(new T.Vector4(...tint, leaf[0] + 8 * leaf[1]), new T.Vector4(...BARK[bark], LIES[bark]));
  }
  place.set(n, known.get(key));
}
const open = `
  #ifdef USE_INSTANCING_COLOR
    vec3 own=instanceColor;
    vec4 dress=vec4(1.,1.,1.,0.),wood=dress;
    if(own.r<0.){
      int n=int(-own.r);
      own.r=fract(-own.r)*4.;
      dress=coats[2*n];
      wood=coats[2*n+1];
    }
`;
const swap = (text, from, to) => {
  if (!text.includes(from)) throw Error('a shader has changed: ' + from.slice(0, 50));
  return text.replace(from, to);
};
const wrap = (material, name, change) => {
  const paint = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader) => {
    paint(shader);
    shader.uniforms.coats = { value: rows };
    shader.vertexShader = `uniform vec4 coats[${rows.length}];\n` + change(shader.vertexShader);
  };
  material.customProgramCacheKey = () => key + name;
  return material;
};
// Leaves. All kinds of the first sheet that turn into each other lie in its first row; the bough of a fir has
// its snow beside it, and the strands of a willow the blossoms of wisteria. What does not sway is wood, but
// for bushes, whose foot stands still. They have none.
export const wearLeaves = (material, first) => wrap(material, 'coat', (text) =>
  swap(text, 'float lit=min(1.,.35+1.9*dot(instanceColor,vec3(.33)));\n        ' +
    'vColor.rgb=color*mix(vec3(lit),instanceColor,flex.z);', '').replace('#include <begin_vertex>',
    `#include <begin_vertex>
    ${open}
      float lit=min(1.,.35+1.9*dot(own,vec3(.33)));
      vColor.rgb=color*mix(vec3(lit),own,flex.z)*(flex.x>0.||wood.w>4.5?dress.rgb:wood.rgb);
      ${first ? `
      if(dress.w>0.&&flex.x>0.){
        vec2 cell=vec2(floor(uv.x*4.),floor((1.-uv.y)*5.5));
        float down=floor(dress.w/8.),aside=dress.w-8.*down;
        if(cell.y<.5)vMapUv=vec2(down>.5?fract(uv.x*4.)*.25+aside*.25:fract(uv.x+aside*.25),uv.y-down/5.5);
        else if(cell.x<.5)vMapUv.x+=aside*.25;
        else if(cell.x<2.5&&uv.x<.625&&cell.y<1.5)vMapUv.x+=.125;
      }` : ''}
    #endif`)
    // A tree that changes into its light form does so clump by clump: some fold up while those of the other open.
    // Fading whole crowns would lay a grid of points over them.
    .replace('transformed+=flex.x*', `float turn=.6*fract(dot(pivot,vec3(3.7,5.3,7.1)));
      transformed=mix(pivot,transformed,smoothstep(turn,turn+.4,present));
      present=1.;
      transformed+=flex.x*`));
// Wood and stone.
export const wearSolid = (material) => wrap(material, 'coat', (text) =>
  swap(swap(text, '#include <color_vertex>', `#include <color_vertex>
    vec2 lies=vec2(0.);
    ${open}
      if(instanceColor.r<0.){
        vColor.rgb=color*own*wood.rgb;
        lies=wood.w>3.5?vec2(180.,0.):wood.w>2.5?vec2(360.,0.):wood.w>1.5?vec2(360.,-180.)
          :wood.w>.25&&wood.w<.75?vec2(180.,-180.):vec2(0.,-180.*wood.w);
      }
    #endif`), 'vec2 at=vec2(0.,0.);', 'vec2 at=lies;'));

// The colours of a whole tree from far away, for its card: two rows for each coat. `seen` is the mean colour of
// the leaves in the picture of its form; the first row is what one unit of brightness there becomes, the
// second the light of its wood. A bare tree is wood all over, and its twigs are half of it.
export function crowns(sizes) {
  const out = [new T.Vector3(), new T.Vector3(1, 1, 1)];
  for (const n of trees) {
    const { of, leaf, tint, bark } = COAT[n],
      seen = sizes.get(of),
      fir = of === PLANT.spruce || of === PLANT.youngpine,
      was = LEAF[fir ? '0,1' : '0,0'],
      now = LEAF[fir ? leaf[0] + ',1' : leaf.join()],
      wood = BARK[bark],
      light = seen ? 0.26 * seen[0] + 0.61 * seen[1] + 0.13 * seen[2] : 1;
    out.push(seen ? new T.Vector3(...seen.map((v, k) => (v * (now[k] / was[k]) * tint[k]) / light)) :
      new T.Vector3(0.001, 0.001, 0.001),
    new T.Vector3(...wood.map((v, k) => (sizes.has(of) && !seen ? 0.7 * v + 0.3 * tint[k] : v))));
  }
  return out;
}
