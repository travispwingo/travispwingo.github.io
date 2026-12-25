// How the ground of the six hand-made regions is painted: stroke by stroke as in the game that was published with
// them alone (soilPaint() in paint.js), so that not a lawn and not a flagstone of theirs lies elsewhere since the
// wide land goes on behind their walls (decision 38). Only the brush grows with the distance, as it does out there.
// strokes.js runs one paint or the other, and both along a ragged border just outside the walls.
// checks/stage_ground.mjs compares every spot with the published picture.
import { sites } from '../realm.js';
import { surface } from '../workshop.js';

const sheet = Object.fromEntries(Object.entries(surface).map(([name, n]) => [name, n + '.']));
// Where the avenues to the dungeon gates end. relief.js lays the same roads level.
const avenues = sites.filter((s) => s.kind === 'portal'),
  gates = avenues.map((s) => `vec2(${s.x.toFixed(2)},${s.z.toFixed(2)})`).join(',');

export const homeTools = `
  const vec2 AVENUES[${avenues.length}]=vec2[](${gates});
  // The middle of the town whose land this is.
  vec2 townOf(vec2 at){
    return vec2(clamp(floor(at.x/180.+.5),0.,2.)*180.,at.y<-90.?-180.:0.);
  }
  // Metres across the nearest road, signed, and how far away the avenues to the dungeon gates are.
  vec2 roadOf(vec2 at,vec2 town){
    float a=at.x-town.x-2.1*sin(at.y*.07),b=at.y-town.y-2.25*sin(at.x*.1),far_=99.;
    for(int i=0;i<${avenues.length};i++)
      far_=min(far_,length(at-vec2(AVENUES[i].x,clamp(at.y,AVENUES[i].y+1.,AVENUES[i].y+15.)))-2.6);
    return vec2(abs(a)<abs(b)?a:b,max(0.,far_));
  }
  // The slow waves that say where turf, moss and soil change places.
  vec2 homeWaves(vec2 at){
    return vec2(.5+.2*sin(.31*at.x+.18*at.y)+.17*cos(.27*at.y-.36*at.x)+.13*sin(.83*at.x-.61*at.y),
      .5+.5*sin(at.x*.071+1.3*sin(at.y*.043))*cos(at.y*.063));
  }
`;

// Reads the paintings that strokes.js has taken up already: grass, dirt and moss with their carvings.
export const homePaint = `
  float scorch=homeland(coord,vec2(360.,-180.)),frost=homeland(coord,vec2(0.,-180.));
  float violet=homeland(coord,vec2(180.,-180.)),fen=homeland(coord,vec2(360.,0.));
  vec4 paving,granite,face=flat_;
  vec3 cobble=brush(${sheet.road},painted+vec2(1.95,1.53),4.8,paving),rock=brush(${sheet.rock},painted,6.7,granite);
  vec2 middle=townOf(coord);
  float home=length(coord-middle);
  float town=1.-smoothstep(13.,21.,home+patchiness*3.);
  float sunward=clamp(.49-up.z-.18*up.x+vAt.y*.03,0.,1.);
  vec3 base=vTurf.rgb*vTurf.rgb*mix(vec3(.74,.82,.96),vec3(1.24,1.15,1.),sunward),bedrock=vStone.rgb*vStone.rgb;

  // Every zone dyes the same painting. Highlights keep some of its yellow and the roots stay cool.
  float blade=dot(grass,vec3(.3,.6,.1));
  vec3 warmth=mix(vec3(.72,.9,1.32),vec3(1.16,1.08,.74),smoothstep(.04,.42,blade));
  warmth=mix(warmth,vec3(.84,.98,1.16),max(frost,scorch*.5));
  vec3 field=base*(.1+blade*2.)*mix(vec3(1.),normalize(base+.001)*1.6,.6)*warmth;
  float mossCover=smoothstep(.56,.8,patchiness+.5*(moss.g-.2));
  field=mix(field,base*vec3(.6,.82,.72)*(.24+moss.g*2.7),mossCover*.75);
  // Long drifts of sun-bleached and deep, shaded meadow give the hills a painted sweep.
  field*=mix(vec3(.76,.9,1.),vec3(1.2,1.1,.86),broad);

  // Drifted snow buries the turf and leaves blue hollows between the last few blades.
  vec3 powder=snowfall(dirt.g,broad)+vec3(.1,.09,.05)*mossCover;
  field=mix(field,powder,frost*smoothstep(.06,.3,.86-blade*1.5-.3*mossCover));
  // The march is charcoal and drifts of bone-pale ash, with embers breathing in its cracks.
  vec3 clay=mix(rock*vec3(.36,.41,.5),dirt*vec3(.27,.34,.46),smoothstep(.3,.7,patchiness));
  clay=mix(clay,vec3(.3,.31,.32)*(.55+dirt.g*1.6),smoothstep(.6,.95,broad+.5*(patchiness-.5))*.75);
  float char_=scorch*smoothstep(.2,.55,patchiness+.4*(.2-blade));
  field=mix(field,clay,char_);
  vec4 wildDetail=mix(mix(blades,lichen,mossCover),granite,char_*.7);
  wildDetail=mix(wildDetail,vec4(vec2(128./255.),.86,1.),frost*.7);

  // Around water the turf gives way to pebbles and sand, dark where the ripples have just been.
  float near_water=min(shore,9.),shoreline=near_water+(patchiness-.5)*1.1+(blade-.16)*1.6;
  float beach=smoothstep(1.55,.35,shoreline)*(1.-frost);
  vec3 sand=mix(dirt*vec3(.72,.86,.96),rock*vec3(1.02,1.,.92),smoothstep(.1,.3,rock.g))*(.62+.5*patchiness);
  sand=mix(sand,sand*normalize(base+.02)*1.9,.35);
  // Beside the violet turf warm sand would glow orange: there it is pale lilac gravel.
  sand=mix(sand,dot(sand,vec3(.3,.55,.15))*vec3(1.12,.98,1.5),.85*violet);
  sand=mix(sand,rock*vec3(.4,.42,.5),scorch*.85);
  float damp=smoothstep(.55,-.05,near_water+(patchiness-.5)*.35);
  field=mix(field,sand*mix(1.,.5,damp),beach);
  wildDetail=mix(wildDetail,mix(granite,vec4(granite.rg,.3,granite.a),damp),beach);

  // Bare stone breaks through wherever the hill is too steep for turf. From about forty degrees on its paint is
  // laid on from the side, so that stones keep their shape on every face.
  vec3 lie=normalize(cross(goX,goY)+1.e-6);
  float steep=clamp(1.-up.y,.92-abs(lie.y),1.08-abs(lie.y));
  float crags=smoothstep(.16,.25,steep+.12*(rock.g-.18)+.05*(patchiness-.5)-.05*(blade-.16));
  float sheer=0.,turned_=0.;
  if(crags>.004){
    // Seen from east or north, whichever the face looks to. The change-over is short and follows the strokes, so
    // the two paintings never blur into each other.
    float toEast=abs(up.x)+abs(lie.x),toNorth=abs(up.z)+abs(lie.z),strata_=.39*sin(coord.x*.31+coord.y*.23);
    vec4 other;
    vec2 keepX=stepX,keepY=stepY;
    stepX=goX.zy;stepY=goY.zy;
    vec3 wall=dab(${sheet.rock},vec2(coord.y,vAt.y+strata_),8.7,mat2(1.),vec2(0.),face);
    stepX=goX.xy;stepY=goY.xy;
    vec3 north=dab(${sheet.rock},vec2(coord.x,vAt.y+strata_),8.7,mat2(1.),vec2(.31),other);
    stepX=keepX;stepY=keepY;
    turned_=smoothstep(.42,.58,toNorth/(toEast+toNorth+1.e-3)+.35*(north.g-wall.g));
    wall=mix(wall,north,turned_);
    face=mix(face,other,turned_);
    // Slopes that a walker can climb are still painted from above.
    sheer=smoothstep(.17,.25,steep+.1*(wall.g-rock.g));
    wall=mix(rock,wall,sheer);
    face=mix(granite,face,sheer);
    float bed=vAt.y*1.35+.9*sin(coord.x*.11+coord.y*.05)+.7*sin(coord.y*.13)+wall.g*2.6;
    float beds=.5+.5*sin(bed)+.3*sin(bed*2.7+1.);
    vec3 cliff=bedrock*(.26+wall.g*3.1)*mix(vec3(.66,.7,.84),vec3(1.2,1.12,1.),clamp(beds,0.,1.));
    cliff=mix(cliff,wall*vec3(1.5,1.44,1.3),.3);
    // Ledges hold moss, snow or ash.
    float ledge=smoothstep(.42,.16,steep)*smoothstep(.35,.75,patchiness+moss.g);
    cliff=mix(cliff,base*(.2+moss.g*3.),.7*ledge*(1.-frost)*(1.-scorch));
    cliff=mix(cliff,powder,frost*smoothstep(.62,.3,steep-.25*(patchiness+wall.g-.6)));
    field=mix(field,cliff,crags);
  }

  // Height-blend the path with the turf: blades hang over the edge and stones stand clear of it. Past the walls
  // the road is the one that leads on.
  vec2 roads=roadOf(coord,middle);
  float over=length(max(abs(coord-vec2(180.,-90.))-vec2(270.,180.),0.));
  if(over>0.)roads=vec2(road,99.);
  float lateral=abs(roads.x);
  // Every town lays its own floor. Around it the soil is trodden bare in an uneven patch.
  float way=max((16.-home)*.4+(patchiness-.5)*3.4,3.1-min(lateral,roads.y)+.34+(patchiness-.5)*.7);
  // Feet, paws and hooves have worn the turf off round fires, tents and fighting floors.
  float worn=smoothstep(-.95,.2,(cover.b-.72)/.45+(patchiness-.5)*1.1)*step(over,0.);
  way=clamp(max(way,worn),0.,1.);
  float stones=smoothstep(.15,.38,cobble.g);
  // Out in the country carts have worn two ruts, and grass comes up between them.
  float country=(1.-town)*step(lateral,roads.y)*smoothstep(15.,22.,home)*(1.-worn);
  float weave=roads.x+.14*sin(coord.x*.41+coord.y*.37);
  float rut=country*exp(-pow((abs(weave)-.82)/.27,2.));
  float crown=country*exp(-weave*weave*9.)*smoothstep(.45,.7,patchiness+.4*(blade-.16));
  float trail=smoothstep(.36,.62,way+(stones-.5)*.16*town-(blade-.16)*.95+(patchiness-.5)*.12-crown*.75);
  // The open road is wheel-worn soil with the old flagstones showing through in places.
  float paved=smoothstep(.3,.46,patchiness*.8+stones*.2)*(1.-.85*rut)*(1.-town)*(1.-worn);
  // Deep joints and worn, brighter faces let every flagstone read on its own.
  vec3 flags=cobble*mix(vec3(.46,.52,.6),vec3(1.18,1.15,1.08),stones);
  vec3 path=mix(dirt*vec3(.56,.78,1.04)*(.8+.4*broad),flags,paved);
  path*=mix(vec3(1.),clamp(base*vec3(2.1,3.32,6.5),vec3(.42),vec3(2.1)),.46);
  path=mix(path,dot(path,vec3(.3,.55,.15))*vec3(.84,.98,1.2),max(frost*.75,scorch*.6));
  // The fen treads black peat, and the clay of the Violet Reach is a dusky mauve. The flagstones take less of it.
  float soilTone=dot(path,vec3(.3,.55,.15)),bare=1.-.55*paved;
  path=mix(path,soilTone*vec3(.72,.7,.46),.78*bare*fen);
  path=mix(path,soilTone*vec3(1.16,.88,1.22),.66*bare*violet);
  path=mix(path,powder,frost*.72*smoothstep(.12,.5,.62-cobble.g+.4*mossCover)*(1.-.2*rut));
  // In the snow a rut is only a blue hollow.
  path*=mix(vec3(1.),mix(vec3(.7-.25*dirt.g),vec3(.7,.79,.92),frost),rut);
  // Worn edges are darker beside the grass, which seats the road in the land.
  path*=mix(.62,1.,smoothstep(.45,.95,way));
  float joints=(1.-stones)*paved*smoothstep(.36,.66,patchiness+moss.g*.6);
  // Moss fills the joints and creeps in over the outermost stones.
  float verge=(1.-smoothstep(.5,.92,way+(stones-.5)*.2))*smoothstep(.1,.3,moss.g+.12*patchiness);
  vec3 cushion=mix(vec3(.13,.2,.045),base,.35)*(.24+moss.g*3.);
  path=mix(path,cushion,max(joints*.7,verge*.72)*(1.-frost)*(1.-scorch));
  // The middle of such a patch is stamped hard and pale, with darker scuffs.
  path*=mix(1.,.82+.5*smoothstep(.1,.34,dirt.g),worn);
  // Under a bridge the bed of the stream takes the place of the road.
  trail*=smoothstep(.0,.9,near_water)*(1.-crags);
  field=mix(field,path,trail);
  vec4 detailMap=mix(mix(wildDetail,face,crags),mix(gravel,paving,paved),trail);
  // Rain darkens the soil and leaves a sheen on it. Snow stays snow.
  float soaked=wet*(1.-frost);
  field*=1.-.34*soaked*(1.-.4*trail*stones);
  detailMap.b=mix(detailMap.b,.34,soaked*(.35+.5*trail));
  float embers=char_*(1.-trail)*(1.-crags)*(1.-beach)*(1.-smoothstep(.012,.05,rock.g))
    *smoothstep(.55,.8,patchiness);
`;
