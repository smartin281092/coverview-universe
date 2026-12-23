// Les scripts différés démarrent après le parsing. Conserver le HTML vierge des
// maquettes pour que chaque aperçu recalcule le DOM, le WebGL et les media queries.
if (window === window.top && document.querySelector('script[src="assets/editeur.js"]') &&
    !new URLSearchParams(location.search).has("apercu")) {
  window.cvSourceMaquette = "<!doctype html>" + document.documentElement.outerHTML;
}
(function installInteraction(){
  const all=(selector)=>Array.from(document.querySelectorAll(selector));
  document.addEventListener("click",event=>{
    const trigger=event.target.closest("[data-open]");
    if(trigger){
      const dialog=document.getElementById(trigger.dataset.open);
      if(!dialog||typeof dialog.showModal!=="function")return;
      event.preventDefault();
      if(dialog.id==="profils"){
        for(const group of dialog.querySelectorAll("[data-profile-group]")){
          group.open=group.dataset.profileGroup===trigger.dataset.group;
        }
      }
      dialog.showModal();
      dialog.scrollTop=0;
      const opened=dialog.querySelector("[data-profile-group][open] summary");
      if(opened){opened.focus({preventScroll:true});opened.scrollIntoView({block:"nearest"})}
      return;
    }
    const close=event.target.closest("[data-close]");
    if(close){close.closest("dialog").close();return}
    const dialog=event.target.closest("dialog");
    if(dialog&&event.target.closest('a[href^="#"]'))dialog.close();
    if(dialog&&event.target===dialog){
      const r=dialog.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
    }
  });
  const preference=matchMedia("(prefers-reduced-motion: reduce)");
  const controls=all("[data-motion]");
  const partners=document.querySelector(".partner-row");
  const brandsToggle=partners?.querySelector("[data-brands]");
  let brandsPaused=false;
  function syncBrands(stopped){
    if(!brandsToggle)return;
    const still=stopped||brandsPaused;
    partners.classList.toggle("brands-paused",still);
    brandsToggle.disabled=stopped;
    brandsToggle.setAttribute("aria-pressed",String(still));
    brandsToggle.setAttribute("aria-label",still?"Reprendre le défilement des logos":"Mettre le défilement des logos en pause");
    brandsToggle.textContent=still?"▷":"Ⅱ";
  }
  brandsToggle?.addEventListener("click",()=>{brandsPaused=!brandsPaused;syncBrands(paused||preference.matches)});
  let paused=false;
  let frame=0;
  let last=0;
  let time=0;
  const sprites=[.18,.36,.62].map(core=>{
    const c=document.createElement("canvas");c.width=c.height=48;
    const ctx=c.getContext("2d"),g=ctx.createRadialGradient(24,24,0,24,24,24);
    g.addColorStop(0,"rgba(237,242,248,.97)");g.addColorStop(core,"rgba(217,225,232,.57)");g.addColorStop(1,"rgba(186,198,209,0)");
    ctx.fillStyle=g;ctx.fillRect(0,0,48,48);return c;
  });
  let seed=437;
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const fields=all(".particles").map(canvas=>{
    const ctx=canvas.getContext("2d");
    const dust=Array.from({length:49},(_,i)=>({x:rand(),y:rand(),depth:i%3,phase:rand()*2*Math.PI,r:.65+rand()*4.3,alpha:.2+rand()*.35}));
    const mist=Array.from({length:7},(_,i)=>({x:.13+rand()*.9,y:.16+rand()*.6,size:.06+rand()*.13,phase:i*1.56,angle:-.34-rand()*.42}));
    return {canvas,ctx,dust,mist,visible:false,width:0,height:0};
  }).filter(f=>f.ctx);
  const layers=all(".layer");
  const nearViewport=new Set();
  const shifts=new WeakMap();
  let scrollFrame=0;
  function moveLayers(){
    scrollFrame=0;
    if(paused||preference.matches||document.hidden)return;
    const height=window.innerHeight;
    const distance=height<700?12:20;
    const positions=Array.from(nearViewport,el=>[el,el.getBoundingClientRect().top-(shifts.get(el)||0)]);
    for(const [el,top] of positions){
      const shift=Math.min(1,Math.max(0,(top/height-.14)/.84))*distance;
      el.style.setProperty("--entry-shift",shift.toFixed(2)+"px");
      shifts.set(el,shift);
    }
  }
  function scheduleLayers(){
    if(!scrollFrame&&!paused&&!preference.matches&&!document.hidden)scrollFrame=requestAnimationFrame(moveLayers);
  }
  const layerObserver=new IntersectionObserver(entries=>{
    for(const e of entries){if(e.isIntersecting)nearViewport.add(e.target);else nearViewport.delete(e.target)}
    scheduleLayers();
  },{rootMargin:"100px 0px"});
  layers.forEach(el=>layerObserver.observe(el));
  window.addEventListener("scroll",scheduleLayers,{passive:true});
  window.addEventListener("resize",scheduleLayers,{passive:true});
  function paint(f) {
    const {width:w,height:h,ctx}=f;if(!w||!h)return;
    ctx.clearRect(0,0,w,h);
    for(const m of f.mist){
      ctx.save();ctx.translate(w*(m.x+.065*Math.sin(time*.16+m.phase)),h*(m.y+.09*Math.sin(time*.12+m.phase*.85)));
      ctx.rotate(m.angle+.12*Math.sin(time*.09+m.phase));ctx.globalAlpha=.16;const a=w*m.size;
      ctx.drawImage(sprites[0],-a,-a*.26,a*2,a*.52);ctx.restore();
    }
    for(const p of f.dust){
      const x=(p.x+.09*Math.sin(time*.12+p.phase)+1)%1*w;
      const y=(p.y+.07*Math.cos(time*(.11+.035*p.depth)+p.phase)+1)%1*h;
      const radius=p.r*(.75+.5*p.depth);
      ctx.globalAlpha=p.alpha;ctx.drawImage(sprites[p.depth],x-radius,y-radius,radius*2,radius*2);
    }
    ctx.globalAlpha=1;
  }
  function size(f) {
    const rect=f.canvas.getBoundingClientRect(),scale=Math.min(1.5,devicePixelRatio||1);
    f.width=rect.width;f.height=rect.height;f.canvas.width=Math.round(rect.width*scale);f.canvas.height=Math.round(rect.height*scale);
    f.ctx.setTransform(scale,0,0,scale,0,0);paint(f);
  }
  function loop(now){
    frame=0;if(paused||preference.matches||document.hidden||!fields.some(f=>f.visible)){last=0;return}
    if(!last)last=now;
    if(now-last>=40){time+=Math.min((now-last)/1000,.12);last=now;for(const f of fields)if(f.visible)paint(f)}
    frame=requestAnimationFrame(loop);
  }
  function sync(){
    const stopped=paused||preference.matches;
    document.documentElement.classList.toggle("motion-off",stopped);
    syncBrands(stopped);
    if(stopped){for(const el of layers){el.style.removeProperty("--entry-shift");shifts.delete(el)}}
    else scheduleLayers();
    for(const btn of controls){
      btn.disabled=preference.matches;btn.setAttribute("aria-pressed",String(stopped));
      btn.querySelector(".motion-label").textContent=preference.matches?"Mouvement réduit":paused?"Animer le fond":"Figer le fond";
      btn.querySelector(".motion-icon").textContent=stopped?"▷":"Ⅱ";
    }
    if(frame)cancelAnimationFrame(frame);frame=0;last=0;
    if(!stopped&&!document.hidden&&fields.some(f=>f.visible))frame=requestAnimationFrame(loop);
  }
  const visible=new IntersectionObserver(entries=>{
    for(const entry of entries){const f=fields.find(f=>f.canvas===entry.target);if(f)f.visible=entry.isIntersecting}
    sync();
  });
  const resize=new ResizeObserver(entries=>{for(const e of entries){const f=fields.find(f=>f.canvas===e.target);if(f)size(f)}});
  for(const f of fields){size(f);visible.observe(f.canvas);resize.observe(f.canvas)}
  for(const btn of controls)btn.addEventListener("click",()=>{paused=!paused;sync()});
  document.addEventListener("visibilitychange",sync);preference.addEventListener("change",sync);sync();
})();
