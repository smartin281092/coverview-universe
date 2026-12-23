(async () => {
  "use strict";
  const params=new URLSearchParams(location.search);
  if(params.has("apercu"))return;
  const edition=["maree","atelier","optique"].find(name=>document.body.classList.contains(name))
    || (document.body.hasAttribute("data-site-editor") ? "site" : null);
  if(!edition)return;
  const script=src=>new Promise((resolve,reject)=>{
    const tag=document.createElement("script");tag.onload=resolve;tag.onerror=reject;tag.src="assets/"+src;document.head.append(tag);
  });
  const canvas=window.frameElement?.cvCanvas;
  await script("editeur-breakpoints.js");
  await script("catalogue-composants.js");
  await script("editeur-composants.js");
  if(!window.NitroUI)await script("nitro.js");
  if(document.body.hasAttribute("data-site-editor"))await window.cvEditorReady;
  const model=window.creerModeleCoverView(edition,canvas);
  const faces=window.CoverViewFontes, families=new Map(),byAlias=new Map();
  for(const face of faces){
    if(!families.has(face.family))families.set(face.family,[]);
    families.get(face.family).push(face);byAlias.set(face.alias,face);
  }
  const geom=window.tracerEspacementsCoverView;
  const host=document.createElement("aside");
  host.id="cv-editeur";host.setAttribute("aria-label","Éditeur de la maquette");
  document.body.append(host);
  const shadow=(canvas?.portal||host).attachShadow({mode:"open"});
  const overlay=canvas?host.attachShadow({mode:"open"}):shadow;
  const paths={
    screens:'<rect x="2" y="3.5" width="17" height="12" rx="2"/><path d="M10 16v4M6 20h7"/><rect x="14.5" y="9" width="7.5" height="12" rx="1.6" fill="var(--device-bg,#202226)"/><path d="M17.5 18.5H19"/>',
    components:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/><path d="M14 6h7m-3.5-3.5v7"/>',
    edit:'<path d="m4 20 4.5-1 11-11a2.6 2.6 0 0 0-3.7-3.7l-11 11L4 20Z"/><path d="m14 6 4 4"/>',
    text:'<path d="M4 8V4h16v4M12 4v16m-4 0h8" stroke-width="1.9"/>',
    type:'<path d="m2.5 18 5.4-13 5.3 13m-8.7-4.4h6.7m5-3c3.5-1.6 5.2-.6 5.2 1.6V18m0-4.6c-7.2-1-7.1 6.8-.4 3.1"/>',
    color:'<path d="M12 3C9.8 6.6 5 11.2 5 14.2a7 7 0 0 0 14 0C19 11.2 14.2 6.6 12 3Z"/><path d="M8 14a4 4 0 0 0 4 4"/>',
    blend:'<circle cx="8.5" cy="12" r="6.5"/><circle cx="15.5" cy="12" r="6.5"/><path d="M12 6.52a6.5 6.5 0 0 1 0 10.96 6.5 6.5 0 0 1 0-10.96Z" fill="currentColor" stroke="none"/>',
    space:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 7v10m10-10v10m-7-5h4m-4 0 1.4-1.4M10 12l1.4 1.4m2.6-1.4-1.4-1.4M14 12l-1.4 1.4"/>',
    undo:'<path d="M9 5 4 10l5 5m-5-5h9a6 6 0 0 1 6 6v2"/>',
    redo:'<path d="m15 5 5 5-5 5m5-5h-9a6 6 0 0 0-6 6v2"/>',
    file:'<path d="M5 3h10l4 4v14H5z"/><path d="M14 3v5h5M9 14l2 2 4-5"/>',
    eye:'<path d="M2 12s3.4-6.5 10-6.5S22 12 22 12s-3.4 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    span:'<path d="M7 5H4v14h3m10-14h3v14h-3m-8-7h6"/>',
    minus:'<path d="M5 12h14"/>'
  };
  const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
  const safe=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const icon=(name,label,action,cls="")=>'<button type="button" class="'+cls+'" data-action="'+action+'" aria-label="'+safe(label)+'" title="'+safe(label)+'">'+svg(name)+'</button>';
  shadow.innerHTML='<link rel="stylesheet" href="assets/editeur.css"><link rel="stylesheet" href="assets/editeur-composants.css"><div class="measure-layer" aria-hidden="true"></div><div class="bubble" role="toolbar" aria-label="Sélection de texte" hidden><button class="create" data-action="wrap">'+svg("span")+'Créer un span</button>'+icon("text","Modifier la sélection","selection-text")+icon("type","Police de la sélection","selection-type")+icon("color","Couleur de la sélection","selection-color")+'</div><section class="panel" aria-label="Inspecteur" hidden><div class="panel-head"><strong></strong>'+icon("close","Replier le panneau","fold","icon")+'</div><div class="context"><span></span><button data-action="whole">Texte entier</button><button data-action="parent">Parent ↑</button><button data-action="section">Section ↑</button></div><div class="pane"></div><p class="status" role="status"></p></section><div class="dock" role="toolbar" aria-label="Outils de maquette"></div><div class="notice" role="status" hidden></div><input type="file" accept=".json,application/json" aria-label="Fichier de réglages" hidden>';
  if(canvas){
    for(const link of shadow.querySelectorAll("link"))overlay.append(link.cloneNode());
    overlay.append(shadow.querySelector(".measure-layer"),shadow.querySelector(".bubble"));
  }
  if(document.body.classList.contains("orientation")&&!canvas){
    const localStyle=document.createElement("style");
    localStyle.textContent="@media(max-width:760px){.dock:has(.launch){bottom:calc(9px + env(safe-area-inset-bottom));left:17px;transform:none;}}";
    shadow.append(localStyle);
  }
  const $=q=>shadow.querySelector(q)||overlay.querySelector(q), dock=$(".dock"), panel=$(".panel"), pane=$(".pane"), bubble=$(".bubble"), measures=$(".measure-layer");
  const selection=()=>window.getSelection();
  const names={screens:"Breakpoints",components:"Composants",text:"Texte",type:"Typographie",color:"Couleur du texte",blend:"Fusion et opacité",space:"Espacements",file:"Brouillon local"};
  const titleKey=model.keyOf(document.querySelector(".hero h1,main h1")||document.querySelector("main"));
  let enabled=false,tool="type",showPanel=true,key=canvas?.key||titleKey,range=null,writing=null,frame=0,noticeTimer,filter="";
  let previousTool="space";
  const current=()=>model.nodes(key)[0];
  const grips=window.creerPoigneesCoverView(measures,model,current,()=>{schedule();status();},()=>clearRange(true));
  const labels={H1:"Titre H1",H2:"Titre H2",H3:"Titre H3",P:"Paragraphe",A:"Lien",BUTTON:"Bouton",SPAN:"Span",STRONG:"Accent",DIV:"Bloc",ARTICLE:"Carte",HEADER:"En-tête",SECTION:"Section",LI:"Élément de liste",BLOCKQUOTE:"Citation",FOOTER:"Pied de page"};
  function flash(message){
    const box=$(".notice");box.textContent=message;box.hidden=false;
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{box.hidden=true},2600);
  }
  function status(){
    $(".status").textContent=writing?"Entrée pour enregistrer · Échap pour annuler":model.persistent?"Enregistrement automatique dans ce navigateur":"Session en mémoire · Exportez vos réglages";
    if(enabled){
      dock.querySelector('[data-action="undo"]').disabled=!model.canUndo;
      dock.querySelector('[data-action="redo"]').disabled=!model.canRedo;
    }
  }
  function schedule(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;const el=current();
      if(enabled&&tool==="space"&&el){
        const box=geom(measures,el);
        grips.draw(el,box);
        if(showPanel)syncSpacingInputs(box);
      }else{measures.replaceChildren();grips.hide();}
      if(range&&!bubble.hidden)positionBubble();
    });
  }
  const sizeObserver=new ResizeObserver(schedule);
  function mark(){
    for(const el of document.querySelectorAll("[data-cv-picked],[data-cv-focusroot]")){el.removeAttribute("data-cv-picked");el.removeAttribute("data-cv-focusroot");}
    sizeObserver.disconnect();
    const el=current();
    if(enabled&&el){
      for(const item of model.nodes(key)){
        item.setAttribute("data-cv-picked","");
        const text=model.owner(item);
        if(text&&tool!=="space"&&tool!=="file"&&tool!=="blend")text.setAttribute("data-cv-focusroot","");
      }
      sizeObserver.observe(el);
    }
    schedule();
  }
  function target(newKey){
    if(!model.nodes(newKey).length)return;
    grips.cancel();
    key=spaceTarget(newKey);filter="";mark();renderPanel();
  }
  function spaceTarget(next){
    const parts=model.nodes(next);
    return tool==="space"&&parts.length>1?model.keyOf(model.owner(parts[0])):next;
  }
  function clearRange(remove=false){
    range=null;bubble.hidden=true;if(remove)selection()?.removeAllRanges();
  }
  function positionBubble(){
    if(!range)return;
    const rect=range.getBoundingClientRect();
    if(rect.bottom<0||rect.top>innerHeight){bubble.hidden=true;return;}
    const half=bubble.offsetWidth/2+6;
    bubble.style.left=Math.max(half,Math.min(innerWidth-half,rect.left+rect.width/2))+"px";
    bubble.style.top=Math.max(5,rect.top>bubble.offsetHeight+11?rect.top-bubble.offsetHeight-7:Math.min(innerHeight-bubble.offsetHeight-5,rect.bottom+7))+"px";
  }
  function readRange(){
    if(tool==="components"||writing||shadow.activeElement&&selection()?.isCollapsed)return;
    const sel=selection();
    if(!sel?.rangeCount||sel.isCollapsed||!sel.toString().trim()){clearRange();return;}
    const candidate=sel.getRangeAt(0);
    const element=n=>n.nodeType===1?n:n.parentElement;
    if(!model.area(element(candidate.startContainer))||!model.area(element(candidate.endContainer))){clearRange();return;}
    range=candidate.cloneRange();bubble.hidden=false;positionBubble();
  }
  function wrap(){
    if(!range)return false;
    const key=model.wrap(range);clearRange(true);
    if(!key)return false;
    setMode(true);target(key);return true;
  }
  function setMode(on,mode=tool){
    grips.cancel();
    if(writing)endWriting(true);
    enabled=on;tool=mode;showPanel=on;
    model.setView(model.limit,on);
    if(!on||mode==="space")clearRange(true);
    drawDock();mark();renderPanel();
  }
  function drawDock(){
    dock.innerHTML=enabled
      ?icon("screens","Breakpoints"+(model.limit?" · ≤ "+model.limit+" px":""),"screens")+icon("components","Composants","components")+icon("text","Texte","text")+icon("type","Typographie","type")+icon("color","Couleur et dégradé","color")+icon("blend","Fusion et opacité","blend")+icon("space","Espacements","space")+'<i class="sep"></i>'+icon("undo","Annuler","undo")+icon("redo","Rétablir","redo")+'<i class="sep"></i>'+icon("file","Brouillon, import et export","file")+icon("eye","Voir l’aperçu","preview")
      :'<button type="button" data-action="launch" class="launch" title="Éditer la maquette (Alt+E)">'+svg("edit")+'Éditer</button>';
    for(const b of dock.querySelectorAll("button"))if(b.dataset.action in names)b.setAttribute("aria-pressed",String(showPanel&&b.dataset.action===tool));
    if(enabled){
      if(model.limit)dock.querySelector('[data-action="screens"]').insertAdjacentHTML("beforeend","<span>"+model.limit+"</span>");
      const undo=$('[data-action="undo"]'),redo=$('[data-action="redo"]');
      undo.title="Annuler (Ctrl+Z)";
      undo.setAttribute("aria-keyshortcuts","Control+Z Meta+Z");
      redo.title="Rétablir (Ctrl+Y ou Ctrl+Maj+Z)";
      redo.setAttribute("aria-keyshortcuts","Control+Y Control+Shift+Z Meta+Shift+Z");
    }
    status();
  }
  const option=(v,label,selected)=>'<option value="'+safe(v)+'"'+(selected?" selected":"")+'>'+safe(label)+'</option>';
  const field=(name,label,value,extra="")=>'<label>'+label+'<input type="number" aria-label="'+label+'" data-prop="'+name+'" value="'+safe(value)+'" '+extra+'></label>';
  const action=(id,text)=>'<button type="button" class="action" data-action="'+id+'">'+text+'</button>';
  const rounded=n=>Number.isFinite(n)?Math.round(n*1000)/1000:"";
  function fontNow(cs) {
    const first=cs.fontFamily.split(",")[0].replace(/["']/g,"").trim();
    return byAlias.get(first)||closestFace(families.get(first)||[],+cs.fontWeight,cs.fontStyle);
  }
  function closestFace(list,weight,style){
    const score=f=>(f.style===style?0:1500)+(f.axis&&weight>=f.axis[0]&&weight<=f.axis[2]?0:Math.abs(f.weight-weight))+(f.cut==="Regular"||f.cut==="Variable"?0:.1);
    return [...list].sort((a,b)=>score(a)-score(b))[0];
  }
  const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const favorites=["La Belle Aurore","Kristi","Zeyada"];
  const handwriting=[...families.keys()].filter(name=>families.get(name)[0].origin?.startsWith("Manuscrites · "));
  const scripts=[...favorites.filter(name=>handwriting.includes(name)),...handwriting.filter(name=>!favorites.includes(name))];
  const otherFamilies=[...families.keys()].filter(name=>!handwriting.includes(name));
  function familyOptions(active){
    const query=norm(filter.trim());
    const match=name=>norm(name).includes(query);
    const handwritten=scripts.filter(name=>match(name)||(query.length>=3&&norm(families.get(name)[0].origin).includes(query)));
    const other=otherFamilies.filter(match);
    const group=(label,names)=>names.length?'<optgroup label="'+label+'">'+names.map(name=>option(name,name,name===active)).join("")+'</optgroup>':"";
    return option("",handwritten.length+other.length?"Choisir une famille":"Aucune famille trouvée",!handwritten.includes(active)&&!other.includes(active))+
      group("Manuscrites",handwritten)+group("Autres familles",other);
  }
  function typePanel(el){
    const cs=getComputedStyle(el),face=fontNow(cs),family=face?.family;
    const baseSize=parseFloat(cs.fontSize),line=cs.lineHeight==="normal"?"":rounded(parseFloat(cs.lineHeight)/baseSize);
    const tracking=cs.letterSpacing==="normal"?0:rounded(parseFloat(cs.letterSpacing));
    return '<label>Rechercher une police<input type="search" data-role="filter" placeholder="Manuscrites, Kristi, Princesa…" value="'+safe(filter)+'"></label><label>Famille<select data-role="family">'+familyOptions(family)+'</select></label><label>Variante<select data-role="face">'+(families.get(family)||[]).map(f=>option(f.alias,f.cut,face===f)).join("")+'</select></label><div class="fields">'+field("fontSize","Corps (px)",rounded(baseSize),'min="1" step="0.5"')+field("letterSpacing","Approche (px)",tracking,'step="0.1"')+'</div><div class="fields">'+field("lineHeight","Interligne (×)",line,'min="0.05" step="0.01" placeholder="Auto"')+'<label>Casse<select data-prop="textTransform">'+[["none","D’origine"],["uppercase","MAJUSCULES"],["lowercase","minuscules"],["capitalize","Initiales majuscules"]].map(([k,v])=>option(k,v,cs.textTransform===k)).join("")+'</select></label></div>'+(face?.axis?field("fontWeight","Graisse variable",cs.fontWeight,'min="'+face.axis[0]+'" max="'+face.axis[2]+'" step="1"'):"")+'<div class="buts">'+action("write","Modifier le texte")+action("reset-type","Typographie d’origine")+'</div>';
  }
  const colorTools=window.couleursCoverView;
  function paintNow(el){
    let first;
    for(let node=el;node;node=node.parentElement){
      const cs=getComputedStyle(node);
      const stored=model.settings[model.keyOf(node)]?.paint;
      if(stored && (node===el || stored.kind==="gradient"))return structuredClone(stored);
      const grad=model.inkSource(node)||colorTools.fromStyle(cs);
      if(grad)return structuredClone(grad);
      const fill=colorTools.parse(cs.webkitTextFillColor)||colorTools.parse(cs.color);
      first??=fill;
      if(fill?.a>0 || stored)break;
    }
    return {kind:"solid",color:colorTools.rgba(first||{r:85,g:85,b:85,a:1})};
  }
  function updateRamp(p){
    const track=$(".ramp-track");if(!track)return;
    track.querySelector(".bar").style.setProperty("--ramp",colorTools.gradient(p,90));
    for(const [i,s] of p.stops.entries()){
      const thumb=track.querySelector('[data-handle="'+i+'"]');
      if(!thumb)continue;
      thumb.style.left=s.at+"%";thumb.style.setProperty("--dot",s.color);thumb.setAttribute("aria-valuenow",s.at);
    }
  }
  function colorFields(value,index){
    const part=colorTools.parse(value),hex=colorTools.hex(part),alpha=rounded(part.a*100);
    const suffix=index===undefined?"":" du point "+(index+1),rgbaLabel=index===undefined?"Couleur RGBA":"RGBA"+suffix;
    const opacity="Opacité"+suffix+" (%)";
    return '<div class="paint-fields" data-color-fields style="--tone:'+value+';--opaque:'+hex+'">'+
      '<div class="color-row"><span class="paint-chip"><input type="color" data-role="color-picker" aria-label="'+(index===undefined?"Choisir la couleur":"Couleur"+suffix)+'" value="'+hex+'"></span>'+
      '<input type="text" data-role="rgba" aria-label="'+rgbaLabel+'" title="'+rgbaLabel+'" spellcheck="false" autocomplete="off" value="'+value+'"></div>'+
      '<div class="alpha-row"><span>Opacité</span><input type="range" data-role="alpha" aria-label="'+opacity+'" min="0" max="100" step="0.1" value="'+alpha+'">'+
      '<label class="percent"><input type="number" data-role="alpha" aria-label="'+opacity+'" min="0" max="100" step="any" value="'+alpha+'"><span>%</span></label></div></div>';
  }
  function syncColorFields(group,c,active){
    const rgba=colorTools.rgba(c),hex=colorTools.hex(c),alpha=rounded(c.a*100);
    group.style.setProperty("--tone",rgba);group.style.setProperty("--opaque",hex);
    for(const input of group.querySelectorAll("input")){
      if(input===active)continue;
      input.value=input.dataset.role==="rgba"?rgba:input.type==="color"?hex:alpha;
    }
  }
  function colors(el){
    const p=paintNow(el),grad=p.kind==="gradient";
    let html='<label>Remplissage<select data-role="paint-kind">'+option("solid","Couleur unie",!grad)+option("gradient","Dégradé linéaire",grad)+'</select></label>';
    if(grad){
      html+='<label>Appliquer le dégradé<select data-role="gradient-scope">'+option("text","Texte entier",p.scope!=="line")+option("line","Chaque ligne",p.scope==="line")+'</select></label>';
      const handles=p.stops.map((s,i)=>'<button type="button" class="handle" role="slider" aria-label="Déplacer le point '+(i+1)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+s.at+'" data-handle="'+i+'" style="left:'+s.at+'%;--dot:'+s.color+'"></button>').join("");
      html+='<div class="ramp-track"><div class="bar" aria-label="Répartition des couleurs" style="--ramp:'+colorTools.gradient(p,90)+'"></div>'+handles+'</div>'+field("angle","Angle (°)",p.angle,'min="-360" max="360" step="1"')+'<div class="stops">';
      for(const [i,s] of p.stops.entries()){
        html+='<div class="stop" data-stop="'+i+'"><div class="stop-head"><strong>Point '+(i+1)+'</strong><label>Position <input type="number" min="0" max="100" step="1" data-role="stop-at" aria-label="Position du point '+(i+1)+' (%)" value="'+s.at+'"> %</label><button class="icon" data-action="remove-stop" aria-label="Retirer le point '+(i+1)+'"'+(p.stops.length===2?' disabled':'')+'>'+svg("minus")+'</button></div>'+colorFields(s.color,i)+'</div>';
      }
      html+='</div>'+(p.stops.length<10?action("add-stop","Ajouter un point"):"");
    }else html+=colorFields(p.color);
    return html+'<div class="buts">'+action("reset-color","Couleur d’origine")+'</div>';
  }
  function blendPanel(el){
    const cs=getComputedStyle(el),percent=rounded(Number(cs.opacity)*100);
    const choices=[...model.blendModes].map(([v,label])=>option(v,label,cs.mixBlendMode===v)).join("");
    const attrs='data-role="blend-opacity" min="0" max="100" step="0.1" value="'+percent+'"';
    return '<label>Mode de fusion<select data-role="blend-mode">'+choices+'</select></label>'+
      '<div class="alpha-row blend-opacity"><span>Opacité</span><input type="range" aria-label="Opacité de l’élément" '+attrs+'>'+
      '<label class="percent"><input type="number" aria-label="Opacité en pourcentage" '+attrs+'><span>%</span></label></div>'+
      '<div class="buts">'+action("print-photo","Impression papier")+action("no-blend","Sans effet")+'</div>'+
      '<p class="quiet">Le mode Produit laisse apparaître le grain du papier dans les zones claires. Baissez l’opacité pour éclaircir les ombres.</p>'+
      '<div class="buts">'+action("reset-blend","Fusion d’origine")+'</div>';
  }
  function keepImageVisible(el){
    requestAnimationFrame(()=>{
      if(panel.hidden||tool!=="blend"||current()!==el)return;
      const photo=el.getBoundingClientRect(),box=panel.getBoundingClientRect();
      if(photo.right<=box.left||photo.left>=box.right||photo.bottom<=box.top-12||photo.top>=box.bottom)return;
      const top=Math.max(12,(box.top-photo.height)/2);
      window.scrollBy({top:photo.top-top,behavior:"instant"});
    });
  }
  const sides=[["Top","Haut"],["Right","Droite"],["Bottom","Bas"],["Left","Gauche"]];
  function spaces(el){
    const cs=getComputedStyle(el);
    let html='<p class="quiet">Cliquez sur un élément puis tirez une poignée sur la maquette.</p><div class="grip-legend"><span><i class="key-width"></i>Largeur</span><span><i class="key-padding"></i>Padding</span><span><i class="key-margin"></i>Marge</span></div>'+
      field("width","Largeur (px)",rounded(parseFloat(cs.width)||el.getBoundingClientRect().width),'min="1" step="any"');
    for(const [property,label] of [["padding","Padding · intérieur"],["margin","Marge · extérieur"]]){
      html+='<fieldset><legend><i class="swatch '+property+'"></i>'+label+'</legend><div class="edges">';
      for(const [side,title] of sides){
        const prop=property+side;
        html+='<label>'+title+'<input type="number" data-prop="'+prop+'" aria-label="'+(property==="margin"?"Marge":"Padding")+' '+title.toLowerCase()+'" step="1" '+(property==="padding"?'min="0" ':"")+'value="'+rounded(parseFloat(cs[prop]))+'"></label>';
      }
      html+='</div></fieldset>';
    }
    if(/grid|flex/.test(cs.display))html+='<fieldset><legend><i class="swatch gap"></i>Intervalle entre éléments</legend><div class="fields">'+field("columnGap","Colonnes (px)",rounded(parseFloat(cs.columnGap)),'min="0" step="1" placeholder="0"')+field("rowGap","Rangées (px)",rounded(parseFloat(cs.rowGap)),'min="0" step="1" placeholder="0"')+'</div></fieldset>';
    return html+'<div class="buts">'+action("reset-space","Espacements d’origine")+'</div>';
  }
  function syncSpacingInputs(box){
    for(const input of pane.querySelectorAll("input[data-prop]")){
      if(input===shadow.activeElement)continue;
      const prop=input.dataset.prop;
      const value=prop==="width"?(parseFloat(box.style.width)||box.rect.width):parseFloat(box.style[prop]);
      const display=String(rounded(value));
      if(input.value!==display)input.value=display;
    }
  }
  // Modifier uniquement le texte. Les liens, accents, icônes et ancres
  // restent de vrais nœuds de la maquette, y compris dans les blocs déposés.
  const hasEmbeddedContent=el=>!!el.querySelector("a,button,img,picture,svg,canvas,input,video,audio,[aria-hidden=true]");
  const skipText="svg,canvas,video,audio,picture,select,textarea,output,script,style,template,[hidden],[aria-hidden=true],.arrow,[data-motion],[data-close]";
  function textRuns(el){
    const parts=[];
    function scan(parent){
      let run=[];
      const flush=()=>{
        if(run.length){
          const value=run.map(n=>n.nodeType===3?n.data:"\n").join("");
          if(value.trim()||run.some(n=>n.nodeType===3&&n.data===""))parts.push({nodes:run,value});
          run=[];
        }
      };
      for(const node of parent.childNodes){
        if(node.nodeType===3){run.push(node);continue;}
        if(node.nodeType!==1)continue;
        if(node.localName==="br"&&(!node.dataset.cvId||(run.length&&node.nextSibling?.nodeType===3))){run.push(node);continue;}
        flush();
        if(!node.matches(skipText)&&model.area(node))scan(node);
      }
      flush();
    }
    if(model.owner(el)&&!el.matches(skipText+",main,section,nav,header,footer,form,article,ul,ol,figure,dialog")&&!el.querySelector("section,article,ul,figure,header,form,div"))scan(el);
    return parts;
  }
  function textPanel(el){
    const parts=textRuns(el);
    pane.innerHTML='<p class="quiet">Cliquez sur un titre, un paragraphe ou un bouton dans la maquette. Le texte est commun à toutes les tailles d’écran.</p>';
    if(!parts.length)return;
    const block=model.owner(el);
    const fields=document.createElement("div");fields.className="copy-fields";
    if(parts.length>1)fields.innerHTML='<p class="quiet">Chaque passage conserve sa mise en forme.</p>';
    parts.forEach((part,i)=>{
      const label=document.createElement("label"),input=document.createElement("textarea");
      const start=part.value.match(/^\s*/)[0],end=part.value.match(/\s*$/)[0];
      input.value=part.value.trim();input.spellcheck=true;input.lang="fr";input.dataset.copy=String(i);
      input.rows=Math.min(7,Math.max(1,input.value.split("\n").reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/39)),0)));
      label.append(parts.length>1?"Passage "+(i+1):"Texte",input);fields.append(label);
      let group;
      input.addEventListener("focus",()=>{group="texte-"+crypto.randomUUID()});
      input.addEventListener("input",()=>{
        if(!part.nodes[0].isConnected)return;
        model.remember(block);
        const before=JSON.stringify(model.contents(block));
        const next=[];
        (start+input.value+end).split("\n").forEach((line,index)=>{
          if(index)next.push(document.createElement("br"));
          next.push(document.createTextNode(line));
        });
        part.nodes[0].before(...next);
        for(const node of part.nodes)node.remove();
        part.nodes=next;
        model.written(block,before,group);status();schedule();
      });
    });
    pane.append(fields);
    if(!hasEmbeddedContent(el)){
      pane.insertAdjacentHTML("beforeend",'<div class="buts">'+action("write","Modifier sur la page")+'</div>');
    }
  }
  function renderPanel(){
    panel.hidden=!enabled||!showPanel;
    const building=enabled&&showPanel&&tool==="components";
    panel.classList.toggle("components",building);
    library.active(building);
    if(panel.hidden)return;
    let el=current();if(!el){key=titleKey;el=current();}
    $(".panel-head strong").textContent=names[tool]+(model.limit?" · ≤ "+model.limit+" px":"");
    const nearSection=el.closest("section[id],dialog[id],footer");
    $(".context span").textContent=(el.matches("img")?"Image":labels[el.tagName]||el.tagName.toLowerCase())+" · "+(nearSection?.dataset.section||nearSection?.id||edition);
    $(".context").hidden=tool==="file"||tool==="screens"||building;
    if(tool==="screens"){screens.draw();status();return;}
    if(building){library.draw(el);status();return;}
    $('[data-action="whole"]').hidden=el===model.owner(el)||el.matches("img");
    $('[data-action="parent"]').disabled=!el.parentElement?.dataset.cvId;
    $('[data-action="section"]').hidden=tool!=="space"||el===nearSection||!nearSection;
    if(tool==="text")textPanel(el);
    if(tool==="type"){
      pane.innerHTML=typePanel(el);
      if(el.dataset.cvSpan)pane.querySelector(".buts").insertAdjacentHTML("beforeend",action("unwrap","Retirer le span"));
    }
    if(tool==="color")pane.innerHTML=colors(el);
    if(tool==="blend"){
      pane.innerHTML=blendPanel(el);
      if(el.matches("img"))keepImageVisible(el);
    }
    if(tool==="space")pane.innerHTML=spaces(el);
    if(tool==="file"){
      pane.innerHTML='<p class="quiet">Les essais sont enregistrés pour cette maquette dans ce navigateur. Le fichier de réglages permet de les retrouver ailleurs ou de conserver plusieurs versions.</p><div class="buts"><a class="action" data-export>Exporter les réglages</a>'+action("import","Importer des réglages")+'</div><div class="buts">'+action("reset-all","Revenir à la maquette d’origine")+'</div>';
      const file=pane.querySelector("[data-export]");
      file.download="coverview-"+edition+"-reglages.json";
      file.href="data:application/json;charset=utf-8,"+encodeURIComponent(model.export());
    }
    status();
  }
  function apply(patch,group){
    grips.cancel();
    if(range && tool!=="space")wrap();
    const el=current(),cs=el&&getComputedStyle(el);
    if(patch.paint?.kind==="gradient"&&el?.matches("button,a,summary")&&!cs.backgroundClip.includes("text")&&cs.backgroundImage!=="none"){
      const text=document.createRange();text.selectNodeContents(el);
      const span=model.wrap(text);if(span)target(span);
    }
    model.set(key,patch,group?key+":"+group:null);status();schedule();
    document.fonts.ready.then(schedule);
  }
  function selectFace(face){
    if(!face)return;
    const w=+getComputedStyle(current()).fontWeight;
    apply({fontFamily:face.alias,fontStyle:face.style,fontWeight:String(face.axis?Math.min(face.axis[2],Math.max(face.axis[0],w)):face.weight)});
    filter="";renderPanel();$('[data-role="face"]')?.focus({preventScroll:true});
  }
  function editColor(input,commit=false){
    const group=input.closest("[data-color-fields]"),stop=group.closest("[data-stop]");
    const paint=paintNow(current()),target=stop?paint.stops[+stop.dataset.stop]:paint;
    const old=colorTools.parse(target.color),role=input.dataset.role;
    let next;
    if(role==="rgba"){
      const text=input.value.trim();
      next=colorTools.parse(commit && /^[\da-f]{3,8}$/i.test(text)?"#"+text:text);
    }else if(role==="color-picker"){
      next={...colorTools.parse(input.value),a:old.a};
    }else if(input.value!=="" && input.validity.valid){
      next={...old,a:Number(input.value)/100};
    }
    if(!next){
      if(commit){
        syncColorFields(group,old);
        flash(role==="rgba"?"Exemple de couleur : rgba(40, 60, 80, 0.5)":"L’opacité va de 0 à 100 %.");
      }
      return;
    }
    target.color=colorTools.rgba(next);
    apply({paint},"paint-"+(stop?.dataset.stop??"solid")+"-"+role);
    syncColorFields(group,next,commit?null:input);
    if(stop)updateRamp(paint);
  }
  function updateInput(input){
    const prop=input.dataset.prop,role=input.dataset.role;
    if(role==="blend-mode"){apply({mixBlendMode:input.value});return;}
    if(role==="blend-opacity"){
      if(!input.value||!input.validity.valid)return;
      apply({opacity:String(Math.round(input.valueAsNumber*10)/1000)},"blend-opacity");
      for(const control of pane.querySelectorAll('[data-role="blend-opacity"]')){
        if(control!==input)control.value=input.value;
      }
      return;
    }
    if(role==="filter"){
      filter=input.value;const family=fontNow(getComputedStyle(current()))?.family;
      $('[data-role="family"]').innerHTML=familyOptions(family);return;
    }
    if(role==="family"){selectFace(closestFace(families.get(input.value)||[],+getComputedStyle(current()).fontWeight,getComputedStyle(current()).fontStyle));return;}
    if(role==="face"){selectFace(byAlias.get(input.value));return;}
    if(role==="paint-kind"){
      const old=paintNow(current());
      const first=old.color||old.stops[0].color,c=colorTools.parse(first);
      const grey=colorTools.hex(c)==="#a6a6a6"?255:166;
      const last=colorTools.rgba({r:grey,g:grey,b:grey,a:c.a});
      const p=input.value==="solid"?{kind:"solid",color:first}:{kind:"gradient",angle:180,scope:"text",stops:[{color:first,at:0},{color:last,at:100}]};
      apply({paint:p});renderPanel();return;
    }
    if(input.closest("[data-color-fields]")){editColor(input);return;}
    if(role==="gradient-scope"||prop==="angle"||role==="stop-at"){
      const p=paintNow(current());
      const index=input.closest("[data-stop]")?.dataset.stop;
      if(role==="gradient-scope")p.scope=input.value;
      else if(!input.value||!input.validity.valid)return;
      else if(prop==="angle")p.angle=+input.value;else p.stops[+index].at=+input.value;
      apply({paint:p},role==="gradient-scope"?null:"paint-"+(prop||role)+(index??""));updateRamp(p);return;
    }
    if(!prop)return;
    if(prop==="textTransform"){apply({[prop]:input.value});return;}
    if(!input.value||input.validity.badInput||input.validity.rangeUnderflow||input.validity.rangeOverflow)return;
    if(prop==="width"){apply(grips.widthForInput(current(),+input.value),prop);return;}
    const unit=["lineHeight","fontWeight"].includes(prop)?"":"px";
    apply({[prop]:String(+input.value)+unit},prop);
  }
  shadow.addEventListener("input",e=>{if(e.target.matches("input:not([type=file])"))updateInput(e.target);});
  function moveStop(thumb,position){
    const p=paintNow(current()),i=+thumb.dataset.handle;
    if(p.kind!=="gradient"||!p.stops[i])return;
    p.stops[i].at=Math.max(0,Math.min(100,Math.round(position)));
    apply({paint:p},"handle-"+i);updateRamp(p);
    const input=$('.stop[data-stop="'+i+'"] [data-role=stop-at]');if(input)input.value=p.stops[i].at;
  }
  shadow.addEventListener("pointerdown",e=>{
    const thumb=e.target.closest("[data-handle]");if(thumb){e.preventDefault();thumb.focus();thumb.setPointerCapture(e.pointerId);}
  });
  shadow.addEventListener("pointermove",e=>{
    const thumb=e.target.closest("[data-handle]");if(!thumb||!thumb.hasPointerCapture(e.pointerId))return;
    const r=thumb.parentElement.getBoundingClientRect();moveStop(thumb,(e.clientX-r.left)*100/r.width);
  });
  shadow.addEventListener("keydown",e=>{
    const thumb=e.target.closest("[data-handle]");if(!thumb)return;
    const n=+thumb.getAttribute("aria-valuenow"),step=e.shiftKey?10:1;
    const positions={ArrowLeft:n-step,ArrowDown:n-step,ArrowRight:n+step,ArrowUp:n+step,Home:0,End:100};
    if(e.key in positions){e.preventDefault();moveStop(thumb,positions[e.key]);}
  });
  shadow.addEventListener("change",async e=>{
    const input=e.target;
    if(input.matches("select"))updateInput(input);
    if(input.dataset.role==="blend-opacity"&&(!input.value||!input.validity.valid)){
      input.value=rounded(Number(getComputedStyle(current()).opacity)*100);
    }
    if(input.closest("[data-color-fields]"))editColor(input,true);
    if(input.type==="file"&&input.files[0]){
      try{
        const f=input.files[0];if(f.size>5_000_000)throw Error("Fichier trop volumineux.");
        const draft=JSON.parse(await f.text());grips.cancel();model.import(draft);target(titleKey);drawDock();flash("Réglages importés");
      }catch(error){flash(error.message||"Fichier illisible");}
      input.value="";
    }
  });
  function startWriting(){
    let el=current();if(!el)return;
    const block=model.owner(el);
    if(!textRuns(el).length){flash("Cliquez sur un titre, un bouton ou un paragraphe.");return;}
    if(hasEmbeddedContent(el)){
      if(tool!=="text")switchTool("text");
      pane.querySelector("textarea")?.focus({preventScroll:true});return;
    }
    clearRange(true);model.remember(block);writing={el,block,before:JSON.stringify(model.contents(block))};
    el.setAttribute("contenteditable","true");el.focus({preventScroll:true});
    const r=document.createRange();r.selectNodeContents(el);selection().removeAllRanges();selection().addRange(r);
    status();
  }
  function endWriting(save){
    if(!writing)return;const {el,block,before}=writing;writing=null;el.removeAttribute("contenteditable");clearRange(true);
    if(save)model.written(block,before);
    else {model.restoreContents(block,JSON.parse(before));model.refresh();}
    if(!current())key=model.keyOf(block);mark();renderPanel();status();
  }
  function insertPlain(text){
    const sel=selection();if(!sel?.rangeCount)return;
    const r=sel.getRangeAt(0);if(!writing.el.contains(r.commonAncestorContainer))return;
    const part=document.createDocumentFragment();
    text.replace(/\r\n?/g,"\n").split("\n").forEach((line,i)=>{if(i)part.append(document.createElement("br"));if(line)part.append(document.createTextNode(line));});
    const last=part.lastChild;if(!last)return;
    r.deleteContents();r.insertNode(part);r.setStartAfter(last);r.collapse(true);sel.removeAllRanges();sel.addRange(r);
  }
  function switchTool(next){
    grips.cancel();
    if(next==="screens"&&tool!=="screens")previousTool=["space","text","type","color","blend","components"].includes(tool)?tool:"space";
    if(next==="text"||next==="space"||next==="blend"||next==="components"||next==="screens")clearRange(true);
    if(range&&(next==="type"||next==="color")){wrap();tool=next;showPanel=true;}
    else{showPanel=tool===next?!showPanel:true;tool=next;}
    if(tool==="space")key=spaceTarget(key);
    if(tool==="type"||tool==="color")filter="";
    drawDock();mark();renderPanel();
  }
  function revert(back){
    // Valider le champ avant de restaurer l’état. Sinon le changement RGBA
    // déclenché à la fermeture du champ réapplique la couleur annulée.
    if(shadow.activeElement?.matches("input"))shadow.activeElement.blur();
    if(grips.cancel()||!(back?model.canUndo:model.canRedo))return;
    const fallback=model.keyOf(model.owner(current()));
    clearRange(true);model.history(back);if(!current())key=model.nodes(fallback).length?fallback:titleKey;
    drawDock();mark();renderPanel();
  }
  // Garder la plage du document pendant un clic sur les commandes contextuelles.
  overlay.addEventListener("mousedown",e=>{if(e.target.closest(".bubble button"))e.preventDefault();});
  const actionClick=e=>{
    const button=e.target.closest("[data-action]");if(!button||button.disabled)return;
    const a=button.dataset.action;
    if(a==="launch"){setMode(true,"type");if(e.detail===0)$('[data-role="filter"]')?.focus({preventScroll:true});return;}
    if(a==="preview"){setMode(false);return;}
    if(a==="fold"){showPanel=false;drawDock();renderPanel();return;}
    if(a==="wrap"||a.startsWith("selection-")){if(wrap()){tool=a==="selection-color"?"color":a==="selection-text"?"text":"type";drawDock();renderPanel();}return;}
    if(a in names){switchTool(a);return;}
    if(a==="undo"||a==="redo"){revert(a==="undo");return;}
    if(a==="parent"||a==="section"||a==="whole"){
      const el=current(),next=a==="parent"?el.parentElement:a==="whole"?model.owner(el):el.closest("section[id],dialog[id],footer");
      target(model.keyOf(next));return;
    }
    if(a==="write"){startWriting();return;}
    if(a==="print-photo"||a==="no-blend"||a==="reset-blend"){
      const patch=a==="print-photo"?{mixBlendMode:"multiply",opacity:"0.93"}
        :a==="no-blend"?{mixBlendMode:"normal",opacity:"1"}:{mixBlendMode:null,opacity:null};
      apply(patch);renderPanel();return;
    }
    if(a==="unwrap"){
      const block=model.keyOf(model.owner(current()));model.unwrap(key);target(block);drawDock();return;
    }
    if(a==="import"){$("input[type=file]").click();return;}
    if(a==="reset-all"){grips.cancel();model.reset();target(titleKey);drawDock();flash("Maquette d’origine · Annuler pour revenir");return;}
    if(a==="add-stop"||a==="remove-stop"){
      const p=paintNow(current());if(p.kind!=="gradient")return;
      if(a==="remove-stop")p.stops.splice(+button.closest("[data-stop]").dataset.stop,1);
      else{
        const sorted=[...p.stops].sort((a,b)=>a.at-b.at);
        let i=0;for(let j=1;j<sorted.length-1;j++)if(sorted[j+1].at-sorted[j].at>sorted[i+1].at-sorted[i].at)i=j;
        const a=sorted[i],b=sorted[i+1];
        p.stops.push({color:colorTools.midpoint(a.color,b.color),at:Math.round((a.at+b.at)/2)});p.stops.sort((a,b)=>a.at-b.at);
      }
      apply({paint:p});renderPanel();return;
    }
    if(a.startsWith("reset-")){
      const props=a==="reset-type"?["fontFamily","fontStyle","fontWeight","fontSize","letterSpacing","lineHeight","textTransform"]:a==="reset-color"?["paint"]:["width","maxWidth",...sides.flatMap(([s])=>["padding"+s,"margin"+s]),"rowGap","columnGap"];
      apply(Object.fromEntries(props.map(p=>[p,null])));renderPanel();
    }
  };
  shadow.addEventListener("click",actionClick);
  if(overlay!==shadow)overlay.addEventListener("click",actionClick);
  document.addEventListener("selectionchange",readRange);
  document.addEventListener("pointerup",e=>{if(!e.composedPath().includes(host)&&!writing)requestAnimationFrame(readRange);});
  document.addEventListener("contextmenu",e=>{if(e.composedPath().includes(host))return;readRange();if(range)e.preventDefault();});
  document.addEventListener("click",e=>{
    if(e.composedPath().includes(host)||!enabled||!model.area(e.target))return;
    if(writing){if(writing.el.contains(e.target)){e.stopImmediatePropagation();if(e.target.closest("a,button,summary"))e.preventDefault();}return;}
    e.preventDefault();e.stopImmediatePropagation();
    if(tool==="components"&&showPanel){clearRange(true);library.pick(e.target);return;}
    if(e.target.matches("img")&&tool!=="space"){
      clearRange(true);tool="blend";showPanel=true;drawDock();target(model.keyOf(e.target));return;
    }
    if(!selection()?.isCollapsed){readRange();return;}
    if(tool==="blend"&&current()?.matches("img")){tool="type";drawDock();}
    clearRange();const el=e.target,block=model.owner(el);
    const next=tool==="space"?el.closest("[data-cv-id],[data-cv-span]"):el.closest("[data-cv-span],span,strong,em,small")||block;
    if(next){
      if(tool==="text"&&!showPanel){showPanel=true;drawDock();}
      target(model.keyOf(next));
    }
  },true);
  function keys(e){
    if(screens.open||e.isComposing||e.defaultPrevented)return;
    if(enabled&&!writing&&screens.shortcut(e))return;
    if(e.key==="Escape"&&grips.cancel()){e.preventDefault();e.stopImmediatePropagation();return;}
    if(writing){
      if(e.key==="Escape"||(e.key==="Enter"&&!e.shiftKey)){e.preventDefault();e.stopImmediatePropagation();endWriting(e.key==="Enter");}
      else if(e.key==="Enter"&&e.shiftKey){e.preventDefault();insertPlain("\n");}
      return;
    }
    if(e.altKey&&!e.ctrlKey&&!e.metaKey&&e.code==="KeyE"){
      e.preventDefault();setMode(!enabled,"type");(enabled?$('[data-role="filter"]'):dock.querySelector("button"))?.focus({preventScroll:true});return;
    }
    if(e.key==="Escape"&&!bubble.hidden){e.preventDefault();clearRange(true);return;}
    if(!enabled)return;
    if(e.key==="Escape"&&!e.target.closest("dialog")){e.preventDefault();setMode(false);return;}
    if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
    const letter=e.key.toLowerCase();
    if(letter!=="z"&&letter!=="y")return;
    // Les réglages modifient la maquette en direct. La recherche et les
    // champs du site conservent leur propre historique de saisie.
    const source=e.composedPath()[0];
    if(source.matches?.('[data-role="filter"],[data-search],[data-name],.bp-form input')||source.isContentEditable)return;
    if(source.getRootNode()!==shadow&&source.matches?.("input,select,textarea"))return;
    e.preventDefault();
    revert(letter==="z"&&!e.shiftKey);
  }
  document.addEventListener("keydown",keys,true);
  document.addEventListener("paste",e=>{if(writing){e.preventDefault();insertPlain(e.clipboardData.getData("text/plain"));}});
  document.addEventListener("drop",e=>{if(writing){e.preventDefault();insertPlain(e.dataTransfer.getData("text/plain"));}});
  document.addEventListener("beforeinput",e=>{if(writing&&e.inputType.startsWith("format"))e.preventDefault();});
  document.addEventListener("focusout",e=>{if(writing&&e.target===writing.el)endWriting(true);});
  window.addEventListener("pagehide",()=>{if(writing)endWriting(true);});
  window.addEventListener("scroll",schedule,{passive:true,capture:true});window.addEventListener("resize",schedule);
  document.fonts.addEventListener("loadingdone",schedule);
  new MutationObserver(()=>{
    const parent=document.querySelector("dialog[open]")||document.body;
    if(host.parentNode!==parent)parent.append(host);
    schedule();
  }).observe(document.body,{attributes:true,attributeFilter:["open"],subtree:true});
  const library=window.cvLibrary({model,shadow,overlay,panel,pane,host,flash,current,safe,
    select(el){if(el)key=model.keyOf(el);mark();renderPanel();status()},
    refresh(){mark();renderPanel();status()},editText(el){tool="text";showPanel=true;drawDock();target(model.keyOf(el))}
  });
  function selectedState(){
    grips.cancel();if(writing)endWriting(true);clearRange(true);
    return {key,tool:tool==="screens"?previousTool:tool,session:model.session()};
  }
  function reveal(){
    requestAnimationFrame(()=>{
      const el=current();if(!el)return;
      const b=el.getBoundingClientRect();
      if(b.bottom<48||b.top>innerHeight-70)el.scrollIntoView({block:"center",behavior:"instant"});
      schedule();
    });
  }
  const screens=window.cvBreakpoints({model,shadow,canvas,pane,flash,selection:selectedState,
    pause(){
      const state=selectedState();setMode(false);dock.hidden=true;return state;
    },
    resume(state){
      model.transfer(state.session);key=state.key;dock.hidden=false;
      setMode(true,state.tool);reveal();
    },
    change(width,stay){
      grips.cancel();if(writing)endWriting(true);clearRange(true);
      model.setView(width,enabled);
      if(tool==="screens"&&!stay)tool=previousTool;
      drawDock();mark();renderPanel();reveal();
    }
  });
  if(canvas){
    setMode(true,canvas.tool);
    screens.attach(keys);reveal();
  }else setMode(params.has("editer")||params.has("composants"),params.has("composants")?"components":"type");
})();
