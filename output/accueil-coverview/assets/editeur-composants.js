(() => {
"use strict";
const catalog=window.cvCatalogue;
const themes=()=>Object.keys(catalog.urls);
const own=()=>document.body.classList.contains("nitro")?"Nitro":document.body.classList.contains("glass")?"Glass":document.body.classList.contains("champ-vert")?"Prestige":document.body.classList.contains("atelier")?"Atelier":document.body.classList.contains("optique")?"Optique":"Marée";
const zoneSel=".spread,.first-view,.n-grid,.n-top,.n-features,.n-trio,.n-intro,.n-footer-grid,.n-head-grid,.n-cv-doors,.doors,.n-cards,.cv-free,.cards,.footer-frame,.chapter-grid,.service-grid,.profile-grid";
const sectionSel="main section[id],main .cv-section,main section.n-section,main [data-section]";
const all=(root,q)=>[...root.querySelectorAll(q)];
const master=el=>el?.closest(".cv-unit");
const sectionOf=el=>master(el)?.closest(".cv-section")||el?.closest(sectionSel)||document.querySelector(".hero,main #ouverture");
const gridOf=el=>el?.querySelector(":scope>.cv-free")||el?.querySelector(".n-grid,.n-trio,.n-head-grid")||el?.querySelector(zoneSel)||el;
const text=(el,n=42)=>(el?.textContent||"").replace(/\s+/g," ").trim().slice(0,n);
const uid=()=>"unit-"+crypto.randomUUID().slice(0,12);
const label=f=>f.split("/").pop().split(".")[0].replace(/[-_]/g," ").replace(/^./,c=>c.toUpperCase());
const kindNames={sections:"Sections",blocks:"Blocs",elements:"Éléments",colors:"Couleurs",gradients:"Dégradés",assets:"Images",type:"Polices",media:"Médias",saved:"Enregistrés"};
const colorSets={
 Glass:["#0b0b0c","#57585b","#838589","#e9eaec","#ffffff","#58bfee","#2768ac","#6055b8","#07796e","#9a5228","#ab436a"],
 Prestige:["#101211","#19271d","#617354","#fffbed","#f8efc2","#381b17","#a24b2f","#f7e6cb","#152f47"],
 Nitro:["#000000","#1d1916","#59544f","#777169","#a09991","#e9e6e3","#f5f3f1","#fdfcfc","#ffffff","#fc562a","#ff8533","#005537","#253c5c","#477eae","#9bd7e4","#f5d991","#eb9166","#ffdcc1","#271f36","#514775","#a997cc","#cb7193","#f5c9b4"],
 "Marée":["#07090b","#15191d","#81868b","#dadddf","#ffffff"],Atelier:["#121414","#616568","#e6e8e9","#ffffff"],Optique:["#0f1315","#72777a","#f2f4f4","#ffffff"]
};
const gradientSets={
 Glass:[["Azur","#58bfee","#87c9ef","#294874"],["Iris","#baa5ff","#a585ea","#382274"],["Lagon","#60e0d4","#45caaa","#125958"],["Ambre","#fff0b2","#f2ad68","#823f28"],["Rosée","#ffa6b7","#f997b4","#88466a"]],
 Prestige:[["Champ","#0a251c","#485222","#dd9960"],["Soleil","#231219","#853e2e","#e49458"],["Phare","#02182e","#244969","#ced9e1"],["Acier","#fff","#c3c7cd","#757b80"]],
 Nitro:[["Nitro","#005036","#fc5128","#ffcd9c"],["Braise","#ffb97d","#f5582c","#ff9657"],["Cendre","#161414","#59544f","#fcfbfa"],["Halo","#f5f3f1","#f8dfcf","#f5f3f1"],["Couchant","#253c5c","#477eae","#9bd7e4","#f5d991","#eb9166","#ffdcc1"],["Prune","#271f36","#514775","#a997cc","#cb7193","#f5c9b4"]]
};
// La page de référence conserve son mur de marques. Dans la maquette CoverView,
// une grille déposée avant ce changement doit aussi reprendre les assureurs.
function partnerGrid(root){
 if(document.body.dataset.variant!=="nitro-coverview"||!root?.matches(".eh-trust,.eh-logos"))return;
 const wall=root.matches(".eh-logos")?root:root.querySelector(".eh-logos");
 if(!wall)return;
 const brands=all(document,"body>dialog#compagnies .brand-group>li");
 if(!brands.length)return;
 const title=root.querySelector(".eh-row h2");
 const oldAction=root.querySelector('.eh-row a.n-pill,.eh-row button[data-open="compagnies"]');
 oldAction?.remove();
 if(title?.textContent.trim()==="Ils utilisent ElevenLabs")title.textContent="Nos compagnies partenaires";
 if(wall.classList.contains("cv-insurers")&&wall.children.length===brands.length&&
    brands.every((b,i)=>b.querySelector("img").getAttribute("src")===wall.children[i].querySelector("img")?.getAttribute("src")))return oldAction;
 if(root!==wall)root.dataset.section="Compagnies partenaires";
 wall.dataset.part="Logos des assureurs partenaires";
 wall.classList.add("cv-insurers");
 wall.setAttribute("role","list");
 wall.replaceChildren(...brands.map(brand=>{
   const logo=brand.querySelector("img"),slot=document.createElement("span"),img=document.createElement("img");
   slot.className="cv-insurer "+[...brand.classList].find(c=>c.startsWith("brand-"));
   slot.setAttribute("role","listitem");
   img.src=logo.getAttribute("src");img.alt=logo.alt;img.draggable=false;
   slot.append(img);
   return slot;
 }));
 return oldAction;
}
function inventory(){
 const entries=[],brandLabels=new Map();
 const put=(theme,kind,name,props)=>{const id=theme+"."+kind+"."+entries.filter(e=>e.theme===theme&&e.kind===kind).length;const v={id,theme,kind,name,...props};entries.push(v);return v;};
 const previews={ouverture:"Accueil",confiance:"Compagnies partenaires",assurances:"Mes assurances",retraite:"Retraite",independants:"Indépendants",conseiller:"Votre conseiller",prix:"Rémunération",questions:"Questions fréquentes"};
 for(const theme of themes()){
  const str=catalog.pages[theme];if(!str)continue;
  const template=document.createElement("template");template.innerHTML=str;
  const doc=template.content;
  const add=(kind,n,el,pic,from=catalog.urls[theme])=>{
    if(!el)return;
    let path=[],node=el;
    while(node?.parentNode&&node.parentNode.nodeType!==9){
      path.unshift(node.localName+":nth-child("+([...node.parentNode.children].indexOf(node)+1)+")");
      node=node.parentNode;
    }
    const entry=put(theme,kind,n,{node:el,pic,from,selector:path.join(">")});
    if(catalog.thumbs?.[entry.id])entry.pic="assets/bibliotheque/"+catalog.thumbs[entry.id];
    if(theme==="Nitro"&&el.matches(".n-screen,.n-playlist,.n-float,.n-help,.n-privacy"))entry.pic="assets/bibliotheque/"+el.classList[0]+".webp";
  };
  all(doc,"main section[id],main [data-section],body>footer").filter(el=>!el.parentElement.closest("section[id]")).forEach(el=>{
   const name=el.dataset.section||previews[el.id]||text(el.querySelector("h1,h2"))||label(el.id);
   add("sections",name,el,"assets/bibliotheque/"+catalog.urls[theme]+"-"+el.id+".webp");
  });
  for(const [s,n,k] of [
   ["header.nav,header.n-bar","Navigation","sections"],["footer","Pied de page","sections"],[".hero h1","Titre principal","elements"],[".hero .eyebrow,.n-kicker","Sur-titre","elements"],[".finma-tag","Badge FINMA","elements"],[".nav-wallet,.n-pill.black","Bouton principal","elements"],[".button.primary:not(.nav-wallet),.n-pill.white","Bouton secondaire","elements"],[".text-link","Lien avec flèche","elements"],[".contact-links .call","WhatsApp","elements"],[".contact-links .call:last-child","E-mail","elements"],[".rule","Séparateur pointillé","elements"],[".direct","Signature et contacts"],[".network","Sphère des partenaires"],[".doors","Trois profils"],[".composition","Dialogue et personnages"],[".conversation","Dialogue sur verre"],[".picture-assurances","Calculateur sur verre"],[".picture-retraite","Projection sur verre"],[".picture-independants","Organigramme sur verre"],[".picture-conseiller","Portrait sur verre"],["#assurances .estimate","Calculateur de primes"],[".projection","Panier de courses"],[".faq-list","Accordéon de questions"],[".faq-intro","Invitation au rendez-vous"],[".profile-carousel","Carrousel des profils"],[".partner-row","Défilement des logos"],[".proof-shell","Bandeau de confiance"],[".hero .actions","Appels à l’action"],[".footer-map","Liens de pied de page"],[".hero .lead","Texte d’ouverture"],[".chat .disc","Disque métallique","elements"],[".received","Message entrant","elements"],[".sent","Message sortant","elements"]]){
   const el=doc.querySelector(s);add(k||"blocks",n,el,el?.closest("section")?"assets/bibliotheque/"+catalog.urls[theme]+"-"+el.closest("section").id+".webp":"");
  }
  for(const el of all(doc,"[data-part]"))add(el.dataset.atom?"elements":"blocks",el.dataset.part,el,el.dataset.preview||el.querySelector("img")?.getAttribute("src")||"");
  for(const el of all(doc,"[data-door]"))add("blocks",text(el.querySelector(".door-title,p")||el,38),el,el.querySelector("img")?.getAttribute("src")||"");
  for(const el of all(doc,"main details, .n-faq details"))add("elements",text(el.querySelector("summary"),58),el);
  for(const el of all(doc,"main section .lead:not(.hero *),main section .detail,.service-card,.case-card,.n-features>article,.n-trio>article"))add("blocks",text(el.querySelector("h2,h3")||el),el);
  for(const el of all(doc,"dialog")){const card=document.createElement("article");card.className="cv-dialog";card.append(...[...el.children].filter(c=>!c.matches(".dialog-top")).map(c=>c.cloneNode(true)));add("blocks","Panneau · "+text(el.querySelector("h2")||el),card);}
  if(theme==="Nitro"){
    for(const [sel,n,k] of [
      [".n-brand","Signature ElevenLabs","elements"],[".n-chart","Carte des temps de réponse"],[".n-switch","Sélecteur de versions","elements"],
      [".n-play","Bouton de lecture","elements"],[".n-orb","Disque d’extrait"],[".n-pager","Pagination à points","elements"],
      [".n-cta","Invitation de fin de page"],[".n-settings","Colonne de réglages"],[".n-script","Script à plusieurs voix"],
      [".n-help","Aide à l’écoute"],[".n-api pre","Code de démonstration"],[".n-copy","Commande de copie","elements"],
      [".n-cat","Menu des univers"],[".n-meta","Invitation à choisir une voix"],[".n-center","Titre centré","elements"],
      [".n-stat","Ligne de comparaison"],[".n-legal","Mentions et réglages"],[".n-links","Navigation de pied de page"]
    ])add(k||"blocks",n,doc.querySelector(sel));
    for(const [i,p] of all(doc,".n-portrait").entries())add("blocks","Portrait sonore "+(i+1),p);
    for(const [i,p] of all(doc,".n-quotes blockquote").entries())add("blocks","Citation "+(i+1),p);
    const alt=document.createElement("template");alt.innerHTML=catalog.cvNitro;
    for(const img of all(alt.content,"#compagnies .brand img"))brandLabels.set(img.getAttribute("src"),img.alt);
    for(const el of all(alt.content,"main section[data-section]"))add("sections","CoverView · "+el.dataset.section,el,"assets/bibliotheque/nitro-coverview-"+el.id+".webp","nitro-coverview");
    for(const [sel,name] of [[".n-cv-mark","Symbole CoverView en WebGL"],[".n-cv-doors","Trois cartes de profil CoverView"],[".estimate","Calculateur CoverView"],[".n-bars","Projection à trente ans"],[".n-mini","Conseiller et contact"],[".n-footer","Pied de page CoverView"]])add("blocks",name,alt.content.querySelector(sel),"","nitro-coverview");
    for(const el of all(doc,"template[data-library]"))add("blocks",el.dataset.library,el.content.firstElementChild,"","library");
    const home=document.createElement("template");home.innerHTML=catalog.homeNitro||"";
    partnerGrid(home.content.querySelector(".eh-trust"));
    for(const el of all(home.content,"[data-section]"))add("sections","Accueil · "+el.dataset.section,el,"","nitro-accueil");
    const registered=new Set();
    for(const el of all(home.content,"[data-part]")){
      if(registered.has(el.dataset.part))continue;
      registered.add(el.dataset.part);
      add(el.hasAttribute("data-atom")?"elements":"blocks","Accueil · "+el.dataset.part,el,el.querySelector("img")?.getAttribute("src")||"","nitro-accueil");
    }
    for(const [key,title,picture] of [["retraite","Couchant · Retraite","retraite"],["independants","Prune · Activité","estheticienne"]]){
      const logo=alt.content.querySelector(".n-cv-mark")?.cloneNode(true);
      if(!logo)continue;
      logo.dataset.skin=key;
      const src="assets/personnages/en-pied/"+picture+".webp";
      logo.querySelector("img").src=src;
      add("blocks","Symbole CoverView · "+title,logo,src,"profils-nitro");
    }
    for(const card of all(alt.content,".n-cv-doors .n-profile-card")){
      const label=card.querySelector(".n-profile-title").textContent;
      add("blocks","Carte de profil · "+label,card,card.querySelector("img").getAttribute("src"),"nitro-coverview");
    }
  }
  for(const color of colorSets[theme])put(theme,"colors",color,{color});
  for(const [n,...stops] of gradientSets[theme]||[["Lumière",...colorSets[theme]]])put(theme,"gradients",n,{color:"linear-gradient(150deg,"+stops.join(",")+")"});
  for(const file of catalog.files[theme]||[]){
    if(/woff2|ttf/.test(file))continue;
    const source=file.split("/").pop();
    const name=theme==="Nitro"&&brandLabels.get(file)||catalog.sounds?.[source]||(file.includes("/en-pied/")?"En pied · ":"")+label(file);
    put(theme,/\.(mp4|mp3)$/.test(file)?"media":"assets",name,{file,pic:/\.(mp4|mp3)$/.test(file)?"":file});
  }
  const fonts=theme==="Nitro"?["Waldenburg","Inter"]:theme==="Prestige"?["PP Editorial New","Geist","Princesa","La Belle Aurore","Kristi","Zeyada"]:["Geist","Lausanne"];
  for(const f of fonts)put(theme,"type",f,{font:f});
 }
 return {entries};
}
const attrs=/^(?:data-(?:cv-(?:place|grid|bg|font)|theme|title|privacy|part|rate)|class|alt|title|src|href|target|rel|width|height|type|for|aria-[a-z-]+|data-(?:open|door|motion|reply|tone|tool|person|nitro-[a-z-]+|part|frame|group|slide|panel|sound|choice|mode|orb|stage|play|list|cat|figure|poster|kind|scene|preview|player|count|demo|skin|speak|tab|audio|voice|name|nav|source|index|asset|key|origin|section|atom)|muted|playsinline|preserveAspectRatio|viewBox|d|x|x1|x2|y|y1|y2|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|fill-rule|clip-rule|cx|cy|r|rx|ry|points|focusable|inert|checked|disabled|value|placeholder|step|min|max|inputmode|controls|preload|loading|decoding|hidden|tabindex|role|draggable|id)$/i;
const tag=/^(?:div|section|aside|article|header|footer|nav|ol|ul|li|span|svg|g|circle|path|line|rect|polygon|polyline|ellipse|i|em|b|strong|small|pre|code|label|input|button|a|details|summary|figure|figcaption|blockquote|cite|picture|output|time|h[1-6]|p|br|img|video|audio|canvas|address|dl|dt|dd|sup|sub|mark|kbd|s|hr|u|option|select)$/;
const styleOK=/^(?:color|font(?:-family|-size|-weight|-style)?|background(?:-color|-image|-clip)?|-webkit-text-fill-color|letter-spacing|line-height|text-transform|width|max-width|display|mix-blend-mode|opacity|padding(?:-\w+)?|margin(?:-\w+)?|gap|align-self|justify-self|grid-(?:row|column|template-columns|template-rows)|translate|--(?:cv-[a-z-]+|i|angle|progress|tone|w|bar))$/;
function capture(el,depth=0){
 if(el.nodeType===3)return el.data;
 if(el.nodeType!==1||depth>45||!tag.test(el.localName))return null;
 const a={};for(const attr of el.attributes)if(attrs.test(attr.name))a[attr.name]=attr.value;
 const css={};for(const k of el.style)if(styleOK.test(k))css[k]=el.style.getPropertyValue(k);
 return {t:el.localName,a,css,c:[...el.childNodes].map(x=>capture(x,depth+1)).filter(x=>x!==null)};
}
const localSrc=u=>typeof u==="string"&&/^assets\/[a-z0-9/_\-. ]+\.(png|jpg|jpeg|svg|webp|avif|mp3|mp4)$/i.test(u)&&!u.includes("..");
function inflate(v,depth=0){
 if(typeof v==="string")return document.createTextNode(v);
 if(depth>46||!v||!tag.test(v.t)||!Array.isArray(v.c))throw Error("Élément inconnu dans la composition.");
 const el=/^(svg|g|circle|path|rect|line|ellipse|polygon|polyline)$/.test(v.t)?document.createElementNS("http://www.w3.org/2000/svg",v.t):document.createElement(v.t);
 for(const [a,x] of Object.entries(v.a||{})){
   if(!attrs.test(a)||typeof x!=="string"||a!==a.toLowerCase()&&a!=="viewBox")continue;
   if(a==="src"&&!localSrc(x))continue;
   if(a==="href"&&!/^(?:#|mailto:|https:\/\/|tel:|[A-Za-z0-9-]+\.html\b|\?)/.test(x))continue;
   if(["fill","stroke"].includes(a)&&/url/i.test(x))continue;
   if(a==="type"&&!/^(number|text|button|range|checkbox)$/.test(x))continue;
   el.setAttribute(a,x);
 }
 if(el.tagName==="A")el.rel="noopener";
 for(const [k,x] of Object.entries(v.css||{}))if(styleOK.test(k)&&typeof x==="string"&&!/url|[\\;{}@]/i.test(x))el.style.setProperty(k,x);
 for(const child of v.c)el.append(inflate(child,depth+1));return el;
}
function link(file){const l=document.createElement("link");l.rel="stylesheet";l.href="assets/"+file;document.head.append(l)}
window.cvInventory=inventory;
window.cvComposition=({nodes,originals})=>{
 const lookup=new Map(),captured=new Map(),undo=[],applied=[],known=new Map();
 const find=id=>lookup.get(id)||nodes(id)[0];
 const begin=()=>{if(!document.querySelector('link[href="assets/collection.css"]'))link("collection.css")};
 const prepare=(op)=>{
  if(known.has(op.id)){if(JSON.stringify(known.get(op.id))!==JSON.stringify(op.data))throw Error("Identifiant de bloc déjà employé.");return;}
  const data=op.data;if(!themes().includes(data.theme)||typeof data.name!=="string")throw Error("Thème inconnu.");
  const item=document.createElement(data.section?"section":"div");
  item.className="cv-unit cv-from-"+catalog.urls[data.theme]+" "+catalog.urls[data.theme]+(data.theme==="Prestige"?" maree orientation":"")+(data.section?" cv-section":"");
  item.dataset.title=data.name;item.dataset.theme=data.theme;
  const content=inflate(data.tree);item.append(content);
  // Garder aussi les anciennes clés de style des emplacements retirés du mur.
  const legacy=data.theme==="Nitro"&&content.matches?.(".eh-trust,.eh-logos")?[item,...all(item,"*")]:[];
  const oldAction=legacy.length&&partnerGrid(content);
  if(data.section)item.id="bloc-"+op.id;
  const ids=new Map();
  for(const el of all(item,"[id]")){
    const old=el.id;el.dataset.origin=el.dataset.origin||old;el.id=op.id+"-"+old;ids.set(old,el.id);
  }
  for(const el of all(item,"[for],[aria-labelledby],[aria-controls],[href^='#']"))for(const k of ["for","aria-labelledby","aria-controls","href"]){
    const val=el.getAttribute(k);if(!val)continue;
    el.setAttribute(k,val.split(" ").map(x=>{const id=x.replace(/^#/,"");return ids.has(id)?(x.startsWith("#")?"#":"")+ids.get(id):x}).join(" "));
  }
  const list=[item,...all(item,"*")];
  // Réserver l’ancienne clé du bouton sans remettre le bouton sur la page.
  if(oldAction)list.splice(legacy.indexOf(oldAction),0,oldAction);
  list.push(...legacy.slice(list.length));
  list.forEach((el,i)=>{const key=i?op.id+"-"+i:op.id;el.dataset.cvId=key;lookup.set(key,el);originals.set(key,el.cloneNode(false));});
  known.set(op.id,data);
 };
 const integers={cols:[1,12],rows:[1,20],gap:[0,240],col:[0,12],row:[0,30],wide:[1,12],high:[1,20],x:[-600,600],y:[-600,600]};
 const choices={align:["auto","start","center","end","stretch"],justify:["auto","start","center","end","stretch"]};
 const check=ops=>{
   if(!Array.isArray(ops)||ops.length>2000)throw Error("Composition trop longue.");
   for(const op of ops){
     if(!op||typeof op!=="object"||!["insert","move","hide","set","name"].includes(op.kind)||typeof op.id!=="string"||!/^[\w-]{1,120}$/.test(op.id))throw Error("Commande de mise en page inconnue.");
     if(op.cell&&(!Number.isInteger(op.cell.row)||!Number.isInteger(op.cell.col)||op.cell.row<1||op.cell.row>30||op.cell.col<1||op.cell.col>12))throw Error("Case de grille inconnue.");
     if(op.kind==="insert"){if(!/^unit-[a-z0-9-]{12}$/.test(op.id))throw Error("Identifiant incorrect.");prepare(op)}
     if(["insert","move"].includes(op.kind)&&(!find(op.parent)||(!lookup.has(op.parent)&&!find(op.parent).matches("main,main *,footer,footer *"))))throw Error("Zone de dépôt introuvable.");
     if(!find(op.id))throw Error("Bloc de la maquette introuvable.");
     if(op.kind==="name"&&(typeof op.name!=="string"||op.name.length>90))throw Error("Nom incorrect.");
     if(op.kind==="set")for(const [k,v] of Object.entries(op.props)){
      if(Object.hasOwn(integers,k)&&Number.isInteger(v)&&v>=integers[k][0]&&v<=integers[k][1])continue;
      if(Object.hasOwn(choices,k)&&choices[k].includes(v))continue;
      if(k==="bg"&&typeof v==="string"&&(/^(?:#[a-f0-9]{3,8}|linear-gradient\([\w.,#% -]+\))$/i.test(v)||v===""))continue;
      if(k==="font"&&typeof v==="string"&&/^[\p{L}\d ._-]{1,75}$/u.test(v))continue;
      throw Error("Réglage de grille invalide.");
     }
   }
   return ops;
 };
 function run(op,scoped){
   const el=find(op.id);if(!el)return ()=>{};
   if(op.kind==="insert"||op.kind==="move"){
    const dest=find(op.parent),before=op.before&&find(op.before);
    if(!dest||el.contains(dest))return ()=>{};
    const prev=el.parentNode,next=el.nextSibling;
    dest.insertBefore(el,before?.parentNode===dest?before:null);
    // Un brouillon qui contient déjà sa propre grille garde son emplacement et ses réglages.
    const baseGrid=op.kind==="insert" && el.querySelector(":scope > .eh-trust .cv-insurers")
      ? document.querySelector('body[data-variant="nitro-coverview"] main #partenaires') : null;
    const slot=baseGrid && document.createComment("partenaires");
    if(baseGrid)baseGrid.replaceWith(slot);
    // Un seul geste, une seule étape d’annulation, y compris la position dans la grille.
    const cell=op.cell||(op.kind==="move"&&el.hasAttribute("data-cv-place")?{col:0,row:0}:null);
    const restoreCell=cell?run({kind:"set",id:op.id,props:{row:cell.row,col:cell.col}},scoped):null;
    if(op.kind==="insert"){
      begin();for(const scene of all(el,".scene"))scene.classList.add("in-view");
      window.NitroUI?.mount(el);
      if(!captured.has(op.id)){
       captured.set(op.id,true);
       el.addEventListener("input",e=>{
         const root=e.target.closest(".estimate");if(!root)return;
         const fields=all(root,"input");if(fields.length!==2)return;
         const total=root.querySelector("output");if(total)total.value=new Intl.NumberFormat("fr-CH",{maximumFractionDigits:2}).format(12*Number(fields[0].value)+Number(fields[1].value))+" CHF";
       });
       el.addEventListener("pointerover",e=>{const a=e.target.closest("[data-door]");if(!a)return;const k=a.dataset.door;
         for(const p of all(el,"[data-person]"))p.classList.toggle("appears",p.dataset.person===k);
         for(const p of all(el,"[data-reply]"))p.hidden=p.dataset.reply!==k;
         for(const p of all(el,".door"))p.classList.toggle("is-active",p===a);
       });
      }
    }
    return ()=>{restoreCell?.();slot?.replaceWith(baseGrid);if(!prev)el.remove();else prev.insertBefore(el,next?.parentNode===prev?next:null)};
   }
   if(op.kind==="hide"){const old=el.hidden;el.hidden=true;return ()=>{el.hidden=old}}
   if(op.kind==="name"){const old=el.getAttribute("data-title");el.dataset.title=op.name;return ()=>old===null?el.removeAttribute("data-title"):el.dataset.title=old}
   const prev=[];
   for(const [k,v] of Object.entries(op.props)){
     const target="--cv-"+k,old=el.style.getPropertyValue(target);prev.push(()=>el.style.setProperty(target,old));
     const group=["rows","cols","gap"].includes(k)?"grid":k==="font"||k==="bg"?k:"place";
     const a="data-cv-"+group,was=el.hasAttribute(a);prev.push(()=>el.toggleAttribute(a,was));el.setAttribute(a,"");
     if(scoped && (group==="grid"||group==="place")){
       const attr="data-cv-local-"+(group==="grid"?"grid":k==="x"||k==="y"?"offset":"place");
       const before=el.hasAttribute(attr);
       prev.push(()=>el.toggleAttribute(attr,before));el.setAttribute(attr,"");
     }
     el.style.setProperty(target,["x","y","gap"].includes(k)?v+"px":["col","row"].includes(k)&&!v?"auto":k==="font"?'"'+v+'"':String(v));
   }
   return ()=>prev.reverse().forEach(fn=>fn());
 }
 function sync(ops,baseLength=ops.length){
  let n=0;
  const signature=i=>(i<baseLength?"base":"local")+JSON.stringify(ops[i]);
  while(n<applied.length&&n<ops.length&&signature(n)===applied[n])n++;
  while(undo.length>n){undo.pop()();applied.pop()}
  for(;n<ops.length;n++){undo.push(run(ops[n],n>=baseLength));applied.push(signature(n))}
 }
 if(!document.querySelector('link[href="assets/composition.css"]'))link("composition.css");
 return {check,sync,staged:k=>lookup.get(k)};
};

window.cvLibrary=({model,shadow,overlay,panel,pane,host,flash,current,safe,select,editText})=>{
 const storage="coverview.library.3",saved=()=>{try{const s=JSON.parse(localStorage.getItem(storage)||"[]");return Array.isArray(s)?s.filter(e=>themes().includes(e.theme)&&typeof e.name==="string"):[]}catch{return []}};
 let theme=own(),kind="sections",query="",tab="catalog",side=false,building=false,inventoryCache,drag,group="block",paintTarget="bg";
 const $=q=>pane.querySelector(q),key=model.keyOf,find=k=>model.nodes(k)[0];
 const book=()=>inventoryCache??=inventory();
 const entries=()=>book().entries.concat(saved().map(x=>({...x,kind:"saved"})));
 const write=list=>{try{localStorage.setItem(storage,JSON.stringify(list));return true}catch{flash("Stockage saturé. Exportez vos réglages.");return false}};
 const labelOf=el=>el?.dataset.title||el?.dataset.section||el?.getAttribute("aria-label")||el?.getAttribute("alt")||text(el?.querySelector("h1,h2,h3,summary")||el,37)||el?.id||el?.classList[0]||"Bloc";
 const top=el=>el?.matches("section")&&el.parentElement?.matches(".section-papier-dechire")?el.parentElement:el;
 function container(el){
   if(el?.matches("footer,header.nav,.n-bar"))return el;
   return sectionOf(el);
 }
 function blockOf(el){
   if(!el)return document.querySelector(".hero,main #ouverture");
   const section=container(el),inserted=master(el);
   if(inserted&&!inserted.matches(".cv-section"))return inserted;
   if(el===section)return section;
   let node=el;
   while(node&&node!==section){
     if(node.parentElement?.matches(zoneSel)||node.parentElement?.hasAttribute("data-cv-grid"))return node;
     node=node.parentElement;
   }
   return section;
 }
 const closestGrid=el=>{const sec=container(el);return (el!==sec&&el?.parentElement?.closest(zoneSel))||gridOf(sec)};
 const selected=()=>current()||document.querySelector(".hero,main #ouverture");
 const box=()=>group==="section"?container(selected()):group==="element"?selected():blockOf(selected());
 const stage=document.createElement("div");stage.className="cv-stage";stage.hidden=true;
 stage.innerHTML='<div class="boundary"><div class="float-tools"><button class="handle" type="button" draggable="true" data-op="drag" title="Faire glisser le bloc" aria-label="Déplacer le bloc">⠿</button><button type="button" data-op="layout" title="Régler la disposition"></button><button type="button" data-op="dup" title="Dupliquer">⧉</button></div></div><div class="drop" hidden></div>';
 overlay.append(stage);const frame=stage.querySelector(".boundary"),marker=stage.querySelector(".drop");
 const rect=(el,b)=>Object.assign(el.style,{top:b.top+"px",left:b.left+"px",width:b.width+"px",height:b.height+"px"});
 function outline(){
  if(!building)return;const item=box();if(!item||!item.isConnected){frame.hidden=true;return}
  let b=item.getBoundingClientRect();frame.hidden=!b.width||!b.height||b.bottom<0||b.top>innerHeight;
  rect(frame,b);frame.style.setProperty("--grip",Math.min(b.height-28,Math.max(-28,7-b.top))+"px");
  frame.querySelector("[data-op=layout]").textContent=labelOf(item);
 }
 const observer=new ResizeObserver(outline);
 const refreshOutline=()=>{observer.disconnect();if(building&&box())observer.observe(box());outline()};
 window.addEventListener("scroll",outline,{capture:true,passive:true});window.addEventListener("resize",outline);
 function active(on){
  if(building===on)return;building=on;stage.hidden=!on;
  document.body.toggleAttribute("data-cv-composing",on);
  if(!on){clean();observer.disconnect()}else refreshOutline();
 }
 const op=(act,label,title=label,extra="")=>'<button type="button" class="action" data-op="'+act+'" title="'+safe(title)+'" '+extra+'>'+safe(label)+'</button>';
 const options=(list,cur)=>list.map(([n,t])=>'<option value="'+safe(n)+'" '+(n===cur?"selected":"")+'>'+safe(t)+'</option>').join("");
 const tabs=(list,cur,action)=>'<div class="lib-tabs">'+list.map(([n,t])=>op(action,t,t,'data-value="'+n+'" aria-pressed="'+(n===cur)+'"')).join("")+'</div>';
 const number=(name,prop,min,max,val)=>'<label>'+name+'<input type="number" min="'+min+'" max="'+max+'" step="1" data-layout="'+prop+'" value="'+val+'"></label>';
 const prop=(e,k,d)=>{const n=parseInt(e?.style.getPropertyValue("--cv-"+k),10);return Number.isNaN(n)?d:n};
 function controls(item){
  const section=container(item),grid=closestGrid(item);
  if(!item||!grid)return "";
  const cs=getComputedStyle(grid),cols=prop(grid,"cols",cs.display==="grid"?cs.gridTemplateColumns.split(" ").length:1);
  const pos=[["auto","Auto"],["start","Début"],["center","Centre"],["end","Fin"],["stretch","Étirer"]];
  const loc=(k,l)=>'<label>'+l+'<select data-layout="'+k+'">'+options(pos,item.style.getPropertyValue("--cv-"+k)||"auto")+'</select></label>';
  return '<div class="cv-layout">'+tabs([["section","Section"],["block","Bloc"],["element","Élément"]],group,"level")+
   '<div class="lib-line"><input data-name aria-label="Nom du composant" maxlength="75" value="'+safe(labelOf(item))+'">'+op("rename","Nommer")+'</div>'+
   '<div class="lib-line">'+op("save","Enregistrer dans "+theme)+op("dup","Dupliquer")+'</div>'+
   '<div class="lib-line">'+op("up","↑","Déplacer avant")+op("down","↓","Déplacer après")+op("remove","Retirer")+op("edit","Texte")+'</div>'+
   '<h4>Grille · '+safe(labelOf(section).slice(0,32))+'</h4><div class="lib-fields three">'+number("Colonnes","cols",1,12,cols)+number("Lignes","rows",1,20,prop(grid,"rows",1))+number("Écart px","gap",0,240,prop(grid,"gap",parseInt(cs.gap)||0))+'</div>'+
   '<p class="lib-hint">Les blocs se placent dans les cases libres. Sur mobile, la grille passe à une colonne sauf si vous réglez un breakpoint.</p>'+
   (item===section?'':'<h4>Position · 0 pour automatique</h4><div class="lib-fields">'+number("Colonne","col",0,12,prop(item,"col",0))+number("Ligne","row",0,30,prop(item,"row",0))+number("Largeur (cases)","wide",1,12,prop(item,"wide",1))+number("Hauteur (cases)","high",1,20,prop(item,"high",1))+loc("justify","Horizontal")+loc("align","Vertical")+'</div>')+
   '<div class="lib-fields">'+number("Décalage X (px)","x",-600,600,prop(item,"x",0))+number("Décalage Y (px)","y",-600,600,prop(item,"y",0))+'</div>'+
   op("blank","＋ Section vierge")+'</div>';
 }
 function tile(v){
  const cut=v.font&&window.CoverViewFontes?.filter(f=>f.family===v.font).sort((a,b)=>Math.abs(a.weight-400)-Math.abs(b.weight-400))[0];
  let preview=v.pic?'<img loading="lazy" alt="" src="'+safe(v.pic)+'">':v.color?'<i style="background:'+safe(v.color)+'"></i>':v.font?'<strong style="font-family:&quot;'+safe(cut?.alias||v.font)+'&quot;">Aa</strong>':'<b>'+({media:"▷",elements:"Aa",saved:"◇",blocks:"▤",sections:"▥"}[v.kind]||"＋")+'</b>';
  if(v.node?.matches(".cv-insurers,.eh-trust:has(.cv-insurers)")){
    preview='<span class="lib-insurers">'+all(v.node,".cv-insurer img").map(i=>'<img loading="lazy" alt="" src="'+safe(i.getAttribute("src"))+'">').join("")+'</span>';
  }
  return '<article class="lib-tile"><button type="button" draggable="true" data-entry="'+safe(v.id)+'" title="'+safe(v.name)+' · Cliquer ou déposer"><span class="lib-art">'+preview+'</span><span>'+safe(v.name)+'</span></button>'+(v.kind==="saved"?op("delete","×","Oublier dans la bibliothèque",'data-value="'+v.id+'"'):"")+'</article>';
 }
 const fold=x=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 function results(){
  const list=entries().filter(e=>e.theme===theme&&(query?fold(e.name+" "+kindNames[e.kind]).includes(fold(query)):e.kind===kind));
  $(".lib-results").innerHTML=list.map(tile).join("")||'<p class="lib-hint">Aucun résultat. Utilisez « Mise en page » pour enregistrer un bloc sélectionné.</p>';
  $(".lib-count").textContent=list.length+" élément"+(list.length===1?"":"s");
 }
 function draw(){
  refreshOutline();const old=pane.querySelector(".lib-results")?.scrollTop||0,oldScroll=panel.scrollTop;
  panel.classList.toggle("left-side",side);
  pane.innerHTML='<div class="lib-line"><select data-theme-choice aria-label="Thème">'+options(themes().map(t=>[t,t]),theme)+'</select>'+op("side",side?"Panneau à droite":"Panneau à gauche")+'</div>'+
   tabs([["catalog","Bibliothèque"],["layout","Mise en page"]],tab,"tab")+
   (tab==="catalog"?'<div class="lib-line"><select aria-label="Catégorie" data-kind>'+options(Object.entries(kindNames),kind)+'</select><input type="search" data-search placeholder="Rechercher…" aria-label="Rechercher dans le thème" value="'+safe(query)+'"></div>'+
   (["colors","gradients"].includes(kind)?tabs([["bg","Fond"],["text","Texte"]],paintTarget,"paint"):"")+
   '<div class="lib-line lib-hint"><span class="lib-count"></span><span>Cliquer ou glisser sur la page</span></div><div class="lib-results"></div>'+
   '<div class="lib-line lib-bottom">'+op("layout","Régler la grille")+op("blank","＋ Section")+'</div>':controls(box()));
  if(tab==="catalog"){results();$(".lib-results").scrollTop=old}panel.scrollTop=oldScroll;
 }
 function pick(el){
  const pick=el.closest("[data-cv-id],[data-cv-span]");if(!pick)return;
  if(!el.closest("main,footer"))return;
  if(group==="section"&&el.closest(sectionSel)!==box())group="block";select(pick);
 }
 function payload(item){
  const root=item.matches(".cv-unit")?item.firstElementChild:item;
  return {theme:item.dataset.theme||own(),name:labelOf(item),section:item.matches("section,.cv-section,.section-papier-dechire"),tree:capture(root)};
 }
 function itemData(v){
  if(v.data)return v.data;
  let el;
  if(v.node){
    el=v.node.cloneNode(true);
    if(v.from==="nitro-accueil"){el.hidden=false;el.inert=false;el.classList.remove("dim");}
    if(el.matches(".hero"))el.querySelector("header.nav")?.remove();
    if(el.matches(".n-screen,.n-stage:not(.n-cv-mark),.n-playlist")){
      const source=v.node.closest(".n-hero"),frame=document.createElement("div");
      frame.className="n-hero n-standalone";
      const holder=document.createElement("div");holder.className="n-head-grid";
      holder.append(source.querySelector(".n-stage").cloneNode(true));
      frame.append(holder,source.querySelector(".n-screen").cloneNode(true));
      if(!el.matches(".n-stage")){frame.querySelector(".n-screen").hidden=false;holder.inert=true;frame.classList.add("listening");}
      el=frame;
    }else if(el.matches(".n-cast"))el.classList.add("n-dark");
    else if(el.matches(".n-launch")){el.classList.add("n-play");el.dataset.sound="hero.mp3";}
    else if(el.matches(".n-help,blockquote"))el.hidden=false;
    else if(el.matches(".n-clone,.n-diction,.n-design"))el.classList.add("n-single-card");
    else if(el.matches(".n-float")){el.classList.add("n-play");el.dataset.sound="hero.mp3";}
    else if(el.matches(".n-copy"))el=v.node.parentElement.cloneNode(true);
    else if(el.matches(".n-cat,.n-meta,.n-portrait"))el.classList.add("n-inline");
    else if(el.matches(".n-switch")){el=v.node.closest(".n-clone").cloneNode(true);el.classList.add("n-single-card");}
    else if(el.matches(".n-settings,.n-script")){const wrapper=document.createElement("div");wrapper.className="n-studio n-single-work";wrapper.append(el);el=wrapper;}
  }
  else{el=document.createElement(v.kind==="media"?(v.file.endsWith("mp3")?"audio":"video"):"img");el.src=v.file;el.alt=v.name;if(v.kind==="media"){el.controls=true;el.preload="metadata";}}
  return {theme:v.theme,name:v.name,section:v.kind==="sections",tree:capture(el)};
 }
 const nextSibling=e=>{let n=e?.nextElementSibling;while(n&&!key(n))n=n.nextElementSibling;return n};
 function gridCell(grid,e){
  if((innerWidth<=700&&!grid.hasAttribute("data-cv-local-grid"))||!grid.hasAttribute("data-cv-grid"))return null;
  const b=grid.getBoundingClientRect(),cs=getComputedStyle(grid);
  if(cs.display!=="grid")return null;
  const axis=(spec,origin,space,cursor)=>{
   const tracks=spec.split(" ").map(parseFloat);
   for(const [index,length] of tracks.entries()){
    if(cursor>=origin&&cursor<=origin+length)return {n:index+1,start:origin,length};
    origin+=length+space;
   }
  };
  const h=axis(cs.gridTemplateColumns,b.left+grid.clientLeft+parseFloat(cs.paddingLeft),parseFloat(cs.columnGap)||0,e.clientX);
  const v=axis(cs.gridTemplateRows,b.top+grid.clientTop+parseFloat(cs.paddingTop),parseFloat(cs.rowGap)||0,e.clientY);
  if(!h||!v||h.n>12||v.n>30)return null;
  const center=[h.start+h.length/2,v.start+v.length/2];
  if([...grid.children].some(el=>{
    if(el.hidden)return false;const r=el.getBoundingClientRect();
    return r.left<=center[0]&&r.right>=center[0]&&r.top<=center[1]&&r.bottom>=center[1];
  }))return null;
  return {parent:key(grid),before:null,cell:{col:h.n,row:v.n},rect:{left:h.start,top:v.start,width:h.length,height:v.length}};
 }
 function destFor(target,full,mouse){
  const sec=container(target);if(!sec)return;
  if(!full&&mouse&&target.matches("[data-cv-grid]")){
    const pos=gridCell(target,mouse);if(pos)return pos;
  }
  let ref=full?top(sec):blockOf(target);
  let parent=ref?.parentElement;
  if(full&&ref?.matches("header,footer")){const last=all(document,"main section[id]").at(-1);ref=top(last);parent=ref?.parentElement}
  if(!full&&(ref===sec||!ref||target.matches(".cv-free,[data-cv-grid]"))){
    parent=target.matches(".cv-free,[data-cv-grid]")?target:gridOf(sec);ref=null;
  }
  if(!parent||!key(parent))return;
  let after=true,b=(ref||parent).getBoundingClientRect();
  const horizontal=!!ref&&!full&&b.width<parent.clientWidth*.76&&getComputedStyle(parent).display==="grid";
  if(mouse)after=horizontal?mouse.clientX>b.left+b.width/2:mouse.clientY>b.top+b.height/2;
  const prior=ref?(after?nextSibling(ref):ref):null;
  return {parent:key(parent),before:key(prior)||null,rect:!ref?{top:b.bottom-4,left:b.left,width:b.width,height:4}:horizontal?{top:b.top,left:(after?b.right:b.left)-2,width:4,height:b.height}:{top:(after?b.bottom:b.top)-2,left:b.left,width:b.width,height:4}};
 }
 function change(cmd,el,scroll=false){
  try{model.arrange(cmd);const node=el||find(cmd.id);select(node||document.querySelector(".hero h1,main h1"));if(scroll&&node)node.scrollIntoView({block:"nearest",behavior:"instant"});}
  catch(err){flash(err.message)}
 }
 function add(data,dest){
  if(!dest){flash("Choisissez une zone dans la page.");return}
  const id=uid();group=data.section?"section":"block";
  change({kind:"insert",id,data,parent:dest.parent,before:dest.before,cell:dest.cell},null,true);
 }
 function apply(v,t,mouse){
  if(!v||!t)return;
  if(v.color||v.font){
   const target=t.closest("[data-cv-id],[data-cv-span]")||box();
   if(v.color&&paintTarget==="text"){
     const rgba=c=>window.couleursCoverView.rgba(window.couleursCoverView.parse(c));
     const paint=v.color.startsWith("#")?{kind:"solid",color:rgba(v.color)}:{kind:"gradient",angle:150,scope:"text",stops:v.color.match(/#[a-f0-9]{3,8}/ig).map((c,i)=>({at:i*50,color:rgba(c)}))};
     model.set(key(target),{paint});select(target);return;
   }
   if(v.font){
     const cs=getComputedStyle(target),matches=window.CoverViewFontes.filter(f=>f.family===v.font);
     const score=f=>Math.abs(f.weight-parseInt(cs.fontWeight,10))+(f.style===cs.fontStyle?0:200);
     const face=matches.sort((a,b)=>score(a)-score(b))[0];
     if(face){model.set(key(target),{fontFamily:face.alias,fontWeight:String(face.axis?parseInt(cs.fontWeight,10):face.weight),fontStyle:face.style});select(target);return}
   }
   change({kind:"set",id:key(target),props:v.font?{font:v.font}:{bg:v.color}},target);return;
  }
  const data=itemData(v);add(data,destFor(t,data.section,mouse));
 }
 function command(btn){
  const a=btn.dataset.op,val=btn.dataset.value,el=box();if(!a||!el)return;
  if(a==="paint"){paintTarget=val;draw(selected());return}
  if(a==="side"){side=!side;draw(selected());return}
  if(a==="tab"||a==="layout"){tab=val||"layout";draw(selected());return}
  if(a==="level"){group=val;draw(selected());return}
  if(a==="edit"){const t=el.querySelector("h1,h2,h3,p,summary,a,button")||el;editText(t);return}
  if(a==="blank"){add({name:"Section libre",theme,section:true,tree:{t:"div",a:{class:"cv-free"},c:[]}},destFor(el,true));tab="layout";draw(selected());return}
  if(a==="delete"){write(saved().filter(v=>v.id!==val));results();return}
  if(a==="rename"||a==="save"){
    const name=$("[data-name]").value.trim();if(!name){flash("Indiquez un nom.");return}
    if(a==="rename"){change({kind:"name",id:key(el),name},selected());return}
    const data=payload(el);data.name=name;
    const list=saved(),entry={id:uid(),theme,name,data};list.unshift(entry);if(!write(list))return;
    query="";kind="saved";tab="catalog";draw(el);flash("Enregistré dans "+theme);return;
  }
  if(a==="dup"){const data=payload(el);const target=data.section?top(el):el;add(data,{parent:key(target.parentElement),before:key(nextSibling(target))||null});return}
  if(a==="remove"){
    if(el.matches(".hero,.hero h1,main,#ouverture")){flash("Gardez le titre d’ouverture pour l’éditeur.");return}
    const dest=container(el);group="block";change({kind:"hide",id:key(top(el))},dest===el?document.querySelector(".hero h1,main h1"):dest);return;
  }
  if(a==="up"||a==="down"){
    const item=group==="section"?top(el):el;
    let adj=a==="up"?item.previousElementSibling:item.nextElementSibling;
    while(adj&&adj.hidden)adj=a==="up"?adj.previousElementSibling:adj.nextElementSibling;
    if(!adj||!key(adj)||adj.matches("header.nav,.field")){flash("Bord de la zone atteint.");return}
    change({kind:"move",id:key(item),parent:key(item.parentElement),before:key(a==="up"?adj:nextSibling(adj))||null},selected(),true);
  }
 }
 const handle=e=>{
  const button=e.target.closest("button");if(!button)return;
  if(button.dataset.entry)apply(entries().find(v=>v.id===button.dataset.entry),selected());
  if(button.dataset.op)command(button);
 };
 stage.addEventListener("click",handle);pane.addEventListener("click",handle);
 pane.addEventListener("error",e=>{if(e.target.closest(".lib-art"))e.target.replaceWith(document.createTextNode("◇"))},true);
 pane.addEventListener("input",e=>{if(e.target.matches("[data-search]")){query=e.target.value;results()}});
 pane.addEventListener("change",e=>{
   const t=e.target;if(t.matches("[data-kind]")){kind=t.value;query="";draw(selected());$(".lib-results").scrollTop=0}
   if(t.matches("[data-theme-choice]")){theme=t.value;query="";draw(selected());if($(".lib-results"))$(".lib-results").scrollTop=0}
   if(!t.dataset.layout||!t.checkValidity()||!t.value)return;
   const k=t.dataset.layout,el=box(),grid=closestGrid(el),n=t.tagName==="INPUT"?t.valueAsNumber:t.value;
   const isGrid=["cols","rows","gap"].includes(k),obj=isGrid?grid:el;
   const props={[k]:n};
   if(isGrid&&!obj.hasAttribute("data-cv-grid"))for(const name of ["cols","rows","gap"])props[name]=Number($('[data-layout="'+name+'"]').value);
   if(!isGrid&&["col","row","wide","high"].includes(k)&&!grid.hasAttribute("data-cv-grid")&&getComputedStyle(grid).display!=="grid"){
     model.arrange({kind:"set",id:key(grid),props:{cols:1,rows:1,gap:16}},"auto-grid");
   }
   try{model.arrange({kind:"set",id:key(obj),props},key(obj)+":"+k);refreshOutline();shadow.querySelector('[data-action="undo"]').disabled=false;shadow.querySelector('[data-action="redo"]').disabled=true;}
   catch(err){flash(err.message)}
 });
 function clean(){drag=null;marker.hidden=true;document.body.removeAttribute("data-cv-drag");frame.style.pointerEvents=""}
 const beginDrag=e=>{
    const b=e.target.closest("[data-entry],[data-op=drag]");if(!building||!b)return;
    drag=b.dataset.entry?{entry:entries().find(v=>v.id===b.dataset.entry)}:{node:box()};
    drag.full=drag.entry?drag.entry.kind==="sections"||drag.entry.data?.section:group==="section"||drag.node.matches("section");
    e.dataTransfer.effectAllowed=drag.node?"move":"copy";e.dataTransfer.setData("text/plain",drag.entry?.name||labelOf(drag.node));
    document.body.setAttribute("data-cv-drag","");
 };
 for(const origin of new Set([shadow,overlay])){
   origin.addEventListener("dragstart",beginDrag);
   origin.addEventListener("dragend",clean);
 }
 document.addEventListener("dragover",e=>{
  if(!drag||!building||e.composedPath().includes(host))return;
  if(!e.target.closest("main,footer")){marker.hidden=true;return}
  const dest=destFor(e.target,drag.full,e);if(!dest){marker.hidden=true;return}
  e.preventDefault();e.dataTransfer.dropEffect=drag.node?"move":"copy";marker.hidden=false;
  marker.textContent=dest.cell&&!drag.entry?.color&&!drag.entry?.font?"Col. "+dest.cell.col+" · Ligne "+dest.cell.row:"";
  rect(marker,drag.entry?.color||drag.entry?.font?e.target.getBoundingClientRect():dest.rect);
 },true);
 document.addEventListener("drop",e=>{
  if(!drag||!building||e.composedPath().includes(host))return;
  e.preventDefault();e.stopImmediatePropagation();const d=drag;clean();
  if(!e.target.closest("main,footer"))return;
  if(d.entry){apply(d.entry,e.target,e);return}
  const dest=destFor(e.target,d.full,e),el=d.full?top(d.node):d.node;
  if(!dest||el.contains(find(dest.parent))||key(el)===dest.before)return;
  change({kind:"move",id:key(el),parent:dest.parent,before:dest.before,cell:dest.cell},d.node);
 },true);
 return {active,pick,draw};
};
})();
