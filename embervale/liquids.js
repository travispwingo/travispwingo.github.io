// Water that falls and ripples, and iron that flows. Whatever a town pours is one mesh with one moving paint.
import * as T from './lib/three.module.min.js';

const kinds = { fall: 0, pool: 1, lava: 2 };
const point = new T.Vector3(),
  across = new T.Vector3(),
  along = new T.Vector3(),
  bend = new T.Vector3();
// Lay out the sheets that a builder has collected. `wide` and `long` are metres, so that the paint keeps its
// size; a `flat` sheet is measured as it lies.
export function pour(sheets, material) {
  const points = [],
    bends = [],
    coords = [],
    tints = [],
    index = [],
    tint = new T.Color();
  for (
    const { fn, kind, frame, color = 0x6fd6ee, wide = 1, long = 1, sub = [4, 4], seed = 0, flat } of sheets
  ) {
    const start = points.length / 3;
    tint.set(color);
    for (let j = 0; j <= sub[1]; j++)
      for (let i = 0; i <= sub[0]; i++) {
        const u = i / sub[0],
          v = j / sub[1],
          e = 0.01;
        // The middle of a pool and the lip of a fall have no slope of their own. They take that of the water
        // beside them.
        const w = Math.min(0.98, Math.max(0.02, v));
        across.set(...fn(u + e, w)).sub(point.set(...fn(u - e, w)));
        along.set(...fn(u, w + e)).sub(point.set(...fn(u, w - e)));
        bend.crossVectors(across, along).normalize().transformDirection(frame);
        point.set(...fn(u, v));
        coords.push(
          flat ? point.x + seed : u * wide + seed, flat ? point.z : v * long, kinds[kind],
          kind === 'fall' ? Math.min(u, 1 - u) * wide : 1
        );
        points.push(...point.applyMatrix4(frame).toArray());
        bends.push(...bend.toArray());
        tints.push(tint.r, tint.g, tint.b);
      }
    const w = sub[0] + 1;
    for (let j = 0; j < sub[1]; j++)
      for (let i = 0; i < sub[0]; i++) {
        const k = start + j * w + i;
        index.push(k, k + 1, k + w, k + w, k + 1, k + w + 1);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(bends, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
  g.setAttribute('flow', new T.Float32BufferAttribute(coords, 4));
  g.setIndex(index);
  const mesh = new T.Mesh(g, material);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}
export function liquidMaterial(clock) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.22,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.vertexShader =
      'attribute vec4 flow; varying vec4 vFlow;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow=flow;');
    shader.fragmentShader =
      `
      varying vec4 vFlow; uniform float clock;
      float spot(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
      float cloud(vec2 p){
        vec2 i=floor(p),f=fract(p); f*=f*(3.-2.*f);
        return mix(mix(spot(i),spot(i+vec2(1,0)),f.x),mix(spot(i+vec2(0,1)),spot(i+vec2(1,1)),f.x),f.y);
      }
      float shine;
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 p=vFlow.xy;
      shine=0.;
      if(vFlow.z<.5){
        // Falling water: long strands that race and break into foam.
        float strand=cloud(vec2(p.x*9.,p.y*1.1-clock*3.4)),fine=cloud(vec2(p.x*23.,p.y*2.6-clock*5.2));
        float foam=smoothstep(.52,.86,strand*.62+fine*.46);
        diffuseColor.rgb=mix(diffuseColor.rgb*.75,vec3(.7,.85,.9),foam);
        diffuseColor.a=(.3+.5*foam)*smoothstep(0.,.07,vFlow.w);
      }else if(vFlow.z<1.5){
        // A pool: two nets of bright lines sliding over each other, as painters draw them.
        vec2 q=p*1.7+.3*vec2(cloud(p*1.3+clock*.3),cloud(p*1.3-clock*.25));
        float net=abs(cloud(q*1.6+clock*.22)-.5)+abs(cloud(q*2.3-clock*.27+7.)-.5);
        float line=1.-smoothstep(.035,.15,net);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.4*cloud(p*.8-clock*.1)),vec3(.86,1.,.98),line*.75);
        diffuseColor.a=.86;
      }else{
        // Molten iron: a dark skin that drifts, tears and shows the heat below.
        vec2 q=vec2(p.x*1.6,p.y*1.1-clock*.22);
        q+=.35*vec2(cloud(q*1.7+3.),cloud(q*1.7+9.));
        float skin=smoothstep(.46,.7,cloud(q*2.1)*.65+cloud(q*5.3)*.35);
        shine=1.-skin*.86;
        diffuseColor.rgb=mix(vec3(1.,.36,.05),vec3(.16,.04,.04),skin);
        diffuseColor.a=1.;
      }
    `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
      #include <emissivemap_fragment>
      if(vFlow.z>1.5) totalEmissiveRadiance+=mix(
        vec3(.9,.13,.01), vec3(1.7,.72,.16), shine*shine
      )*shine*(1.05+.2*sin(clock*1.7+p.y));
    `,
        );
  };
  return material;
}
