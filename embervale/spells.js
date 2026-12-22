import * as T from './lib/three.module.min.js';
import { brushes, cells, floors, ramp } from './brushes.js';
import { painted } from './gallery.js';

// The painter's tools behind every spell. Each tool batches everything it draws into a single call:
//   sprites  billboards and streaks, either simulated particles (spawn) or one frame only (put)
//   ribbons  swept blades, beams and trails
//   ground   circles that hug the terrain: runes, warnings, scorch marks
//   solids   lit crystals, thorns, arrows and rubble
//   shells   glowing bubbles and pillars
// Light and smoke share one premultiplied blend, so a flame can glow and still cover a snowfield.
const blending = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  premultipliedAlpha: true,
};
const stream = (count, size) =>
  new T.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage);
function push(attributes, count) {
  for (const a of attributes) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, count * a.itemSize);
    a.needsUpdate = true;
  }
}
export const spriteCorners = () => {
  const geometry = new T.InstancedBufferGeometry();
  const corners = new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]);
  geometry.setAttribute('position', new T.BufferAttribute(corners, 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.instanceCount = 0;
  return geometry;
};
// Sprite sheets are 8 cells wide and 3 tall. A thin inset keeps neighbours from bleeding through mipmaps.
export const cellCoord = `
  vec2 cellCoord(float cell,vec2 corner){
    float row=floor(cell/8.+.01);
    return vec2((mod(cell,8.)+.5+corner.x*.985)/8.,1.-(row+.5-corner.y*.985)/3.);
  }
`;

// A style is the constant half of a particle: how it looks, ages and falls.
const style = (cell, options) => ({
  cell: cells[cell], life: 0.7, vary: 0.35, size: 0.3, grow: 1, fall: 0, drag: 1.5,
  add: 1, gain: 1.15, cool: 0.6, alpha: 1, spin: 0, roll: 6.3, stretch: 0, tall: 1, ...options,
});
export const styles = {
  ember: style('streak', { life: 0.75, size: 0.075, fall: 4.5, drag: 1.4, stretch: 0.07 }),
  spark: style('streak', { life: 0.34, size: 0.075, fall: 9, drag: 2, stretch: 0.05, gain: 1.35 }),
  flame: style('flame', {
    life: 0.5,
    size: 0.95,
    grow: 0.55,
    fall: -2.2,
    drag: 2.6,
    add: 0.62,
    roll: 0.9,
    spin: 1.4,
    cool: 0.75,
  }),
  lick: style('lick', { life: 0.42, size: 0.5, grow: 0.4, fall: -3, drag: 2, add: 0.72, roll: 0.6, spin: 1 }),
  smoke: style('smoke', {
    life: 1.2,
    size: 0.85,
    grow: 2,
    fall: -0.75,
    drag: 1.9,
    add: 0,
    gain: 0.55,
    cool: 0,
    alpha: 0.42,
    spin: 0.7,
  }),
  puff: style('smoke', {
    life: 0.75,
    size: 0.7,
    grow: 1.9,
    fall: -0.3,
    drag: 3,
    add: 0.3,
    gain: 0.62,
    cool: 0.2,
    alpha: 0.6,
    spin: 0.9,
  }),
  glow: style('glow', { life: 0.55, size: 0.24, grow: 0.3, fall: -0.4 }),
  mote: style('glow', { life: 1.15, size: 0.15, grow: 0.4, fall: -0.9, drag: 0.8 }),
  glint: style('glint', { life: 0.5, size: 0.42, grow: 0.5, fall: -0.2, roll: 0.5, spin: 1.2 }),
  shard: style('shard', {
    life: 0.62,
    size: 0.34,
    grow: 0.6,
    fall: 8,
    drag: 1.1,
    add: 0.35,
    tall: 1.2,
    spin: 6,
  }),
  flake: style('flake', { life: 0.95, size: 0.24, grow: 0.7, fall: 1.1, drag: 2.4, add: 0.7, spin: 2 }),
  leaf: style('leaf', {
    life: 1.05,
    size: 0.27,
    grow: 0.9,
    fall: 1.3,
    drag: 2.2,
    add: 0,
    gain: 1,
    cool: 0,
    spin: 4.5,
  }),
  petal: style('petal', {
    life: 1.05,
    size: 0.19,
    grow: 0.8,
    fall: 0.9,
    drag: 2.2,
    add: 0.25,
    gain: 1,
    cool: 0,
    spin: 4,
  }),
  feather: style('feather', {
    life: 1,
    size: 0.24,
    grow: 0.9,
    fall: 1.5,
    drag: 3,
    add: 0.1,
    cool: 0,
    spin: 3.4,
  }),
  blood: style('drop', {
    life: 0.48,
    size: 0.17,
    grow: 0.7,
    fall: 11,
    drag: 0.7,
    add: 0.1,
    gain: 0.95,
    cool: 0.2,
    spin: 2,
  }),
  bubble: style('bubble', {
    life: 0.85,
    size: 0.26,
    grow: 1.35,
    fall: -1.4,
    drag: 1.3,
    add: 0.3,
    cool: 0.1,
    spin: 0.5,
  }),
  glyphA: style('glyphA', { life: 0.95, size: 0.33, grow: 0.8, fall: -0.8, drag: 1.5, roll: 0.3, spin: 0.4 }),
  glyphB: style('glyphB', { life: 0.95, size: 0.33, grow: 0.8, fall: -0.8, drag: 1.5, roll: 0.3, spin: 0.4 }),
  cross: style('cross', { life: 1, size: 0.3, grow: 0.5, fall: -1.3, drag: 0.9, roll: 0 }),
  dust: style('smoke', {
    life: 0.85,
    size: 0.42,
    grow: 2.3,
    fall: -0.15,
    drag: 2.7,
    add: 0,
    gain: 0.62,
    cool: 0,
    alpha: 0.4,
    spin: 0.6,
  }),
};
// Fields of one simulated particle in the pool below.
const X = 0, VX = 3, AGE = 6, LIFE = 7, SIZE = 8, GROW = 9, R = 10, FALL = 13, DRAG = 14, ROLL = 15,
  SPIN = 16, ADD = 17, GAIN = 18, COOL = 19, ALPHA = 20, CELL = 21, STRETCH = 22, TALL = 23, STRIDE = 24;

export function sprites(scene, limit = 1500) {
  const geometry = spriteCorners();
  const streams = [4, 4, 4, 3].map((size) => stream(limit, size));
  const [place, turn, tint, look] = streams;
  ['place', 'turn', 'tint', 'look'].forEach((name, i) => geometry.setAttribute(name, streams[i]));
  const atlas = brushes().sprites;
  const material = new T.ShaderMaterial({
    ...blending,
    side: T.DoubleSide,
    uniforms: { atlas: { value: atlas } },
    vertexShader: `
      attribute vec4 place,turn,tint;
      attribute vec3 look;
      varying vec2 coord;
      varying vec4 paint;
      varying vec2 mixing;
      ${cellCoord}
      void main(){
        vec4 eye=viewMatrix*vec4(place.xyz,1.);
        float near=smoothstep(.5,2.4,-eye.z);
        if(turn.w>0.){
          vec3 along=normalize(mat3(viewMatrix)*turn.xyz);
          vec3 side=normalize(cross(along,normalize(eye.xyz))+vec3(1e-4,0.,0.));
          eye.xyz+=along*position.x*turn.w+side*position.y*place.w;
        }else{
          vec2 corner=position.xy*vec2(1.,turn.y)*place.w;
          float s=sin(turn.x),c=cos(turn.x);
          eye.xy+=vec2(corner.x*c-corner.y*s,corner.x*s+corner.y*c);
        }
        gl_Position=projectionMatrix*eye;
        coord=cellCoord(look.x,position.xy);
        paint=vec4(tint.rgb,tint.a*near);
        mixing=look.yz;
      }
    `,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec2 coord;
      varying vec4 paint;
      varying vec2 mixing;
      ${ramp}
      void main(){
        vec4 brush=texture2D(atlas,coord);
        float a=brush.a*paint.a;
        if(a<.004) discard;
        gl_FragColor=vec4(ramp(paint.rgb,brush.r,mixing.y)*a,a*(1.-mixing.x));
      }
    `,
  });
  // view.js releases `map` with the scene. The sheet itself is kept for the next journey.
  material.map = atlas;
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);
  const pool = new Float32Array(limit * STRIDE);
  const color = new T.Color();
  let head = 0,
    top = 0,
    count = 0;
  function write(x, y, z, size, tx, ty, tz, length, r, g, b, alpha, cell, add, gain) {
    if (count >= limit) return;
    place.setXYZW(count, x, y, z, size);
    turn.setXYZW(count, tx, ty, tz, length);
    tint.setXYZW(count, r, g, b, alpha);
    look.setXYZ(count++, cell, add, gain);
  }
  return {
    // Launch one particle that then lives by its own style.
    spawn(s, hex, x, y, z, vx = 0, vy = 0, vz = 0, scale = 1, delay = 0) {
      const o = head * STRIDE;
      head = (head + 1) % limit;
      top = Math.max(top, head || limit);
      color.setHex(hex);
      const vary = 1 + (Math.random() * 2 - 1) * s.vary;
      pool[o + X] = x;
      pool[o + X + 1] = y;
      pool[o + X + 2] = z;
      pool[o + VX] = vx;
      pool[o + VX + 1] = vy;
      pool[o + VX + 2] = vz;
      pool[o + AGE] = -delay;
      pool[o + LIFE] = s.life * vary;
      pool[o + SIZE] = s.size * scale * (0.72 + Math.random() * 0.56);
      pool[o + GROW] = s.grow;
      pool[o + R] = color.r;
      pool[o + R + 1] = color.g;
      pool[o + R + 2] = color.b;
      pool[o + FALL] = s.fall;
      pool[o + DRAG] = s.drag;
      pool[o + ROLL] = (Math.random() - 0.5) * s.roll;
      pool[o + SPIN] = (Math.random() - 0.5) * 2 * s.spin;
      pool[o + ADD] = s.add;
      pool[o + GAIN] = s.gain;
      pool[o + COOL] = s.cool;
      pool[o + ALPHA] = s.alpha;
      pool[o + CELL] = s.cell;
      pool[o + STRETCH] = s.stretch;
      pool[o + TALL] = s.tall;
    },
    // Draw one sprite for this frame only.
    put(cell, hex, x, y, z, size, alpha = 1, roll = 0, add = 1, gain = 1.15, tall = 1) {
      if (alpha <= 0 || size <= 0) return;
      color.setHex(hex);
      write(x, y, z, size, roll, tall, 0, 0, color.r, color.g, color.b, alpha, cell, add, gain);
    },
    // A sprite laid along a world direction, such as a falling star's tail.
    beam(cell, hex, x, y, z, dx, dy, dz, length, width, alpha = 1, gain = 1.2) {
      if (alpha <= 0) return;
      color.setHex(hex);
      write(x, y, z, width, dx, dy, dz, length, color.r, color.g, color.b, alpha, cell, 1, gain);
    },
    update(dt) {
      let last = 0;
      for (let i = 0; i < top; i++) {
        const o = i * STRIDE,
          life = pool[o + LIFE];
        if (!life) continue;
        const age = (pool[o + AGE] += dt);
        last = i + 1;
        if (age < 0) continue;
        if (age >= life) {
          pool[o + LIFE] = 0;
          continue;
        }
        const slow = Math.exp(-pool[o + DRAG] * dt);
        pool[o + VX] *= slow;
        pool[o + VX + 1] = pool[o + VX + 1] * slow - pool[o + FALL] * dt;
        pool[o + VX + 2] *= slow;
        for (let k = 0; k < 3; k++) pool[o + X + k] += pool[o + VX + k] * dt;
        pool[o + ROLL] += pool[o + SPIN] * dt;
      }
      top = last;
      if (head > top) head = top;
    },
    // Smoke first, then light, so fire always burns through its own soot.
    finish() {
      for (const bright of [false, true])
        for (let i = 0; i < top; i++) {
          const o = i * STRIDE,
            life = pool[o + LIFE],
            age = pool[o + AGE];
          if (!life || age < 0 || pool[o + ADD] > 0.45 !== bright) continue;
          const u = age / life,
            size = pool[o + SIZE] * (1 + (pool[o + GROW] - 1) * u),
            alpha = pool[o + ALPHA] * Math.min(1, u * 9) * (1 - u * u);
          const pull = pool[o + STRETCH];
          const vx = pool[o + VX], vy = pool[o + VX + 1], vz = pool[o + VX + 2];
          const speed = pull ? Math.hypot(vx, vy, vz) : 0;
          write(
            pool[o + X], pool[o + X + 1], pool[o + X + 2], size,
            pull ? vx : pool[o + ROLL], pull ? vy : pool[o + TALL], pull ? vz : 0,
            pull ? size * 2 + speed * pull : 0,
            pool[o + R], pool[o + R + 1], pool[o + R + 2], alpha,
            pool[o + CELL], pool[o + ADD], pool[o + GAIN] * (1 - pool[o + COOL] * u),
          );
        }
      geometry.instanceCount = count;
      mesh.visible = count > 0;
      if (count) push(streams, count);
      count = 0;
    },
  };
}

// Ribbons are strips of paired edge points. `look` picks the brushwork across the strip:
// 0 a blade's sweep with a hot outer rim, 1 a beam with a white heart, 2 smoke-soft shadow.
export function ribbons(scene, strokes = 56, segments = 20) {
  const vertices = strokes * (segments + 1) * 2;
  const geometry = new T.BufferGeometry();
  const attributes = [3, 4, 4, 4].map((size) =>
    new T.BufferAttribute(new Float32Array(vertices * size), size).setUsage(T.DynamicDrawUsage),
  );
  const [position, across, tint, stripe] = attributes;
  ['position', 'across', 'tint', 'stripe'].forEach((name, i) => geometry.setAttribute(name, attributes[i]));
  const index = [];
  for (let j = 0; j < strokes; j++)
    for (let i = 0; i < segments; i++) {
      const k = (j * (segments + 1) + i) * 2;
      index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  geometry.setIndex(index);
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      ...blending,
      side: T.DoubleSide,
      vertexShader: `
        attribute vec4 across,tint,stripe;
        varying vec4 paint,strip;
        void main(){
          vec4 eye=viewMatrix*vec4(position,1.);
          // A width of zero means the edge offset is given outright. Otherwise turn the strip to the camera.
          vec3 way=mat3(viewMatrix)*across.xyz;
          eye.xyz+=stripe.y*(across.w>0.?normalize(cross(way,eye.xyz)+vec3(1e-5))*across.w:way);
          // A swing should read clearly through the crowd it is aimed at. Pull only its depth toward the
          // camera.
          if(stripe.z<.5) eye.xyz*=.84;
          gl_Position=projectionMatrix*eye;
          paint=tint;
          strip=stripe;
        }
      `,
      fragmentShader: `
        varying vec4 paint,strip;
        float hash(float n){return fract(sin(n*91.7)*4375.5);}
        float grain(float x){float i=floor(x),f=fract(x);return mix(hash(i),hash(i+1.),f*f*(3.-2.*f));}
        ${ramp}
        void main(){
          float u=strip.x,v=strip.y,heat,a,add=1.;
          if(strip.z<.5){
            // Dry bristles drag behind the edge, thin toward the tail and dissolve below a razor of light.
            float bristle=.5*grain(v*11.+strip.w)+.5*grain(v*29.+u*2.+strip.w);
            float depth=v*.5+.5,tail=smoothstep(0.,.75,u);
            float body=depth*depth*(1.-smoothstep(.95,1.,v));
            float razor=smoothstep(.6,.86,v)*(1.-smoothstep(.95,1.,v));
            a=tail*(body*(.12+1.05*bristle*bristle)+razor);
            heat=.26+.4*body*bristle+.8*razor*(.35+.65*u);
            add=.62;
          }else if(strip.z<1.5){
            float r=abs(v);
            a=(exp(-r*r*7.)-.001)*sin(clamp(u,0.,1.)*3.1416*.5+.02);
            heat=.42+.8*exp(-r*r*34.);
          }else{
            float r=abs(v);
            float wisp=grain(u*7.+v*1.5+strip.w)*.6+.4*grain(u*17.-v*3.+strip.w);
            a=(1.-r*r)*(.35+.8*wisp)*u;
            heat=.18+.5*(1.-r)*wisp;
            add=.12;
          }
          a=clamp(a*paint.a,0.,1.);
          gl_FragColor=vec4(ramp(paint.rgb,heat,1.)*a,a*(1.-add));
        }
      `,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  scene.add(mesh);
  const color = new T.Color();
  let stroke = 0,
    step = 0,
    kind = 0,
    alpha = 0,
    seed = 0;
  return {
    segments,
    // Start a strip, then give `segments + 1` points from tail to head.
    begin(hex, strength, look, grain = 0) {
      if (stroke >= strokes || strength <= 0) return false;
      color.setHex(hex);
      alpha = strength;
      kind = look;
      seed = grain;
      step = 0;
      stroke++;
      return true;
    },
    point(x, y, z, ax, ay, az, width) {
      const u = step / segments;
      for (let side = 0; side < 2; side++) {
        const k = ((stroke - 1) * (segments + 1) + step) * 2 + side;
        position.setXYZ(k, x, y, z);
        across.setXYZW(k, ax, ay, az, width);
        tint.setXYZW(k, color.r, color.g, color.b, alpha);
        stripe.setXYZW(k, u, side * 2 - 1, kind, seed);
      }
      step++;
    },
    finish() {
      mesh.visible = stroke > 0;
      geometry.setDrawRange(0, stroke * segments * 6);
      if (stroke) push(attributes, stroke * (segments + 1) * 2);
      stroke = 0;
    },
  };
}

// Paint laid over the terrain. Every patch is a small grid draped on the height field once, then animated
// on the GPU.
export function ground(scene, height, slots = 26, grid = 12) {
  const side = grid + 1,
    each = side * side;
  const local = new Float32Array(slots * each * 3),
    index = [];
  const lift = new T.BufferAttribute(new Float32Array(slots * each), 1).setUsage(T.DynamicDrawUsage);
  for (let s = 0; s < slots; s++)
    for (let i = 0; i < each; i++) {
      local.set([((i % side) / grid) * 2 - 1, s, (Math.floor(i / side) / grid) * 2 - 1], (s * each + i) * 3);
      if (i % side < grid && i < grid * side) {
        const k = s * each + i;
        index.push(k, k + side, k + 1, k + 1, k + side, k + side + 1);
      }
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(local, 3));
  geometry.setAttribute('lift', lift);
  geometry.setIndex(index);
  const vectors = () => Array.from({ length: slots }, () => new T.Vector4());
  const place = vectors(), // x, z, radius, turn
    tint = vectors(), // red, green, blue, opacity
    look = vectors(), // brush, scale, glow, gain
    span = vectors(); // progress, cone half angle, cone direction, how far the paint has spread
  const atlas = brushes().ground;
  const material = new T.ShaderMaterial({
    ...blending,
    side: T.DoubleSide,
    uniforms: {
      atlas: { value: atlas }, clock: { value: 0 },
      place: { value: place }, tint: { value: tint }, look: { value: look }, span: { value: span },
    },
    vertexShader: `
      attribute float lift;
      uniform vec4 place[${slots}],tint[${slots}],look[${slots}],span[${slots}];
      varying vec2 local;
      varying vec4 paint,brush,shape;
      void main(){
        int i=int(position.y+.5);
        local=position.xz;
        paint=tint[i];
        brush=look[i];
        shape=span[i];
        vec4 eye=viewMatrix*vec4(place[i].x+local.x*place[i].z,lift,place[i].y+local.y*place[i].z,1.);
        gl_Position=projectionMatrix*eye;
        // Take the depth of a surface hovering above this one on the same line of sight. Meadow grass can
        // then never hide a warning, while bodies still stand in front of it. Stains sit lower and let
        // blades through.
        float clear=brush.x<7.5?.26:brush.x<9.5?.85:.6;
        eye.xyz*=1.-min(.6,clear/max(.5,cameraPosition.y-lift));
        vec4 above=projectionMatrix*eye;
        gl_Position.z=above.z/above.w*gl_Position.w;
        if(brush.x<7.5){
          float s=sin(place[i].w),c=cos(place[i].w);
          local=vec2(local.x*c-local.y*s,local.x*s+local.y*c);
        }
      }
    `,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform float clock;
      varying vec2 local;
      varying vec4 paint,brush,shape;
      ${ramp}
      float line(float d,float w){return 1.-smoothstep(w*.4,w,abs(d));}
      void main(){
        float r=length(local),heat,a,add=brush.z;
        if(brush.x<7.5){
          vec2 uv=local/brush.y;
          if(max(abs(uv.x),abs(uv.y))>.985) discard;
          vec4 mark=texture2D(atlas,vec2((mod(brush.x,4.)+uv.x*.5+.5)/4.,1.-(floor(brush.x/4.+.01)+.5+uv.y*.5)/2.));
          a=mark.a*(1.-smoothstep(shape.w-.22,shape.w,r));
          heat=mark.r;
        }else if(brush.x>9.5){
          if(r>1.) discard;
          a=line(r-.86,.1)*.9+.22*smoothstep(.3,.9,r)*(1.-smoothstep(.9,1.,r));
          heat=.45+.5*line(r-.86,.05);
        }else{
          // A warning: a dark bed for contrast, a rim that never fades and light that fills it until the
          // blow lands.
          float edge=r-.965,progress=shape.x;
          float turn=atan(local.x,local.y);
          float mask=1.-smoothstep(.985,1.,r);
          if(brush.x>8.5){
            float away=abs(atan(sin(turn-shape.z),cos(turn-shape.z)));
            float flank=(away-shape.y)*r;
            mask*=1.-smoothstep(-.006,.006,flank);
            edge=max(edge,flank+.024);
          }
          if(mask<.01) discard;
          float rim=line(edge,.034)+.42*line(edge+.052,.016);
          float full=1.-smoothstep(progress-.012,progress+.004,r);
          float front=smoothstep(progress-.2,progress,r)*full;
          float rays=pow(.5+.5*sin(turn*24.+r*7.),5.)*smoothstep(.16,.7,r);
          float pulse=fract(r*2.2-clock*1.3);
          float chevron=smoothstep(.72,1.,pulse)*(1.-full);
          float last=smoothstep(.86,1.,progress);
          heat=clamp(.3+.24*full+.62*rim+.5*front+.2*rays*full+.16*last,0.,1.05);
          a=mask*clamp(.26+.3*full+.95*rim+.5*front+.13*chevron+.16*rays*full+.22*last,0.,1.);
          add=.16+.5*clamp(rim+front,0.,1.);
        }
        a*=paint.a;
        if(a<.004) discard;
        gl_FragColor=vec4(ramp(paint.rgb,heat,brush.w)*a,a*(1.-add));
      }
    `,
  });
  material.map = atlas;
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  scene.add(mesh);
  const draped = Array.from({ length: slots }, () => [NaN, NaN, NaN, NaN]),
    color = new T.Color();
  let used = 0,
    low = Infinity,
    high = 0;
  return {
    // The remaining fields of `extra`: turn, scale, add, gain, reveal, progress, arc, yaw and level (a
    // fixed height).
    lay(name, hex, x, z, radius, alpha, extra = {}) {
      if (used >= slots || alpha <= 0) return;
      const i = used++,
        was = draped[i],
        level = extra.level ?? null;
      if (was[0] !== x || was[1] !== z || was[2] !== radius || was[3] !== level) {
        was[0] = x;
        was[1] = z;
        was[2] = radius;
        was[3] = level;
        for (let k = i * each; k < (i + 1) * each; k++)
          lift.array[k] = (level ?? height(x + local[k * 3] * radius, z + local[k * 3 + 2] * radius)) + 0.055;
        low = Math.min(low, i);
        high = Math.max(high, i + 1);
      }
      color.setHex(hex);
      place[i].set(x, z, radius, extra.turn || 0);
      tint[i].set(color.r, color.g, color.b, alpha);
      look[i].set(floors[name], extra.scale ?? 1, extra.add ?? 0.75, extra.gain ?? 1.05);
      span[i].set(extra.progress || 0, extra.arc || 0, extra.yaw || 0, extra.reveal ?? 3);
    },
    finish(t) {
      mesh.visible = used > 0;
      material.uniforms.clock.value = t;
      geometry.setDrawRange(0, used * grid * grid * 6);
      if (high > low) {
        lift.clearUpdateRanges();
        lift.addUpdateRange(low * each, (high - low) * each);
        lift.needsUpdate = true;
      }
      low = Infinity;
      high = used = 0;
    },
  };
}

// Lit pieces that belong in the world rather than on top of it.
function crystalShape() {
  const g = new T.CylinderGeometry(0.34, 0.5, 0.72, 6, 1, true).translate(0, 0.36, 0);
  const tip = new T.ConeGeometry(0.34, 0.28, 6, 1, true).translate(0, 0.86, 0);
  return join([g, tip]);
}
function thornShape() {
  const curve = new T.CatmullRomCurve3(
    [
      [0, -0.1, 0],
      [0.34, 0.2, 0.04],
      [0.42, 0.52, 0.1],
      [0.14, 0.8, 0.16],
      [-0.3, 0.86, 0.1],
      [-0.5, 0.72, 0],
    ].map(
      (q) => new T.Vector3(...q),
    ),
  );
  const g = new T.TubeGeometry(curve, 14, 0.13, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = Math.floor(i / 7) / 14,
      c = curve.getPointAt(u),
      w = 1.05 - u;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * w, c.y + (p.getY(i) - c.y) * w, c.z + (p.getZ(i) - c.z) * w);
  }
  g.computeVertexNormals();
  return g;
}
function arrowShape() {
  const shaft = new T.CylinderGeometry(0.018, 0.018, 0.9, 5).rotateX(Math.PI / 2);
  const point = new T.ConeGeometry(0.062, 0.2, 4).rotateX(Math.PI / 2).translate(0, 0, 0.53);
  const vanes = [0, 1, 2].map((i) =>
    new T.ConeGeometry(0.1, 0.3, 3).scale(0.1, 1, 1).rotateX(Math.PI / 2).translate(
      0,
      0.05,
      -0.36,
    ).rotateZ((i * 2 * Math.PI) / 3),
  );
  return join([shaft, point, ...vanes], [0x9a6a3a, 0xf2f6ff, 0xf0d9a0, 0xf0d9a0, 0xc94a2e]);
}
function join(parts, tints) {
  const list = parts.map((g) => (g.index ? g.toNonIndexed() : g)),
    total = list.reduce((n, g) => n + g.attributes.position.count, 0);
  const out = new T.BufferGeometry(),
    color = new T.Color();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const array = new Float32Array(total * size);
    let at = 0;
    for (const g of list) {
      array.set(g.attributes[name].array, at);
      at += g.attributes[name].array.length;
    }
    out.setAttribute(name, new T.BufferAttribute(array, size));
  }
  if (tints) {
    const array = [];
    list.forEach((g, i) => {
      color.setHex(tints[i]);
      for (let k = 0; k < g.attributes.position.count; k++) array.push(color.r, color.g, color.b);
    });
    out.setAttribute('color', new T.Float32BufferAttribute(array, 3));
  }
  return out;
}
const third = 1 / 3;
export function solids(scene) {
  const make = (geometry, material, limit) => {
    const mesh = new T.InstancedMesh(geometry, material, limit);
    mesh.setColorAt(0, new T.Color());
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    // One invisible instance on the first frame compiles the shader before the first fight.
    mesh.setMatrixAt(0, new T.Matrix4().makeScale(0, 0, 0));
    mesh.count = 1;
    mesh.userData.used = 0;
    scene.add(mesh);
    return mesh;
  };
  const ice = new T.MeshStandardMaterial({
    flatShading: true,
    roughness: 0.16,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
    emissive: 0x2c7fd0,
    emissiveIntensity: 0.42,
  });
  // Pale tips and a deep heart, like the painted glaciers.
  ice.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying float tall;\nvoid main() {\ntall=position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying float tall;\nvoid main() {')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb*=diffuseColor.rgb;\ndiffuseColor.rgb=mix(diffuseColor.rgb*.35,diffuseColor.rgb*.8+.2,smoothstep(.15,1.05,tall));',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.4);\ntotalEmissiveRadiance=diffuseColor.rgb*(.42+1.5*rim);',
      );
  };
  const meshes = {
    crystal: make(crystalShape(), ice, 150),
    thorn: make(
      thornShape(),
      new T.MeshStandardMaterial({
        roughness: 0.85,
        map: painted('materials', [0, third, third, third], { width: 256, height: 256, repeat: true }),
      }),
      90,
    ),
    arrow: make(
      arrowShape(),
      new T.MeshStandardMaterial({ roughness: 0.6, vertexColors: true, emissive: 0x33260f }),
      40,
    ),
    rubble: make(
      new T.DodecahedronGeometry(0.5, 0),
      new T.MeshStandardMaterial({
        roughness: 0.9,
        flatShading: true,
        map: painted('materials', [2 * third, 0, third, third], { width: 256, height: 256 }),
      }),
      90,
    ),
  };
  const dummy = new T.Object3D(),
    color = new T.Color(),
    forward = new T.Vector3(0, 0, 1),
    way = new T.Vector3();
  function commit(kind, hex) {
    const mesh = meshes[kind],
      i = mesh.userData.used;
    if (i >= mesh.instanceMatrix.count) return;
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color.setHex(hex));
    mesh.userData.used++;
  }
  return {
    put(kind, hex, x, y, z, width, tall, yaw = 0, lean = 0, roll = 0) {
      dummy.position.set(x, y, z);
      dummy.scale.set(width, tall, width);
      // Turn first, then lean outward along that heading.
      dummy.rotation.set(lean, yaw, roll, 'YXZ');
      commit(kind, hex);
    },
    // Arrows point along +Z and crystals along +Y.
    aim(kind, hex, x, y, z, dx, dy, dz, scale) {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(scale);
      dummy.quaternion.setFromUnitVectors(
        kind === 'crystal' ? dummy.up : forward,
        way.set(dx, dy, dz).normalize(),
      );
      commit(kind, hex);
    },
    finish() {
      for (const kind in meshes) {
        const mesh = meshes[kind],
          { used } = mesh.userData;
        if (!used && !mesh.count) continue;
        if (mesh.userData.warm) mesh.count = used;
        mesh.userData.warm = true;
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
        mesh.userData.used = 0;
      }
    },
  };
}

// Bubbles of warding light and pillars that fall from the sky.
export function shells(scene, limit = 14) {
  const build = (geometry, fragment) => {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.ShaderMaterial({
        ...blending,
        side: T.DoubleSide,
        uniforms: { clock: { value: 0 } },
        vertexShader: `
          attribute vec2 power;
          varying vec2 coord,force;
          varying vec3 tone,eyeNormal,eyeRay;
          void main(){
            vec4 eye=viewMatrix*instanceMatrix*vec4(position,1.);
            eyeNormal=mat3(viewMatrix)*mat3(instanceMatrix)*normal;
            eyeRay=eye.xyz;
            coord=uv;
            force=power;
            tone=instanceColor;
            gl_Position=projectionMatrix*eye;
          }
        `,
        fragmentShader: `
          uniform float clock;
          varying vec2 coord,force;
          varying vec3 tone,eyeNormal,eyeRay;
          float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
          float cloud(vec2 p){
            vec2 i=floor(p),f=fract(p);
            f=f*f*(3.-2.*f);
            return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
          }
          ${ramp}
          void main(){
            float heat,a,add;
            ${fragment}
            a=clamp(a*force.x,0.,1.);
            if(a<.004) discard;
            gl_FragColor=vec4(ramp(tone,heat,1.)*a,a*(1.-add));
          }
        `,
      }),
      limit,
    );
    const power = stream(limit, 2);
    geometry.setAttribute('power', power);
    mesh.setColorAt(0, new T.Color());
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.count = 0;
    scene.add(mesh);
    return { mesh, power };
  };
  const kinds = {
    // Facets of light drift over the skin and flare where the shield turns away from the eye.
    bubble: build(
      new T.SphereGeometry(1, 28, 18),
      `
        float facing=abs(dot(normalize(eyeNormal),normalize(eyeRay)));
        float rim=pow(1.-facing,2.1);
        vec2 grid=vec2(coord.x*18.,coord.y*11.);
        grid.x+=.5*mod(floor(grid.y),2.);
        vec2 tile=fract(grid)-.5;
        float seam=smoothstep(.36,.5,max(abs(tile.x)*.9+abs(tile.y)*.5,abs(tile.y)));
        float drift=cloud(vec2(coord.x*7.+clock*.18,coord.y*6.-clock*.32));
        float sweep=smoothstep(.86,1.,sin(coord.y*6.-clock*2.1+drift*2.));
        heat=.3+.62*rim+.3*seam*drift+.5*sweep*seam+force.y*.5;
        a=.03+.85*rim+.2*seam*drift*drift+.28*sweep*seam+.05*drift+force.y*.4;
        add=.7;
      `,
    ),
    // Long brush strokes of light, densest near the ground.
    pillar: build(
      new T.CylinderGeometry(1, 1, 1, 26, 1, true).translate(0, 0.5, 0),
      `
        float facing=abs(dot(normalize(eyeNormal),normalize(eyeRay)));
        float strokes=.6*cloud(vec2(coord.x*26.,coord.y*1.6-clock*1.4))+.4*cloud(vec2(coord.x*58.,coord.y*3.2-clock*2.6));
        float climb=pow(1.-coord.y,1.15);
        // Hollow in the middle, so whoever stands inside is framed rather than hidden.
        a=climb*(.05+.95*strokes*strokes*1.5)*smoothstep(0.,.4,facing)*(1.-.6*smoothstep(.55,1.,facing));
        heat=.36+.62*strokes*climb+.22*climb;
        add=.8;
      `,
    ),
  };
  const matrix = new T.Matrix4(),
    color = new T.Color();
  return {
    put(kind, hex, x, y, z, width, tall, alpha, flash = 0) {
      const { mesh, power } = kinds[kind];
      if (mesh.count >= limit || alpha <= 0) return;
      matrix.makeScale(width, tall, width).setPosition(x, y, z);
      mesh.setMatrixAt(mesh.count, matrix);
      mesh.setColorAt(mesh.count, color.setHex(hex));
      power.array[mesh.count * 2] = alpha;
      power.array[mesh.count * 2 + 1] = flash;
      mesh.count++;
    },
    begin() {
      for (const kind in kinds) kinds[kind].mesh.count = 0;
    },
    finish(t) {
      for (const kind in kinds) {
        const { mesh, power } = kinds[kind];
        mesh.visible = mesh.count > 0;
        mesh.material.uniforms.clock.value = t;
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = power.needsUpdate = true;
      }
    },
  };
}
