import * as T from './lib/three.module.min.js';

// How the hero feels, painted over the finished picture. Values ease in, so nothing pops.
const vitals = { health: 1, ghost: 0, time: 0 };
export function setVitals({ health = 1, ghost = false, time = 0 }) {
  vitals.health += (health - vitals.health) * 0.08;
  vitals.ghost += (Number(ghost) - vitals.ghost) * 0.05;
  vitals.time = time;
}

const screenVertex = `
  varying vec2 coord;
  void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
// A broken normal somewhere in the world gives pixels that are no number. The blurs would make a white cloud
// of one, and the picture itself a hole, so each takes the colour of its sound neighbours.
const sound = `
  bool broken(vec3 c){return any(isnan(c))||any(isinf(c));}
  vec3 sound(sampler2D from,vec2 at,vec2 step){
    vec3 c=texture2D(from,at).rgb;
    if(!broken(c))return c;
    vec4 sum=vec4(0.);
    for(int i=0;i<16;i++){
      float turn=float(i)*.7854;
      vec3 near=texture2D(from,at+step*(i<8?1.5:4.)*vec2(cos(turn),sin(turn))).rgb;
      if(!broken(near))sum+=vec4(near,1.);
    }
    return sum.rgb/max(1.,sum.w);
  }
`;
// Keep only what outshines the picture, then add it back through ever wider blurs.
const brightFragment = `
  ${sound}
  varying vec2 coord;
  uniform sampler2D source;
  uniform vec2 texel;
  vec3 tap(vec2 offset){
    vec3 c=min(sound(source,coord+offset*texel,texel),vec3(6.));
    float peak=max(c.r,max(c.g,c.b));
    // Weigh down lone sparks so distant glints do not flicker.
    return c*smoothstep(.95,2.1,peak)/(1.+.4*peak);
  }
  void main(){
    gl_FragColor=vec4((tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.25,1.);
  }
`;
const shrinkFragment = `
  varying vec2 coord;
  uniform sampler2D source;
  uniform vec2 texel;
  void main(){
    vec3 c=texture2D(source,coord).rgb*.25;
    for(int i=0;i<4;i++)
      c+=texture2D(source,coord+texel*1.5*vec2(i<2?-1.:1.,i%2==0?-1.:1.)).rgb*.1875;
    gl_FragColor=vec4(c,1.);
  }
`;
const growFragment = `
  varying vec2 coord;
  uniform sampler2D source;
  uniform vec2 texel;
  uniform float share;
  void main(){
    vec3 c=texture2D(source,coord).rgb*.25;
    for(int i=0;i<4;i++){
      vec2 corner=vec2(i<2?-1.:1.,i%2==0?-1.:1.);
      c+=texture2D(source,coord+texel*corner).rgb*.0625;
      c+=texture2D(source,coord+texel*(i<2?vec2(corner.y,0.):vec2(0.,corner.y))).rgb*.125;
    }
    gl_FragColor=vec4(c*share,1.);
  }
`;
// March from each pixel toward the sun across open sky. Leaves and towers cut the light into shafts.
const shaftFragment = `
  varying vec2 coord;
  uniform sampler2D surfaceDepth;
  uniform vec2 sun;
  uniform float aspect;
  void main(){
    vec2 stride=(sun-coord)*.92/22.;
    float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 p=coord+stride*grain;
    float light=0.,weight=1.;
    for(int i=0;i<22;i++){
      vec2 gap=(p-sun)*vec2(aspect,1.);
      light+=step(.99999,texture2D(surfaceDepth,p).x)*exp(-dot(gap,gap)*9.)*weight;
      weight*=.955;
      p+=stride;
    }
    vec2 reach=(coord-sun)*vec2(aspect,1.);
    gl_FragColor=vec4(vec3(light/17.*exp(-dot(reach,reach)*3.2)),1.);
  }
`;
const finishFragment = `
  ${sound}
  varying vec2 coord;
  uniform sampler2D world,light,shafts,surfaceDepth;
  uniform vec2 texel,lens;
  uniform vec3 sunTint,shade,dye;
  uniform float rein,noon,health,ghost,time;
  float value(vec3 c){return dot(c,vec3(.25,.63,.12));}
  // The shoulder of this curve is inverted by the sky, so the painted panorama passes through intact.
  vec3 develop(vec3 c){return 1.-exp(-c*1.25);}
  vec3 look(vec2 offset){return develop(sound(world,coord+offset*texel,texel));}
  void main(){
    float depth=texture2D(surfaceDepth,coord).x;
    float away=lens.x*lens.y/(lens.y-depth*(lens.y-lens.x));
    // What the haze has swallowed counts as sky, or far hills stand before it as pale cut-outs.
    float open=max(step(.99999,depth),smoothstep(110.,200.,away));
    vec3 c=look(vec2(0.));
    // Sharpen after the curve, where bright edges can no longer ring.
    vec3 around=look(vec2(1.,0.))+look(vec2(-1.,0.))+look(vec2(0.,1.))+look(vec2(0.,-1.));
    c=max(vec3(0.),c+clamp((c-around*.25)*.38,-.05,.05));
    vec3 glow=develop(texture2D(light,coord).rgb*.62+texture2D(shafts,coord).r*sunTint);
    c=1.-(1.-c)*(1.-glow);

    // Contrast is shaped in perceptual space: rich darks, a lifted middle, no crushed corners.
    vec3 s=sqrt(c);
    s=mix(s,s*s*(3.-2.*s),.34);
    float v=value(s);
    // Everything a land's light has steeped in one colour is brought back towards its own. The sky and
    // anything that glows are left alone.
    vec3 tint=s-v;
    float steeped=max(0.,dot(tint,dye)-.045);
    s-=dye*steeped*rein*(1.-open)*(1.-smoothstep(.8,.98,max(s.r,max(s.g,s.b))));
    // Cool shadows against warm lights.
    float dim=smoothstep(0.,.12,v)*(1.-open);
    s+=shade*dim*(1.-smoothstep(.1,.62,v))+vec3(.026,.01,-.026)*smoothstep(.35,.8,v);
    // Shaded ground stays readable: it is lifted towards the middle and loses a little of its stain.
    float low=(1.-smoothstep(.16,.56,v))*smoothstep(.02,.14,v)*(1.-open);
    s=mix(vec3(v),s,1.14-.1*smoothstep(.5,1.,v)-.12*low)*(1.+.1*low);
    // The painting is framed by a dark, cold foreground and opens onto a bright distance. Under a high sun
    // the frame is thin and blue, or the crowns overhead would turn black and snow at the edge grey.
    vec2 p=coord-.5;
    float rim=smoothstep(.1,.6,dot(p,p)*1.25+.12*smoothstep(.1,-.5,p.y));
    float close=(1.-smoothstep(7.,26.,away))*(1.-open);
    s*=mix(vec3(1.),mix(vec3(.78,.78,.88),mix(vec3(.43,.52,.59),vec3(.76,.82,.92),noon),close),rim);
    s*=1.+.07*smoothstep(24.,80.,away)*(1.-open);

    float edge=smoothstep(.08,.5,dot(p,p));
    if(ghost>.002){
      // Beyond the veil: silver moonlight, with a trace of colour left at the heart of the picture.
      vec3 pale=vec3(v)*vec3(.78,.98,1.16)+vec3(.015,.045,.075);
      s=mix(s,mix(pale,s,.16),ghost*(.86+.14*edge));
      s+=ghost*edge*vec3(.03,.12,.17)*(.8+.2*sin(time*.9+p.x*5.));
    }
    float hurt=smoothstep(.36,.08,health)*(1.-ghost);
    if(hurt>.002){
      float beat=.78+.22*sin(time*5.2);
      s=mix(s,vec3(value(s))*vec3(1.08,.9,.9),hurt*.38);
      s=mix(s,vec3(.42,.012,.02),hurt*beat*edge*.5);
    }
    s=max(s,vec3(0.));
    gl_FragColor=vec4(s*s,1.);
    #include <colorspace_fragment>
    // Break up banding in the night sky.
    gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  }
`;

// Render the scene once in high dynamic range, then develop it like a painting.
export function finishingPass(renderer) {
  // The finishing curve lives in the last shader.
  renderer.toneMapping = T.NoToneMapping;
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  // Renderbuffer sample counts vary by format and GPU. Choose a count that
  // both attachments support, including drivers exposing only 4x MSAA.
  const gl = renderer.getContext();
  const samplesFor = (format) => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
  let samples = 0;
  const small = innerWidth < 760;
  if (hdr && !small) {
    const depthCounts = samplesFor(gl.DEPTH_COMPONENT24);
    const counts = Array.from(samplesFor(gl.RGBA16F)).filter(
      (n) => n >= 2 && n <= 4 && depthCounts.includes(n),
    );
    if (counts.length) samples = Math.max(...counts);
  }
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const frame = new T.WebGLRenderTarget(1, 1, { type, depthTexture: depth, samples });
  // Glow at a quarter, an eighth, a sixteenth and a thirty-second of the picture. On a small screen the last is
  // a handful of dots, and the one before it shines for both.
  const halos = (small ? [2, 3, 4] : [2, 3, 4, 5]).map(() => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false }));
  const shafts = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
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
        // A lamp brushing past the camera must not flood the picture.
        intensity=instanceColor*visibility*smoothstep(1.5,7.,-eye.z);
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
        falloff*=1.-smoothstep(.55,1.,r2);
        gl_FragColor=vec4(intensity*falloff,1.);
      }
    `,
    }),
    64,
  );
  seeds.frustumCulled = false;
  // Give the glow batch its colours up front, or a first frame without any fire fails to compile.
  seeds.setColorAt(0, new T.Color(0));
  seeds.count = 0;
  const matrix = new T.Matrix4(),
    color = new T.Color();
  const pass = (fragmentShader, uniforms, options) =>
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader: screenVertex,
      fragmentShader,
      uniforms: Object.fromEntries(Object.entries(uniforms).map(([key, value]) => [key, { value }])),
      ...options,
    });
  const bright = pass(brightFragment, { source: frame.texture, texel: new T.Vector2() });
  const shrink = pass(shrinkFragment, { source: null, texel: new T.Vector2() });
  const grow = pass(
    growFragment,
    { source: null, texel: new T.Vector2(), share: 0.82 },
    { transparent: true, blending: T.AdditiveBlending },
  );
  const march = pass(shaftFragment, { surfaceDepth: depth, sun: new T.Vector2(), aspect: 1 });
  const develop = pass(finishFragment, {
    world: frame.texture,
    light: halos[0].texture,
    shafts: shafts.texture,
    surfaceDepth: depth,
    texel: new T.Vector2(),
    lens: new T.Vector2(),
    sunTint: new T.Color(),
    shade: new T.Vector3(),
    dye: new T.Vector3(),
    rein: 0,
    noon: 0,
    health: 1,
    ghost: 0,
    time: 0,
  });
  const passes = [bright, shrink, grow, march, develop];
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), develop);
  quad.frustumCulled = false;
  const sunSpot = new T.Vector3(),
    swatch = new T.Color();
  function run(material, target, camera) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, camera);
  }
  function blur(material, from, to, camera) {
    material.uniforms.source.value = from.texture;
    material.uniforms.texel.value.set(1 / from.width, 1 / from.height);
    run(material, to, camera);
  }
  // Only the direction of a colour matters here, not how light or dark it is.
  function hue(out, colour, length) {
    colour.getRGB(swatch, T.SRGBColorSpace);
    const grey = swatch.r * 0.25 + swatch.g * 0.63 + swatch.b * 0.12;
    out.set(swatch.r - grey, swatch.g - grey, swatch.b - grey).normalize().multiplyScalar(length);
  }
  // Shafts fade out as the sun leaves the picture, and the pass is skipped once it has.
  function castShafts(sunlight, camera) {
    const { value } = develop.uniforms.sunTint;
    value.setRGB(0, 0, 0);
    if (!sunlight?.strength) return;
    sunSpot.copy(sunlight.direction).multiplyScalar(100).add(camera.position).project(camera);
    if (sunSpot.z > 1) return;
    const outside = Math.max(Math.abs(sunSpot.x), Math.abs(sunSpot.y));
    const strength = sunlight.strength * (1 - T.MathUtils.smoothstep(outside, 0.85, 1.6));
    if (strength <= 0) return;
    march.uniforms.sun.value.set(sunSpot.x / 2 + 0.5, sunSpot.y / 2 + 0.5);
    march.uniforms.aspect.value = camera.aspect;
    value.copy(sunlight.color).multiplyScalar(strength);
    run(march, shafts, camera);
  }
  return {
    emit(x, y, z, radius, tint, energy) {
      if (seeds.count >= 64 || energy <= 0) return;
      matrix.makeScale(radius, radius, radius).setPosition(x, y, z);
      seeds.setMatrixAt(seeds.count, matrix);
      seeds.setColorAt(seeds.count++, color.setHex(tint).multiplyScalar(energy));
    },
    // Begin with the shaders of every pass, so that they are ready for the first picture.
    prepare(camera) {
      const before = renderer.getRenderTarget();
      for (const material of passes) {
        quad.material = material;
        renderer.setRenderTarget(material === develop ? null : halos[0]);
        renderer.compile(quad, camera);
      }
      renderer.compile(seeds, camera);
      renderer.setRenderTarget(before);
    },
    resize() {
      const { width, height } = renderer.domElement;
      frame.setSize(width, height);
      halos.forEach((halo, i) => halo.setSize(Math.max(1, width >> (i + 2)), Math.max(1, height >> (i + 2))));
      shafts.setSize(halos[0].width, halos[0].height);
      bright.uniforms.texel.value.set(1 / width, 1 / height);
      develop.uniforms.texel.value.set(1 / width, 1 / height);
    },
    draw(scene, camera) {
      renderer.setRenderTarget(frame);
      renderer.render(scene, camera);
      run(bright, halos[0], camera);
      renderer.autoClear = false;
      seeds.instanceMatrix.needsUpdate = true;
      if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
      renderer.render(seeds, camera);
      for (let i = 1; i < halos.length; i++) blur(shrink, halos[i - 1], halos[i], camera);
      for (let i = halos.length - 1; i > 0; i--) {
        grow.uniforms.share.value = small && i === halos.length - 1 ? 1.49 : 0.82;
        blur(grow, halos[i], halos[i - 1], camera);
      }
      castShafts(scene.userData.sunlight, camera);
      const { look } = scene.userData;
      hue(develop.uniforms.shade.value, look.shade, 0.055);
      hue(develop.uniforms.dye.value, look.dye, 1);
      develop.uniforms.rein.value = look.rein;
      develop.uniforms.noon.value = look.noon;
      develop.uniforms.lens.value.set(camera.near, camera.far);
      for (const key in vitals) develop.uniforms[key].value = vitals[key];
      run(develop, null, camera);
      renderer.autoClear = true;
      seeds.count = 0;
    },
    dispose() {
      seeds.dispose();
      for (const material of [seeds.material, ...passes]) material.dispose();
      for (const mesh of [seeds, quad]) mesh.geometry.dispose();
      for (const target of [frame, shafts, ...halos]) target.dispose();
    },
  };
}
