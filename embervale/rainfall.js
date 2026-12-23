// Rain: long thin streaks round the camera, and small rings where drops strike the ground near the hero.
// Everything is one draw, and none at all while it is dry.
import * as T from './lib/three.module.min.js';
import { waterDepth } from './realm.js';
import { roomAt } from './layout.js';
import { air } from './climate.js';
import { spriteCorners } from './spells.js';

const streaks = 1100,
  rings = 260,
  // Seconds that a ring lasts, and how far from the hero drops are worth drawing.
  life = 0.42,
  near = 13;

export function rainfall(scene, g) {
  const geometry = spriteCorners(),
    total = streaks + rings;
  const seeds = new T.InstancedBufferAttribute(
    new Float32Array(total * 4).map(() => Math.random()),
    4,
  );
  const ground = new T.InstancedBufferAttribute(
    new Float32Array(total).map((_, i) => +(i >= streaks)),
    1,
  );
  seeds.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('seed', seeds);
  geometry.setAttribute('ground', ground);
  geometry.instanceCount = total;
  const uniforms = {
    clock: { value: 0 },
    focus: { value: new T.Vector3() },
    strength: { value: 0 },
    light: { value: 1 },
  };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
      attribute vec4 seed;
      attribute float ground;
      uniform float clock,strength;
      uniform vec3 focus;
      varying vec3 mark;
      void main(){
        mark=vec3(position.xy*2.,ground);
        float alpha;
        vec4 eye;
        if(ground>.5){
          float age=clamp((clock-seed.w)/${life},0.,1.);
          eye=viewMatrix*vec4(seed.xyz+vec3(position.x,0.,position.y)*mix(.05,.24,sqrt(age)),1.);
          alpha=(1.-age)*step(.0001,age);
        } else {
          vec3 box=vec3(18.,12.,18.),fall=vec3(1.5,-17.,.6)*(.85+.3*seed.w);
          vec3 origin=focus-box*vec3(.5,.35,.5);
          vec3 at=origin+mod(seed.xyz*box+fall*clock-origin,box);
          vec3 tip=(viewMatrix*vec4(at,1.)).xyz;
          vec3 along=mat3(viewMatrix)*fall*.036;
          vec3 side=normalize(cross(along,tip));
          eye=vec4(tip+along*position.y+side*position.x*(.012+.0011*-tip.z),1.);
          alpha=smoothstep(1.2,3.6,-tip.z)*(1.-smoothstep(8.,11.,-tip.z))*step(
            fract(seed.w*7.3),
            strength*1.2
          );
        }
        gl_Position=projectionMatrix*eye;
        mark=vec3(mark.xy,ground+alpha*.5*min(1.,strength*1.6));
      }
    `,
    fragmentShader: `
      uniform float light;
      varying vec3 mark;
      void main(){
        float ring=step(.99,mark.z),alpha=(mark.z-ring)*2.;
        float r=length(mark.xy);
        // A streak thins out towards both ends. A ring is a bright edge around the place that was hit.
        float shape=mix(
          (1.-abs(mark.x))*(1.-mark.y*mark.y)*.58,
          smoothstep(.35,.8,r)*(1.-smoothstep(.8,1.,r))*.4,
          ring
        );
        gl_FragColor=vec4(vec3(.74,.84,.95)*light,shape*alpha);
      }
    `,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  mesh.visible = false;
  scene.add(mesh);
  let next = 0,
    due = 0;
  // Rings are dealt out in turn, so that each has faded before its place in the list comes round again.
  function strike(t, dt) {
    due = Math.min(rings, due + (dt * rings) / life);
    if (due < 1) return;
    for (; due >= 1; due--) {
      const a = Math.random() * 2 * Math.PI,
        d = Math.sqrt(Math.random()) * near,
        x = g.p.x + Math.cos(a) * d,
        z = g.p.z + Math.sin(a) * d,
        i = streaks + next;
      next = (next + 1) % rings;
      const dry = roomAt(x, z) || Math.random() > air.rain.value * 1.3;
      seeds.setXYZW(i, x, dry ? -99 : g.height(x, z) + waterDepth(x, z) + 0.035, z, t);
    }
    seeds.clearUpdateRanges();
    seeds.addUpdateRange(streaks * 4, rings * 4);
    seeds.needsUpdate = true;
  }
  return (t, dt, focus, light) => {
    const rain = g.dungeon || roomAt(g.p.x, g.p.z) ? 0 : air.rain.value;
    uniforms.strength.value += (rain - uniforms.strength.value) * Math.min(1, dt * 3);
    mesh.visible = uniforms.strength.value > 0.01;
    if (!mesh.visible) return;
    strike(t, dt);
    uniforms.clock.value = t;
    uniforms.focus.value.copy(focus);
    uniforms.light.value = light;
  };
}
