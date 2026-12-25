// Woods in the distance. Each kind of tree is painted once from two or three sides, by the same graphics card that
// draws it near by, so it keeps its outline and its colours. From then on a tree far off is one upright card
// that turns to the eye. All of them, thousands, are one call. A card hides itself where the real tree
// stands, and thins out where the ground takes over the colour of the wood.
import * as T from '../lib/three.module.min.js';
import { surfaceOf } from '../leafstamp.js';
import { coatOf, crowns, formOf } from './coats.js';
import { letGo } from './lesser.js';
import { openTint } from './pool.js';
import { compact } from '../foliage.js';

// A phone shows a tree far off a hundred pixels tall at most, so its pictures are half as wide.
const SIDE = compact ? 1024 : 2048,
  ACROSS = 8, // cells in a row
  CELL = SIDE / ACROSS,
  RIM = 3, // clear pixels round each picture
  SPARE = 0.21, // how much further than the picture the cards reach, in radians
  SQUARE = 110; // metres across a square of land and the widest crown, and what the eye may move meanwhile

// The pictures, one kind in a step. `meshes` are the far shapes with the number of `views` each is worth.
// Answers the texture and for each kind [width, height, its first cell, views, mean light of its leaves].
export function* portraits(renderer, meshes, { sheets, leafTexture }) {
  const target = new T.WebGLRenderTarget(SIDE, SIDE, { colorSpace: T.SRGBColorSpace }),
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(),
    clear = new T.Color(),
    sizes = [],
    cells = [];
  // The renderer is only borrowed: between two steps it draws the game.
  const borrowed = (work) => {
    const { autoClear } = renderer,
      { autoUpdate } = renderer.shadowMap,
      before = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setRenderTarget(target);
    renderer.setClearColor(clear, 0);
    renderer.autoClear = false;
    renderer.shadowMap.autoUpdate = false;
    work();
    renderer.setRenderTarget(before);
    renderer.setClearColor(clear, alpha);
    renderer.autoClear = autoClear;
    renderer.shadowMap.autoUpdate = autoUpdate;
  };
  const basics = sheets().map((map) =>
    new T.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.4, side: T.DoubleSide, fog: false }));
  borrowed(() => renderer.clear());
  for (const { geometry, sheet, views } of meshes) {
    const mesh = new T.Mesh(geometry, basics[sheet]),
      p = geometry.attributes.position;
    let r = 0,
      top = 0;
    for (let i = 0; i < p.count; i++) {
      r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i)));
      top = Math.max(top, p.getY(i));
    }
    r *= 0.98;
    sizes.push([r * 2, top + 0.4, cells.length, views]);
    scene.add(mesh);
    borrowed(() => {
      for (let v = 0; v < views; v++) {
        const a = (v * Math.PI * 2) / views,
          at = [cells.length % ACROSS, Math.floor(cells.length / ACROSS), 1, 1],
          x = at[0] * CELL,
          y = at[1] * CELL;
        Object.assign(camera, { left: -r, right: r, top, bottom: -0.4, near: 0.1, far: r * 4 });
        camera.position.set(Math.sin(a) * r * 2, 0, Math.cos(a) * r * 2);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        // A rim of clear pixels keeps the neighbours apart in the smaller levels.
        target.viewport.set(x + RIM, y + RIM, CELL - 2 * RIM, CELL - 2 * RIM);
        target.scissor.copy(target.viewport);
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        cells.push(at);
      }
    });
    scene.remove(mesh);
    yield;
  }
  const pixels = new Uint8Array(SIDE * SIDE * 4),
    c = surfaceOf(SIDE, SIDE);
  renderer.readRenderTargetPixels(target, 0, 0, SIDE, SIDE, pixels);
  target.dispose();
  for (const m of basics) m.dispose();
  for (const size of sizes) size.push(meanOf(pixels, cells[size[2]]));
  yield;
  c.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), SIDE, SIDE), 0, 0);
  return { texture: letGo(yield* leafTexture(c, ACROSS, cells, false)), sizes };
}

// The mean light of the leaves in one cell. Bark is dark and far more red than green; a bare tree has none.
const open = (v) => (v / 255) ** 2.2;
function meanOf(pixels, [x, y]) {
  const sum = [0, 0, 0, 0],
    all = [0, 0, 0, 0];
  for (let v = y * CELL; v < (y + 1) * CELL; v += 2)
    for (let u = x * CELL; u < (x + 1) * CELL; u += 2) {
      const at = (v * SIDE + u) * 4;
      if (pixels[at + 3] < 200) continue;
      const light = [open(pixels[at]), open(pixels[at + 1]), open(pixels[at + 2]), 1];
      for (const to of light[0] > 1.7 * light[1] && light[0] < 0.2 ? [all] : [all, sum])
        light.forEach((n, k) => (to[k] += n));
    }
  const [r, g, b, n] = sum;
  return n > 0.3 * all[3] ? [r / n, g / n, b / n] : null;
}

// `light` are the uniforms of the far land: its clouds draw their shade over woods and open ground alike.
export function makeCards(scene, { texture, sizes, kinds, near, fade, light, room = 26000 }) {
  const plane = new T.InstancedBufferGeometry(),
    place = new T.InstancedBufferAttribute(new Float32Array(room * 4), 4),
    kind = new T.InstancedBufferAttribute(new Float32Array(room * 4), 4),
    index = new Map(kinds.map((k, i) => [k, i])),
    dyes = crowns(new Map(kinds.map((k, i) => [k, sizes[i][4]])));
  plane.setAttribute('position',
    new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
  plane.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  plane.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  plane.setIndex([0, 1, 2, 2, 1, 3]);
  plane.setAttribute('place', place); // where, and how large
  plane.setAttribute('kind', kind); // which, turned how, and its light
  plane.instanceCount = 0;
  const material = new T.MeshLambertMaterial({ map: texture, alphaTest: 0.4, alphaToCoverage: true,
    side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sizes = { value: sizes.map((s) => new T.Vector4(...s.slice(0, 4))) };
    shader.uniforms.dyes = { value: dyes };
    if (light) for (const key of ['cloudMap', 'clock', 'sunWay', 'wet']) shader.uniforms[key] = light[key];
    shader.vertexShader =
      `attribute vec4 place,kind; uniform vec4 sizes[${sizes.length}]; uniform vec3 dyes[${dyes.length}];
      ${light ? 'uniform sampler2D cloudMap; uniform float clock,wet; uniform vec3 sunWay;' : ''}
      varying float lit; varying vec3 plane_; varying vec3 crown,wood;\n` +
      shader.vertexShader
        .replace('#include <uv_vertex>', '')
        .replace(
          '#include <beginnormal_vertex>',
          `
        vec4 form=sizes[int(kind.x)];
        vec2 size=form.xy*place.w;
        vec3 off=cameraPosition-place.xyz;
        float away=length(off),present;
        vec3 ahead=normalize(vec3(off.x,0.,off.z)),right=vec3(ahead.z,0.,-ahead.x);
        // The side of the tree that looks at the eye, of those that were painted.
        float seen=form.z+mod(floor((atan(ahead.x,ahead.z)-kind.y)/6.2831853*form.w+.5),form.w);
        vec2 square=vec2(mod(seen+.1,${ACROSS}.)-.1,floor((seen+.1)/${ACROSS}.));
        vec2 rim=vec2(${(RIM / CELL).toFixed(5)});
        vMapUv=(square+mix(rim,1.-rim,uv))/${ACROSS}.;
        // A crown is round: its left side looks left, its top looks up.
        vec3 objectNormal=normalize(right*position.x*1.7+vec3(0.,position.y*1.1-.1,0.)+ahead*.7);
        // Every tree sinks into the painted wood at a distance of its own, the last ones at the very end. Sifting
        // all of them at once would lay a grid of points over the hill.
        float turn=fract(kind.y*7.31+place.x*.137)*${(fade[1] - fade[0] - 60).toFixed(1)}+${fade[0].toFixed(1)};
        present=step(${near.toFixed(1)},away)*(1.-smoothstep(turn,turn+60.,away));
        lit=kind.z;
        plane_=vec3(1.);
        ${light ? `// The sums are those of the ground in strokes.js: a hill has one side to the light and one away from it,
        // whether it is wooded or bare, and the clouds draw their shade over both.
        float lean=floor(fract(kind.x)*256.+.5);
        vec3 fall=normalize(vec3((7.5-floor(lean/16.))/7.5,1.,(7.5-mod(lean,16.))/7.5));
        float facing=dot(fall,normalize(vec3(sunWay.x,.55*length(sunWay.xz)+.05,sunWay.z)));
        plane_=mix(vec3(1.),mix(vec3(.52,.66,.92),vec3(1.3,1.2,.98),smoothstep(.2,.74,facing)),
          .8*smoothstep(180.,600.,away));
        vec2 above=vec2(place.x,-place.z);
        float overcast_=texture2D(cloudMap,above/2300.+clock*vec2(.0009,.0004)).g*.7
          +texture2D(cloudMap,above/910.+clock*.0011).r*.3;
        plane_*=mix(1.,smoothstep(.4,.54,overcast_)*.68+.46,smoothstep(140.,620.,away)*(1.-.6*wet));` : ''}
        crown=dyes[2*int(kind.w)];
        wood=dyes[2*int(kind.w)+1];
      `,
        )
        .replace(
          '#include <begin_vertex>',
          `
        vec3 transformed=vec3(0.);
        if(present>0.) transformed=place.xyz+present*(right*position.x*size.x+vec3(0.,position.y*size.y-.4*place.w,0.));
      `,
        );
    shader.fragmentShader =
      'varying float lit; varying vec3 crown,wood,plane_;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec4 leafPaint=texture2D(map,vMapUv);
        // The sun shines through leaves and not through wood. Bark is dark and far more red than green.
        float bark=smoothstep(1.6,2.1,leafPaint.r/max(leafPaint.g,.004))*(1.-smoothstep(.2,.4,leafPaint.r));
        // A coat dyes the crown by its brightness, and the wood by its own light. Under a coat every shape has
        // green leaves, so whatever is red there is wood, or gold.
        if(crown.g>0.)leafPaint.rgb=mix(crown*dot(leafPaint.rgb,vec3(.26,.61,.13)),leafPaint.rgb*wood,
          smoothstep(1.35,1.75,leafPaint.r/max(leafPaint.g,.004))*smoothstep(.09,.2,leafPaint.b/max(leafPaint.r,.004)));
        diffuseColor.rgb*=leafPaint.rgb*lit*plane_;
        float edge=fwidth(leafPaint.a);
        diffuseColor.a=clamp((leafPaint.a-.45)/max(edge,.12)+.5,0.,1.);
        if(diffuseColor.a<.06) discard;
      `,
        )
        .replace('#include <alphatest_fragment>', '')
        .replace('#include <normal_fragment_begin>',
          'vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;')
        .replace(
          '#include <emissivemap_fragment>',
          `
        #if NUM_DIR_LIGHTS > 0
          vec3 key=directionalLights[0].direction,backlight=directionalLights[0].color*vec3(1.1,.95,.6);
          float through=pow(max(0.,dot(normalize(vViewPosition),-key)),2.),under=.5-.5*dot(normal,key);
          totalEmissiveRadiance+=diffuseColor.rgb*backlight*(1.-bark)*(.03+.34*through+.13*under);
        #endif
      `,
        );
  };
  const mesh = new T.Mesh(plane, material);
  Object.assign(mesh, { frustumCulled: false, castShadow: false, receiveShadow: false });
  scene.add(mesh);

  // Every square keeps its own cards. Those in view are laid side by side for the graphics card, with a
  // little to spare on both sides, so that this is done again only when the eye has turned or gone on for a
  // bit.
  const cells = new Map(),
    seen = { x: 1e9, z: 0, fx: 0, fz: 0, wide: 0 },
    tint = [0, 0, 0];
  function add(key, rows) {
    const mine = [];
    for (let i = 0; i < rows.length; i += 8) if (index.has(formOf(rows[i]))) mine.push(i);
    if (!mine.length) return;
    const c = { n: mine.length, x: rows[mine[0] + 1], z: rows[mine[0] + 3],
      place: new Float32Array(mine.length * 4), kind: new Float32Array(mine.length * 4) };
    mine.forEach((i, n) => {
      openTint(rows[i + 6], tint);
      // How the ground falls goes behind the point of the first number: sixteen steps to each side.
      const [e, s] = [rows[i + 7] >> 12, rows[i + 7] & 4095].map((n) =>
        Math.min(15, Math.max(0, Math.round(7.5 + 7.5 * ((n / 4095) * 3 - 1.5)))));
      c.place.set([rows[i + 1], rows[i + 2], rows[i + 3], rows[i + 4]], n * 4);
      c.kind.set([index.get(formOf(rows[i])) + (e * 16 + s) / 256, rows[i + 5], Math.min(1, tint[1]), coatOf(rows[i])], n * 4);
    });
    cells.set(key, c);
    seen.x = 1e9;
  }
  function drop(key) {
    if (cells.delete(key)) seen.x = 1e9;
  }
  function update(camera) {
    const e = camera.matrixWorld.elements,
      level = Math.hypot(e[8], e[10]),
      fx = -e[8] / Math.max(level, 1e-6),
      fz = -e[10] / Math.max(level, 1e-6),
      high = Math.tan((camera.fov * Math.PI) / 360),
      // Looking up or down, the corners of the picture reach further to the sides. Straight down it is all.
      rest = level - high * Math.abs(e[9]),
      wide = rest > 0.2 ? Math.atan((high * camera.aspect) / rest) + SPARE : Math.PI;
    if (Math.hypot(e[12] - seen.x, e[14] - seen.z) < 9 &&
      fx * seen.fx + fz * seen.fz > Math.cos(SPARE * 0.8) &&
      Math.abs(wide - seen.wide) < SPARE * 0.2) return;
    Object.assign(seen, { x: e[12], z: e[14], fx, fz, wide });
    let n = 0;
    for (const c of cells.values()) {
      const dx = c.x - e[12],
        dz = c.z - e[14],
        aside = Math.abs(dx * fz - dz * fx) * Math.cos(wide) - (dx * fx + dz * fz) * Math.sin(wide);
      // The first tree of a square stands for it, so all others are within its diagonal.
      if ((wide < Math.PI / 2 && aside > SQUARE) || n + c.n > room) continue;
      place.array.set(c.place, n * 4);
      kind.array.set(c.kind, n * 4);
      n += c.n;
    }
    for (const a of [place, kind]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = n > 0;
    }
    plane.instanceCount = n;
  }
  return { add, drop, update, mesh,
    stats: () => ({ cards: plane.instanceCount, held: [...cells.values()].reduce((s, c) => s + c.n, 0),
      cells: cells.size }) };
}
