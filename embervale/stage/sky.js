// The sky over the made land. By day it is not the painting of the heart but a sky of its own: clear air in the
// colours of the land below it (tables/skies.js), and in it clouds from a sheet that is drawn anew for every day
// (clouds.js), lit from where the sun stands. Before sunrise, at sunset and at night the paintings come back, cut
// at the line where the land ends and put together otherwise every day, with the same clouds dark or glowing
// before them. In the heart itself nothing changes.
import * as T from '../lib/three.module.min.js';
import { air } from '../climate.js';
import { random } from '../realm.js';
import { KINDS } from '../tables/kinds.js';
import { HOURS, SKIES } from '../tables/skies.js';
import { CLOUDS, FIRST, MANY, cloudSheet } from './clouds.js';
import { cloudShade } from './shade.js';

// One painting covers this many degrees, and the whole circle is three of them (see atmosphere.js).
export const PAINTING = 120;
const WHEEL = 3;
// A painting round the circle in eight pieces: [bearing where it starts, place in the painting, how wide a
// degree is and to which side]. The first one holds the sun where it really sets, 20 degrees right of north, or
// the moon. What lies between 0.04 and 0.25 is the castle and never seen. No piece runs over the rim at 1:
// there the painting grows out of its own reflection, and every cloud would have a twin. Nor do two pieces meet
// at one cloud.
export function circleOf(day, dark = false) {
  const rand = random(day * 9973 + (dark ? 77 : 11)),
    fade = 11,
    least = dark ? 0.3 : 0.262;
  for (;;) {
    const wide = dark ? 1 : 0.68 + 0.18 * rand(),
      from = dark ? -20 : -40 + 8 * rand(),
      place = dark ? 0.072 : 0.628 - ((20 - from) * wide) / PAINTING,
      list = [[from, place, wide]],
      starts = [dark ? 24 : 58 + 8 * rand()];
    if (!dark && place - (fade * wide) / PAINTING < 0.248) continue;
    for (let i = 0; i < 6; i++) starts.push(starts[i] + ((from + 360 - starts[0]) / 7) * (0.86 + 0.28 * rand()));
    let good = true;
    starts.forEach((start, i) => {
      const end = starts[i + 1] ?? from + 360,
        [, was, slope] = list[i],
        met = was + ((start - (starts[i - 1] ?? from)) * slope) / PAINTING;
      for (let tries = 0; ; tries++) {
        if (tries > 60) return (good = false);
        const k = (0.66 + 0.24 * rand()) * (rand() < 0.5 ? -1 : 1),
          long = ((end - start + 2 * fade) * Math.abs(k)) / PAINTING,
          low = least + (0.995 - least - long) * rand(),
          at = k > 0 ? low + (fade * k) / PAINTING : low + long + (fade * k) / PAINTING,
          last = at + ((end - start) * k) / PAINTING;
        if (Math.abs(met - at) < 0.1 && slope * k < 0) continue;
        if (!starts[i + 1] && Math.abs(last - place) < 0.1 && k * wide < 0) continue;
        list.push([start > 180 ? start - 360 : start, at, k]);
        return;
      }
    });
    if (good) return list;
  }
}
const round = (list) =>
  list.map(([bearing, place, wide]) =>
    new T.Vector3((bearing / 360 + 0.5) * WHEEL, place, (wide * 360) / (PAINTING * WHEEL)))
    .sort((a, b) => a.x - b.x);

// Where the land in the paintings ends, as a height in them, and what lies above that line. Round the sunset
// one sees down to the glow over the sea; elsewhere peaks stand up to the middle.
const vault = `
  uniform float oldOpen,newOpen;
  float shore(float place){
    return mix(mix(.53,.37,smoothstep(.42,.53,place)*smoothstep(.79,.69,place)),.47,step(.5,night));
  }
  vec3 mural(sampler2D canvas,vec3 strips[8],float s,float v,vec2 dx,vec2 dy,float wander,float open){
    if(open<.5)return mural(canvas,strips,s,v,dx,dy,wander);
    if(s+wander<strips[0].x)s+=${WHEEL}.;
    int k=0;
    for(int i=1;i<8;i++)if(s+wander>strips[i].x)k=i;
    vec3 above=strips[(k+1)%8],below=strips[(k+7)%8],own=strips[k];
    if(k==7)above.x+=${WHEEL}.;
    if(k==0)below.x-=${WHEEL}.;
    // Heights in the painting run over 34 degrees; what is left of it is drawn out over the same sky.
    // Beyond its rims the painting goes on as a wash of its last colours. Overhead the wash turns back into
    // the painting, for one row drawn out over half the sky would run down it in bars.
    float over=(v-.276)/.71,wash=.75+14.*smoothstep(.8,1.,over)+130.*smoothstep(.94,1.4,over)+60.*smoothstep(.035,-.02,over);
    float up=clamp(over>1.?max(2.-over,.84):over,0.,1.);
    vec2 a=vec2(own.y+(s-own.x)*own.z,0.);
    a.y=mix(shore(fract(a.x)),.985,up);
    vec3 col=textureGrad(canvas,a,dx*wash,dy*wash).rgb;
    float after=above.x-s-wander,before=s+wander-own.x,gap=min(after,before);
    if(gap<.09){
      vec3 next=after<before?above:below;
      vec2 b=vec2(next.y+(s-next.x)*next.z,0.);
      b.y=mix(shore(fract(b.x)),.985,up);
      col=mix(col,textureGrad(canvas,b,dx*wash,dy*wash).rgb,.5-.5*smoothstep(0.,.09,gap));
    }
    return col;
  }
`;

const own = `
  uniform sampler2D sheet;
  uniform vec4 clouds_[${CLOUDS.length}];
  uniform vec3 hue[6];
  uniform vec3 lamp;
  // towers, heaps, banks, bars; feathers, rows, pearl, smoke; ring round the sun, moon by day, luck, wind.
  uniform vec4 much,more,rare;
  uniform float abroad,painted,faint;
  float dawnless;
  float luckOf(float n){return fract(sin(n*12.9898+rare.z)*43758.5453);}
  // One row of clouds round the hero, at most one in each of its \`many\` fields. \`where\` is the bearing in turns
  // and the height in degrees, \`low\` where they stand, \`tall\` how high one is, \`far_\` how much air lies before it.
  void row(inout vec3 col,inout float shut,vec2 where_,vec2 dx,vec2 dy,float many,float low,float tall,float share,
    int first,int count,float far_,float drift,float salt){
    float u=(where_.x+.5)*many+drift,nth=floor(u),t=u-nth,id=mod(nth,many)+salt;
    // One that is only coming up, or going, is small. It is never large and of glass, for one would see its rim.
    float there=smoothstep(0.,.16,share-luckOf(id));
    if(there<=0.)return;
    float a=luckOf(id+31.7),b=luckOf(id+57.3),c=luckOf(id+91.1),e=luckOf(id+13.9);
    vec4 cell=clouds_[first+int(b*float(count))];
    float shape=cell.z*2./cell.w,wide=360./many;
    float high=min(tall*(.62+.62*a),wide/shape*.99)*(.3+.7*there),span=high*shape;
    vec2 q=vec2((t*wide-(wide-span)*c)/span,(where_.y-low*(.7+.6*e))/high);
    if(q.x<=0.||q.x>=1.||q.y<=0.||q.y>=1.)return;
    float side=e<.5?-1.:1.;
    // Smoke leans over before the wind.
    float lean_=more.w*.55*q.y*(1.-q.x)*q.x*4.;
    vec2 p=vec2(q.x-lean_*side,q.y);
    if(side<0.)p.x=1.-p.x;
    vec2 k=cell.zw/vec2(span,high)*vec2(360.,1.);
    vec4 s=textureGrad(sheet,cell.xy+p*cell.zw,dx*k,dy*k);
    float cover_=smoothstep(.12,.72,s.a)*smoothstep(0.,.14,there)*faint;
    if(cover_<.004)return;
    vec2 look=(s.xy*2.-1.)*vec2(side,1.);
    vec3 n=vec3(look,sqrt(max(0.,1.-dot(look,look))));
    // The light in the frame of this cloud: to the right, up, and towards us.
    float turn=atan(lamp.x,-lamp.z)-where_.x*6.2831853,flat_=length(lamp.xz),rise_=max(lamp.y,.22);
    vec3 way=normalize(vec3(sin(turn)*flat_,rise_,-cos(turn)*flat_));
    float lit=.5+.5*dot(n,way);
    lit=mix(lit,.5+.5*n.y,.4)*mix(.62,1.06,s.b)*mix(.8,1.05,smoothstep(.05,.7,q.y));
    // Four tones and soft edges between them, as a brush lays them.
    vec3 deep=hue[4]*mix(vec3(.74,.78,.9),vec3(1.),smoothstep(.2,.36,lit));
    vec3 body=mix(deep,mix(hue[4],hue[3],.5),smoothstep(.36,.5,lit));
    body=mix(body,mix(hue[4],hue[3],.88),smoothstep(.52,.62,lit));
    body=mix(body,hue[3],smoothstep(.66,.8,lit));
    // The belly takes some light from the land, and what stands before the sun burns at its rim.
    body=mix(body,mix(hue[4],hue[2],.3),(1.-smoothstep(.08,.34,q.y))*.4*(1.-more.w));
    float behind=max(0.,dot(normalize(vec3(sin(where_.x*6.2831853),tan(where_.y*.0174533),-cos(where_.x*6.2831853))),lamp));
    float hem=(1.-smoothstep(.35,.95,s.a))+.35*(1.-s.b);
    float glow_=pow(behind,7.);
    body*=1.-.34*glow_*(1.-hem);
    body=mix(body,hue[5]*1.08,clamp(glow_*(.06+1.1*hem),0.,.85));
    // Lit from below by fires.
    body=mix(body,hue[5],more.w*.55*smoothstep(.5,.0,q.y)*(1.-.5*far_));
    body=mix(body,hue[2],far_*(.35+.65*smoothstep(9.,0.,where_.y)));
    cover_*=1.-.5*far_*smoothstep(3.,-1.,where_.y);
    col=mix(col,body,cover_);
    shut=max(shut,cover_);
  }
  vec3 openAir(vec3 d,out float shut){
    float around=atan(d.x,-d.z)*.15915494,rise=asin(clamp(d.y,-1.,1.))*57.29578;
    vec2 dx=vec2(dFdx(around),dFdx(rise)),dy=vec2(dFdy(around),dFdy(rise));
    dx.x-=round(dx.x);dy.x-=round(dy.x);
    vec2 at=vec2(around,rise);
    vec3 col;
    shut=0.;
    if(painted<1.){
      // Deep overhead, bright along the land, and brighter on the side of the sun.
      float up=max(rise,0.);
      col=mix(hue[2],hue[1],1.-exp(-up/8.5));
      col=mix(col,hue[0],smoothstep(4.,40.,up)*.96);
      float near_=max(0.,dot(d,lamp));
      col=mix(col,mix(hue[2],hue[5],.4),.5*pow(near_,5.)*(1.-smoothstep(10.,60.,up)));
      // Long strokes, a shade lighter and darker: nothing painted is one flat blue.
      vec2 stroke=textureGrad(mist,vec2(around*2.+.31,rise*.012),dx*vec2(2.,.012),dy*vec2(2.,.012)).rg;
      col*=1.+.09*(stroke.r-.5)+.05*(stroke.g-.5);
    }
    return col;
  }
`;
const layers = `
  void heaven(vec3 d,inout vec3 col,out float shut){
    float around=atan(d.x,-d.z)*.15915494,rise=asin(clamp(d.y,-1.,1.))*57.29578;
    vec2 dx=vec2(dFdx(around),dFdx(rise)),dy=vec2(dFdy(around),dFdy(rise));
    dx.x-=round(dx.x);dy.x-=round(dy.x);
    vec2 at=vec2(around,rise);
    shut=0.;
    // High up, on a plane that runs away to the rim: feathers combed by the wind, and rows of small puffs.
    float c=cos(rare.w),s=sin(rare.w);
    vec2 plane=mat2(c,s,-s,c)*d.xz/(max(d.y,0.)+.14);
    float open=smoothstep(4.,15.,rise);
    if(more.x>.01){
      // They hang down in hooks where the wind changes with the height.
      float hook=texture2D(mist,plane*.045+.2).r-.5;
      vec2 bent=plane+vec2(1.4*hook,1.5*hook+.32*sin(plane.x*1.7+rare.z*5.))+clock*vec2(.0016,.0003);
      vec2 a=texture2D(mist,bent*vec2(.041,.2)).rg,b=texture2D(mist,bent*vec2(.13,.42)+.37).rg;
      float where_=texture2D(mist,plane*.031+rare.z*.13).r;
      float comb=a.r*.62+b.r*.38+(where_-.5)*1.1;
      float feather=smoothstep(.7-.24*more.x,1.04-.24*more.x,comb)*open;
      vec3 tint=mix(mix(hue[4],hue[3],.55),hue[3],smoothstep(.4,.62,a.g*.6+b.g*.4));
      col=mix(col,tint,feather*.7);
      shut=max(shut,feather*.4);
    }
    if(more.y>.01){
      // Each puff is a drop that melts into its neighbours. Its edge is frayed.
      vec2 p=plane*8.4+vec2(clock*.009,0.);
      vec2 frayed=texture2D(mist,plane*1.1).rg-.5,bent=texture2D(mist,plane*.13+.4).rg-.5;
      p+=bent*vec2(3.,2.)+frayed*.9;p.y*=1.35;
      vec2 cell=floor(p),slope_=vec2(0.);
      float body=0.;
      for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
        vec2 o=cell+vec2(float(i),float(j));
        vec2 h=fract(sin(vec2(dot(o,vec2(127.1,311.7)),dot(o,vec2(269.5,183.3))))*43758.5453);
        vec2 to=p-o-.22-.56*h;
        float much_=smoothstep(.98-.42*more.y,1.34-.42*more.y,textureLod(mist,o*.011+rare.z*.29,2.).r*1.5+.22*h.x);
        float drop_=much_*exp(-dot(to,to)*(7.5-2.5*h.y));
        body+=drop_;slope_+=to*drop_;
      }
      float light=.5+dot(slope_/max(body,.05),normalize(mat2(c,s,-s,c)*lamp.xz+1.e-4))*.9;
      float puff=smoothstep(.2,.62,body)*smoothstep(9.,20.,rise)*smoothstep(75.,40.,rise);
      col=mix(col,mix(mix(hue[4],hue[3],.4),hue[3],smoothstep(.25,.7,light)),puff*.82);
      shut=max(shut,puff*.5);
    }
    // A veil of mother of pearl.
    col=mix(col,mix(hue[1],hue[3],.62),more.z*(.5+.7*(texture2D(mist,plane*vec2(.03,.07)).r-.2)));
    // A ring of ice needles, 22 degrees from the sun, with a mock sun on either side.
    float off=acos(clamp(dot(d,lamp),-1.,1.))*57.29578;
    if(rare.x>.01){
      float ring=exp(-pow((off-22.6)/1.5,2.)),inner=exp(-pow((off-21.4)/.9,2.));
      float mock=exp(-pow((off-23.)/2.6,2.))*exp(-pow((d.y-lamp.y)*57./2.2,2.));
      col+=rare.x*(vec3(.16,.18,.2)*ring+vec3(.2,.07,.0)*inner+vec3(.4,.34,.26)*mock)*(1.-night)*(1.-.45*painted);
    }
    // The pale moon of the violet land. It never sets.
    if(rare.y>.01){
      vec3 home=normalize(vec3(.72,.46,.52));
      float away=acos(clamp(dot(d,home),-1.,1.))*57.29578/8.5;
      vec3 e=normalize(cross(home,vec3(0.,1.,0.)));
      vec2 q=vec2(dot(d,e),dot(d,cross(e,home)))*57.29578/8.5;
      float face=smoothstep(1.02,.97,away);
      if(face>0.){
        float lit=smoothstep(-.35,.75,dot(vec3(q,sqrt(max(0.,1.-dot(q,q)))),normalize(vec3(-.7,.45,.42))));
        float seas=smoothstep(.42,.62,texture2D(mist,q*.13+.61).r*.7+texture2D(mist,q*.31+.2).r*.3);
        vec3 disc_=mix(vec3(.93,.84,.98),vec3(.66,.52,.84),.75*seas);
        col=mix(col,mix(col*1.04,disc_,lit),face*rare.y*mix(.82,1.,night));
      }
      col+=rare.y*vec3(.16,.1,.2)*exp(-max(0.,away-1.)*1.7)*(1.-face);
    }
    // Clouds, the farthest first.
    float drift=clock*.00042,down=1.-abroad;
    row(col,shut,at,dx,dy,26.,-.5,6.2,much.z,${FIRST.heap},${MANY.heap},.72,drift*.8,3.);
    row(col,shut,at,dx,dy,17.,.4,9.,much.z*.8,${FIRST.heap},${MANY.heap},.5,drift*1.1+.37,41.);
    row(col,shut,at,dx,dy,7.,6.,8.5,much.w,${FIRST.bar},${MANY.bar},.3,drift*.7+.2,83.);
    row(col,shut,at,dx,dy,5.,1.,34.,much.x,${FIRST.tower},${MANY.tower},.2,drift*.45+.61,127.);
    row(col,shut,at,dx,dy,9.,11.,16.,much.y,${FIRST.heap},${MANY.heap},.08,drift*.9,163.);
    row(col,shut,at,dx,dy,5.,17.,10.,much.w*.8,${FIRST.bar},${MANY.bar},.1,drift*.6+.45,211.);
    row(col,shut,at,dx,dy,6.,27.,19.,much.y*.6,${FIRST.heap},${MANY.heap},0.,drift*1.2+.7,251.);
  }
  void main(){
    if(indoors>.5||abroad<=0.){dawnless=noon;hearth();return;}
    vec3 theirs=vec3(0.);
    if(abroad<1.){dawnless=noon;hearth();theirs=gl_FragColor.rgb;}
    vec3 d=normalize(normalize(ray)+vec3(0.,altitude*.0042,0.));
    float rise=asin(clamp(d.y,-1.,1.))*57.29578,shut;
    vec3 col=openAir(d,shut);
    if(painted>0.){
      dawnless=0.;hearth();
      col=mix(col,1.-exp(-gl_FragColor.rgb*1.25),painted);
    }
    heaven(d,col,shut);
    // White, but never so white that it glows.
    col=min(col,vec3(.86)+.14*painted);
    float off=acos(clamp(dot(d,sunward),-1.,1.))*57.29578,day=1.-night;
    // Bad weather draws a ragged grey lid over it all.
    if(cover>0.){
      vec4 vapour=texture2D(mist,d.xz/(max(d.y,0.)+.3)*.12+clock*.001);
      float heap=dot(sqrt(max(col,0.)),vec3(.3,.52,.18))*.6+.9*(vapour.r-.5)+.25;
      vec3 lid=pall*mix(.5,1.12,smoothstep(.2,.9,heap));
      col=mix(col,mix(lid,pall,smoothstep(12.,0.,rise)*.6),cover);
    }
    // The sun, its corona, and light banked up in the air below it.
    vec3 warm_=mix(vec3(1.),sunTint,.75);
    col+=warm_*day*(1.-painted*.9)*(1.-cover)*(.07*exp(-off*.055)+.34*exp(-off*.19)+more.z*.3*exp(-off*.11))*(1.-.6*shut);
    col=mix(col,hue[2],(.55*smoothstep(3.,-.6,rise))*(1.-painted)*(1.-cover));
    col=min(col,vec3(.965));
    col=-log(1.-col)/1.25;
    float disc=(1.-smoothstep(1.45,1.7,off))*smoothstep(1.4,2.6,rise)*day*(1.-smoothstep(.1,.7,cover))*(1.-.96*shut);
    col=mix(col,vec3(5.4,4.6,3.2)*mix(vec3(1.),sunTint,.6),disc*(1.-.5*more.z));
    col=mix(col,-log(1.-min(mix(hue[2],fog,painted),vec3(.96)))/1.25,smoothstep(.6,-5.,rise));
    gl_FragColor=vec4(mix(theirs,col,abroad),1.);
  }
`;
const swap = (text, from, to) => {
  if (!text.includes(from)) throw Error('the sky of atmosphere.js has changed: ' + from.slice(0, 40));
  return text.replaceAll(from, to);
};

/* What the sky looks like at an hour */

const ease = T.MathUtils.smoothstep,
  colour = (hex) => new T.Color(hex),
  hours = {};
for (const name in HOURS) hours[name] = HOURS[name].map(([hex, most]) => [colour(hex), most]);
const signs = { smoke: 0, halo: 0, moon: 0, pearl: 0 },
  tones = KINDS.map(({ key }) => {
    const { noon, dusk, ...rest } = SKIES[key];
    return { ...signs, ...rest, noon: noon.map(colour), dusk: dusk.map(colour) };
  });
// Shares of the hours: how much of the painted evening is there, and what the clouds before it wear.
export function hoursOf(hour) {
  const painted = Math.max(1 - ease(hour, 6, 7.2), ease(hour, 17.5, 18.9)),
    night = 1 - ease(hour, 4.7, 6.1) * (1 - ease(hour, 19.1, 20.3));
  return {
    painted,
    night,
    dusk: Math.max(1 - ease(hour, 6, 7.6), ease(hour, 17.3, 18.8)) * (1 - night),
    morning: 1 - ease(hour, 8.4, 11.2),
    late: ease(hour, 14.4, 17),
  };
}

// Teaches the sky of atmosphere.js all this. `follow` has to run after its light: it is told whether the hero is
// `out` in the made land, how much northern light belongs there, 0 to 1, and what kind of land it is.
export function openSky({ material }, renderer) {
  const { uniforms: u } = material,
    clouds = cloudSheet(innerWidth < 760 ? 1024 : 2048),
    shade = cloudShade(),
    hue = Array.from({ length: 6 }, () => new T.Color());
  Object.assign(u, {
    oldOpen: { value: 0 }, newOpen: { value: 0 }, sheet: { value: clouds.map },
    clouds_: { value: CLOUDS.map((c) => new T.Vector4(...c)) }, hue: { value: hue },
    lamp: { value: new T.Vector3(0, 1, 0) }, much: { value: new T.Vector4() }, more: { value: new T.Vector4() },
    rare: { value: new T.Vector4() }, abroad: { value: 0 }, painted: { value: 0 },
    faint: { value: 1 },
  });
  let text = material.fragmentShader;
  text = swap(text, '  // Recolour by temperature', vault + '  // Recolour by temperature');
  text = swap(text, 'dy*scale,wander)', 'dy*scale,wander,oldOpen)');
  text = swap(text, 'mural(dusk,newLand,drift,v,dx*scale,dy*scale,wander,oldOpen)',
    'mural(dusk,newLand,drift,v,dx*scale,dy*scale,wander,newOpen)');
  text = swap(text, 'dy*scale*9.,wander)', 'dy*scale*9.,wander,oldOpen)');
  // A star that glitters down to nothing leaves a black hole where the painting has a bright knot.
  text = swap(text, 'dark*=1.+spark*sin(', 'dark*=1.+spark*mix(1.,.28,oldOpen)*sin(');
  // The curtains of northern light end softly, and their rays are folds of cloth and not stripes.
  text = swap(text, 'float body=smoothstep(hem-1.4,hem+1.2,rise)', 'float body=smoothstep(hem-mix(1.4,3.5,abroad),hem+mix(1.2,3.,abroad),rise)');
  text = swap(text, '*(.35+1.1*rays)', '*mix(.35+1.1*rays,.62+.5*rays,abroad)');
  text = swap(text, 'vec2(around*26.+sway*3.', 'vec2(around*mix(26.,9.,abroad)+sway*3.');
  // Over a wide land the deep blue overhead would be the loudest colour of the picture. It is taken back to
  // what the painting of the menu has, a little lighter, so that peaks and towers stand out against it.
  text = swap(text, 'col=-log(1.-col)/1.25;',
    'col+=abroad*max(0.,col.b-max(col.r,col.g))*vec3(.07,.17,-.12);\ncol=-log(1.-col)/1.25;');
  // The sky of the heart becomes one part of the whole, and is told how much of the day is in it.
  const [before, after] = text.split('  void main(){');
  material.fragmentShader = before + own + '  void hearth(){' + after.replace(/\bnoon\b/g, 'dawnless') + layers;

  const known = new Map(),
    // The painted circle of a day.
    ringOf = (day, dark) => {
      const key = day * 2 + (dark ? 1 : 0);
      if (!known.has(key)) known.set(key, round(circleOf(day, dark)));
      return known.get(key);
    },
    theirNight = u.midnight.value,
    now = { noon: hue.map(() => new T.Color()), dusk: [0, 0, 0, 0].map(() => new T.Color()), much: new Array(6).fill(0),
      ...signs },
    mixed = new T.Color(),
    moon = new T.Vector3(-0.1, 0.69, -0.71).normalize();
  let last = null,
    day = 1,
    eve = 1,
    sheetOf = null,
    left = true;
  return {
    follow(out, northern, time, { hour = 12, kind, dt = 0.016, like = 0, played } = {}) {
      // A hero who comes back finds about the day he left: a second of play is a minute of the world, and he began
      // at nine in the morning.
      if (last === null && played) {
        const passedBy = hour + 24 * Math.round((9 + played / 60 - hour) / 24);
        day = 1 + Math.floor((passedBy - 3.5) / 24);
        eve = 1 + Math.floor((passedBy + 12) / 24);
      }
      // The painted evening and night are laid anew at noon, when nobody sees them, the clouds an hour before
      // the first light. They fade away for it.
      const since = (then) => (then - last + 24) % 24,
        passed = (at) => last !== null && since(hour) < 6 && since(at) < since(hour);
      if (passed(3.5)) day++;
      if (passed(12)) eve++;
      last = hour;
      shade(time, (1 - u.night.value) * (1 - 0.7 * air.wet.value));
      u.faint.value = ease(Math.abs(hour - 3.5), 0.05, 0.4);
      const land = tones[kind ?? KINDS.findIndex((k) => k.like === like)],
        share = left ? 1 : Math.min(1, dt * 0.45),
        step = left ? 1 : Math.min(1, dt / 4);
      left = false;
      u.abroad.value = T.MathUtils.clamp(u.abroad.value + (out ? step : -step), 0, 1);
      // The first are painted behind the curtain, also for a hero who begins at home.
      if (renderer && sheetOf !== day && (u.abroad.value || sheetOf === null)) {
        clouds.paint(renderer, day);
        sheetOf = day;
      }
      if (!u.abroad.value) {
        u.oldOpen.value = u.newOpen.value = 0;
        u.midnight.value = theirNight;
        return;
      }
      now.noon.forEach((c, i) => c.lerp(land.noon[i], share));
      now.dusk.forEach((c, i) => c.lerp(land.dusk[i], share));
      now.much.forEach((v, i) => (now.much[i] = v + (land.much[i] - v) * share));
      for (const key in signs) now[key] += (land[key] - now[key]) * share;

      const part = hoursOf(hour);
      hue.forEach((c, i) => {
        c.copy(now.noon[i]);
        for (const name in hours) {
          const [to, most] = hours[name][i],
            byDay = name === 'morning' || name === 'late';
          // The violet land and the smoke keep more of their own by day.
          c.lerp(to, part[name] * most * (byDay ? 1 - 0.55 * Math.max(now.moon, now.smoke) : 1));
        }
      });
      // Sunset in the dyes of the land.
      ['cool', 'warm', 'zenith', 'ember'].forEach((key, i) => u[key].value.lerp(now.dusk[i], u.abroad.value));
      u.painted.value = part.painted;
      u.oldOpen.value = u.newOpen.value = 1;
      u.oldLand.value = u.newLand.value = ringOf(eve, false);
      u.turning.value = 1;
      u.midnight.value = ringOf(eve, true);
      u.lamp.value.copy(part.night > 0.6 ? moon : u.sunward.value);
      // What this day has of each sort of cloud. Heaps grow with the warmth and sink together in the evening.
      const dice = random(day * 613 + 5),
        luck = now.much.map((most) => most * (0.25 + 0.95 * dice())),
        grown = ease(hour, 8, 13) * (1 - 0.45 * ease(hour, 17, 20)),
        few = 1 - 0.6 * part.night;
      u.much.value.set(luck[0] * (0.35 + 0.65 * grown), luck[1] * (0.4 + 0.6 * grown), luck[2] * (0.8 + 0.2 * grown),
        luck[3]).multiplyScalar(few);
      u.more.value.set(luck[4] * few, luck[5] * few, now.pearl * (1 - part.night), now.smoke);
      u.rare.value.set(now.halo, now.moon, (day * 1.7321) % 6.2831, dice() * 6.2832);
      // Nobody sees northern light by day, and nobody where it is warm.
      const late = T.MathUtils.smoothstep(u.night.value, 0.55, 1);
      u.curtains.value = Math.max(u.curtains.value, 0.8 * northern) * late * northern;
    },
    // After a leap to another place the sky is there at once.
    leap() {
      left = true;
    },
    // For who wants to see another day.
    turn(to) {
      day = eve = to;
    },
  };
}
