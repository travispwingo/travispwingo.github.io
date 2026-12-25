// Clouds to paint a sky with. Ten of them lie on one sheet: two towers, six heaps and two long bars. Each is
// a crowd of round puffs, small ones on the shoulders of large ones, drawn once by the graphics card and then
// gone over with a brush. The sheet does not hold their colour but how they are shaped, so that the sun can wander
// round them: which way the surface looks (red, green), how deep it lies in a fold (blue), and where there is
// cloud at all (alpha). Every day of the game has a sheet of its own.
import * as T from '../lib/three.module.min.js';
import { random } from '../realm.js';

// Where they lie on the sheet: left, bottom, width, height, as shares of it. The sheet is twice as wide as high.
export const CLOUDS = [
  [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5],
  [0, 0.25, 0.25, 0.25], [0.25, 0.25, 0.25, 0.25], [0.5, 0.25, 0.25, 0.25], [0.75, 0.25, 0.25, 0.25],
  [0, 0, 0.25, 0.25], [0.25, 0, 0.25, 0.25],
  [0.5, 0, 0.5, 0.125], [0.5, 0.125, 0.5, 0.125],
];
export const FIRST = { tower: 0, heap: 2, bar: 8 },
  MANY = { tower: 2, heap: 6, bar: 2 };

// One cloud in a field `long` wide and 1 high: [x, y, towards us, radius] for each puff.
function puffs(rand, { long, top, lumps, size, flat = 1 }) {
  const out = [],
    half = long / 2 - 0.12,
    base = 0.1,
    // Its outline: one, two or three crowns, the highest of them not in the middle.
    crowns = Array.from({ length: 1 + Math.floor(rand() * 2.6) }, (_, i) =>
      [(rand() * 1.3 - 0.65) * half, (i ? 0.45 + 0.4 * rand() : 1) * (top - base), half * (0.24 + 0.34 * rand())]),
    line = (x) => {
      const edge = Math.sqrt(Math.max(0, 1 - (x / half) ** 2));
      let high = 0.2 * (top - base);
      for (const [at, up, wide] of crowns) high = Math.max(high, up * Math.exp(-(((x - at) / wide) ** 2)));
      return base + high * edge;
    };
  const add = (x, y, z, r, depth) => {
    if (y - r * 0.2 < base || y + r * flat > 0.96 || Math.abs(x) + r > long / 2 - 0.02) return;
    out.push([x, y, z, r]);
    if (!depth) return;
    const count = depth > 1 ? 9 : 7;
    for (let i = 0; i < count; i++) {
      // On the shoulders and towards us, seldom below.
      const a = Math.PI * (rand() * 1.3 - 0.15),
        up = rand() * 1.2,
        out_ = Math.cos(up);
      add(x + Math.cos(a) * out_ * r * 0.92, y + Math.sin(a) * out_ * r * 0.92 * flat, z + Math.sin(up) * r * 0.7,
        r * (0.32 + 0.3 * rand()), depth - 1);
    }
  };
  for (let i = 0; i < lumps; i++) {
    const x = (rand() * 2 - 1) * half,
      high = line(x),
      r = size * (0.55 + 0.75 * rand()) * (0.55 + 0.6 * ((high - base) / (top - base))),
      y = Math.max(base + r * 0.35, base + (high - base) * Math.sqrt(rand()) - r * 0.7);
    add(x, y, (rand() - 0.6) * 0.3, r, 2);
  }
  return out;
}

const field = `
  float grain(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+tone_)*43758.5453);}
  float soft(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),mix(grain(i+vec2(0.,1.)),grain(i+vec2(1.,1.)),f.x),f.y);
  }
  float rough(vec2 p){return soft(p)*.5+soft(p*2.03+7.1)*.26+soft(p*4.1+3.7)*.15+soft(p*8.3+1.9)*.09;}
`;

// `wide` pixels, half as high.
export function cloudSheet(wide) {
  const sheet = new T.WebGLRenderTarget(wide, wide / 2, { depthBuffer: false, generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 2 });
  sheet.texture.name = 'clouds';
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    shape = new T.PlaneGeometry(2, 2),
    // Both stay for the next day: a shader that is built while somebody walks holds up his frame.
    round = new T.ShaderMaterial({
      vertexShader: `attribute vec4 puff; attribute vec3 field; varying vec2 at; varying vec3 deep;
        void main(){
          at=position.xy;deep=vec3(puff.zw,field.z+at.y*puff.w);
          gl_Position=vec4((puff.xy+at*puff.w*field.xy)*2.-1.,0.,1.);
        }`,
      fragmentShader: `varying vec2 at; varying vec3 deep;
        void main(){
          float d=dot(at,at);
          // Nothing hangs down into the field below.
          if(d>1.||deep.z<.02)discard;
          float up=deep.x+deep.y*sqrt(1.-d);
          gl_FragDepth=clamp(.5-up*.4,0.,1.);
          gl_FragColor=vec4(at,up,1.);
        }`,
    }),
    brush = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { form: { value: null }, tone_: { value: 0 } },
      vertexShader: 'varying vec2 at; void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 at; uniform sampler2D form; uniform float tone_; ${field}
        void main(){
          vec2 p=at*vec2(2.,1.);
          // The brush trembles: wide lobes, and at the rim threads that the wind has drawn out.
          vec2 shake=(vec2(rough(p*22.),rough(p*22.+9.3))-.5)*.022+(vec2(rough(p*95.),rough(p*95.+5.1))-.5)*.0075;
          vec2 q=at+shake*vec2(.5,1.);
          vec4 own=texture2D(form,q);
          float much=0.,fold=0.,all=0.;
          vec2 lean=vec2(0.);
          for(int i=0;i<40;i++){
            float a=float(i)*2.39996,r=sqrt((float(i)+.5)/40.);
            vec4 s=texture2D(form,q+vec2(cos(a)*.5,sin(a))*r*.034);
            much+=s.a*(1.-r*.6);all+=1.-r*.6;
            lean+=s.xy*s.a;
            fold+=own.a*s.a*clamp((s.z-own.z)*7.-r*.35,0.,1.);
          }
          much/=all;
          // Large forms count more than the last little puff.
          vec2 look=own.xy*.42+lean/max(1.,much*all)*1.05;
          look/=max(1.,length(look));
          float tatter=rough(p*46.+3.);
          float cover_=smoothstep(.36,.62,much*.8+own.a*.24+(tatter-.5)*.34);
          // Its belly is nearly flat, for all of it stands on the same warm air.
          float up=at.y>.5?at.y*2.-1.:at.y>.25?at.y*4.-1.:at.x<.5?at.y*4.:fract(at.y*8.);
          cover_*=smoothstep(.075,.135,up+(rough(p*vec2(30.,60.))-.5)*.07);
          gl_FragColor=vec4(look*.5+.5,clamp(1.-fold/40.*1.9,0.,1.),cover_);
        }`,
    });
  return {
    map: sheet.texture,
    // Paints all clouds anew, for the day `seed`.
    paint(renderer, seed) {
      const rand = random(seed * 7919 + 31),
        rows = [];
      CLOUDS.forEach(([left, low, w, h], n) => {
        const long = (w * 2) / h,
          kind = n < FIRST.heap ? { top: 0.94, lumps: 30, size: 0.16 }
            : n < FIRST.bar ? { top: 0.5 + 0.42 * rand(), lumps: 20, size: 0.17 }
            : { top: 0.5 + 0.3 * rand(), lumps: 44, size: 0.17, flat: 0.8 };
        for (const [x, y, z, r] of puffs(rand, { long, ...kind }))
          rows.push(left + ((x + long / 2) / long) * w, low + y * h, z, r, w / long, h, y, 0);
      });
      const g = new T.InstancedBufferGeometry(),
        list = new T.InstancedInterleavedBuffer(new Float32Array(rows), 8);
      g.index = shape.index;
      g.setAttribute('position', shape.attributes.position);
      g.setAttribute('puff', new T.InterleavedBufferAttribute(list, 4, 0));
      g.setAttribute('field', new T.InterleavedBufferAttribute(list, 3, 4));
      g.instanceCount = rows.length / 8;
      const form = new T.WebGLRenderTarget(wide, wide / 2, { type: T.HalfFloatType, magFilter: T.LinearFilter }),
        mesh = new T.Mesh(g, round),
        before = renderer.getRenderTarget(),
        clear = renderer.getClearColor(new T.Color()),
        alpha = renderer.getClearAlpha(),
        { autoClear } = renderer;
      brush.uniforms.form.value = form.texture;
      brush.uniforms.tone_.value = rand() * 40;
      mesh.frustumCulled = false;
      renderer.autoClear = true;
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(form);
      renderer.render(mesh, eye);
      mesh.geometry = shape;
      mesh.material = brush;
      renderer.setRenderTarget(sheet);
      renderer.render(mesh, eye);
      renderer.setRenderTarget(before);
      renderer.setClearColor(clear, alpha);
      renderer.autoClear = autoClear;
      form.dispose();
      g.dispose();
    },
    dispose() {
      for (const thing of [sheet, shape, round, brush]) thing.dispose();
    },
  };
}
