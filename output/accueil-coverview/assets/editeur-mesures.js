(() => {
  "use strict";
  window.tracerEspacementsCoverView = function(layer, el) {
    const fragment=document.createDocumentFragment();
    const r=el.getBoundingClientRect(), s=getComputedStyle(el);
    const number=prop=>Number.parseFloat(s[prop])||0;
    function strip(kind,x,y,w,h,value,name){
      if(w<.4||h<.4||x>innerWidth||x+w<0||y>innerHeight||y+h<0)return;
      const box=document.createElement("div");
      box.className="measure "+kind;
      box.dataset.measure=name;
      Object.assign(box.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"});
      const label=document.createElement("small");
      label.textContent=(Math.round(value*10)/10).toLocaleString("fr-CH")+" px";
      const centre=(start,length,limit)=>(Math.max(0,start)+Math.min(limit,start+length))/2-start;
      const visibleHeight=Math.min(innerHeight,y+h)-Math.max(0,y);
      const offset=/Left$|Right$/.test(name)?Math.min(19,visibleHeight*.16)*(kind==="margin"?-1:1):0;
      label.style.left=centre(x,w,innerWidth)+"px";label.style.top=centre(y,h,innerHeight)+offset+"px";
      box.append(label);fragment.append(box);
    }
    const inset={
      x:r.left+number("borderLeftWidth"),y:r.top+number("borderTopWidth"),
      right:r.right-number("borderRightWidth"),bottom:r.bottom-number("borderBottomWidth")
    };
    for(const [kind,inner] of [["padding",true],["margin",false]]){
      const top=number(kind+"Top"),right=number(kind+"Right"),bottom=number(kind+"Bottom"),left=number(kind+"Left");
      const x=inner?inset.x:r.left,y=inner?inset.y:r.top;
      const endX=inner?inset.right:r.right,endY=inner?inset.bottom:r.bottom;
      const width=endX-x,height=endY-y;
      const sideY=inner?y+top:y,sideH=inner?height-top-bottom:height;
      strip(kind,x,inner?y:Math.min(y-top,y),width,Math.abs(top),top,kind+"Top");
      strip(kind,inner?endX-right:Math.min(endX,endX+right),sideY,Math.abs(right),sideH,right,kind+"Right");
      strip(kind,x,inner?endY-bottom:Math.min(endY,endY+bottom),width,Math.abs(bottom),bottom,kind+"Bottom");
      strip(kind,inner?x:Math.min(x-left,x),sideY,Math.abs(left),sideH,left,kind+"Left");
    }
    if (/grid|flex/.test(s.display)){
      const children=[...el.children].filter(node=>{
        const cs=getComputedStyle(node);return node.getClientRects().length && !["absolute","fixed"].includes(cs.position);
      }).map(node=>node.getBoundingClientRect());
      for(const axis of ["column","row"]){
        const horizontal=axis==="column";
        const distributed=(horizontal?s.justifyContent:s.alignContent).startsWith("space-");
        if(!number(axis+"Gap")&&!distributed)continue;
        const [start,end,crossStart,crossEnd]=horizontal?["left","right","top","bottom"]:["top","bottom","left","right"];
        for(const a of children){
          const b=children.filter(b=>b!==a && b[start]>a[end]+.4 && Math.min(a[crossEnd],b[crossEnd])-Math.max(a[crossStart],b[crossStart])>1)
            .sort((a,b)=>a[start]-b[start])[0];
          if(!b)continue;
          const gap=b[start]-a[end],lo=Math.max(a[crossStart],b[crossStart]),extent=Math.min(a[crossEnd],b[crossEnd])-lo;
          if(horizontal)strip("gap",a.right,lo,gap,extent,gap,"columnGap");
          else strip("gap",lo,a.bottom,extent,gap,gap,"rowGap");
        }
      }
    }
    layer.replaceChildren(fragment);
    return {rect:r,style:s,inset};
  };
})();
