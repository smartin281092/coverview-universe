(() => {
"use strict";
if (window.NitroHome) return;
const all=(r,q)=>Array.from(r.querySelectorAll(q)), one=(r,q)=>r.querySelector(q);
const seen=new WeakSet(), reduced=matchMedia("(prefers-reduced-motion: reduce)");
const still=()=>reduced.matches||document.documentElement.classList.contains("motion-off");
const mod=(i,n)=>(i%n+n)%n;
const pressed=(buttons,index)=>buttons.forEach((b,i)=>b.setAttribute("aria-pressed",i===index));
function arrows(buttons,activate){
 buttons.forEach((btn,i)=>{
  btn.addEventListener("keydown",e=>{
   const direction=({ArrowRight:1,ArrowLeft:-1})[e.key];
   const n=e.key==="Home"?0:e.key==="End"?buttons.length-1:direction?mod(i+direction,buttons.length):null;
   if(n===null)return;
   e.preventDefault();activate(n);buttons[n].focus({preventScroll:true});
  });
 });
}
function tabs(buttons,panels,onchange){
 const set=(index,init=false)=>{
  if(!init)window.NitroUI.stop();
  buttons.forEach((b,i)=>{b.setAttribute("aria-selected",index===i);b.tabIndex=index===i?0:-1});
  panels.forEach((p,i)=>p.hidden=i!==index);
  if(onchange)onchange(index,init);
  const b=buttons[index],strip=b.parentElement;
  if(!init&&strip.scrollWidth>strip.clientWidth)strip.scrollTo({left:b.offsetLeft-strip.offsetLeft-(strip.clientWidth-b.clientWidth)/2,behavior:still()?"instant":"smooth"});
 };
 buttons.forEach((b,i)=>b.onclick=()=>set(i));arrows(buttons,set);
 if(buttons.length)set(Math.max(0,buttons.findIndex(b=>b.getAttribute("aria-selected")==="true")),true);
}
function nav(bar){
 const menus=all(bar,".eh-menu"),primary=one(bar,".eh-primary"),burger=one(bar,".eh-burger");
 const show=active=>menus.forEach(m=>{
  one(m,".eh-dropdown").hidden=m!==active;one(m,"button").setAttribute("aria-expanded",m===active);
 });
 const expand=on=>{primary.classList.toggle("open",on);burger.setAttribute("aria-expanded",on);show(null)};
 burger.onclick=()=>expand(!primary.classList.contains("open"));
 const desktop=()=>getComputedStyle(burger).display==="none";
 for(const m of menus){
  const b=one(m,"button");
  m.onpointerenter=e=>{if(desktop()&&e.pointerType==="mouse")show(m)};
  m.onpointerleave=e=>{if(desktop()&&e.pointerType==="mouse"&&!m.contains(document.activeElement))show(null)};
  b.onclick=e=>{show(e.detail&&desktop()?m:one(m,".eh-dropdown").hidden?m:null)};
  b.onkeydown=e=>{if(e.key==="ArrowDown"){e.preventDefault();show(m);one(m,"a").focus()}};
 }
 bar.onfocusout=e=>{if(!bar.contains(e.relatedTarget))expand(false)};
 bar.onkeydown=e=>{if(e.key==="Escape"){const open=one(bar,'.eh-trigger[aria-expanded="true"]');expand(false);(desktop()&&open?open:burger).focus()}};
 primary.onclick=e=>{if(e.target.closest("a"))expand(false)};
}
const pin=()=>{const bar=one(document,"body.n-home>main>.eh-bar");if(bar)bar.classList.toggle("is-pinned",scrollY>440&&!bar.matches(":focus-within"))};
addEventListener("scroll",pin,{passive:true});
function reel(r){
 const discs=all(r,".eh-orbit"),n=discs.length;
 let current=discs.findIndex(d=>+d.dataset.index===0),down,ignore=false;
 function rotate(next){
  window.NitroUI.stop();current=mod(next,n);
  discs.forEach((d,i)=>{
   const slot=mod(i-current+2,n)-2,wrap=Math.abs(+d.dataset.index-slot)>2;
   d.classList.toggle("jump",wrap);d.dataset.index=slot;
   if(wrap){void d.offsetWidth;d.classList.remove("jump")}
   d.tabIndex=slot? -1:0;
  });
 }
 discs.forEach((d,i)=>{
  d.tabIndex=i===current?0:-1;
  d.onclick=()=>{
   if(ignore)return;
   if(i!==current)rotate(i);else window.NitroUI.sound(d,d.dataset.sound);
  };
 });
 arrows(discs,rotate);
 one(r,".eh-prev").onclick=()=>rotate(current-1);
 one(r,".eh-next").onclick=()=>rotate(current+1);
 r.onpointerdown=e=>{down=[e.clientX,e.clientY];ignore=false};
 r.onpointercancel=()=>down=null;
 r.onpointerup=e=>{
  if(!down)return;
  const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;
  if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)){rotate(current-Math.sign(dx));ignore=true;setTimeout(()=>ignore=false,220)}
 };
}
function voice(v){
 const choices=all(v,".eh-voice-pick"),preview=one(v,".eh-preview"),[lang,select]=all(v,"select"),p=one(v,".eh-readable p");
 const translations=[p.innerHTML,"In the distance, a light appears between the pines. <span>[whispers]</span> The door opens. <span>[laughs]</span> It was you all along!","Zwischen den Kiefern leuchtet ein Licht. <span>[flüstert]</span> Die Tür geht auf. <span>[lacht]</span> Du warst es die ganze Zeit!"];
 lang.onchange=()=>{p.innerHTML=translations[lang.selectedIndex];lang.previousElementSibling.textContent=["🇫🇷","🇬🇧","🇩🇪"][lang.selectedIndex]};
 function choose(i){
  window.NitroUI.stop();pressed(choices,i);preview.dataset.sound="audio-"+(i+1)+".mp3";
  if(select)select.previousElementSibling.src="assets/nitro/accueil/voix-"+(i+1)+".png";
 }
 choices.forEach((b,i)=>b.onclick=()=>{
  if(b.classList.contains("playing")){window.NitroUI.stop();return}
  choose(i);window.NitroUI.sound(b,preview.dataset.sound);
 });
 if(select)select.onchange=()=>choose(select.selectedIndex);
}
function player(b){
 const progress=b.closest(".eh-music"),caption=b.closest(".eh-transcript")?.querySelector(".eh-caption"),slider=b.closest(".eh-movie")?.querySelector("input");
 let track;
 if(slider)slider.oninput=()=>{if(track?.duration)track.currentTime=track.duration*slider.valueAsNumber/100;const image=one(slider.closest(".eh-movie"),".eh-scenario img");image.style.objectPosition=slider.value+"% center"};
 const initial=b.textContent;
 b.onclick=()=>window.NitroUI.sound(b,b.dataset.sound,a=>{
  track=a;
  if(b.matches(".eh-preview"))b.textContent="Pause";
  if(slider)a.onloadedmetadata=()=>{a.currentTime=slider.valueAsNumber*a.duration/100};
  a.ontimeupdate=()=>{
   if(track!==a||!a.duration)return;
   const f=a.currentTime/a.duration;
   if(progress)progress.style.setProperty("--progress",100*f+"%");
   if(slider)slider.value=100*f;
   if(caption)caption.textContent=["Une voix de radio, un matin à Melbourne.","Le récit s’accélère, puis marque une pause.","Écoutez le rythme de la conversation."][Math.min(2,Math.floor(3*f))];
  };
  return ()=>{
   if(b.matches(".eh-preview"))b.textContent=initial;
   if(caption)caption.textContent="Exemple local · aucun micro requis";
   if(progress)progress.style.removeProperty("--progress");
   if(slider&&a.ended)slider.value=0;
   a.onloadedmetadata=a.ontimeupdate=null;track=null;
  };
 });
}
function dub(d){
 const video=one(d,"video"),poster=one(d,".eh-poster"),start=one(d,".eh-dub-start"),languages=all(d,"[data-audio]");
 let audio=null;
 const play=()=>{
  if(video.ended||video.currentTime>=video.duration-.1)video.currentTime=0;
  const lang=one(d,'[aria-pressed="true"][data-audio]')||languages[0];
  window.NitroUI.sound(start,lang.dataset.audio,a=>{
   audio=a;video.muted=true;video.playsInline=true;
   a.currentTime=video.currentTime;
   a.ontimeupdate=()=>{if(video.readyState>=2&&Math.abs(video.currentTime-a.currentTime)>.19)video.currentTime=a.currentTime};
   video.play().then(()=>{poster.hidden=true}).catch(()=>{if(audio===a)window.NitroUI.stop()});
   return ()=>{a.ontimeupdate=null;video.pause();audio=null;if(a.ended||video.ended){poster.hidden=false;video.currentTime=0}};
  });
 };
 video.onended=()=>{if(audio)window.NitroUI.stop()};
 start.onclick=video.onclick=poster.onclick=play;
 languages.forEach((b,i)=>b.onclick=()=>{const resume=!!audio;if(resume)window.NitroUI.stop();pressed(languages,i);if(resume)play()});
}
async function copy(b){
 const code=one(b.closest(".eh-code"),"code"),text=code.innerText;
 let ok;
 try{await navigator.clipboard.writeText(text);ok=true}
 catch{
  const sel=getSelection(),range=document.createRange();range.selectNodeContents(code);
  sel.removeAllRanges();sel.addRange(range);ok=document.execCommand("copy");if(ok)sel.removeAllRanges();
 }
 b.dataset.copy=ok?"Copié":"Ctrl+C";
 setTimeout(()=>delete b.dataset.copy,1700);
}
function stories(root){
 const items=all(root,".eh-story");
 tabs(all(root,".eh-switch button"),[],(group,init)=>{
  const old=items.map(el=>el.getBoundingClientRect());
  root.classList.toggle("eh-agents",group===1);
  items.forEach((el,i)=>{
   const hide=[0,3,5].includes(i)===!!group;
   el.classList.toggle("dim",hide);el.inert=hide;el.style.zIndex=hide?"0":"1";
  });
  if(init||still())return;
  items.forEach((el,i)=>{
   const before=old[i],now=el.getBoundingClientRect();
   if(!now.width||!before.width)return;
   const x=before.left-now.left,y=before.top-now.top;
   el.animate([{transformOrigin:"top left",transform:`translate(${x}px,${y}px) scale(${before.width/now.width},${before.height/now.height})`},{transformOrigin:"top left",transform:"none"}],{duration:580,easing:"cubic-bezier(.25,.8,.25,1)"});
  });
 });
}
function history(root){
 const ticks=all(root,".eh-tick");let n=ticks.findIndex(b=>b.getAttribute("aria-pressed")==="true");
 const set=i=>{n=mod(i,ticks.length);pressed(ticks,n)};
 ticks.forEach((b,i)=>b.onclick=()=>set(i));arrows(ticks,set);
 one(root,".eh-prev").onclick=()=>set(n-1);one(root,".eh-next").onclick=()=>set(n+1);
}
function chart(root){
 const plot=one(root,".eh-plot"),cursor=one(plot,".eh-cursor"),paths=all(plot,"svg path");
 const series=[[79,80,78,77,80,81,84,83,81,80,83,85,87,86,84,81,82,83,84,82,81,84,87,85,86,84,86,87.3,88,89,85,86,84,83,85,82,84,86,85,84,83.4],[62,64,66,68,67,66,69,71,70,67,66,67,69,72,73,68,66,70,71,67,59,56,59,60,58,55,60,61.7,62,65,70,72,68,65,64,62,61,62,63,61,61.5]];
 series.forEach((line,i)=>{
  const d=line.map((n,j)=>(j?"L":"M")+j*11+" "+((100-n)*1.6).toFixed(1)).join("");
  paths[i+1].setAttribute("d",d);if(i===1)paths[0].setAttribute("d",d+"L440 160H0Z");
 });
 let active;
 const set=i=>{active=Math.max(0,Math.min(40,i));cursor.style.setProperty("--w",active*2.5+"%");cursor.classList.toggle("flip",active<20);const label=one(cursor,"output");label.setAttribute("aria-label",(17+Math.round(active*7/40))+" août");label.replaceChildren(...series.map((line,j)=>{const row=document.createElement("span");row.textContent="V"+(j+1)+" · "+line[active].toFixed(1).replace(".",",")+" %";row.style.setProperty("--point",j?"#2456fa":"#fa5527");return row}))};
 plot.onpointermove=e=>{const box=plot.getBoundingClientRect();set(Math.round((e.clientX-box.left)/box.width*40))};
 root.onkeydown=e=>{if(["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();set(active+(e.key==="ArrowRight"?1:-1))}};
 set(27);
}

// Le tracé reste net sur HiDPI. Seuls les canevas visibles sont animés.
const figures=new Map();
let raf=0,previous=0;
const visible=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!target.isConnected){figures.delete(target);visible.unobserve(target);continue}
  if(isIntersecting){figures.set(target,{x:0,y:0,amount:0});draw(target,figures.get(target),0)}
  else figures.delete(target);
 }
 wake();
});
function wake(){if(!raf&&figures.size&&!still())raf=requestAnimationFrame(frame)}
function frame(ms){
 raf=0;
 if(still())return;
 if(ms-previous>40){
  previous=ms;
  for(const [canvas,state] of figures){
   if(!canvas.isConnected){figures.delete(canvas);visible.unobserve(canvas);continue}
   const active=canvas.closest(".eh-safe,.eh-research")?.matches(":hover,:focus-visible");
   state.amount+=((active?1:0)-state.amount)*.115;
   draw(canvas,state,ms/1000);
  }
 }
 wake();
}
reduced.addEventListener("change",wake);
new MutationObserver(wake).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
function draw(canvas,state,t){
 const mode=canvas.parentElement.dataset.mode,amp=state.amount;
 if(mode&&amp<.005){canvas.parentElement.classList.remove("live");one(canvas.parentElement,"img").style.opacity="";canvas.style.opacity=0;return}
 const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(2,devicePixelRatio||1);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 }
 const ctx=canvas.getContext("2d");ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
 if(!mode){
  const alt=canvas.closest(".eh-research").querySelector("img").src.includes("vert");
  ctx.strokeStyle="rgba(255,255,255,.47)";ctx.lineWidth=.85;
  ctx.translate(w*(.5+state.x*amp*.06),h*(.5+state.y*amp*.06));
  ctx.beginPath();const step=w/7.9;
  // Isolignes d’une onde périodique. La première carte s’ouvre en croix, la seconde en diagonale.
  const bend=z=>z+.152*Math.sin(z*Math.PI*2);
  if(alt){
   const wave=a=>Math.sin(a*Math.PI*2)*.054-Math.sin(a*Math.PI*4)*.003;
   for(let k=-10;k<=10;k++)for(let j=-145;j<=145;j++){
    const u=j/24,v=k/2+.25,x=step*(v+u*.5+wave(u)),y=step*(v-u*.5+wave(u));
    const dx=(5+amp*7)*Math.sin(.023*y+t*.6),dy=(6+amp*6)*Math.cos(.02*x-t*.45);
    ctx[j===-145?"moveTo":"lineTo"](x+dx,y+dy);
   }
  }else{
   for(let k=0;k<=7;k++){
    const span=k+.5+Math.sin(t*.46)*.046;
    for(let quadrant=0;quadrant<4;quadrant++)for(let z=0;z<=130;z++){
     const u=z/130*span,x=step*(quadrant&1?-1:1)*bend(u),y=step*(quadrant&2?-1:1)*bend(span-u);
     ctx[z===0?"moveTo":"lineTo"](x+amp*4*Math.sin(.03*y+t),y+amp*4*Math.cos(.02*x-t));
    }
   }
  }
  ctx.stroke();return;
 }
 canvas.style.opacity=amp;canvas.parentElement.classList.add("live");
 one(canvas.parentElement,"img").style.opacity=1-amp;
 ctx.translate(w/2,h/2);const scale=Math.min(w*.6,h*.95)/202;ctx.scale(scale,scale);
 ctx.lineWidth=.8;ctx.strokeStyle="#26221f";
 const line=(x1,y1,x2,y2)=>{ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
 const ring=(x,y,rx,ry)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke()};
 const a=Math.sin(t*1.5)*amp;
 if(mode==="origine"){
  ctx.rotate(-.58*a);
  for(const r of [55,62,70,78,86,93,100]){if(r===100)ctx.setLineDash([1,3]);ring(r-100,0,r,r)}
 }else if(mode==="responsabilite"){
  const ax=.56+a*.33,ay=.36+Math.cos(t)*amp*.12;
  const point=(x,y,z)=>[x*Math.cos(ax)+z*Math.sin(ax),y*Math.cos(ay)+(x*Math.sin(ax)-z*Math.cos(ax))*Math.sin(ay)];
  for(let axis=0;axis<3;axis++)for(const x of [-68,0,68])for(const y of [-68,0,68]){
   const p=[x,y],q=[x,y];p.splice(axis,0,-68);q.splice(axis,0,68);
   ctx.setLineDash(!x&&!y?[1,3]:[]);line(...point(...p),...point(...q));
  }
 }else{
  ctx.setLineDash([1,3]);line(-100,53,100,53);line(-10,-95,-10,62);line(-10,53,-58,98);ctx.setLineDash([]);
  for(const [x,y,r] of [[-54,19,57],[61,-3,93]]){
   const h=r*(1+.12*a*Math.sign(x)),w=h*(.26-.11*a);ring(x,y,w,h);
   const dx=(-10-x)/w,dy=(53-y)/h,angle=Math.atan2(dy,dx),spread=Math.acos(1/Math.hypot(dx,dy));
   for(const s of [-1,1])line(-10,53,x+w*Math.cos(angle+spread*s),y+h*Math.sin(angle+spread*s));
  }
 }
}
function mount(root){
 const bind=(q,fn)=>{for(const el of all(root,q))if(!seen.has(el)){seen.add(el);fn(el)}};
 bind(".eh-bar",nav);pin();
 bind(".eh-float",root=>{
  const btn=one(root,":scope>button"),panel=one(root,":scope>div");
  btn.onclick=()=>{panel.hidden=!panel.hidden;btn.setAttribute("aria-expanded",!panel.hidden)};
  root.onkeydown=e=>{if(e.key==="Escape"&&!panel.hidden){btn.click();btn.focus()}};
 });
 bind(".eh-lab",e=>tabs(all(e,".eh-tabs button"),all(e,".eh-family")));
 bind(".eh-family",e=>tabs(all(e,".eh-switch button"),all(e,".eh-panel")));
 bind(".eh-reel",reel);bind(".eh-voice",voice);
 bind("[class*='eh-'][data-sound]:not(.eh-orbit),.eh-code [data-sound]",player);
 bind(".eh-dub",dub);
 bind(".eh-chat",r=>{
  const answers=["Dans ElevenCreative, choisissez une voix puis écoutez son extrait.","Sélectionnez Musique dans ElevenCreative pour écouter un extrait orchestral.","L’onglet ElevenAgents réunit une démo vocale et une conversation écrite."];
  const buttons=all(r,".eh-replies button");
  buttons.forEach((b,i)=>b.onclick=()=>{pressed(buttons,i);one(r,"output").textContent=answers[i]});
 });
 bind(".eh-copy",b=>b.onclick=()=>copy(b));
 bind(".eh-proof",r=>{
  const logos=all(r,"button"),content=all(r,":scope>div:not(:first-child)");
  const set=i=>{pressed(logos,i);content.forEach((p,j)=>p.hidden=i!==j)};
  logos.forEach((b,i)=>b.onclick=()=>set(i));arrows(logos,set);
 });
 bind(".eh-stories",stories);bind(".eh-history",history);bind(".eh-chart",chart);
 bind(".eh-talk",e=>{const io=new IntersectionObserver(([v])=>e.classList.toggle("eh-seen",v.isIntersecting));io.observe(e)});
 bind(".eh-wire canvas,.eh-research canvas",c=>{
  visible.observe(c);
  c.parentElement.addEventListener("pointermove",e=>{
   const state=figures.get(c);if(!state)return;
   const rect=c.getBoundingClientRect();state.x=(e.clientX-rect.left)/rect.width-.5;state.y=(e.clientY-rect.top)/rect.height-.5;
  });
 });
}
window.NitroHome={mount};
})();
