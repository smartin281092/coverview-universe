/* Le texte reste en place. Les fragments mesurés par le navigateur suivent
   les retours naturels, les <br>, les changements de police et de largeur. */
(() => {
  "use strict";
  const colors=window.couleursCoverView;
  const box=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
  const pixels=n=>Number(n.toFixed(3))+"px";
  function textRects(el) {
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), range=document.createRange(), result=[];
    while (walker.nextNode()) {
      if (!walker.currentNode.data.trim()) continue;
      range.selectNodeContents(walker.currentNode);
      for (const r of range.getClientRects()) if (r.width && r.height) result.push(r);
    }
    return result;
  }
  function union(a,b) {return box(Math.min(a.left,b.left),Math.min(a.top,b.top),Math.max(a.right,b.right),Math.max(a.bottom,b.bottom));}
  function lines(rects) {
    const rows=[];
    for (const r of rects) {
      const i=rows.findIndex(b=>Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>.55*Math.min(b.height,r.height));
      if (i<0) rows.push(r);else rows[i]=union(rows[i],r);
    }
    return rows.sort((a,b)=>a.top-b.top);
  }
  function rowIndex(rows,r) {
    const distance=b=>Math.abs(b.top+b.bottom-r.top-r.bottom);
    let i=0;
    for(let j=1;j<rows.length;j++)if(distance(rows[j])<distance(rows[i]))i=j;
    return i;
  }
  function lineBand(rows,i,bounds) {
    const top=i?(rows[i-1].bottom+rows[i].top)/2:bounds.top;
    const bottom=i+1<rows.length?(rows[i].bottom+rows[i+1].top)/2:bounds.bottom;
    return box(bounds.left,top,bounds.right,bottom);
  }
  function outside(r,cut) {
    const l=Math.max(r.left,cut.left), t=Math.max(r.top,cut.top), b=Math.min(r.bottom,cut.bottom), e=Math.min(r.right,cut.right);
    if (e<=l || b<=t) return [r];
    return [box(r.left,r.top,r.right,t),box(r.left,b,r.right,r.bottom),
      box(r.left,t,l,b),box(e,t,r.right,b)].filter(part=>part.width>.01&&part.height>.01);
  }
  function originRect(r,s,origin) {
    if (origin==="border-box") return r;
    const inset=side=>(parseFloat(s["border"+side+"Width"])||0)+(origin==="content-box"?(parseFloat(s["padding"+side])||0):0);
    return box(r.left+inset("Left"),r.top+inset("Top"),r.right-inset("Right"),r.bottom-inset("Bottom"));
  }
  // À interligne serré, les jambages et les accents peuvent dépasser la
  // frontière entre deux lignes. Mesurer leur encre plutôt que découper
  // dans la lettre ou effacer toute la ligne voisine sur la hauteur du span.
  let metrics;
  function cutouts(child,rows,bounds) {
    const rects=textRects(child);
    return rects.map(r=>{
      if(rows.length<2)return r;
      const band=lineBand(rows,rowIndex(rows,r),bounds);
      let top=band.top,bottom=band.bottom;
      if(rects.length===1&&(r.top<top||r.bottom>bottom)){
        metrics??=document.createElement("canvas").getContext("2d");
        const style=getComputedStyle(child);
        metrics.font=style.font||[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(" ");
        const m=metrics.measureText(child.textContent);
        if(Number.isFinite(m.fontBoundingBoxAscent)){
          const baseline=r.top+m.fontBoundingBoxAscent;
          top=Math.min(top,baseline-m.actualBoundingBoxAscent);
          bottom=Math.max(bottom,baseline+m.actualBoundingBoxDescent);
        }
      }
      return box(r.left,Math.max(r.top,top),r.right,Math.min(r.bottom,bottom));
    });
  }
  function layers(el,paint,children,inline,fragments,origin,group) {
    const bounds=el.getBoundingClientRect(), radians=paint.angle*Math.PI/180;
    const dx=Math.sin(radians),dy=-Math.cos(radians), images=[],sizes=[],positions=[];
    const rows=children.length || (!inline && paint.scope==="line") ? lines(textRects(el)) : [];
    const holes=children.flatMap(child=>cutouts(child,rows,bounds));
    const rowReference=r=>group?.rows.length?group.rows[rowIndex(group.rows,r)]:r;
    function add(area,reference,xOrigin,yOrigin) {
      const sourceLength=Math.abs(dx)*reference.width+Math.abs(dy)*reference.height;
      let regions=[area];
      for (const hole of holes) regions=regions.flatMap(r=>outside(r,hole));
      for (const r of regions) {
        // Replacer les mêmes points de couleur dans cette portion du dégradé.
        // Un mot transparent laisse ainsi voir le véritable fond de la page.
        const length=Math.abs(dx)*r.width+Math.abs(dy)*r.height;
        if (length<.001 || r.width<=0 || r.height<=0) continue;
        const offset=(dx*(r.left+r.right-reference.left-reference.right)+dy*(r.top+r.bottom-reference.top-reference.bottom))/2;
        images.push(colors.gradient(paint,paint.angle,stop=>50+((stop.at-50)*sourceLength-100*offset)/length));
        sizes.push(pixels(r.width)+" "+pixels(r.height));
        positions.push(pixels(r.left-xOrigin)+" "+pixels(r.top-yOrigin));
      }
    }
    if (inline) {
      // En mode slice, les fragments en ligne occupent une bande continue
      // dans le repère de leur arrière-plan CSS.
      let advance=0;
      for (const r of fragments) {
        add(r,paint.scope==="line"?rowReference(r):group?.bounds||bounds,r.left-advance,r.top);
        advance+=r.width;
      }
    } else if (paint.scope==="line") {
      rows.forEach((row,i)=>add(lineBand(rows,i,bounds),rowReference(row),bounds.left,bounds.top));
    } else add(bounds,group?.bounds||origin,bounds.left,bounds.top);
    return [images.join(",")||"none",sizes.join(",")||"auto",positions.join(",")||"0 0"];
  }
  window.creerDegradesCoverView=function() {
    const sources=new Map(), props=["--cv-ink-images","--cv-ink-sizes","--cv-ink-positions"];
    let frame=0, targetsChanged=false;
    const observer=new ResizeObserver(schedule);
    function clear(el) {
      el.removeAttribute("data-cv-ink-layout");
      for (const prop of props) el.style.removeProperty(prop);
    }
    function draw() {
      frame=0;
      // Une même sélection peut traverser un <br> ou du gras et appartenir
      // à plusieurs spans. La couleur partage alors le même repère visuel.
      const members=new Map(),groups=new Map();
      for(const el of sources.keys()){
        const id=el.dataset.cvSpan;
        if(!id||!el.isConnected)continue;
        if(!members.has(id))members.set(id,[]);
        members.get(id).push(el);
      }
      for(const [id,els] of members){
        if(els.length<2)continue;
        const rects=els.flatMap(textRects);
        if(rects.length)groups.set(id,{bounds:rects.reduce(union),rows:lines(rects)});
      }
      for (const [el,source] of sources) {
        const children=[...el.querySelectorAll("[data-cv-painted]")];
        if (!el.isConnected || (!source.explicit && !children.length)) {
          clear(el);sources.delete(el);targetsChanged=true;continue;
        }
        const style=getComputedStyle(el), inline=style.display==="inline";
        const fragments=[...el.getClientRects()].filter(r=>r.width&&r.height);
        if (!fragments.length) continue;
        const group=groups.get(el.dataset.cvSpan);
        if (!group && !children.length && inline && source.paint.scope==="line") {
          el.dataset.cvInkLayout="clone";continue;
        }
        if (!group && !children.length && source.paint.scope!=="line" && (!inline || fragments.length===1)) {
          if (el.hasAttribute("data-cv-ink-layout")) clear(el);
          continue;
        }
        const outer=el.getBoundingClientRect();
        const origin=originRect(outer,style,source.origin);
        const values=layers(el,source.paint,children,inline,fragments,origin,group);
        props.forEach((name,i)=>{if(el.style.getPropertyValue(name)!==values[i])el.style.setProperty(name,values[i]);});
        el.dataset.cvInkLayout="layers";
      }
      if (targetsChanged) {
        targetsChanged=false;observer.disconnect();
        for (const el of sources.keys()) {observer.observe(el);if(el.parentElement)observer.observe(el.parentElement);}
      }
    }
    function schedule(){if(sources.size&&!frame)frame=requestAnimationFrame(draw);}
    function changed(el,paint) {
      if (sources.has(el)) {clear(el);sources.delete(el);targetsChanged=true;}
      el.toggleAttribute("data-cv-painted",!!paint);
      for (let n=el;n&&n!==document.body;n=n.parentElement) {
        if (sources.has(n)) continue;
        const style=getComputedStyle(n);
        const source=n===el&&paint ? (paint.kind==="gradient"?paint:null) : colors.fromStyle(style);
        if (source) {
          sources.set(n,{paint:source,origin:style.backgroundOrigin,explicit:n.hasAttribute("data-cv-painted")});
          targetsChanged=true;
        }
      }
      if (!frame) frame=requestAnimationFrame(draw);
    }
    window.addEventListener("resize",schedule);
    document.fonts.addEventListener("loadingdone",schedule);
    document.addEventListener("input",event=>{if(event.target.isContentEditable)schedule();});
    return {changed,schedule,source:el=>sources.get(el)?.paint};
  };
})();
