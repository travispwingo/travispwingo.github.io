import * as T from './lib/three.module.min.js';

function stone(seed, detail) {
  const geo = new T.IcosahedronGeometry(1, detail);
  const points = geo.attributes.position;
  const v = new T.Vector3();
  for (let i = 0; i < points.count; i++) {
    v.fromBufferAttribute(points, i);
    let r = 0.92;
    for (let j = 0; j < 6; j++) {
      const f = 3.3 * 2 ** j;
      r +=
        0.25 *
        0.61 ** j *
        Math.sin(seed + v.x * f) *
        Math.sin(seed * 2 + v.y * f) *
        Math.cos(seed * 0.3 + v.z * f);
    }
    points.setXYZ(i, v.x * r * 1.24, v.y * r * 0.9, v.z * r);
  }
  geo.computeVertexNormals();
  return geo;
}

export function makeField(scene, noise) {
  const rocks = [];
  const shapes = [31, 30, 18, 13, 10, 6, 4, 3].map((detail, i) => stone(1.7 + i * 2.85, detail));
  const material = new T.ShaderMaterial({
    uniforms: { noiseMap: { value: noise }, sun: { value: new T.Vector3() }, tint: { value: new T.Color() } },
    vertexShader: `
      varying vec3 localPos, worldPos, n;
      void main(){
        localPos=position;
        worldPos=(modelMatrix*vec4(position,1.)).xyz;
        n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
      }`,
    fragmentShader: `
      uniform sampler2D noiseMap;
      uniform vec3 sun,tint;
      varying vec3 localPos, worldPos,n;
      void main(){
        vec2 uv=localPos.xy*.25+localPos.z*vec2(.23,-.14);
        vec3 rock=texture2D(noiseMap,uv).rgb;
        vec3 grit=texture2D(noiseMap,uv*4.4).rgb;
        vec3 normal=normalize(normalize(n)+(rock-.5)*.65+(grit-.5)*.51);
        vec3 eye=normalize(cameraPosition-worldPos);
        vec3 key=normalize(sun+eye*.18);
        float lit=max(0.,dot(normal,key));
        float edge=pow(1.-abs(dot(normal,eye)),3.);
        vec3 color=vec3(.04,.058,.09)*(.61+.52*normal.y)+tint*(.72*lit+.34*lit*edge+.05*edge);
        color*=.21+rock.b*.83+grit.b*.68;
        float d=distance(cameraPosition,worldPos);
        gl_FragColor=vec4(color,smoothstep(7.,17.,d)*(1.-smoothstep(125.,184.,d)));
      }`,
    transparent: true,
  });
  for (let i = 0; i < 225; i++) {
    const mesh = new T.Mesh(shapes[Math.min(i, 7)], material);
    scene.add(mesh);
    rocks.push(mesh);
  }
  const count = 2150;
  const seeds = new Float32Array(count * 3);
  const dots = new Float32Array(count * 6);
  const particles = new T.BufferGeometry();
  particles.setAttribute('position', new T.BufferAttribute(dots, 3).setUsage(T.DynamicDrawUsage));
  const dust = new T.LineSegments(
    particles,
    new T.LineBasicMaterial({
      color: 0xb3daff,
      transparent: true,
      opacity: 0.48,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);

  function reset(system) {
    let s = 51637 + system;
    const rand = () => (s = Math.imul(s, 16807) >>> 0) / 4294967296;
    const foreground = [
      [-35, -9, -47, 5.8],
      [42, 13, -57, 4.6],
      [28, -12, -54, 3.1],
      [-16, 10, -41, 1.55],
      [-26, -9, -72, 2.3],
      [18, 4, -44, 0.97],
      [33, 23, -66, 2.1],
    ];
    for (const [i, mesh] of rocks.entries()) {
      const [x, y, z, r] = foreground[i] ?? [
        (rand() - 0.5) * 280,
        (rand() - 0.5) * 155,
        (rand() - 0.5) * 280,
        0.13 + rand() ** 3 * 2.45,
      ];
      mesh.position.set(x, y, z);
      if (i >= 7 && (Math.abs(x) < 10 || mesh.position.length() < 26)) mesh.position.x += x > 0 ? 32 : -32;
      mesh.rotation.set(rand() * 6, rand() * 6, rand() * 6);
      mesh.scale.setScalar(r);
    }
    for (let i = 0; i < seeds.length; i++) seeds[i] = rand() * 100 - 50;
    material.uniforms.tint.value.setHex([0xffcc96, 0xabdcff, 0xddabff, 0xff7649][system]);
  }
  function update(camera, dir, dt, speed, warp) {
    const pos = camera.position;
    for (const rock of rocks) {
      for (const axis of ['x', 'y', 'z']) {
        const offset = rock.position[axis] - pos[axis];
        if (Math.abs(offset) > 185) rock.position[axis] -= 370 * Math.sign(offset);
      }
      rock.rotation.x += dt * 0.032;
      rock.rotation.z += dt * 0.045;
    }
    const length = 0.043 + speed * 0.016 + warp * 19;
    for (let i = 0; i < seeds.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const axis = k === 0 ? 'x' : k === 1 ? 'y' : 'z';
        const delta = seeds[i + k] - pos[axis];
        if (Math.abs(delta) > 50) seeds[i + k] -= 100 * Math.sign(delta);
        dots[2 * i + k] = seeds[i + k];
        dots[2 * i + k + 3] = seeds[i + k] + dir[axis] * length;
      }
    }
    dust.material.opacity = 0.32 + warp * 0.65;
    particles.attributes.position.needsUpdate = true;
  }
  return { reset, update, sun: material.uniforms.sun.value };
}
