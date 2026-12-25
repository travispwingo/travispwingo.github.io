// The whole land in one draw: a flat grid of corners, drawn once for every square that tiles.js chooses.
// Heights, light and paint of a square lie in one layer of a few array textures, so a new square costs a few
// uploads and nothing is ever built or thrown away. How the paint looks stands in brushes below; what lies
// where comes from land/.
import * as T from '../lib/three.module.min.js';
import { FINEST, REACH } from './tiles.js';
import { DEEP, FACTS, FULL, measure, plain as coarse, sidesOf } from './patches.js';
import { hills } from './horizon.js';
import { carvingOf } from './lesser.js';
import { groundPaint, groundTools } from './strokes.js';

// Numbers of one square with n squares to a side: how many corners each of its pictures has.
const pictures = {
  // height of the ground, level of the water
  rise: { extra: 1, fine: 1, parts: 2, format: T.RGFormat, type: T.FloatType, filter: T.NearestFilter },
  // lean of the ground x and z, metres to the road, metres to the water
  skin: { extra: 1, fine: 2, parts: 4 },
  // woods, snow, bare soil, loose stone
  cover: { extra: 1, fine: 1, parts: 4 },
  // colour of the turf, share of scorched earth
  turf: { extra: 1, fine: 1, parts: 4 },
  // colour of the rock, share of town paving
  stone: { extra: 1, fine: 1, parts: 4 },
};

// Three.js sends single layers of an array texture to the card, and asks the array for each with `subarray`.
// So instead of a copy of everything that lies on the card, it gets an object that hands out just the layer
// in question.
function layered(
  { parts, format = T.RGBAFormat, type = T.UnsignedByteType, filter = T.LinearFilter }, wide, depth) {
  const long = wide * wide * parts,
    waiting = new Map();
  const feed = {
    BYTES_PER_ELEMENT: type === T.FloatType ? 4 : 1,
    subarray(from) {
      const layer = from / long,
        data = waiting.get(layer);
      waiting.delete(layer);
      return data;
    },
  };
  const map = new T.DataArrayTexture(feed, wide, wide, depth);
  map.format = format;
  map.type = type;
  map.minFilter = map.magFilter = filter;
  map.generateMipmaps = false;
  map.userData.lay = (layer, data) => {
    waiting.set(layer, data);
    map.addLayerUpdate(layer);
    map.needsUpdate = true;
  };
  return map;
}

// A grid of n by n squares, one metre each. The diagonal runs from (0, 1) to (1, 0), as the feet expect it.
function grid(n, stride = 1) {
  const points = [],
    index = [],
    m = n / stride + 1;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) points.push(i * stride, 0, j * stride);
  for (let j = 0; j + 1 < m; j++)
    for (let i = 0; i + 1 < m; i++) {
      const k = j * m + i;
      index.push(k, k + m, k + 1, k + 1, k + m, k + m + 1);
    }
  return { points, index };
}
// The shape of a patch of a square with n squares to a side, from every corner or from every second one, for
// `most` of them.
export function patches(n, most, stride) {
  const { points, index } = grid(n / sidesOf(n), stride),
    g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  for (const [name, size] of [['tile', 4], ['slots', 4], ['ties', 4], ['part', 2]]) {
    const list = new T.InstancedBufferAttribute(new Float32Array(most * size), size);
    list.setUsage(T.DynamicDrawUsage);
    g.setAttribute(name, list);
  }
  g.instanceCount = 0;
  return g;
}

// Where a corner lies. Shared by the ground and by the water on it.
export const cornerGLSL = (n) => `
  #define SIDE ${n}
  uniform highp sampler2DArray riseMap;
  uniform sampler2DArray skinMap,coverMap,turfMap,stoneMap;
  uniform vec4 eye;
  uniform vec2 anchor;
  // tile: corner x and z, step, level. slots: own layer, layer of the parent, which quarter of it, share of
  // its shape. part: where in the square this patch begins.
  attribute vec4 tile,slots,ties;
  attribute vec2 part;
  // A corner knows its own height and that of the coarser square around it, and glides from one to the other.
  float glideAt(vec2 spot){
    vec2 off=abs(spot-eye.xy);
    float wide=tile.z*float(SIDE),end=wide*(tile.w<.5?${FINEST.toFixed(1)}:${REACH.toFixed(1)});
    float start=tile.w<.5?end*.6:wide*${(REACH / 2 + 1).toFixed(3)};
    float g=tile.w>eye.w-.5?0.:clamp((max(off.x,off.y)-start)/(end-start),0.,1.);
    return max(g,slots.w);
  }
  float tie(float g,float t){return t<0.?0.:max(g,t);}
  float tied(float g,ivec2 c){
    if(c.x==0)g=tie(g,ties.x);
    if(c.x==SIDE)g=tie(g,ties.y);
    if(c.y==0)g=tie(g,ties.z);
    if(c.y==SIDE)g=tie(g,ties.w);
    return g;
  }
  // Beside a coarser square every second corner steps onto its neighbour, so that both sides draw the very
  // same line. A corner in the middle of a longer line would let single points of the sky shine through.
  // The same at the rim of a patch, whose neighbour may be drawn from every second corner (see patches.js).
  ivec2 cornerAt(){
    ivec2 c=ivec2(position.xz+part);
    if(c.x==0&&ties.x>${FULL}||c.x==SIDE&&ties.y>${FULL})c.y-=c.y&1;
    if(c.y==0&&ties.z>${FULL}||c.y==SIDE&&ties.w>${FULL})c.x-=c.x&1;
    ivec2 odd=c&1;
    if(odd.x+odd.y==1&&(odd.x==1?c.y:c.x)%${n / sidesOf(n)}==0&&tied(glideAt(tile.xy+vec2(c)*tile.z),c)>${FULL})
      c-=odd;
    return c;
  }
  vec2 riseAt(ivec2 c){return texelFetch(riseMap,ivec3(c,int(slots.x)),0).rg;}
  vec2 quarter(){return vec2(mod(slots.z,2.),floor(slots.z*.5));}
`;

export function makeGround(scene,
  { renderer, quilt, squares = 40, layers = 448, most = 2400, atlas, light, plain }) {
  const { capabilities } = renderer,
    depth = Math.min(layers,
      renderer.getContext().getParameter(renderer.getContext().MAX_ARRAY_TEXTURE_LAYERS));
  const maps = {};
  for (const [name, p] of Object.entries(pictures)) {
    maps[name] = layered(p, squares * p.fine + p.extra, depth);
    maps[name].name = 'land ' + name;
  }
  const sides = sidesOf(squares),
    shapes = [patches(squares, most, 1), patches(squares, most, 2)],
    uniforms = {
      eye: { value: new T.Vector4() },
      anchor: { value: new T.Vector2() },
      pigment: { value: atlas },
      reliefMap: { value: carvingOf(atlas) },
      ...light,
    };
  for (const name in maps) uniforms[name + 'Map'] = { value: maps[name] };
  const material = new T.MeshStandardMaterial({ roughness: 0.96 });
  if (plain) material.defines.PLAIN = '';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      cornerGLSL(squares) +
      `
      flat varying vec3 vLayer; varying vec4 vPlace; varying vec4 vTurf,vStone;
      varying vec3 vAt; varying vec3 vLit;
      uniform sampler2D shadeMap; uniform vec4 shadeBox;
      ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        ivec2 c=cornerAt();
        vec2 spot=tile.xy+vec2(c)*tile.z;
        float free=glideAt(spot),g=tied(free,c);
        // Far away the water is not a sheet of its own: the ground rises to its level and is painted as
        // water.
        vec2 off=abs(spot-eye.xy);
        float drowned=smoothstep(260.,400.,max(off.x,off.y));
        // Woods are raised by their crowns where the last trees that stand for themselves have faded away.
        float grown=smoothstep(560.,840.,max(off.x,off.y))*8.;
        #define WOOD(k) (grown*smoothstep(.3,.6,texelFetch(coverMap,ivec3(k,int(slots.x)),0).r))
        #define LIFT(v,k) ((v).g>(v).r&&(v).g>-5000.?mix((v).r,(v).g-.12,drowned):(v).r+(grown>0.?WOOD(k):0.))
        float own=LIFT(riseAt(c),c),coarse=own;
        ivec2 odd=c&1;
        if(g>0.&&odd!=ivec2(0)){
          ivec2 a=odd.x==1?(odd.y==1?ivec2(1,-1):ivec2(1,0)):ivec2(0,1);
          vec2 p=riseAt(c+a),q=riseAt(c-a);
          coarse=.5*(LIFT(p,c+a)+LIFT(q,c-a));
        }
        vec2 home=quarter(),at=vec2(c);
        const float SIDES=float(SIDE);
        vPlace=vec4((at*2.+.5)/(SIDES*2.+1.),(at+home*SIDES+.5)/(SIDES*2.+1.));
        // The third number turns metres into shares of the square.
        vLayer=vec3(slots.xy,1./(tile.z*SIDES));
        vec3 mine=vec3((at+.5)/(SIDES+1.),slots.x),theirs=vec3((at*.5+home*SIDES*.5+.5)/(SIDES+1.),slots.y);
        vTurf=mix(textureLod(turfMap,mine,0.),textureLod(turfMap,theirs,0.),free);
        vStone=mix(textureLod(stoneMap,mine,0.),textureLod(stoneMap,theirs,0.),free);
        vec2 lean=mix(texelFetch(skinMap,ivec3(c*2,int(slots.x)),0).rg,
          textureLod(skinMap,vec3(vPlace.zw,slots.y),0.).rg,free);
        lean=lean*2.-254./255.;
        lean*=abs(lean);
        vec3 objectNormal=vec3(lean.x,sqrt(max(.02,1.-dot(lean,lean))),lean.y);
        vAt=vec3(spot.x,mix(own,coarse,g),spot.y);
        vec4 shade=textureLod(shadeMap,(vAt.xz+anchor-shadeBox.xy)*shadeBox.z,0.);
        vLit=vec3(shade.rg,free);
      `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=vec3(spot.x,vAt.y,spot.y);');
    shader.fragmentShader =
      'flat varying vec3 vLayer; varying vec4 vPlace; varying vec4 vTurf,vStone;\n' +
      'varying vec3 vAt; varying vec3 vLit;\n' +
      `precision highp sampler2DArray;
      uniform sampler2DArray skinMap,coverMap;
      // Woods and snow are stored half as finely as the lean of the ground.
      vec2 broadly(vec2 uv){return (uv*${(squares * 2 + 1).toFixed(1)}+.5)
        *${(0.5 / (squares + 1)).toFixed(8)};}
      ` +
      groundTools +
      groundPaint(shader.fragmentShader);
  };
  const meshes = shapes.map((shape) => new T.Mesh(shape, material));
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // What a camera can see of the squares: patches as { t, q }, a square and which of its patches, first those
  // from every corner, then those from every second one.
  const box = new T.Box3(),
    frustum = new T.Frustum(),
    lens = new T.Vector3(),
    m = new T.Matrix4(),
    seen = [[], []],
    ridges = hills(drawnAt);
  // The square that the last question fell into answers most of the next ones as well.
  let last = null;
  function drawnAt(x, z) {
    const within = last && x >= last.x && z >= last.z && x < last.x + last.size && z < last.z + last.size;
    if (!within) last = quilt.finest(x, z);
    return last && heightIn(last, x, z);
  }
  function sees({ x, z, size, tile: { bounds, low, high } }, q) {
    const wide = q < 0 ? size : size / sides,
      left = q < 0 ? x : x + (q % sides) * wide,
      top = q < 0 ? z : z + Math.floor(q / sides) * wide;
    box.min.set(left, (q < 0 ? low : bounds[q * FACTS]) - 2, top);
    // Woods in the distance raise the ground by their crowns.
    box.max.set(left + wide, (q < 0 ? high : bounds[q * FACTS + 1]) + 10, top + wide);
    if (!frustum.intersectsBox(box)) return false;
    const { x: ex, y: ey, z: ez } = lens;
    return !ridges.hides(left, top, wide, box.max.y, ex, ey, ez);
  }
  function write(g, list, { x, z }) {
    const { tile, slots, ties, part } = g.attributes,
      wide = squares / sides;
    let n = 0;
    for (const { t, q } of list) {
      if (n >= most) break;
      const p = quilt.parentOf(t),
        k = n * 4;
      tile.setXYZW(n, t.x - x, t.z - z, t.size / squares, t.level);
      slots.setXYZW(n, t.slot, p ? p.slot : t.slot, p ? (t.i & 1) + (t.j & 1) * 2 : 0, t.fresh);
      for (let e = 0; e < 4; e++) ties.array[k + e] = t.ties[e];
      part.setXY(n++, (q % sides) * wide, Math.floor(q / sides) * wide);
    }
    g.instanceCount = n;
    for (const a of [tile, slots, ties, part]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }
  function heightIn(t, x, z) {
    const step = t.size / squares,
      u = (x - t.x) / step,
      v = (z - t.z) / step,
      // On the very edge of a square, rounding may put a foot a hair beyond it.
      i = Math.max(0, Math.min(squares - 1, Math.floor(u))),
      j = Math.max(0, Math.min(squares - 1, Math.floor(v))),
      a = u - i,
      b = v - j,
      h = (p, q) => t.tile.rise[(q * (squares + 1) + p) * 2];
    return a + b < 1
      ? h(i, j) * (1 - a - b) + h(i + 1, j) * a + h(i, j + 1) * b
      : h(i + 1, j + 1) * (a + b - 1) + h(i, j + 1) * (1 - a) + h(i + 1, j) * (1 - b);
  }
  return {
    material,
    maps,
    uniforms,
    depth,
    seen,
    sides,
    write,
    // Lay a square on the card. `t.tile` holds what land/answer.js made.
    put(t) {
      t.tile.bounds = measure(t.tile.rise, squares);
      for (const name in maps) {
        maps[name].userData.lay(t.slot, t.tile[name]);
        // Only the heights are needed again, by the feet.
        if (name !== 'rise') t.tile[name] = null;
      }
    },
    // `anchor` is the point that the card measures from, `now` in seconds.
    update(camera, anchor, now) {
      const { x, y, z } = camera.position;
      quilt.choose(x, z, now);
      last = null;
      lens.copy(camera.position);
      ridges.look(x, y, z);
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const list of seen) list.length = 0;
      for (const t of quilt.drawn)
        if (sees(t, -1))
          for (let q = 0; q < sides * sides; q++)
            if (sees(t, q)) {
              const half = t.tile.bounds[q * FACTS + 3] > DEEP || coarse(t, q, sides, x, z, quilt.top);
              seen[half ? 1 : 0].push({ t, q });
            }
      uniforms.eye.value.set(x - anchor.x, z - anchor.z, 0, quilt.top);
      uniforms.anchor.value.set(anchor.x, anchor.z);
      for (const [k, mesh] of meshes.entries()) {
        mesh.position.set(anchor.x, 0, anchor.z);
        mesh.visible = seen[k].length > 0;
        write(shapes[k], seen[k], anchor);
      }
    },
    // The height of the ground, read from the corners of the finest square held there, or null.
    land(x, z) {
      const t = quilt.finest(x, z);
      return t && heightIn(t, x, z);
    },
    // The level of the water at a place, or far below everything.
    surface(x, z) {
      const t = quilt.finest(x, z);
      if (!t) return -9999;
      const i = Math.max(0, Math.round(((x - t.x) / t.size) * squares)),
        j = Math.max(0, Math.round(((z - t.z) / t.size) * squares));
      return t.tile.rise[(j * (squares + 1) + i) * 2 + 1];
    },
    dispose() {
      for (const shape of shapes) shape.dispose();
      material.dispose();
      for (const map of Object.values(maps)) map.dispose();
    },
  };
}
