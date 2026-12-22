(() => {
"use strict";
if(window.NitroUI)return;
const all=(r,q)=>[...r.querySelectorAll(q)];
const pref=matchMedia("(prefers-reduced-motion: reduce)");
const still=()=>pref.matches||document.documentElement.classList.contains("motion-off");
const $=(r,q)=>r.querySelector(q);
const loaders=new Map(),base="assets/nitro/";
function script(f){
 if(!loaders.has(f))loaders.set(f,new Promise((resolve,reject)=>{
  const t=document.createElement("script");t.onload=resolve;t.onerror=reject;t.src="assets/"+f+".js";document.head.append(t)
 }));
 return loaders.get(f);
}
const image=src=>{const i=new Image();i.src=src;return i.decode().then(()=>i)};
window.cvPortrait={};
let textures;
const loaded=new WeakSet();
const observed=new WeakMap();
const io=new IntersectionObserver(records=>{for(const rec of records)observed.get(rec.target)?.(rec.isIntersecting)},{rootMargin:"70px"});
const observe=(el,fn)=>{observed.set(el,fn);io.observe(el)};
const vs=`attribute vec2 a;
varying vec2 v;
void main(){gl_Position=vec4(a,0.,1.);v=vec2(a.x,-a.y)*.5+.5;}`;
const fs=`precision highp float;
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
 vec2 p=q*vec2(1.36,1.);
 float r=length(p);
 float mask=1.;
 vec2 look=mouse-.5;
 vec2 d=v-mouse;
 float pointer=exp(-dot(d,d)*13.);
 float wave=sin(t*.72+q.x*4.1+q.y*2.)*.5+cos(t*.45+v.y*6.)*.25;
 vec2 uv=v;
 float fog=0.;
 // Les disques reprennent exactement la matière du grand signe, sans son masque.
 bool disc=mode>2.5;
 if(mode<1.5||disc){
  if(!disc){
  vec2 m=q*(mode<.5?vec2(.674,.49):vec2(1.25,1.14))+.5;
  float haze=.5+.5*sin(7.*q.x-7.2*q.y+.72*t+.8);
  float blur=mode<.5?mix(.001,.017,clamp(haze+.4*exp(-dot(q+vec2(.2,-.35),q+vec2(.2,-.35))*22.),0.,1.)):mix(.00065,.00155,haze);
  m+=vec2(.006*sin(4.*v.y+t*.65),.008*cos(6.*v.x+t*.54))+.06*d*pointer;
  if(mode>.5){
   float phase=fract(t/6.7+.255)*1.94-.97;
   float dist=(q.x+.23*q.y+.065*sin(q.y*7.+t*.67)-phase)*5.35;
   fog=exp(-dist*dist);
   float feather=.14+fog*2.85;
   float edge=1.-smoothstep(-feather,feather,cvDistance(m));
   float sharp=texture2D(maskTex,m).a*step(0.,m.x)*step(0.,m.y)*step(m.x,1.)*step(m.y,1.);
   mask=mix(sharp,edge,smoothstep(.0,.06,fog));
  }else{
   float sum=0.,offset=grain(gl_FragCoord.xy)*6.283;
   for(int i=0;i<13;i++){
    float a=float(i)*2.39996+offset;
    sum+=texture2D(maskTex,m+vec2(cos(a),sin(a))*sqrt(float(i)/13.)*blur*1.5).r;
   }
   mask=sum/13.;
  }
  if(mask<.002){gl_FragColor=vec4(0.);return;}
  }
  uv=.5+q*vec2(.78,.81)+vec2(.085*sin(t*.42),.07*cos(t*.4));
  uv+=vec2(.035+wave*.077,.092*wave)+look*.07+pointer*d*.4;
  if(mode<.5) uv+=vec2(.07,-.10)+vec2(-.12*q.y+.06*sin(v.x*5.+t*.3),.10*q.y);
 }else{
  vec2 n=2.*q;float k=length(n);
  mask=1.-smoothstep(.988,1.,k);
  float z=sqrt(max(0.,1.-dot(n,n)));
  float turn=sin(t*.25)*1.6+wave*.6+z*1.4+t*.19;
  vec2 rot=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*n;
  uv=.5+rot*(.37+.12*z)+look*.13+vec2(.14*cos(t*.66),.23*sin(t*.51+q.x*3.));
 }
 vec3 col=texture2D(skin,uv).rgb;
 if(mode<.5){
   float hot=smoothstep(.28,.80,col.r);
   col=mix(.11+.5*col,clamp((col-.26)*vec3(1.45,1.,.95)+vec3(.12,.025,.035),0.,1.),hot);
   col=mix(col,vec3(.98,.24,.16),.22*hot);
   col*=1.-.44*smoothstep(.52,.86,v.y)*smoothstep(.64,.88,v.x);
 }else col=clamp(col*vec3(1.12,1.03,.98)+.035,0.,1.);
 if((mode>.5&&mode<1.5)||disc){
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
 }
 col+=vec3((grain(floor(gl_FragCoord.xy))-.5)*(mode>.5&&mode<1.5?.045:.105));
 gl_FragColor=vec4(col*mask,mask);
}`;
async function shader(canvas){
 const el=canvas.parentElement,isOrb=el.classList.contains("n-live"),cv=el.classList.contains("n-cv-mark"),disc=el.classList.contains("n-profile-disc");
 const gl=canvas.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl)return;
 textures??=script("nitro-textures").then(()=>Promise.all(window.cvTexture.map(image)));
 const sources=await textures;
 const program=gl.createProgram();
 function attach(kind,code){
   const s=gl.createShader(kind);gl.shaderSource(s,code);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)
 }
 attach(gl.VERTEX_SHADER,vs);attach(gl.FRAGMENT_SHADER,fs);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,"a");gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const loc=s=>gl.getUniformLocation(program,s);
 const maps=disc?[sources[1]]:[sources[isOrb?2:1],sources[cv?3:0]];
 for(const [i,source] of maps.entries()){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.uniform1i(loc(i?"maskTex":"skin"),i);
 }
 gl.uniform1f(loc("mode"),disc?3:isOrb?2:cv?1:0);
 let x=.5,y=.5,mx=.5,my=.5,time=0,previous=0,raf=0,visible=false;
 const pt=loc("mouse"),clock=loc("t"),tone=loc("palette");
 const target=()=>[Number(el.dataset.skin==="retraite"),Number(el.dataset.skin==="independants")];
 let [sun,iris]=target(),toSun=sun,toIris=iris;
 const draw=()=>{
  const dpr=cv||disc?Math.min(2.5,Math.max(1.5,devicePixelRatio)):Math.min(devicePixelRatio,1.6),w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
  if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  gl.uniform2f(tone,sun,iris);
  gl.uniform2f(pt,x,y);gl.uniform1f(clock,time);gl.drawArrays(gl.TRIANGLES,0,3);
  el.classList.add("has-art");
 };
 function run(ts){
  raf=0;
  if(!visible||still()||!el.isConnected||document.hidden||el.closest(".listening"))return;
  if(ts-previous>(disc?48:32)){time+=Math.min(.06,(ts-previous)*.001);previous=ts;sun+=(toSun-sun)*.19;iris+=(toIris-iris)*.19;x+=(mx-x)*.14;y+=(my-y)*.14;draw()}
  raf=requestAnimationFrame(run);
 }
 if(cv)new MutationObserver(()=>{
  [toSun,toIris]=target();
  if(still()||!visible){sun=toSun;iris=toIris;draw()}else resume();
 }).observe(el,{attributes:true,attributeFilter:["data-skin"]});
 function resume(){if(!raf&&visible&&!still()&&el.isConnected)raf=requestAnimationFrame(run)}
 el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect();mx=(e.clientX-r.x)/r.width;my=(e.clientY-r.y)/r.height});
 el.addEventListener("pointerleave",()=>{mx=my=.5});
 observe(canvas,on=>{visible=on;if(on){draw();resume()}});
 new ResizeObserver(draw).observe(canvas);new MutationObserver(resume).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
 document.addEventListener("visibilitychange",resume);el.addEventListener("resume",resume);pref.addEventListener("change",resume);
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();el.classList.remove("has-art");visible=false});
 canvas.addEventListener("webglcontextrestored",()=>shader(canvas));draw();
}
let listener=null,playing=null,release=null;
function stop(){
 if(listener)listener.pause();if(playing){playing.classList.remove("playing");playing.setAttribute("aria-pressed","false")}
 if(release)release();
 listener=playing=release=null;
}
const sound=(btn,file,cb)=>{
 if(playing===btn){stop();return}
 stop();if(!/^(?:accueil\/)?[a-zA-Z0-9_.-]+\.mp3$/.test(file||""))return;
 listener=new Audio(base+file);playing=btn;btn.classList.add("playing");btn.setAttribute("aria-pressed","true");
 const audio=listener;audio.onended=()=>{if(audio===listener)stop()};
 audio.onerror=()=>{btn.title="Extrait indisponible";if(audio===listener)stop()};
 if(cb)release=cb(audio);
 audio.play().catch(()=>{if(listener===audio)stop()});
};
function particles(root,btn,audio){
 const key=btn.dataset.source,canvas=$(root,".n-points");
 if(!/^(05|06|07)$/.test(key)||!canvas)return;
 const target=$(root,".n-subtitles span");
 const video=document.createElement("video");video.muted=true;video.playsInline=true;video.loop=true;
 const src=document.createElement("canvas");src.width=192;src.height=240;
 let stopped=false,drawn=false,raf,prev=0;
 const pixels=src.getContext("2d",{willReadFrequently:true}),ctx=canvas.getContext("2d");
 const words=[
 ["Une voix de radio, un matin à Melbourne.","Le récit s’accélère, puis laisse place à une pause.","Écoutez le rythme de la conversation."],
 ["Deux voix se donnent la réplique.","Le ton change à chaque intervention.","Les silences font aussi partie du dialogue."],
 ["Une voix, plusieurs langues.","L’accent et le rythme évoluent au fil des phrases.","Écoutez les changements de prononciation."]
 ][+btn.dataset.demo];
 target.textContent=words[0];canvas.width=1152;canvas.height=720;
 const frame=ts=>{
  if(stopped)return;raf=requestAnimationFrame(frame);
  if(ts-prev<40||document.hidden||video.readyState<2)return;prev=ts;
  if(Math.abs(audio.currentTime-video.currentTime)>.28&&!video.seeking)video.currentTime=audio.currentTime%video.duration;
  const progress=audio.currentTime/(audio.duration||30)*3;
  const txt=words[Math.min(2,Math.floor(progress))];if(target.textContent!==txt)target.textContent=txt;
  target.style.setProperty("--read",Math.round((progress%1)*100)+"%");
  if((still()||audio.paused)&&drawn)return;
  drawn=true;
  pixels.drawImage(video,0,0,192,240);
  const data=pixels.getImageData(0,0,192,240).data;ctx.clearRect(0,0,1152,720);ctx.fillStyle="#887163";
  for(let y=0;y<120;y++)for(let x=0;x<192;x++){
   const idx=4*(y*192+x),value=Math.max(0,(data[idx]+data[idx+1]*.4-data[idx+2]*.37)/312);
   if(value<.08)continue;
   const normal=idx+192*120*4,nx=data[normal]/127.5-1,ny=data[normal+1]/127.5-1;
   const light=Math.min(1,Math.max(.05,.4+nx*.37-ny*.85));
   const strength=.5*value+light*.64;
   ctx.globalAlpha=.04+light*.29;
   const dx=x*6+Math.sin(y*.09+value*4)*3+nx*6,dy=y*6-value*9+ny*5;
   ctx.beginPath();ctx.arc(dx,dy,Math.min(2.75,.32+strength*2.18),0,6.284);ctx.fill();
  }
 };
 script("nitro/portrait-"+key).then(()=>{if(!stopped){video.src=window.cvPortrait[key];video.play().catch(()=>{});raf=requestAnimationFrame(frame)}});
 return ()=>{stopped=true;video.pause();cancelAnimationFrame(raf);video.removeAttribute("src");video.load()};
}
const wrap=(i,n)=>(i+n)%n;
const animate=el=>{if(!still())el.animate([{opacity:.24,transform:"translateY(6px)"},{opacity:1,transform:"none"}],{duration:450,easing:"ease-out"})};
const profiles={assurances:"portefeuille",retraite:"retraite",independants:"estheticienne"};
function coverHero(root){
 const doors=$(root,".n-cv-doors"),art=$(root,".n-cv-mark"),person=$(root,".n-cv-person");
 if(!doors||!art||!person)return;
 const links=all(doors,"a").filter(a=>Object.hasOwn(profiles,a.hash.slice(1))),src=key=>"assets/personnages/en-pied/"+profiles[key]+".webp";
 if(!links.length)return;
 const keyFor=link=>link.hash.slice(1);
 const linked=()=>links.find(link=>link.hash===location.hash);
 let chosen=linked()||links[0],current,transition;
 const preload=new Map(links.map(link=>[link,image(src(keyFor(link))).catch(()=>null)]));
 function show(link){
   if(!link||current===link||document.body.hasAttribute("data-cv-composing"))return;
   current=link;
   art.dataset.skin=keyFor(link);
   for(const a of links){
     a.classList.toggle("black",link===a);a.classList.toggle("white",link!==a);
     if(a===chosen)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");
   }
   const url=src(keyFor(link));
   if(person.getAttribute("src")===url)return;
   preload.get(link).then(img=>{
     if(!img||current!==link||!person.isConnected)return;
     transition?.cancel();
     person.setAttribute("src",url);
     if(!still())transition=person.animate([
       {opacity:.12,transform:"translate(3%,3%) scale(.975)"},
       {opacity:1,transform:"none"}
     ],{duration:310,easing:"cubic-bezier(.18,.75,.27,1)"});
   });
 }
 function select(link){chosen=link;current=null;show(link)}
 for(const link of links){
   link.addEventListener("pointerenter",e=>{if(e.pointerType!=="touch")show(link)});
   link.addEventListener("focus",()=>show(link));
   link.addEventListener("click",()=>select(link));
 }
 doors.addEventListener("pointerleave",e=>{if(e.pointerType!=="touch")show(links.find(a=>a.matches(":focus-visible"))||chosen)});
 doors.addEventListener("focusout",e=>{if(!doors.contains(e.relatedTarget))show(chosen)});
 // Sur écran tactile, un balayage de l’illustration permet de comparer sans quitter l’ouverture.
 let start;
 art.addEventListener("touchstart",e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 art.addEventListener("touchend",e=>{
   if(!start)return;
   const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
   start=null;
   if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*1.4)select(links[(links.indexOf(chosen)+links.length-Math.sign(dx))%links.length]);
 },{passive:true});
 art.addEventListener("touchcancel",()=>{start=null},{passive:true});
 root.addEventListener("cv-profile",()=>{const link=linked();if(link)select(link)});
 show(chosen);
}
function stage(root){
 if($(root,".n-cv-mark"))return coverHero(root);
 const screen=$(root,".n-screen"),launch=$(root,".n-launch");if(!screen||!launch)return;
 const close=$(screen,".n-close"),tabs=all(screen,"[data-demo]");
 const leave=()=>{stop();screen.hidden=true;root.classList.remove("listening");$(root,".n-head-grid").inert=false;$(root,".n-stage").dispatchEvent(new Event("resume"));launch.focus({preventScroll:true})};
 for(const tab of tabs)tab.onclick=()=>{
    if(tab===playing&&listener){if(listener.paused){listener.play();tab.classList.add("playing")}else{listener.pause();tab.classList.remove("playing")}return}
    sound(tab,tab.dataset.sound,a=>particles(screen,tab,a));for(const t of tabs)t.setAttribute("aria-pressed",String(t===tab));
 };
 launch.onclick=()=>{screen.hidden=false;root.classList.add("listening");$(root,".n-head-grid").inert=true;tabs[0].click();close.focus({preventScroll:true})};
 close.onclick=leave;
 document.addEventListener("keydown",e=>{if(!screen.hidden&&e.key==="Escape")leave()});
}
const titles=[["Émotions et bruitages","Plusieurs interprètes, une langue et une ambiance qui changent au fil du récit."],["D’une voix à l’autre","Deux personnages se répondent avec leur propre rythme."],["Intention et rythme","Écoutez les silences, les respirations et les changements de registre."],["Langues et accents","Chaque syllabe apporte une nuance à l’interprétation."]];
function sample(el){
 let i=0;const slides=all(el,"[data-slide]");
 for(const btn of all(el,"[data-nav]"))btn.onclick=()=>{
  stop();i=wrap(i+Number(btn.dataset.nav),slides.length);slides.forEach((s,j)=>s.hidden=i!==j);$(el,"small").textContent="Démo "+(i+1)+" / 4";
  $(el,"h3").textContent=titles[i][0];$(el,"p").textContent=titles[i][1];animate($(el,".n-caption"));
 };
}
function quotes(el){
 const slides=all(el,"blockquote");let n=0;
 const show=i=>{
  n=wrap(i,slides.length);slides.forEach((s,j)=>s.hidden=j!==n);
  all(el,"[data-index]").forEach((b,j)=>b.setAttribute("aria-pressed",j===n));
 };
 for(const b of all(el,"button"))b.onclick=()=>show(b.dataset.index!=null?+b.dataset.index:n+Number(b.dataset.nav));
 let timer;observe(el,on=>{clearInterval(timer);if(on)timer=setInterval(()=>{if(!still()&&el.isConnected&&!document.hidden&&!el.matches(":hover,:focus-within")&&!document.querySelector("[data-cv-picked]"))show(n+1)},8500)});
}
function cast(el){
 const buttons=all(el,"[data-cat]"),pictures=all(el,".n-portrait");
 let active=0;
 function update(i){
  if(i===active||!window.cvNitroData||document.body.hasAttribute("data-cv-composing"))return;
  active=i;if(playing&&el.contains(playing))stop();const g=window.cvNitroData.genres[i];
  for(const [j,b] of buttons.entries())b.setAttribute("aria-pressed",i===j);
  $(el,".n-meta p").textContent=g.desc;
  pictures.forEach((p,j)=>{
    const [file,snd]=g.items[j%g.items.length],pic=$(p,"img");pic.src=base+file;
    pic.onload=()=>animate(p);
    $(p,"button").dataset.sound=snd;$(p,"button").setAttribute("aria-label","Écouter · "+g.label+" "+(j+1));
  });
 }
 for(const [i,b] of buttons.entries()){
  b.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")update(i)});
  b.addEventListener("focus",()=>update(i));b.onclick=()=>update(i);
 }
 let tick=0;const parallax=()=>{tick=0;if(!el.isConnected||still())return;const b=el.getBoundingClientRect();if(b.top>innerHeight||b.bottom<0)return;
  pictures.forEach((p,i)=>p.style.translate="0 "+Math.round((b.top+b.height/2-innerHeight*.5)*[.06,-.055,-.09,.05][i])+"px");
 };window.addEventListener("scroll",()=>{if(!tick)tick=requestAnimationFrame(parallax)},{passive:true});parallax();
}
function counter(el){
 let done=false;
 observe(el,on=>{if(!on||done)return;done=true;const t=performance.now(),stats=all(el,"[data-count]");
  function step(now){const q=still()?1:Math.min(1,(now-t)/1250);
   for(const s of stats){const v=+s.dataset.count;s.textContent=String(Math.round(v*(1-Math.pow(1-q,3)))).padStart(String(v).length,"0")}
   if(q<1)requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
 });
}
function card(el){
 if(el.matches(".n-clone"))for(const t of all(el,"[data-mode]"))t.onclick=()=>{
  stop();for(const b of all(el,"[data-mode]"))b.setAttribute("aria-pressed",b===t);
  const after=!!+t.dataset.mode,pic=$(el,"img");pic.src=base+(after?"cloned.webp":"cloning.webp");animate(pic);
  const p=$(el,".n-play");p.dataset.sound=after?"cloned.mp3":"audio-10.mp3";p.setAttribute("aria-label",after?"Écouter la variante":"Écouter la voix originale");
 };
 if(el.matches(".n-design")){
  const modes=[["Une voix vive et chaleureuse qui raconte une anecdote avec ","un sourire dans la voix.","44ioyb7kzys.mp3"],["Un récit posé, des pauses marquées et ","une voix profonde.","design-2.mp3"]];let i=0;
  for(const b of all(el,"[data-nav]"))b.onclick=()=>{stop();i=wrap(i+Number(b.dataset.nav),modes.length);const p=$(el,"p"),em=$(p,"em"),pic=$(p,"img");em.textContent=modes[i][1];p.replaceChildren("« ",pic," "+modes[i][0],em," »");$(el,".n-play").dataset.sound=modes[i][2];animate(p)};
 }
}
function studio(el){
 const tabs=all(el,".n-settings button"),views=all(el,".n-settings>div");
 for(const [n,t] of tabs.entries())t.onclick=()=>{tabs.forEach(b=>b.classList.toggle("on",t===b));views.forEach((v,i)=>v.hidden=n!==i)};
 const add=$(el,".n-add");if(add)add.onclick=()=>{
  const p=document.createElement("p");p.contentEditable="plaintext-only";p.textContent="Nouvelle réplique";p.style.marginBottom="1em";add.before(p);p.focus();getSelection().selectAllChildren(p)
 };
}
function copy(btn){
 btn.onclick=async()=>{
  const code=$(btn.parentNode,"code");
  try{await navigator.clipboard.writeText(code.innerText);btn.textContent="✓"}
  catch{getSelection().selectAllChildren(code);btn.textContent=document.execCommand("copy")?"✓":"Ctrl+C"}
  setTimeout(()=>btn.textContent="⧉",1600)
 };
}
function mount(root){
 if(root.querySelector('[class*="eh-"]')){
  if(window.NitroHome)window.NitroHome.mount(root);
  else script("nitro-accueil").then(()=>window.NitroHome.mount(root));
 }
 const bind=(q,fn)=>{for(const el of all(root,q))if(!loaded.has(el)){loaded.add(el);fn(el)}};
 if(root.querySelector(".n-art,.n-cast,.n-play"))script("nitro-data");
 bind(".n-art",e=>shader(e).catch(err=>{console.warn("Rendu de secours",err.message)}));
 bind(".n-hero",stage);bind(".n-sample",sample);bind(".n-bars",counter);bind(".n-quotes",quotes);
 bind(".n-cast",cast);bind(".n-clone,.n-design",card);bind(".n-studio",studio);bind(".n-copy",copy);
 bind(".n-play",b=>b.onclick=()=>sound(b,b.dataset.sound));
 bind(".n-privacy",card=>{
   const settings=$(card,"div"),allBtn=$(card,"[data-privacy=all]");
   for(const btn of all(card,"[data-privacy]"))btn.onclick=()=>{
     if(btn.dataset.privacy==="settings"){settings.hidden=!settings.hidden;allBtn.textContent=settings.hidden?"Tout accepter":"Enregistrer";return}
     if(!document.body.hasAttribute("data-cv-composing")){card.hidden=true;setTimeout(()=>{card.hidden=false;settings.hidden=true;allBtn.textContent="Tout accepter"},3000)}
   }
 });
}
window.NitroUI={mount,sound,stop};
// Astro already initializes its own page. Only mount additional blocks inserted by the editor.
if(document.body.hasAttribute("data-site-editor")||!document.body.classList.contains("nitro"))return;
document.body.classList.toggle("preview-mode",new URLSearchParams(location.search).has("apercu"));
mount(document);
const banner=$(document,".n-banner"),bar=$(document,".n-bar:has(.wordmark)");
if(banner&&bar){
 const pin=()=>bar.classList.toggle("is-pinned",scrollY>=banner.offsetTop+banner.offsetHeight-20);
 window.addEventListener("scroll",pin,{passive:true});window.addEventListener("resize",pin);pin();
}
window.addEventListener("hashchange",()=>{for(const root of all(document,".n-hero:has(.n-cv-doors)"))root.dispatchEvent(new Event("cv-profile"))});
const product=$ (document,".n-product");
if(product){
 const scroll=()=>document.documentElement.classList.toggle("n-scrolled",scrollY>innerHeight*.95);
 window.addEventListener("scroll",scroll,{passive:true});scroll();
 const bubble=$(document,".n-float"),panel=$(document,".n-help");
 const open=on=>{bubble.setAttribute("aria-expanded",on);panel.hidden=!on};
 bubble.onclick=()=>open(panel.hidden);$(panel,"button").onclick=()=>open(false);
 $(panel,"a").onclick=()=>{open(false);$(document,".n-launch").click()};
}
const calculator=document.querySelector("#assurances .estimate");
if(calculator)calculator.addEventListener("input",()=>{
 const inputs=all(calculator,"input");
 $(calculator,"output").value=inputs.every(f=>f.validity.valid)?new Intl.NumberFormat("fr-CH",{maximumFractionDigits:2}).format(12*Number(inputs[0].value)+Number(inputs[1].value))+" CHF":"Montant à vérifier";
});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
})();
