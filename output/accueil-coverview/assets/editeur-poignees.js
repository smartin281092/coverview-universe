/* Poignées du modèle de boîte. Les coordonnées sont celles du viewport,
   comme les hachures. Un geste complet produit une seule entrée d’historique. */
(() => {
  "use strict";
  const sides = {Left:"gauche", Right:"droite", Top:"haut", Bottom:"bas"};
  const labels = {width:"Largeur", margin:"Marge", padding:"Padding"};
  const px = value => Math.round(value * 100) / 100;
  const number = value => parseFloat(value) || 0;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const format = value => px(value).toLocaleString("fr-CH") + " px";
  const widthOf = (el, style) => parseFloat(style.width) || el.getBoundingClientRect().width;
  function widthPatch(value, reference) {
    // La largeur fluide évite qu’un enfant dont on fixe la taille impose cette
    // taille à une piste de grille sur mobile. Le plafond fixe la mesure saisie.
    return {width:Math.max(100, Math.ceil(100*value/Math.max(1,reference)))+"%", maxWidth:px(value)+"px"};
  }

  window.creerPoigneesCoverView = function(after, model, current, onChange, clearSelection) {
    const layer = document.createElement("div");
    layer.className = "grip-layer";
    layer.setAttribute("role","group");
    layer.setAttribute("aria-label","Dimensions sur la maquette");
    layer.hidden = true;
    after.after(layer);
    const badge = document.createElement("output");
    badge.className = "grip-value";
    badge.hidden = true;
    badge.setAttribute("aria-hidden","true");
    layer.append(badge);
    const grips = [];
    let drag = null;
    for (const kind of ["width","padding","margin"]) {
      for (const [side, title] of Object.entries(sides)) {
        const horizontal = side==="Left" || side==="Right";
        if (kind==="width" && !horizontal) continue;
        const prop = kind==="width" ? kind : kind+side;
        const label = kind==="width" ? "Largeur · bord "+title : labels[kind]+" · "+title;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "grip "+kind+(horizontal?" horizontal":" vertical");
        button.dataset.cvGrip = kind+side;
        button.setAttribute("role","spinbutton");
        button.setAttribute("aria-label","Ajuster "+label.toLowerCase());
        if (kind!=="margin") button.setAttribute("aria-valuemin",kind==="width"?"1":"0");
        button.title = label;
        const near = side==="Left" || side==="Top";
        const sign = kind==="padding" ? (near?1:-1) : (near?-1:1);
        const grip = {button, kind, side, prop, horizontal, sign, label};
        grips.push(grip);
        layer.append(button);
        button.addEventListener("pointerdown", e => begin(e,grip));
        button.addEventListener("keydown", e => nudge(e,grip));
      }
    }
    function widthReference(el, tx) {
      // 100 % mesure la piste réelle, y compris pour un enfant de grille.
      tx.show({width:"100%",maxWidth:"100%"});
      const reference = widthOf(el,getComputedStyle(el));
      tx.show({});
      return reference;
    }
    function widthForInput(el, value) {
      const tx = model.preview(model.keyOf(el));
      const reference = widthReference(el,tx);
      tx.finish(false);
      return widthPatch(value,reference);
    }
    function draw(el, {rect:r,style:s,inset}) {
      const w=layer.ownerDocument.documentElement.clientWidth, h=innerHeight;
      const left=Math.max(0,r.left), right=Math.min(w,r.right), top=Math.max(0,r.top), bottom=Math.min(h,r.bottom);
      layer.hidden = (!el.getClientRects().length || left>right || top>bottom) && !drag;
      if (layer.hidden) return;
      const cx=(left+right)/2, cy=(top+bottom)/2;
      // Décaler les trois familles le long des côtés les rend saisissables
      // même lorsqu’une marge et un padding valent tous les deux zéro.
      const dx=clamp((right-left)*.27,38,50), dy=clamp((bottom-top)*.27,38,50);
      for (const grip of grips) {
        const {button,kind,side,prop,horizontal,label}=grip;
        const value=kind==="width" ? widthOf(el,s) : number(s[prop]);
        const offset=kind==="width"?0:kind==="padding"?-1:1;
        let x=cx+dx*offset, y=cy+dy*offset;
        // Garder la prise près du bloc même si sa marge automatique est très
        // grande. Les hachures, elles, occupent toute la distance réelle.
        const marginReach=clamp(value,-36,36);
        if (side==="Left") x=kind==="width"?r.left:kind==="padding"?inset.x+value:r.left-marginReach;
        if (side==="Right") x=kind==="width"?r.right:kind==="padding"?inset.right-value:r.right+marginReach;
        if (side==="Top") y=kind==="padding"?inset.y+value:r.top-marginReach;
        if (side==="Bottom") y=kind==="padding"?inset.bottom-value:r.bottom+marginReach;
        if (horizontal && r.width<32) x=side==="Left"?Math.min(x,cx-16):Math.max(x,cx+16);
        if (!horizontal && r.height<32) y=side==="Top"?Math.min(y,cy-16):Math.max(y,cy+16);
        const active=drag?.grip===grip;
        // Une marge automatique peut atteindre le bord de l’écran. Garder sa
        // cible à portée si le côté de la boîte reste visible.
        const edge=r[side.toLowerCase()], extent=horizontal?w:h;
        const visibleSide=edge>=-1 && edge<=extent+1;
        if (active) {x=drag.gripX+(horizontal?drag.delta:0);y=drag.gripY+(horizontal?0:drag.delta);}
        button.hidden=!active && ((horizontal?y:x)<-1 || (horizontal?y:x)>(horizontal?h:w)+1 ||
          (!visibleSide && ((horizontal?x:y)<0 || (horizontal?x:y)>extent)));
        if (button.hidden) continue;
        button.style.left=clamp(x,9,w-9)+"px";
        button.style.top=clamp(y,9,h-9)+"px";
        button.setAttribute("aria-valuenow",String(px(value)));
        button.setAttribute("aria-valuetext",format(value));
        button.title=label+" · "+format(value);
      }
    }
    function begin(event, grip) {
      if (!event.isPrimary || event.button!==0 || drag) return;
      const el=current();
      if (!el) return;
      event.preventDefault();
      clearSelection();
      grip.button.focus({preventScroll:true});
      const style=getComputedStyle(el);
      const start=grip.kind==="width"?widthOf(el,style):number(style[grip.prop]);
      const rect=el.getBoundingClientRect(), handle=grip.button.getBoundingClientRect();
      const tx=model.preview(model.keyOf(el));
      const nearMargin="margin"+grip.side;
      const startMargin=number(style[nearMargin]);
      const d={grip,tx,start,nearMargin,startMargin,id:event.pointerId,
        origin:grip.horizontal?event.clientX:event.clientY,delta:0,
        gripX:handle.left+handle.width/2,gripY:handle.top+handle.height/2,
        travel:1,compensate:false};
      if (grip.kind==="width") {
        d.reference=widthReference(el,tx);
        tx.show(widthPatch(start+(start>15?-8:8),d.reference));
        const probe=el.getBoundingClientRect(), side=grip.side.toLowerCase();
        const diff=probe.width-rect.width;
        if (Math.abs(diff)>.5) {
          const travel=Math.abs((probe[side]-rect[side])/diff);
          // Un bloc centré déplace chaque bord d’une demi-largeur. Si le
          // bord saisi est fixe, sa marge le déplace et maintient le bord opposé.
          if (travel<.12) d.compensate=true;
          else d.travel=clamp(travel,.2,1);
        }
        tx.show({});
      }
      drag=d;
      grip.button.dataset.dragging="";
      grip.button.setPointerCapture(event.pointerId);
      update(event);
    }
    function update(event) {
      if (!drag || drag.id!==event.pointerId) return;
      const d=drag, {grip}=d;
      const delta=(grip.horizontal?event.clientX:event.clientY)-d.origin;
      if (delta!==d.delta) {
        d.delta=delta;
        if (delta===0) d.tx.show({});
        else {
          let value=Math.round(d.start+delta*grip.sign/d.travel);
          if (grip.kind!=="margin") value=Math.max(grip.kind==="width"?1:0,value);
          const patch=grip.kind==="width"?widthPatch(value,d.reference):{[grip.prop]:value+"px"};
          if (d.compensate) patch[d.nearMargin]=px(d.startMargin+d.start-value)+"px";
          d.tx.show(patch);
        }
      }
      const el=current(),style=getComputedStyle(el);
      const value=grip.kind==="width"?widthOf(el,style):number(style[grip.prop]);
      badge.textContent=grip.label+" · "+format(value);
      badge.hidden=false;
      badge.style.left=clamp(event.clientX+14,4,document.documentElement.clientWidth-badge.offsetWidth-4)+"px";
      badge.style.top=clamp(event.clientY-badge.offsetHeight-12,4,innerHeight-badge.offsetHeight-4)+"px";
      onChange();
    }
    function finish(save) {
      if (!drag) return false;
      const {grip, tx, id}=drag;
      drag=null;
      delete grip.button.dataset.dragging;
      badge.hidden=true;
      tx.finish(save);
      if (grip.button.hasPointerCapture(id)) grip.button.releasePointerCapture(id);
      onChange();
      return true;
    }
    function nudge(e, grip) {
      if (drag || !["ArrowUp","ArrowDown","ArrowRight","ArrowLeft"].includes(e.key)) return;
      e.preventDefault();e.stopPropagation();
      const el=current(), style=getComputedStyle(el);
      const start=grip.kind==="width"?widthOf(el,style):number(style[grip.prop]);
      const direction=["ArrowUp","ArrowRight"].includes(e.key)?1:-1;
      const next=px(start+direction*(e.shiftKey?10:1));
      const value=grip.kind==="margin"?next:Math.max(grip.kind==="width"?1:0,next);
      const patch=grip.kind==="width"?widthForInput(el,value):{[grip.prop]:value+"px"};
      model.set(model.keyOf(el),patch);
      onChange();
    }
    layer.addEventListener("pointermove",update);
    layer.addEventListener("pointerup",e=>{if(drag?.id===e.pointerId){update(e);finish(true);}});
    for (const type of ["pointercancel","lostpointercapture"]) {
      layer.addEventListener(type,e=>{if(drag?.id===e.pointerId)finish(false);});
    }
    window.addEventListener("blur",()=>finish(false));
    window.addEventListener("pagehide",()=>finish(false));
    document.addEventListener("visibilitychange",()=>{if(document.hidden)finish(false);});
    return {draw, widthForInput, cancel:()=>finish(false), hide:()=>{finish(false);layer.hidden=true;}};
  };
})();
