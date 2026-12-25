// Rock close by, painted from the side as it was laid down: beds one above the other, each as thick as it likes, split
// upright into blocks. Every block has a stone of its own out of the painting and leans its own way, so that light
// breaks on the wall as on something hewn. Between them run dark joints, and the upper edge of a bed catches the sky:
// there turf holds on, and snow. Seen from afar strokes.js paints whole faces instead.
export const wallTools = `
  float dice(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
  // \`e\` are metres along the wall and up. \`joint\` is 1 in a joint, \`rim\` 1 on the upper edge of a bed, \`bed\` and
  // \`block\` are the luck of each, 0 to 1.
  vec3 hewn(float rockTile,vec2 e,out vec4 carve,out float joint,out float rim,out float bed,out float block){
    // Every dozen metres the wall is broken from top to bottom, and what lay level there has slipped and leans.
    float slip=(e.x+.22*e.y)*.075+.9*sin(e.x*.053+2.)+.15*sin(e.x*.16)+.04*sin(e.y*.9),part=floor(slip),v=slip-part,shift=dice(part*3.3);
    // Between one and four metres thick, and no bed lies quite level.
    float y=e.y*.5+.33*sin(e.y*.71+.7+shift*5.)+.1*sin(e.y*1.9+2.)+.13*sin(e.x*.19+e.y*.1)
      +shift*3.1+(v-.5)*(shift-.5)*2.4;
    float nth=floor(y),t=y-nth;
    bed=dice(nth+part*13.);
    float wide=mix(.13,.4,bed);
    float x=e.x*wide+bed*17.+.3*sin(e.x*wide*2.1+bed*6.)+.7*(t-.5)*(bed-.5)+.06*sin(t*7.+nth);
    float col=floor(x),u=x-col;
    block=dice(nth*7.+col*3.7+part*1.3+.5);
    float a=(block-.5)*.8+(bed-.5)*.5;
    vec3 c=dab(rockTile,e,4.6,turned(a),vec2(block*3.7,bed*5.3),carve);
    // Metres to the nearest joint. The strokes themselves make it ragged.
    float below=t/.5,above=(1.-t)/.5,left=u/wide,right=(1.-u)/wide,fault=min(v+step(.55,shift),1.-v+step(.55,dice(part*3.3+3.3)))/.075-.06;
    float rough=(c.g-.17)*1.1,px=max(length(stepX),length(stepY));
    // Not every block has come loose on all sides.
    float gap=min(min(below,above)+.3*step(.72,block),min(min(left,right)+.05+.4*step(.45,fract(block*7.)),fault))+rough*.4;
    joint=(1.-smoothstep(.02,.13+px*1.5,gap))*smoothstep(.34,.06,px);
    rim=smoothstep(.85,.25,above+rough*1.1);
    // The edges are worn round, and each block looks a little another way.
    vec2 round_=vec2(smoothstep(.5,0.,right)-smoothstep(.5,0.,left),1.1*smoothstep(.45,0.,above)-smoothstep(.5,0.,below));
    carve.rg+=.2*round_+.3*(vec2(dice(block*91.),dice(block*57.+3.))-.5);
    return c;
  }
`;
