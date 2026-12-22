(() => {
  "use strict";
  function parse(value) {
    if (typeof value !== "string") return null;
    const text = value.trim().toLowerCase();
    if (text === "transparent") return {r:0,g:0,b:0,a:0};
    if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(text)) {
      let hex = text.slice(1);
      if (hex.length < 5) hex = [...hex].map(c=>c+c).join("");
      const bytes = hex.match(/../g).map(v=>parseInt(v,16));
      return {r:bytes[0],g:bytes[1],b:bytes[2],a:(bytes[3]??255)/255};
    }
    const match = /^rgba?\(\s*([^()]+?)\s*\)$/.exec(text);
    if (!match) return null;
    let parts;
    if (match[1].includes(",")) parts = match[1].split(",").map(s=>s.trim());
    else {
      const [rgb,alpha,...extra] = match[1].split("/");
      parts = rgb.trim().split(/\s+/);
      if (parts.length!==3 || extra.length) return null;
      if (alpha!==undefined) parts.push(alpha.trim());
    }
    if (parts.length<3 || parts.length>4) return null;
    const channels=[];
    for (const [i,part] of parts.entries()) {
      if (!/^(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(part)) return null;
      const max=i===3?1:255, percent=part.endsWith("%"), n=parseFloat(part);
      if (!Number.isFinite(n) || n>(percent?100:max)) return null;
      const channel=percent?n*max/100:n;
      channels.push(i===3?channel:Math.round(channel));
    }
    const [r,g,b,a=1]=channels;
    return {r,g,b,a};
  }
  const precision=n=>Number(n.toFixed(6));
  const rgba=({r,g,b,a})=>"rgba("+[r,g,b,precision(a)].join(", ")+")";
  const hex=({r,g,b})=>"#"+[r,g,b].map(v=>v.toString(16).padStart(2,"0")).join("");
  function normalize(paint) {
    if (paint?.kind==="solid") {
      const color=parse(paint.color);
      return color?{kind:"solid",color:rgba(color)}:null;
    }
    if (paint?.kind!=="gradient" || !Number.isFinite(paint.angle) || Math.abs(paint.angle)>360 ||
      !Array.isArray(paint.stops) || paint.stops.length<2 || paint.stops.length>10 ||
      (paint.scope!==undefined && !["text","line"].includes(paint.scope))) return null;
    const stops=[];
    for (const stop of paint.stops) {
      const color=parse(stop?.color);
      if (!color || !Number.isFinite(stop.at) || stop.at<0 || stop.at>100) return null;
      stops.push({color:rgba(color),at:stop.at});
    }
    return {kind:"gradient",angle:paint.angle,scope:paint.scope??"text",stops};
  }
  function gradient(paint,angle=paint.angle,at=stop=>stop.at) {
    return "linear-gradient("+angle+"deg,"+[...paint.stops].sort((a,b)=>a.at-b.at)
      .map(stop=>stop.color+" "+precision(at(stop))+"%").join(",")+")";
  }
  function fromStyle(style) {
    if (!style.backgroundClip.includes("text") || !style.backgroundImage.startsWith("linear-gradient(")) return null;
    const matches=[...style.backgroundImage.matchAll(/(rgba?\([^)]+\))\s*([-\d.]+%)?/g)];
    const stops=matches.map(([,color,pos],i)=>({color,at:pos?parseFloat(pos):100*i/(matches.length-1)}));
    return normalize({kind:"gradient",angle:Number(style.backgroundImage.match(/(-?[\d.]+)deg/)?.[1]??180),stops});
  }
  function midpoint(left,right) {
    const l=parse(left),r=parse(right),a=(l.a+r.a)/2;
    const channel=k=>Math.round(a?(l[k]*l.a+r[k]*r.a)/(2*a):(l[k]+r[k])/2);
    return rgba({r:channel("r"),g:channel("g"),b:channel("b"),a});
  }
  window.couleursCoverView={parse,rgba,hex,normalize,gradient,fromStyle,midpoint};
})();
