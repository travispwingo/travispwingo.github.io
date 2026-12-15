import * as T from './lib/three.module.min.js';

// A navigable aperture, fixed in world space. The inner edge is the crossing boundary.
export function buildGate() {
  const gate = new T.Group();
  const radius = 10;
  const steel = new T.MeshStandardMaterial({ color: 0x60758c, metalness: 0.46, roughness: 0.45 });
  const light = new T.MeshBasicMaterial({ color: 0x83ffff });
  function ring(r, tube, material) {
    gate.add(new T.Mesh(new T.TorusGeometry(r, tube, 8, 144), material));
  }
  ring(11, 0.65, steel);
  ring(10.13, 0.13, light);
  ring(12.35, 0.072, light);
  ring(13, 0.15, steel);
  const rotors = [];
  function rotor(r, count, width, height, depth, material) {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(width, height, depth), material, count);
    const matrix = new T.Matrix4();
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count;
      matrix.makeRotationZ(a);
      matrix.setPosition(r * Math.cos(a), r * Math.sin(a), 0);
      mesh.setMatrixAt(i, matrix);
    }
    gate.add(mesh);
    rotors.push(mesh);
  }
  rotor(12.4, 12, 3.9, 1.35, 2.15, steel);
  rotor(12.4, 12, 2.8, 0.24, 2.25, light);
  rotor(11.2, 84, 1.7, 0.68, 1.65, steel);
  rotor(11.2, 84, 0.18, 0.56, 1.72, light);
  const surface = new T.Mesh(
    new T.PlaneGeometry(34, 34),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec2 p;
      void main(){
        p=position.xy*.1;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      uniform float time;
      void main(){
        float r=length(p), a=atan(p.y,p.x), t=time*2.;
        float eddies=sin(10.*a-4.*r+t)+sin(7.*a+34.*r-t)+cos(21.*a+17.*r-t);
        float waves=pow(.5+.5*cos(r*56.+t*2.+eddies),4.);
        float intensity=exp(-abs(r-1.)*7.)*(1.+waves)+.5*exp(-abs(r-1.25)*16.);
        intensity+=.33*(1.-smoothstep(.35,1.,r))*(.42+waves);
        gl_FragColor=vec4(vec3(.12,.87,1.)*intensity,1.);
      }`,
    }),
  );
  gate.add(surface);
  gate.update = (time, previousZ, position) => {
    surface.material.uniforms.time.value = time;
    rotors[0].rotation.z = rotors[1].rotation.z = time * 0.13;
    rotors[2].rotation.z = rotors[3].rotation.z = -time * 0.22;
    return (
      (previousZ - gate.position.z) * (position.z - gate.position.z) <= 0 &&
      Math.hypot(position.x - gate.position.x, position.y - gate.position.y) < radius
    );
  };
  gate.visible = false;
  return gate;
}
