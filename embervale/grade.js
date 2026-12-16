import * as T from './lib/three.module.min.js';

// Forward render once. Only registered light sources seed the quarter-size
// bloom buffer. Even a sunlit snowfield or white cloak contributes zero.
export function finishingPass(renderer) {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  // Renderbuffer sample counts vary by format and GPU. Choose a count that
  // both attachments support, including drivers exposing only 4x MSAA.
  const gl = renderer.getContext();
  const samplesFor = (format) => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
  let samples = 0;
  if (hdr && innerWidth >= 760) {
    const depthCounts = samplesFor(gl.DEPTH_COMPONENT24);
    const counts = Array.from(samplesFor(gl.RGBA16F)).filter(
      (n) => n >= 2 && n <= 4 && depthCounts.includes(n),
    );
    if (counts.length) samples = Math.min(...counts);
  }
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: depth,
    samples,
  });
  const light = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const seeds = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      uniforms: { surfaceDepth: { value: depth } },
      vertexShader: `
      uniform sampler2D surfaceDepth;
      varying vec2 offset;
      varying vec3 intensity;
      void main(){
        vec4 eye=viewMatrix*vec4(instanceMatrix[3].xyz,1.);
        vec4 clip=projectionMatrix*eye;
        vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
        float z=texture2D(surfaceDepth,uv).x*2.-1.;
        float sceneZ=projectionMatrix[3][2]/(z+projectionMatrix[2][2]);
        float radius=instanceMatrix[0].x;
        float visibility=1.-smoothstep(.2*radius,.46*radius,-eye.z-sceneZ);
        intensity=instanceColor*visibility*smoothstep(.4,2.,-eye.z);
        offset=position.xy*2.;
        eye.xy+=offset*radius;
        gl_Position=projectionMatrix*eye;
      }
    `,
      fragmentShader: `
      varying vec2 offset;
      varying vec3 intensity;
      void main(){
        float r2=dot(offset,offset);
        float falloff=.72*exp(-r2*23.)+.28*exp(-r2*5.);
        gl_FragColor=vec4(intensity*falloff,1.);
      }
    `,
    }),
    64,
  );
  seeds.frustumCulled = false;
  seeds.count = 0;
  const matrix = new T.Matrix4(),
    color = new T.Color();
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        world: { value: frame.texture },
        light: { value: light.texture },
        texel: { value: new T.Vector2() },
      },
      vertexShader: `
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
      fragmentShader: `
      varying vec2 coord;
      uniform sampler2D world,light;
      uniform vec2 texel;
      void main(){
        vec3 radiance=texture2D(world,coord).rgb;
        vec3 glow=texture2D(light,coord+texel).rgb + texture2D(light,coord-texel).rgb
          +texture2D(light,coord+vec2(texel.x,-texel.y)).rgb
          +texture2D(light,coord+vec2(-texel.x,texel.y)).rgb;
        vec2 p=coord-.5;
        radiance+=vec3(.009,.011,.025)/(1.+radiance*4.);
        radiance*=1.-.28*dot(p,p);
        gl_FragColor=vec4(radiance+.18*glow,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  quad.frustumCulled = false;
  return {
    emit(x, y, z, radius, tint, energy) {
      if (seeds.count >= 64 || energy <= 0) return;
      matrix.makeScale(radius, radius, radius).setPosition(x, y, z);
      seeds.setMatrixAt(seeds.count, matrix);
      seeds.setColorAt(seeds.count++, color.setHex(tint).multiplyScalar(energy));
    },
    resize() {
      const { width, height } = renderer.domElement;
      frame.setSize(width, height);
      light.setSize(Math.max(1, width >> 2), Math.max(1, height >> 2));
      quad.material.uniforms.texel.value.set(1.2 / light.width, 1.2 / light.height);
    },
    draw(scene, camera) {
      renderer.setRenderTarget(frame);
      renderer.render(scene, camera);
      renderer.setRenderTarget(light);
      seeds.instanceMatrix.needsUpdate = true;
      if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
      renderer.render(seeds, camera);
      renderer.setRenderTarget(null);
      renderer.render(quad, camera);
      seeds.count = 0;
    },
    dispose() {
      seeds.dispose();
      for (const mesh of [seeds, quad]) {
        mesh.material.dispose();
        mesh.geometry.dispose();
      }
      frame.dispose();
      light.dispose();
    },
  };
}
