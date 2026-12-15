// World-space rays keep the lens, planets and sky continuous through a full turn.
import * as T from './lib/three.module.min.js';

export async function makeSky() {
  const loader = new T.TextureLoader();
  const [stars, noise] = await Promise.all(
    ['deep-space.webp', 'turbulence.jpg'].map((url) => loader.loadAsync(url)),
  );
  for (const map of [stars, noise]) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
  }
  const uniforms = {
    stars: { value: stars },
    noiseMap: { value: noise },
    clock: { value: 0 },
    system: { value: 0 },
    focus: { value: new T.Vector3() },
    radius: { value: 0 },
    flare: { value: 0 },
  };
  const mesh = new T.Mesh(
    new T.SphereGeometry(1200, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
    varying vec3 ray;
    uniform sampler2D stars, noiseMap;
    uniform float clock, radius, flare;
    uniform vec3 focus;
    uniform int system;
    const float PI = 3.14159265;
    float sat(float x){return clamp(x,0.,1.);}
    float sq(float x){return x*x;}
    mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 space(vec3 d){
      vec2 uv = vec2(atan(d.x,-d.z)/(2.*PI)+.5, .5-asin(clamp(d.y,-1.,1.))/PI);
      uv.x += float(system)*.23;
      vec3 c = texture2D(stars,uv).rgb;
      if(system==2) c = c.bgr*vec3(1.,.59,1.8);
      if(system==3) c = c.bgr*vec3(1.3,.7,.68);
      return c;
    }
    // Thermal palette. Highlights run white while the optically thin gas stays copper.
    vec3 fire(float h){
      return vec3(1.3,1.1,1.) * (1.-exp(-vec3(1.28,.54,.23)*max(h,0.)));
    }
    float bands(vec2 uv) {
      vec3 a = texture2D(noiseMap, uv*vec2(.52,.23)+vec2(clock*.009,0.)).rgb;
      vec3 b = texture2D(noiseMap, uv*vec2(1.3,.83)+vec2(clock*.016,.002*a.r)).rgb;
      return pow(.2+a.g*.65+b.g*.65+a.r*.3,3.);
    }
    vec3 singularity(vec3 d, vec2 p, float r) {
      p = rotate(-.205)*p;
      float x=p.x, y=p.y;
      float a = atan(y,x);
      float edge = sat((r-.985)*105.);
      vec3 warped = normalize(d + (d-focus)*2.2/max(.25,r*r-.82));
      vec3 bg = space(warped)*edge;
      float dust = texture2D(noiseMap,p*.115).r;
      float glow = .22*exp(-.55*abs(r-1.)) + .26*exp(-abs(y)*1.65-.24*abs(x));
      bg += vec3(1.,.55,.21)*glow*(.28+dust)*edge;
      // Secondary image of the far side of the disk wraps around the photon orbit.
      float u = abs(x);
      float w = (y>0. ? 1. : .55);
      float arc = length(vec2(x*.84,y)) - 1.;
      float bend = mix(arc, abs(y)-1.05*exp(-.48*x*x), smoothstep(.75,1.85,u));
      float width = (.12+.045*u)*w;
      float layer = bend/width;
      float gas = bands(vec2(a*.65,layer*.083));
      float light = .92 - .28*sin(x*.91);
      float arcs = (.92*exp(-abs(layer-.46)*1.4) + .31*exp(-abs(layer)*.43))*gas;
      arcs *= (1.-smoothstep(1.05,2.7,u))*light*(y>0.?1.45:.48);
      float rim = abs(r-1.);
      float lens = (.65*exp(-rim*9.) + .55*exp(-rim*32.) + 3.9*exp(-rim*210.))*light;
      lens += .32*exp(-abs(r-1.044)*155.)*gas;
      vec3 color = mix(vec3(.004,.006,.011), bg+fire(arcs+lens),edge);
      // The near side is oblique. Shear the turbulence along Keplerian streamlines.
      float dy = y+.125+.038*exp(-x*x*.25);
      float t = dy/(.048+.035*u);
      float rho = sqrt(x*x+sq((dy-.03)*8.5));
      float spiral = x*.13 + t*.088 + clock*.006/(.4+rho);
      float textureLight = bands(vec2(spiral, t*.175+rho*.061));
      float clouds = texture2D(noiseMap,vec2(spiral*.67,t*.096)).r;
      float density = exp(-.31*u)*(.7+clouds)*light;
      float intensity = (1.18*exp(-abs(t)*1.35)+.29*exp(-abs(t)*.46))*textureLight;
      intensity += 2.65*exp(-abs(t-.24)*4.3) + 1.6*exp(-abs(t+.52)*8.);
      intensity += .35*exp(-abs(t)*.21);
      intensity *= density*(1.-smoothstep(3.8,6.,u));
      return color*exp(-.64*intensity) + fire(intensity*1.58);
    }
    vec3 planet(vec3 bg, vec2 p, float r, bool lava) {
      vec3 tint = lava ? vec3(1.,.18,.035) : vec3(.21,.76,1.);
      p = rotate(lava ? -.62 : .32)*p;
      vec3 n = vec3(p,sqrt(max(0.,1.-r*r)));
      float sun = dot(n,normalize(vec3(-.94,.65,-.16)));
      float day = .045+pow(sat(sun),.65);
      float rim = sat(sun+.37);
      float angle = atan(n.z,n.x)/PI;
      vec2 coord = vec2(angle+clock*.003, n.y*.56);
      vec3 gas = texture2D(noiseMap,coord*.64).rgb;
      vec3 eddy = texture2D(noiseMap,coord+gas.rb*.024).rgb;
      vec3 surface = mix(vec3(.012,.075,.17),vec3(.68,.94,1.),sat(gas.g*.92+eddy.g*.64-.36));
      surface *= day;
      if(lava){
        float cracks = abs(eddy.r*.63+gas.r*.7+.19*eddy.b-.79);
        surface = (.19+gas.b)*vec3(.48,.27,.19)*day + fire((.83+eddy.b)*.045/(.008+cracks)*pow(gas.r*1.27,4.));
      }
      surface += tint * rim * (.65*pow(sat(r),7.) + .95*pow(sat(r),48.));
      bg = mix(surface,bg,smoothstep(.995,1.,r));
      bg += tint * (rim+.09) * (.5*exp(-abs(r-1.)*10.)+1.2*exp(-abs(r-1.)*88.));
      if (!lava && (p.y<0. || r>1.)) {
        float ring = length(p*vec2(1.,5.4));
        float ice = texture2D(noiseMap,vec2(.12,ring*.54)).g;
        float opacity = smoothstep(1.27,1.34,ring)*(1.-smoothstep(2.28,2.34,ring));
        opacity *= .27+.73*smoothstep(.014,.025,abs(ring-1.94));
        bg = mix(bg, vec3(.56,.8,1.)*(.24+1.25*ice), opacity*(.37+ice));
      }
      return bg;
    }
    vec3 pulsar(vec3 bg, vec2 p, float r) {
      p = rotate(.46)*p;
      float beam = abs(p.x+sin(p.y*5.-clock)*.033*p.y);
      vec3 f = texture2D(noiseMap,vec2(p.y*.27-clock*.14,p.x*.47)).rgb;
      float jets = (.28+f.g)*exp(-beam*18./(.32+abs(p.y)))*exp(-abs(p.y)*.68);
      float disk = length(p*vec2(1.,4.));
      float filaments = texture2D(noiseMap, vec2(atan(p.y*4.,p.x)*.26-clock*.055,disk*.26)).g;
      float h = jets*4. + 1.2*exp(-r*3.) + .29*exp(-r*.91);
      h += pow(filaments*1.7,3.)*exp(-disk*1.7) + 2.*exp(-abs(p.y)*75.-abs(p.x)*2.);
      return bg + vec3(.48,.08,.95)*h+vec3(.37,.62,1.)*h*h+2.*exp(-r*r*64.);
    }
    void main(){
      vec3 d = normalize(ray);
      vec3 right = normalize(cross(focus,vec3(0.,1.,0.)));
      vec2 p = vec2(dot(right,d),dot(cross(right,focus),d))/radius;
      float r = length(p);
      vec3 c = space(d);
      if (dot(focus,d)>0. && r<6.){
        vec3 body;
        if(system==0) body = singularity(d,p,r);
        else if(system==2) body = pulsar(c,p,r);
        else body = planet(c,p,r,system==3);
        c = mix(c,body,1.-smoothstep(4.,6.,r));
      }
      gl_FragColor = vec4(c+vec3(.77,.88,1.)*flare,1.);
    }`,
    }),
  );
  mesh.renderOrder = -10;
  return mesh;
}
