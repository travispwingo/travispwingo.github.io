// Sea, far shore and hills each keep a tone of their own by day. Over the water the air is thinner by a third than over
// the land, and blue where that of the valleys is green; the land behind it stands two steps darker, and a line of
// light runs between them. `wet` is how much of a spot is water and `rim` how much of it is shore, both words of a
// shader that takes this in place of its own fog.
export const coast = (wet, rim = '0.', land = '0.') => `
  vec3 clear_=gl_FragColor.rgb;
  #include <fog_fragment>
  #ifdef USE_FOG
  if(hazeSet.x>.5){
    float away_=length(vViewPosition),near_end=1.-smoothstep(.55,.95,away_/hazeSet.x),day_=smoothstep(.05,.3,skyGlow.b);
    float over_=(${wet})*near_end*smoothstep(90.,420.,away_);
    vec3 thin_=mix(clear_,gl_FragColor.rgb,.67);
    thin_=mix(thin_,dot(thin_,vec3(.25,.5,.25))*vec3(.4,.84,1.5),.92*day_);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,thin_,over_);
    gl_FragColor.rgb*=mix(vec3(1.),vec3(.52,.6,.86),(${land})*near_end*smoothstep(260.,800.,away_)*day_);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.88,.95,.93)*(.35+.65*day_),(${rim})*near_end*(.2+.36*day_));
  }
  #endif
`;
