// Streams, ponds and falls of the six hand-made regions. The sheet is see-through at the bank and deep in the
// middle, with painted ripples that run with the current, and every land has water of its own. At the
// southern shore it goes over into the sea of the open country (stage/water.js), or into one of its own when
// there is no land around the heart.
import * as T from './lib/three.module.min.js';
import { random, zones, waterAt } from './realm.js';
import { falls, icehole, seaLevel } from './relief.js';
import { regionWeight } from './atmosphere.js';
import { air } from './climate.js';

const { smoothstep: ease, clamp, lerp } = T.MathUtils;

// One tile of painted water. Red and green lean the surface, blue holds the bright net of crests, alpha broad
// cloudy strokes. All of it repeats without a seam.
let tile;
export function ripples() {
  if (tile) return tile;
  const n = 256,
    rand = random(4417),
    wrap = (v) => v - Math.floor(v);
  const octave = (m) => {
    const grid = Float32Array.from({ length: m * m }, rand);
    return (u, v) => {
      const x = wrap(u) * m,
        y = wrap(v) * m,
        i = Math.floor(x),
        j = Math.floor(y),
        a = ease(x - i, 0, 1),
        b = ease(y - j, 0, 1);
      const at = (p, q) => grid[(q % m) * m + (p % m)];
      return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
    };
  };
  const [slow, mid, fine] = [5, 11, 27].map(octave);
  const m = 9,
    seeds = Array.from({ length: m * m }, () => [rand(), rand()]);
  // The distance to the wall between two cells draws the net that light throws on moving water.
  const net = (u, v) => {
    const x = wrap(u) * m,
      y = wrap(v) * m;
    let first = 9,
      second = 9;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const p = Math.floor(x) + i,
          q = Math.floor(y) + j,
          [a, b] = seeds[((q + m) % m) * m + ((p + m) % m)];
        const d = Math.hypot(p + a - x, q + b - y);
        if (d < first) [first, second] = [d, first];
        else if (d < second) second = d;
      }
    return second - first;
  };
  const rise = new Float32Array(n * n),
    // Steep flanks of a crest must stop at the last step of a byte. Rolled over, they would face the other
    // way.
    data = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n,
        bend = (slow(u, v) - 0.5) * 0.16,
        sway = (mid(u + 0.3, v) - 0.5) * 0.07;
      const wall = net(u + bend + sway, v - bend + sway),
        crest = (1 - ease(wall, 0.01, 0.15)) * ease(mid(u, v + 0.4) + 0.4 * fine(u, v), 0.5, 0.95);
      const i = y * n + x;
      rise[i] = slow(u, v) * 0.9 + mid(u, v) * 0.6 + fine(u, v) * 0.22 + crest * 0.24;
      data[i * 4 + 2] = 255 * crest;
      data[i * 4 + 3] = 255 * clamp(0.62 * slow(u + 0.13, v) + 0.38 * mid(u, v + 0.61), 0, 1);
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const at = (a, b) => rise[((b + n) % n) * n + ((a + n) % n)];
      const i = (y * n + x) * 4;
      data[i] = 128 + 270 * (at(x - 1, y) - at(x + 1, y));
      data[i + 1] = 128 + 270 * (at(x, y - 1) - at(x, y + 1));
    }
  tile = new T.DataTexture(data, n, n);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.magFilter = T.LinearFilter;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 4;
  tile.needsUpdate = true;
  return tile;
}

// The water of each land: over the bank, over the deep, then how much weed, fire and starlight is in it.
const looks = [
  { shallow: 0x2c8a86, deep: 0x07304f, weed: 0, fire: 0, stars: 0 },
  { shallow: 0x55804a, deep: 0x0f3034, weed: 0.12, fire: 0, stars: 0 },
  { shallow: 0x3f6636, deep: 0x082621, weed: 1, fire: 0, stars: 0 },
  { shallow: 0x3a2f38, deep: 0x090c16, weed: 0, fire: 1, stars: 0 },
  { shallow: 0x4a4ea6, deep: 0x120f48, weed: 0, fire: 0, stars: 1 },
  { shallow: 0x4f9cb8, deep: 0x0c3458, weed: 0, fire: 0, stars: 0 },
].map((look) => ({ ...look, shallow: new T.Color(look.shallow), deep: new T.Color(look.deep) }));
function lookAt(x, z, out) {
  out.shallow.setRGB(0, 0, 0);
  out.deep.setRGB(0, 0, 0);
  out.weed = out.fire = out.stars = 0;
  for (const zone of zones) {
    const w = regionWeight(zone, x, z, 14);
    if (!w) continue;
    const look = looks[zone.id];
    for (const key of ['shallow', 'deep'])
      for (const c of 'rgb') out[key][c] += look[key][c] * w;
    for (const key of ['weed', 'fire', 'stars']) out[key] += look[key] * w;
  }
  return out;
}

function sheetMaterial(clock, rim) {
  const material = new T.MeshLambertMaterial({ transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, ripples: { value: ripples() }, rain: air.rain, rim });
    shader.vertexShader =
      `attribute vec3 shallow,deep; attribute vec4 mood; attribute vec4 stream;
      varying vec3 vShallow,vDeep,vPlace; varying vec4 vMood,vStream;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vShallow=shallow; vDeep=deep; vMood=mood; vStream=stream; vPlace=position;
    `,
      );
    shader.fragmentShader =
      `uniform float clock,rain; uniform vec3 rim; uniform sampler2D ripples;
      varying vec3 vShallow,vDeep,vPlace; varying vec4 vMood,vStream;
      // Rings of rain: every square metre holds one drop at a time.
      float drops(vec2 at,float t){
        vec2 cell=floor(at);
        vec3 h=vec3(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),dot(cell,vec2(419.2,371.9)));
        h=fract(sin(h)*43758.5453);
        float age=fract(t+h.z),d=length(fract(at)-.25-.5*h.xy);
        return smoothstep(.05,.0,abs(d-age*.42))*(1.-age)*(1.-age);
      }\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      float depth=vStream.z,foam=vStream.w;
      float ice=vMood.x,weed=vMood.y,fire=vMood.z,stars=vMood.w;
      vec2 at=vPlace.xz;
      // Two copies of the ripples take turns to run with the current, so it never stretches them.
      float turn=clock*.21,a=fract(turn),b=fract(turn+.5),share=abs(2.*a-1.);
      vec2 run=vStream.xy*1.35;
      vec4 drift=mix(texture2D(ripples,at*.17-run*a*.17),texture2D(ripples,at*.17+.43-run*b*.17),share);
      vec4 swell=texture2D(ripples,mat2(.8,.6,-.6,.8)*at*.071+clock*vec2(.006,.0043));
      vec2 lean=(drift.rg-.5)*1.1+(swell.rg-.5)*.9;
      float rings=rain*(drops(at*1.3,clock*1.1)+drops(at*1.9+7.,clock*1.4+.4));
      vec3 surfaceUp=normalize(vec3(lean.x*.3+rings*.3,1.,lean.y*.3));
      vec3 toEye=normalize(cameraPosition-vPlace);
      float flat_=pow(1.-clamp(dot(surfaceUp,toEye),0.,1.),3.);
      float strokes=drift.a*.55+swell.a*.45;
      // Bright crests come and go in patches instead of covering everything like a net.
      float net=max(drift.b,.7*swell.b)*smoothstep(.4,.62,swell.a*.6+drift.a*.4);
      // From the colour of the bank to the colour of the deep, in broad strokes of the brush.
      float down=smoothstep(.04,1.35,depth+(strokes-.5)*.5);
      diffuseColor.rgb=mix(vShallow,vDeep,down)*(.8+.45*strokes);
      diffuseColor.a=mix(.16,.94,smoothstep(.0,.95,depth+(strokes-.5)*.25));
      // Duckweed gathers along the banks and lies open where the current runs.
      float calm=.3*(1.-smoothstep(0.,.8,depth))-.22*length(vStream.xy)+.02;
      // Duckweed: a dark mat of small round leaves, a few broad pads among them. Towards its edge the mat
      // falls apart into single leaves.
      float bloom=weed*(swell.a*.62+drift.a*.2+calm),mat=0.;
      if(bloom>.45){
        float thick=smoothstep(.52,.62,bloom),apart=clamp(length(fwidth(at))/.09-.25,0.,1.);
        vec3 pads=vec3(.03,.062,.02);
        mat=thick*.9;
        for(int k=0;k<18;k++){
          float broad=step(9.,float(k)),cell=mix(.17,.58,broad),n=mod(float(k),9.);
          vec2 q=at/cell+broad*17.3,home=floor(q)+vec2(mod(n,3.),floor(n/3.))-1.;
          vec3 h=vec3(dot(home,vec2(127.1,311.7)),dot(home,vec2(269.5,183.3)),dot(home,vec2(419.2,371.9)));
          h=fract(sin(h)*43758.5);
          if(bloom+(h.x-.5)*.09<.53 || broad*h.y>.34) continue;
          vec2 off=(q-home-.2-.6*h.yz)/(.36+.22*h.x);
          float d=length(off),slit=abs(atan(off.y,off.x)-6.*h.z+3.);
          d+=broad*smoothstep(.3,.0,slit)*.9;
          float leaf=1.-smoothstep(.84,1.,d);
          vec3 green=mix(vec3(.075,.16,.04),vec3(.22,.3,.055),h.z*h.z);
          green*=.72+.34*smoothstep(.35,.95,d)+.3*dot(off,vec2(-.6,-.5))+broad*.12*sin(atan(off.y,off.x)*9.);
          pads=mix(pads,green,leaf);
          mat=max(mat,leaf);
        }
        float leaves=texture2D(ripples,at*.31).b*.6+texture2D(ripples,at*.7+.3).a*.6;
        pads=mix(pads,mix(vec3(.045,.09,.024),vec3(.15,.22,.05),leaves),apart);
        mat=mix(mat,smoothstep(.5,.6,bloom),apart);
        diffuseColor.rgb=mix(diffuseColor.rgb,pads*(.7+.6*leaves),mat);
      }
      diffuseColor.a=mix(diffuseColor.a,.97,mat);
      // Ice is a lid: milky at the rim, blue-green and clear in the middle, with white cracks deep inside.
      vec2 cold=at*.115+.04*(swell.rg-.5);
      float cracks=pow(texture2D(ripples,cold).b,1.6),veins=texture2D(ripples,cold*2.7+.21).b;
      float frost=smoothstep(.55,.78,texture2D(ripples,at*.043+.2).a+.5*smoothstep(.9,.1,depth));
      vec3 lid=mix(vec3(.018,.105,.19),vec3(.085,.28,.39),smoothstep(.3,.7,texture2D(ripples,at*.06).a));
      lid=mix(lid,vec3(.42,.6,.72),clamp(cracks*.95+veins*.22,0.,1.));
      lid=mix(lid,vec3(.5,.61,.76),frost*.9);
      // Towards the bank the lid disappears under the snow, which has drifted almost a metre over its rim.
      lid=mix(vec3(.6,.73,.9),lid,smoothstep(.42,.85,depth+(strokes-.5)*.2));
      // It breaks into floes where the stream runs free again.
      float floes=smoothstep(.42,.5,ice+(texture2D(ripples,at*.19).a-.5)*.9*step(ice,.98));
      diffuseColor.rgb=mix(diffuseColor.rgb,lid,floes);
      diffuseColor.a=mix(diffuseColor.a,smoothstep(.4,.7,depth),floes);
      float open=(1.-mat)*(1.-floes);
      // A soft line of foam breathes along the shore, and churns under a fall.
      float lap=depth-.07-.05*sin(clock*1.1+strokes*9.);
      float shore=(1.-smoothstep(.0,.09,abs(lap)))*smoothstep(.25,.6,net+strokes*.55)*(1.-fire);
      float churn=foam*smoothstep(.45,.8,net*.7+strokes*.5+foam*.35);
      float white=clamp(max(shore*.55,churn),0.,1.)*open;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.93,.96),white);
      diffuseColor.a=max(diffuseColor.a,white*.95);
      diffuseColor.a*=smoothstep(-.02,.05,depth+foam);
    `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
      vec3 normal=normalize((viewMatrix*vec4(mix(surfaceUp,vec3(0.,1.,0.),max(mat,floes*.8)),0.)).xyz);
      vec3 nonPerturbedNormal=normal;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      // At a flat angle the sheet turns into the sky above it.
      vec3 upper=fogColor;
      #if NUM_HEMI_LIGHTS > 0
        upper=hemisphereLights[0].skyColor*.42;
      #endif
      vec3 mirror=mix(fogColor*1.02,upper,smoothstep(.05,.7,toEye.y+lean.y*.16))*(.72+.3*strokes);
      float gloss=clamp(flat_*(.86+.22*lean.x),0.,.88)*(open+.32*floes);
      outgoingLight=mix(outgoingLight,mirror,gloss*(1.-.55*fire));
      #if NUM_DIR_LIGHTS > 0
        vec3 key=directionalLights[0].color;
        vec3 toKey=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
        // Painted light: strokes on the crests, and sparks where the sun meets the eye.
        outgoingLight+=key*net*open*(.03+.09*flat_)*(1.-.7*fire);
        float glint=max(0.,dot(reflect(-toEye,normalize(vec3(lean.x,1.,lean.y))),toKey));
        outgoingLight+=key*(smoothstep(.93,.995,glint)*(.1+.9*net)*.5+pow(glint,18.)*.07)*(open+.4*floes);
      #endif
      // Fire breathes along the edge of black water, and stars hang in the violet.
      float brim=exp(-max(depth,0.)*4.2)*(.6+.4*sin(clock*.9+strokes*8.));
      float vein=smoothstep(.55,1.,swell.b)*(.5+.5*sin(clock*.7+at.x*.5));
      outgoingLight+=fire*open*(vec3(2.3,.48,.05)*(brim*(.35+net)+vein*.32)+vec3(.5,.04,.01)*brim);
      float spark=pow(texture2D(ripples,at*.61+.03*lean).b,7.)*(.5+.5*sin(clock*2.1+at.x*3.+at.y*4.));
      outgoingLight+=stars*open*(vec3(.75,.72,1.5)*spark*1.6+vec3(.16,.1,.42)*smoothstep(.45,.75,strokes)*.8);
      diffuseColor.a=clamp(max(diffuseColor.a,gloss*1.1*smoothstep(.4*floes,.12+.6*floes,depth)),0.,1.);
      // Here it ends: far from the eye, and at the southern shore.
      diffuseColor.a*=smoothstep(rim.y,rim.x,vFogDepth)*smoothstep(rim.z+4.,rim.z-4.,vPlace.z);
      #include <opaque_fragment>
    `,
        );
  };
  return material;
}

// A place to the centimetre and a level to the hand, in one number.
const keyAt = (x, z, level) =>
  ((Math.round(x * 100) + 5e4) * 2e5 + Math.round(z * 100) + 5e4) * 1e4 + Math.round(level * 10) + 5e3;
// Gathers squares of water into one sheet.
class Sheet {
  constructor() {
    this.points = [];
    this.index = [];
    // The same triangles by squares of 24 metres, and a plainer list of each for the distance.
    this.squares = new Map();
    this.data = { shallow: [], deep: [], mood: [], stream: [] };
    this.seen = new Map();
    this.look = { shallow: new T.Color(), deep: new T.Color() };
  }
  // The number of a corner that is there already. Up to four squares share it.
  at(x, z, level) {
    return this.seen.get(keyAt(x, z, level));
  }
  corner(x, z, level, { depth, dx = 0, dz = 0, ice = 0, foam = 0 }) {
    const known = this.at(x, z, level);
    if (known !== undefined) return known;
    const { shallow, deep, weed, fire, stars } = lookAt(x, z, this.look),
      { data } = this;
    this.points.push(x, level, z);
    data.shallow.push(shallow.r, shallow.g, shallow.b);
    data.deep.push(deep.r, deep.g, deep.b);
    data.mood.push(ice, weed, fire, stars);
    data.stream.push(dx, dz, depth, foam);
    this.seen.set(keyAt(x, z, level), this.points.length / 3 - 1);
    return this.points.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.index.push(a, b, d, b, c, d);
  }
  // A square of six metres is done. `quads` holds the corners of its eight by eight small ones, or nothing where
  // there is no water. Where water fills a larger square from edge to edge, one quad does as well from afar.
  close(X, Z, quads) {
    const key = [Math.floor(X / 24), Math.floor(Z / 24)].join(),
      square = this.squares.get(key) ?? { fine: [], plain: [] };
    const full = (i, j, n) => {
      for (let k = i; k < i + n; k++) for (let l = j; l < j + n; l++) if (!quads[k * 8 + l]) return false;
      return true;
    };
    const join = (i, j, n) => {
      if (n === 1 || (n < 8 && full(i, j, n))) {
        const m = n - 1,
          a = quads[i * 8 + j]?.[0];
        if (a === undefined) return;
        const b = quads[i * 8 + j + m][1],
          c = quads[(i + m) * 8 + j + m][2],
          d = quads[(i + m) * 8 + j][3];
        square.plain.push(a, b, d, b, c, d);
      } else {
        const h = n / 2;
        join(i, j, h);
        join(i + h, j, h);
        join(i, j + h, h);
        join(i + h, j + h, h);
      }
    };
    join(0, 0, 8);
    for (const q of quads) if (q) square.fine.push(q[0], q[1], q[3], q[1], q[2], q[3]);
    if (square.fine.length) this.squares.set(key, square);
  }
  mesh(material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.points.map((_, i) => Number(i % 3 === 1)), 3));
    for (const [key, list] of Object.entries(this.data))
      g.setAttribute(key, new T.Float32BufferAttribute(list, list.length / (this.points.length / 3)));
    g.setIndex(this.index);
    const mesh = new T.Mesh(g, material);
    mesh.receiveShadow = true;
    // After the painted horizon, before sparks and spells.
    mesh.renderOrder = -4;
    return mesh;
  }
}
const churnAt = (x, z) =>
  falls.reduce((sum, f) => {
    const [dx, dz] = [f.dx ?? 0, f.dz ?? 1],
      along = (x - f.x) * dx + (z - f.z) * dz - 1.6,
      across = (x - f.x) * dz - (z - f.z) * dx;
    return f.ice
      ? sum
      : Math.max(sum, 1 - ease(Math.hypot(along * (along > 0 ? 0.7 : 1), across * 0.8), 0.6, 4.6));
  }, 0);

function* inland(land, zone, material) {
  const sheet = new Sheet(),
    size = 0.75;
  // Look for water in coarse squares first, then cut those finely.
  for (let X = zone.x - 90; X < zone.x + 90; X += 6) {
    yield;
    for (let Z = zone.z - 90; Z < zone.z + 96; Z += 6) {
      if (!waterAt(X + 3, Z + 3, 5.4) || (Z >= zone.z + 90 && zone.z < 0)) continue;
      const quads = [];
      for (let x = X; x < X + 6; x += size)
        for (let z = Z; z < Z + 6; z += size) {
          const mid = waterAt(x + size / 2, z + size / 2, 1.1);
          quads.push(null);
          if (!mid) continue;
          const at = [
            [x, z],
            [x, z + size],
            [x + size, z + size],
            [x + size, z],
          ].map(([a, b]) => {
            const hole = Math.hypot(a - icehole.x, b - icehole.z) < icehole.r + 0.35,
              ice = Number(mid.ice && !hole),
              // A lid of ice lies a finger above its own ground, so the two never flicker.
              level = mid.level + (ice ? 0.035 : 0),
              known = sheet.at(a, b, level);
            if (known !== undefined) return known;
            const w = waterAt(a, b, 3) || mid,
              depth = mid.ice ? Math.max(-w.gap * 0.5, hole ? 1.3 : -1) : mid.level - land(a, b);
            return sheet.corner(a, b, level, {
              depth,
              dx: w.dx,
              dz: w.dz,
              ice: ice ? 1 - ease(b, -101, -88) : 0,
              foam: churnAt(a, b),
            });
          });
          sheet.quad(...at);
          quads[quads.length - 1] = at;
        }
      sheet.close(X, Z, quads);
    }
  }
  return sheet.index.length ? { mesh: sheet.mesh(material), squares: [...sheet.squares.values()] } : null;
}
// The sea lies finely cut along the coast and coarsely further out.
function sea(land, material) {
  const sheet = new Sheet(),
    rows = [];
  for (let z = 87; z < 111; z += 2) rows.push(z);
  for (let z = 111, step = 4; z < 420; z += step, step *= 1.5) rows.push(z);
  const at = (x, z) =>
    sheet.corner(x, z, seaLevel, { depth: z > 118 ? 5 : seaLevel - land(x, z), dx: 0.05, dz: -0.25 });
  for (let i = 0; i + 1 < rows.length; i++) {
    const step = rows[i] < 111 ? 3 : 12;
    for (let x = -228; x < 588; x += step)
      sheet.quad(at(x, rows[i]), at(x, rows[i + 1]), at(x + step, rows[i + 1]), at(x + step, rows[i]));
  }
  return sheet.mesh(material);
}

/* Falls */

const curtainGLSL = `
  vec2 fell=vec2(vRun.x*1.7,vRun.y);
  float race=clock*(.55+.12*vRun.z);
  vec4 broad=texture2D(ripples,vec2(fell.x*.33+vRun.z*.31,pow(fell.y,.62)*.16-race*.42));
  vec4 thin=texture2D(ripples,vec2(fell.x*.95+vRun.z*.17,pow(fell.y,.62)*.24-race*.7));
  float strands=broad.a*.75+thin.a*.55+thin.b*.35;
  float body=smoothstep(.5,.86,strands);
`;
function curtainMaterial(clock) {
  const material = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, ripples: { value: ripples() } });
    // run: metres across, metres fallen, which of the curtains, and how far down as a share.
    shader.vertexShader =
      'attribute vec4 run; varying vec4 vRun; attribute float rim; varying float vRim;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRun=run; vRim=rim;');
    shader.fragmentShader =
      'uniform float clock; uniform sampler2D ripples; varying vec4 vRun; varying float vRim;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          curtainGLSL +
            `
      vec3 clear_=mix(vec3(.16,.42,.5),vec3(.36,.68,.72),strands);
      diffuseColor.rgb=mix(clear_,vec3(.88,.96,1.),body*.8+.25*smoothstep(.6,1.,vRun.w));
      float ragged=smoothstep(0.,.32,vRim+(thin.a-.5)*.42);
      diffuseColor.a=ragged*mix(.62,.97,body)*smoothstep(-.05,.06,vRun.w);
      // The outer veils are only strands.
      if(vRun.z>.5)diffuseColor.a*=smoothstep(.42,.72,strands+.1*vRun.w);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight=max(outgoingLight,diffuseColor.rgb*fogColor*.55);
      #include <opaque_fragment>
    `,
        );
  };
  return material;
}
function curtain(list) {
  const points = [],
    run = [],
    rim = [],
    index = [];
  for (const f of list)
    for (let veil = 0; veil < 3; veil++) {
      const drop = f.top - f.foot + 0.25,
        [dx, dz] = [f.dx ?? 0, f.dz ?? 1],
        cols = 12,
        rows = 14,
        start = points.length / 3,
        wide = f.w * [1.06, 0.86, 1.12][veil];
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = (i / cols) * 2 - 1,
            t = j / rows;
          // Over the lip in a round bend, then down in the long curve of a throw.
          const out = -0.9 + 0.9 * Math.min(1, t * 6) + (0.95 + veil * 0.34) * Math.sqrt(t)
            + 0.16 * Math.sin(u * 7 + veil * 2) * t,
            fall = drop * Math.max(0, (t - 0.07) / 0.93) ** 1.55,
            across = u * wide * (1 + 0.1 * t);
          points.push(
            f.x + dx * out + dz * across,
            f.top + 0.02 + veil * 0.05 * (1 - t) - fall,
            f.z + dz * out - dx * across,
          );
          run.push(across + veil * 3.7 + f.x, fall, veil, t);
          rim.push(1 - Math.abs(u));
          if (i < cols && j < rows) {
            const k = start + j * (cols + 1) + i;
            index.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
          }
        }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('run', new T.Float32BufferAttribute(run, 4));
  g.setAttribute('rim', new T.Float32BufferAttribute(rim, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
// Spray stands at the foot of every fall and drifts away downstream.
function sprayMaterial(clock) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock, ripples: { value: ripples() } },
    fog: true,
    vertexShader: `
      attribute vec4 puff; uniform float clock; varying vec2 vUv; varying float vLife,vSeed;
      #include <fog_pars_vertex>
      void main(){
        float life=fract(clock*(.16+.1*fract(puff.w*7.))+puff.w);
        vec3 at=vec3(instanceMatrix[3])+puff.xyz*life+vec3(0.,.2+puff.y*life,0.);
        vec4 mvPosition=viewMatrix*vec4(at,1.);
        mvPosition.xy+=position.xy*instanceMatrix[0].x*(.5+life*1.3);
        vUv=uv; vLife=life; vSeed=puff.w;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      uniform sampler2D ripples; uniform float clock; varying vec2 vUv; varying float vLife,vSeed;
      #include <fog_pars_fragment>
      void main(){
        float cloud=texture2D(ripples,vUv*.32+vSeed+clock*.01).a;
        float d=length(vUv-.5)*2.;
        float a=smoothstep(1.,.15,d+(cloud-.5)*.9)*sin(vLife*3.1416)*.34;
        gl_FragColor=vec4(mix(fogColor,vec3(.93,.98,1.),.55)*(.8+.3*cloud),a);
        #include <fog_fragment>
      }
    `,
  });
}

// From these metres to those the water melts away, and south of the last number there is none. Around the heart
// the ground itself is painted as water from afar (stage/ground.js), and the sea begins at the shore. `alone`,
// the sea is one of these sheets and melts into the haze of the painted horizon.
const RIM = new T.Vector3(300, 410, 89),
  ALONE = new T.Vector3(150, 275, 1e5);
export function* waters(scene, height, clock, alone, addSheet = (mesh) => scene.add(mesh)) {
  const { land } = height,
    material = sheetMaterial(clock, { value: alone ? ALONE : RIM });
  if (alone) scene.add(sea(land, material));
  for (const zone of zones) {
    const sheet = yield* inland(land, zone, material);
    if (!sheet) continue;
    addSheet(sheet.mesh, sheet.squares, { reach: (alone ? ALONE : RIM).y, plainly: 110 });
  }
  yield;
  const running = falls.filter((f) => !f.ice && f.top - f.foot > 0.5);
  if (!running.length) return;
  const drop = new T.Mesh(curtain(running), curtainMaterial(clock));
  drop.renderOrder = -3;
  // Fall by fall, so that only those in sight are drawn.
  const { array } = drop.geometry.index,
    long = array.length / running.length;
  addSheet(drop, running.map((_, i) => ({ fine: array.slice(i * long, (i + 1) * long), plain: [] })), {
    reach: 900, plainly: Infinity,
  });
  const each = 16,
    card = new T.PlaneGeometry(1, 1),
    rand = random(88),
    puffs = new Float32Array(running.length * each * 4);
  const spray = new T.InstancedMesh(card, sprayMaterial(clock), running.length * each),
    m = new T.Matrix4();
  running.forEach((f, n) => {
    const [dx, dz] = [f.dx ?? 0, f.dz ?? 1],
      size = 1.1 + 0.26 * (f.top - f.foot);
    for (let i = 0; i < each; i++) {
      const across = (rand() * 2 - 1) * f.w,
        k = n * each + i,
        out = 1.1 + rand() * 1.4;
      m.makeScale(size * (0.7 + rand() * 0.7), 1, 1);
      m.setPosition(f.x + dx * out + dz * across, f.foot, f.z + dz * out - dx * across);
      spray.setMatrixAt(k, m);
      puffs.set(
        [dx * 1.6 + (rand() - 0.5) * 2, 0.5 + rand() * 0.9, dz * 1.6 + (rand() - 0.5) * 2, rand()],
        k * 4,
      );
    }
  });
  card.setAttribute('puff', new T.InstancedBufferAttribute(puffs, 4));
  spray.renderOrder = -2;
  spray.frustumCulled = false;
  scene.add(spray);
}
