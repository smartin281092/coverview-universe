precision highp float;
uniform sampler2D skin;
uniform sampler2D maskTex;
uniform float t, mode;
uniform vec2 mouse, palette;
varying vec2 v;
// Distance aux deux branches du symbole, en unités du dessin d’origine.
// Une transition douce de cette distance évite d’échantillonner une version floue et pixélisée.
float cvDistance(vec2 m){
 float x=m.x*80., y=abs(m.y*73.-36.156), k=y*.57735027;
 float left=max(max(k-x,x+k-60.657)*.8660254,y-36.156);
 float cut=max((18.793+k-x)*.8660254,y-19.49);
 float right=max((abs(x+k-70.3235)-9.6665)*.8660254,y-19.49);
 return min(max(left,-cut),right);
}
float grain(vec2 p){return fract(sin(dot(p,vec2(17.71,57.921)))*21487.33);}
void main(){
 vec2 q=v-.5;
 float mask=1.;
 vec2 look=mouse-.5;
 vec2 d=v-mouse;
 float pointer=exp(-dot(d,d)*13.);
 float wave=sin(t*.72+q.x*4.1+q.y*2.)*.5+cos(t*.45+v.y*6.)*.25;
 vec2 uv=v;
 float fog=0.;
 // Les disques reprennent exactement la matière du grand signe, sans son masque.
 bool disc=mode>2.5;

  if(!disc){
  vec2 m=q*vec2(1.25,1.14)+.5;
  m+=vec2(.006*sin(4.*v.y+t*.65),.008*cos(6.*v.x+t*.54))+.06*d*pointer;

   float phase=fract(t/6.7+.255)*1.94-.97;
   float dist=(q.x+.23*q.y+.065*sin(q.y*7.+t*.67)-phase)*5.35;
   fog=exp(-dist*dist);
   float feather=.14+fog*2.85;
   float edge=1.-smoothstep(-feather,feather,cvDistance(m));
   float sharp=texture2D(maskTex,m).a*step(0.,m.x)*step(0.,m.y)*step(m.x,1.)*step(m.y,1.);
   mask=mix(sharp,edge,smoothstep(.0,.06,fog));
  if(mask<.002){gl_FragColor=vec4(0.);return;}
  }
  uv=.5+q*vec2(.78,.81)+vec2(.085*sin(t*.42),.07*cos(t*.4));
  uv+=vec2(.035+wave*.077,.092*wave)+look*.07+pointer*d*.4;
 vec3 col=texture2D(skin,uv).rgb;
 col=clamp(col*vec3(1.12,1.03,.98)+.035,0.,1.);

   vec2 delta=vec2(.024,.011)*fog;
   col=mix(col,(texture2D(skin,uv-delta).rgb+texture2D(skin,uv+delta).rgb)*.5,.43*fog);
   float tint=clamp(dot(col,vec3(.5,.32,.18))+.08*wave,0.,1.);
   vec3 sun=mix(vec3(0.145,0.235,0.361),vec3(0.278,0.494,0.682),smoothstep(.06,.34,tint));
   sun=mix(sun,vec3(0.608,0.843,0.894),smoothstep(.29,.52,tint));
   sun=mix(sun,vec3(0.961,0.851,0.569),smoothstep(.45,.695,tint));
   sun=mix(sun,vec3(0.922,0.569,0.400),smoothstep(.66,.85,tint));
   sun=mix(sun,vec3(1.000,0.863,0.757),smoothstep(.86,.99,tint));
   vec3 iris=mix(vec3(0.153,0.122,0.212),vec3(0.318,0.278,0.459),smoothstep(.035,.36,tint));
   iris=mix(iris,vec3(0.663,0.592,0.800),smoothstep(.30,.67,tint));
   iris=mix(iris,vec3(0.796,0.443,0.576),smoothstep(.57,.795,tint));
   iris=mix(iris,vec3(0.961,0.788,0.706),smoothstep(.77,.95,tint));
   col=col*(1.-palette.x-palette.y)+sun*palette.x+iris*palette.y;

 col+=vec3((grain(floor(gl_FragCoord.xy))-.5)*(disc?.105:.045));
 gl_FragColor=vec4(col*mask,mask);
}
