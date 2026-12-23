/* Brouillon de la maquette. Les liens et les éléments d’origine sont reconstruits
   à partir du document local. Le fichier de réglages ne transporte aucun HTML. */
(() => {
  "use strict";
  const blockTags = "h1,h2,h3,h4,h5,p,blockquote,summary,figcaption,dt,dd,li";
  const nitroFaces = [
    ["Waldenburg","Buch",300,"waldenburg-buch"],["Waldenburg","Normal",400,"waldenburg-normal"],
    ["Waldenburg","Fett",700,"waldenburg-fett"],["Inter","Variable",400,"inter"]
  ].map(([family,cut,weight,name])=>({family,cut,weight,alias:"cvf-nitro-"+name,
    file:name+".woff2",axis:name==="inter"?[100,400,900]:null,style:"normal",origin:"Nitro"}));
  window.CoverViewFontes=[...(window.CoverViewFontes||[]),...nitroFaces];
  const knownFonts = new Set((window.CoverViewFontes || []).map(face => face.alias));
  const colors = window.couleursCoverView;
  const blendModes = new Map([
    ["normal","Normal"],["multiply","Produit (Multiply)"],["darken","Obscurcir"],
    ["color-burn","Densité couleur +"],["screen","Superposition (Screen)"],
    ["lighten","Éclaircir"],["color-dodge","Densité couleur −"],
    ["overlay","Incrustation (Overlay)"],["soft-light","Lumière tamisée"],
    ["hard-light","Lumière crue"],["difference","Différence"],["exclusion","Exclusion"],
    ["hue","Teinte"],["saturation","Saturation"],["color","Couleur"],["luminosity","Luminosité"]
  ]);
  const distances = /^(margin|padding)(Top|Right|Bottom|Left)$|^(rowGap|columnGap|fontSize|letterSpacing|lineHeight)$/;
  const newSpan = /^s-[a-z0-9-]{5,60}$/;
  const layer = () => ({ styles: {}, layout: [] });
  const neutral = () => ({ texts: {}, ...layer(), breakpoints: {} });
  const validWidth = w => Number.isInteger(w) && w >= 280 && w <= 3840;
  const copy = value => JSON.parse(JSON.stringify(value));

  function validSetting(key, value) {
    if (key === "mixBlendMode") return blendModes.has(value);
    if (key === "opacity") return typeof value==="string" && /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(value);
    if (key === "paint") return !!colors.normalize(value);
    if (key === "fontFamily") return knownFonts.has(value);
    if (key === "fontWeight") return Number.isInteger(+value) && +value >= 1 && +value <= 1000;
    if (key === "fontStyle") return ["normal","italic","oblique"].includes(value);
    if (key === "textTransform") return ["none","uppercase","lowercase","capitalize"].includes(value);
    if (key === "width" || key === "maxWidth") return typeof value==="string" && /^(?:\d+\.?\d*|\.\d+)(?:px|%)$/.test(value);
    if (!distances.test(key) || typeof value !== "string" || !/^-?(?:\d+\.?\d*|\.\d+)(?:px|em)?$/.test(value)) return false;
    return CSS.supports(key.replace(/[A-Z]/g, c => "-"+c.toLowerCase()), value);
  }

  function createModel(edition, canvas) {
    const ink=window.creerDegradesCoverView();
    const originals = new Map(), initialText = new Map();
    // Les premières maquettes numérotaient tout <main> d’un seul tenant.
    // Garder les anciennes adresses des éléments repris protège les brouillons
    // locaux quand le nombre d’éléments du bandeau et du carrousel change.
    const legacy = new Map(), retired = new Set();
    let offset = 1;
    for (const section of edition === "site" ? [] : document.querySelectorAll("main>section")) {
      const elements = [section,...section.querySelectorAll("*")];
      const size = {reperes:76,situations:71}[section.id];
      const rememberAt = (el,n) => {if (el) legacy.set(el,"main-"+(offset+n));};
      if (!size) elements.forEach(rememberAt);
      else {
        for(let i=0;i<size;i++) retired.add("main-"+(offset+i));
        const group = (el, start) => {if(el)[el,...el.querySelectorAll("*")].forEach((node,i)=>rememberAt(node,start+i));};
        rememberAt(section,0); rememberAt(section.firstElementChild,1);
        if(section.id==="reperes"){
          rememberAt(section.querySelector(".proof-shell"),2);
          rememberAt(section.querySelector(".proof-facts"),4);
          group(section.querySelector(".partner-row"),29);
        } else {
          group(section.querySelector(".section-head"),2);
          rememberAt(section.querySelector(".profile-carousel"),7);
          section.querySelectorAll(".profile-panel").forEach((panel,i)=>{
            const start=8+i*10;
            rememberAt(panel,start);rememberAt(panel.querySelector("h3"),start+1);
            rememberAt(panel.querySelector(".profile-description"),start+2);
            group(panel.querySelector(".attributes"),start+3);
            group(panel.querySelector("a[data-group]"),start+8);
          });
          group(section.querySelector(".end-link"),68);
        }
        elements.forEach((el,i)=>{if(!legacy.has(el))legacy.set(el,section.id+"-v2-"+i);});
      }
      offset+=size||elements.length;
    }
    // L’ancienne version de Champ vert numérotait la retraite à partir de 47
    // et les chapitres sur papier selon leur position absolue dans le DOM.
    // Ne jamais réattribuer leurs brouillons aux nouveaux éléments du bandeau.
    if (document.querySelector(".champ-vert .liaison")) {
      const main=document.querySelector("main");
      // Conserver la place de l’ancienne question dans les deux numérotations des brouillons.
      const afterQuestion=main.querySelector(".first-view h1 + .doors");
      if(afterQuestion) retired.add("main-23");
      let index=0;
      let contactIndex=0;
      main.querySelectorAll("*").forEach(el=>{
        if(el.closest(".contact-links")){
          // Réserver les anciennes positions du lien téléphone, du SVG et du tracé.
          if(el.matches(".contact-links")){
            for(let i=0;i<3;i++) retired.add("paysage-"+index++);
          }
          legacy.set(el,"contact-direct-"+contactIndex++);
          return;
        }
        if(el.matches(".premium-period")){
          legacy.set(el,"premium-period");
          return;
        }
        if(el===afterQuestion) index++;
        if(el.closest(".network")){
          legacy.set(el,"orb-"+index++);
        }else if(el.closest(".door-portrait")){
          legacy.set(el,"portrait-"+el.closest("[data-door]").dataset.door+"-"+el.localName);
        }else legacy.set(el,el.matches(".nav-toggle")?"menu-mobile":"paysage-"+index++);
      });
      for (const [id,first] of Object.entries({ouverture:1,assurances:102,retraite:47,independants:163,conseiller:176,prix:196,questions:208})) {
        const section=document.getElementById(id);
        let n=first;
        for (const node of [section,...section.querySelectorAll("*")]) {
          if(node.matches(".premium-period")) continue;
          if(node===afterQuestion) n++;
          if(node.matches(".faq-intro,.faq-note")){
            legacy.set(node,node.className);
            continue;
          }
          if(node.matches(".faq-intro .actions")) n=229;
          if(node.matches("#questions .faq-list")) n=212;
          if (node.matches(".signature,.finma-tag,.finma-tag *,.nav-toggle,.door-portrait,.door-portrait *")) continue;
          if (id!=="ouverture" && node.closest(".field")) continue;
          if (id==="retraite" && node.matches(".spread")) n=52;
          legacy.set(node,"main-"+n++);
        }
      }
      for (let i=47;i<=175;i++) retired.add("main-"+i);
    }
    // Glass 1 plaçait le badge sous le menu. Maintenir ses clés après le déplacement.
    if(document.body.classList.contains("glass")){
      let n=0, extra=0;
      for(const el of document.querySelectorAll("main *")){
        if(el.matches(".signature,.nav .explore,.composition,.cast,.cast *"))legacy.set(el,"glass-extra-"+extra++);
        else if(el.closest("header .finma-tag"))legacy.set(el,"main-"+(26+[...document.querySelectorAll("header .finma-tag,header .finma-tag *")].indexOf(el)));
        else { if(el.matches("#ouverture .spread"))n=28;legacy.set(el,"main-"+(++n)); }
      }
    }
    const roots = [...document.querySelectorAll("main,body>footer,body>dialog")];
    // La grille native ne doit pas décaler les adresses des sections qui la suivent.
    const partners = document.querySelector('body[data-variant="nitro-coverview"] main #partenaires');
    let partnerIndex=0;
    for (const root of roots) {
      const prefix = root.matches(".field-footer") ? "field-footer" : root.id || root.tagName.toLowerCase();
      // Les deux accents du H1 de Nitro ont leurs propres clés. Les anciennes
      // adresses du saut de ligne, des cartes et de la suite restent stables.
      const insurers=root.id==="compagnies"&&document.body.dataset.variant==="nitro-coverview";
      let index=0;
      [root,...root.querySelectorAll("*")].forEach(el => {
        // Le tableau à douze alternatives a remplacé celui des quatre banques.
        // Les brouillons antérieurs gardent le titre et les commandes du panneau.
        const revised = root.id==="projection-horizon" && !el.matches("dialog,.dialog-top,.dialog-top *,h2");
        // L’ancien libellé séparé de Liechtenstein Life occupait une clé.
        // Les cinq marques ajoutées ne décalent pas le texte et l’appel du panneau.
        if(insurers&&el.matches(".brand-helsana"))retired.add(prefix+"-"+index++);
        const insurer=insurers&&el.closest("[data-nitro-insurer]")?.dataset.nitroInsurer;
        const word=el.dataset.nitroWord;
        const partner=partners?.contains(el);
        const id = partner ? "nitro-partners-"+partnerIndex++ : insurer ? "nitro-insurer-"+insurer+"-"+el.localName : word ? "nitro-word-"+word : legacy.get(el) || prefix+(revised?"-catalogue-":"-")+index;
        if(!word&&!insurer&&!partner)index++;
        retired.delete(id);
        el.dataset.cvId = id;
        originals.set(id, el.cloneNode(false));
      });
    }
    const namespace = document.body.classList.contains("orientation") ? "coverview.orientation." : "coverview.maquette.";
    const pathname = canvas?.pathname || location.pathname;
    const oldStorageKey = namespace+"1/"+edition+"/"+pathname;
    const storageKey = namespace+"2/"+edition+"/"+pathname;
    let state = neutral(), undo = [], redo = [], previousGroup = "", previousTime = 0;
    let persistent = true, limit = canvas?.width || 0, editing = false;
    // En lecture, suivre le viewport. En édition, isoler la base ou la largeur choisie.
    const activeWidth = () => limit || (editing ? Infinity : innerWidth);
    const widths = () => Object.keys(state.breakpoints).map(Number).sort((a,b)=>b-a);
    const local = () => limit ? (state.breakpoints[limit] ??= layer()) : state;
    let rendered = {}, activeLayers = "";
    function reflow(force=false,restoreText) {
      const applicable=widths().filter(w => activeWidth() <= w);
      if(!force && applicable.join()===activeLayers)return;
      activeLayers=applicable.join();
      const styles={...state.styles}, layout=state.layout.slice();
      for(const width of applicable){
        const part=state.breakpoints[width];
        layout.push(...part.layout);
        for(const [key,props] of Object.entries(part.styles))styles[key]={...styles[key],...props};
      }
      composition?.sync(layout,state.layout.length);
      restoreText?.();
      for(const key of new Set([...Object.keys(rendered),...Object.keys(styles)])){
        if(force||rendered[key]!==styles[key])applyStyles(key,rendered[key],styles[key]);
      }
      rendered=styles;
    }
    function setView(width,on) {
      if(width && !validWidth(width))throw Error("Largeur hors limites.");
      if(limit!==width||editing!==on)previousGroup="";
      limit=width;editing=on;
      reflow();
    }
    const nodes = key => {
      if (!key) return [];
      const attr = newSpan.test(key) ? "data-cv-span" : "data-cv-id";
      return [...document.querySelectorAll("["+attr+'="'+CSS.escape(key)+'"]')];
    };
    const keyOf = el => el?.dataset.cvSpan || el?.dataset.cvId;
    const area = el => el instanceof Element && el.closest("main,body>footer,body>dialog") && !el.closest(".field,.card-sheen,.profile-visual,.nav-toggle,[aria-hidden=true],button[data-motion],[data-motion-toggle],[data-brands],[data-close]");
    function owner(el) {
      if (!area(el)) return null;
      return el.closest(blockTags) || el.closest("a,button") || el.closest("[data-cv-id]");
    }
    function encode(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.data;
      if (!(node instanceof Element)) return [];
      const children = [...node.childNodes].flatMap(n => encode(n));
      if (node.dataset.cvSpan) return {s:node.dataset.cvSpan,c:children};
      if (node.dataset.cvId) return {n:node.dataset.cvId,c:children};
      if (node.tagName === "BR") return {br:true};
      return children;
    }
    const contents = el => [...el.childNodes].flatMap(node => encode(node));
    function remember(el) {
      const key = el.dataset.cvId;
      if (!initialText.has(key)) initialText.set(key, contents(el));
    }
    function decode(part) {
      if (typeof part === "string") return document.createTextNode(part);
      if (part.br) return document.createElement("br");
      const el = part.n ? originals.get(part.n).cloneNode(false) : document.createElement("span");
      if (part.s) el.dataset.cvSpan = part.s;
      el.append(...part.c.map(decode));
      return el;
    }
    // Un libellé peut partager son lien avec un canvas animé ou un pictogramme.
    // Garder les éléments d’origine et leurs écouteurs quand seul le texte change.
    function restoreContents(el,parts) {
      const children=new Map([...el.children].map(n=>[n.dataset.cvId,n]));
      const next=parts.map((part,i)=>{
        const node=el.childNodes[i];
        if(typeof part==="string"&&node?.nodeType===3){node.data=part;return node;}
        const child=part.n&&children.get(part.n);
        if(!child)return decode(part);
        restoreContents(child,part.c);return child;
      });
      if(next.length!==el.childNodes.length||next.some((n,i)=>n!==el.childNodes[i]))el.replaceChildren(...next);
    }
    function paint(el, value) {
      if (value.kind === "solid") {
        // Une couleur sur un CTA conserve la matière et le reflet de son fond.
        if (getComputedStyle(el).backgroundClip.includes("text")) {
          el.style.backgroundImage = "none"; el.style.backgroundColor = "transparent";
        }
        el.style.color = value.color; el.style.webkitTextFillColor = value.color;
      } else {
        el.style.backgroundImage = colors.gradient(value);
        el.style.backgroundClip = "text"; el.style.webkitBackgroundClip = "text";
        el.style.backgroundColor = "transparent"; el.style.color = "transparent"; el.style.webkitTextFillColor = "transparent";
      }
    }
    const inkProps = ["backgroundImage","backgroundColor","backgroundClip","webkitBackgroundClip","color","webkitTextFillColor"];
    function applyStyles(key, old = {}, next = {}) {
      for (const el of nodes(key)) {
        const initial = originals.get(key);
        if(el.matches("a,span,strong,em,b,i,small") && [...Object.keys(old),...Object.keys(next)].some(k=>/^(width|margin|padding)/.test(k))){
          el.style.display=initial?.style.display||"";
          if(Object.keys(next).some(k=>/^(width|margin|padding)/.test(k))&&getComputedStyle(el).display==="inline")el.style.display="inline-block";
        }
        for (const k of new Set([...Object.keys(old),...Object.keys(next)])) {
          for (const prop of k==="paint" ? inkProps : [k]) el.style[prop] = initial?.style[prop] || "";
        }
        for (const [k,v] of Object.entries(next)) {
          if (k==="paint") paint(el,v);
          else if(k==="rowGap"||k==="columnGap")el.style.setProperty(k==="rowGap"?"row-gap":"column-gap",v,"important");
          else el.style[k]=v;
        }
        if (old.paint || next.paint) ink.changed(el,next.paint);
      }
      ink.schedule();
    }
    // L’historique retient des états de cette maquette, pas des références DOM périmées.
    function persist() {
      try { localStorage.setItem(storageKey,JSON.stringify({version:1,edition,...state})); persistent=true; }
      catch { persistent=false; }
    }
    function checkpoint(group) {
      const now=Date.now();
      if (!group || group!==previousGroup || now-previousTime>800) {
        undo.push(copy(state)); if (undo.length>60) undo.shift();
      }
      previousTime=now;previousGroup=group;redo=[];
    }
    const composition=window.cvComposition?.({nodes,keyOf,originals,remember,validSetting,applyStyles});
    function restore(next) {
      const previous=state;
      state=copy(next);
      reflow(true,()=>{
        for (const key of new Set([...Object.keys(previous.texts),...Object.keys(next.texts)])) {
          const el=nodes(key)[0]; if (!el) continue;
          remember(el);
          restoreContents(el,next.texts[key] || initialText.get(key));
        }
      });
    }
    function validate(draft) {
      if (draft?.version!==1 || draft.edition!==edition || !draft.texts || !draft.styles) throw Error("Choisissez un fichier de réglages de cette maquette.");
      const result=neutral(), spans=new Set(), removedSpans=new Set();
      if(draft.layout?.length){if(!composition)throw Error("Bibliothèque indisponible."); result.layout=composition.check(draft.layout);}
      const obsolete=key=>retired.has(key)||/^outil-(health|lpp|audit)-\d+$/.test(key)||
        (!originals.has(key)&&/^projection-horizon-\d+$/.test(key));
      for (const [key,parts] of Object.entries(draft.texts)) {
        if(obsolete(key)&&Array.isArray(parts)){
          const collect=p=>{if(p?.s)removedSpans.add(p.s);if(Array.isArray(p?.c))p.c.forEach(collect);};
          parts.forEach(collect);continue;
        }
        const el=nodes(key)[0]||composition?.staged(key);
        if (!originals.has(key)||!el||!Array.isArray(parts)) throw Error("Bloc de texte inconnu.");
        remember(el);
        const allowed=new Set();
        function index(part) { if (part?.n) allowed.add(part.n); if(part?.c) part.c.forEach(index); }
        initialText.get(key).forEach(index);
        const seen=new Set();
        function check(part,depth) {
          if (typeof part==="string") return;
          if (depth>35 || !part || typeof part!=="object") throw Error("Texte illisible.");
          if (part.br===true&&!part.n&&!part.s) return;
          if (!Array.isArray(part.c)) throw Error("Fragment illisible.");
          if (part.n) {
            if (!allowed.has(part.n)||seen.has(part.n)||part.s) throw Error("Fragment d’origine inconnu.");
            seen.add(part.n);
          } else if (newSpan.test(part.s)) spans.add(part.s);
          else throw Error("Span inconnu.");
          part.c.forEach(p=>check(p,depth+1));
        }
        parts.forEach(p=>check(p,0));result.texts[key]=parts;
      }
      function checkedStyles(styles) {
        if(!styles||typeof styles!=="object"||Array.isArray(styles))throw Error("Styles illisibles.");
        const checked={};
        for (const [key,settings] of Object.entries(styles)) {
          if(obsolete(key)||(removedSpans.has(key)&&!spans.has(key)))continue;
          if ((!originals.has(key)&&!spans.has(key))||!settings||typeof settings!=="object"||Array.isArray(settings)) throw Error("Élément de style inconnu.");
          if (!Object.entries(settings).every(([k,v])=>validSetting(k,v))) throw Error("Réglage de style invalide.");
          checked[key]=settings.paint ? {...settings,paint:colors.normalize(settings.paint)} : settings;
        }
        return checked;
      }
      result.styles=checkedStyles(draft.styles);
      for(const [width,part] of Object.entries(draft.breakpoints||{})){
        if(!validWidth(+width)||String(+width)!==width||!Array.isArray(part?.layout)||
          part.layout.some(op=>!["set","move","hide"].includes(op?.kind)))throw Error("Breakpoint incorrect.");
        result.breakpoints[width]={styles:checkedStyles(part.styles),layout:composition.check(part.layout)};
      }
      return result;
    }
    // Un seul historique d’annulation, même quand le canvas passe dans un cadre de prévisualisation.
    function transfer(session){
      restore(validate({version:1,edition,...session.state}));
      undo=copy(session.undo);redo=copy(session.redo);previousGroup="";persistent=session.persistent;
    }
    if(canvas)transfer(canvas.session);
    else try {
      const saved=localStorage.getItem(storageKey)??localStorage.getItem(oldStorageKey);
      if (saved) restore(validate(JSON.parse(saved)));
    } catch { persistent=false; }
    window.addEventListener("resize",()=>reflow());
    function set(key,patch,group) {
      if (!nodes(key).length || !Object.entries(patch).every(([k,v])=>v===null||validSetting(k,v))) return;
      const old=(limit?state.breakpoints[limit]:state)?.styles[key]||{}, next={...old};
      for (const [k,v] of Object.entries(patch)) { if(v===null) delete next[k]; else next[k]=k==="paint"?colors.normalize(v):v; }
      if(JSON.stringify(old)===JSON.stringify(next))return;
      checkpoint(group);
      const styles=local().styles;
      if (Object.keys(next).length) styles[key]=next; else delete styles[key];
      // Pendant la saisie d’une valeur, ne toucher ni aux autres éléments ni au DOM de la grille.
      const effective={...state.styles[key]};
      for(const width of widths())if(activeWidth()<=width)Object.assign(effective,state.breakpoints[width].styles[key]);
      applyStyles(key,rendered[key],effective);
      if(Object.keys(effective).length)rendered[key]=effective;else delete rendered[key];
      activeLayers=widths().filter(w=>activeWidth()<=w).join();
      persist();
    }
    // Les étapes intermédiaires du geste appartiennent au canvas. Seul le
    // relâchement passe par set(), donc une longue pause ne découpe pas Annuler.
    function preview(key){
      const base=rendered[key]||{};
      let shown=base,patch={};
      return {
        show(values){
          if(!Object.entries(values).every(([k,v])=>validSetting(k,v)))return;
          const next={...base,...values};
          applyStyles(key,shown,next);shown=next;patch=values;
        },
        finish(save){
          applyStyles(key,shown,base);
          if(save&&Object.keys(patch).length)set(key,patch);
        }
      };
    }
    function capture(el) {
      const key=el.dataset.cvId,tree=contents(el);
      if(JSON.stringify(tree)===JSON.stringify(initialText.get(key)))delete state.texts[key];else state.texts[key]=tree;
    }
    function prune() {
      for(const part of [state,...Object.values(state.breakpoints)]){
        for(const key of Object.keys(part.styles))if(newSpan.test(key)&&!nodes(key).length)delete part.styles[key];
      }
      reflow(true);
    }
    function partsOf(range) {
      if (!range || range.collapsed) return [];
      const element=node=>node.nodeType===Node.ELEMENT_NODE?node:node.parentElement;
      if(!area(element(range.startContainer))||!area(element(range.endContainer)))return [];
      let root=range.commonAncestorContainer;
      const fragments=[];
      function read(node){
        if (!node.data.length || !range.intersectsNode(node) || !area(node.parentElement)) return;
        const from=node===range.startContainer?range.startOffset:0,to=node===range.endContainer?range.endOffset:node.length;
        const block=owner(node.parentElement);
        if(to>from && block) fragments.push({node,from,to,block});
      }
      if(root.nodeType===Node.TEXT_NODE)read(root);
      else {const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(walker.nextNode())read(walker.currentNode);}
      return fragments;
    }
    function wrap(range) {
      const parts=partsOf(range);if(!parts.length)return null;
      const blocks=new Set(parts.map(p=>p.block));
      for(const el of blocks)remember(el);
      checkpoint();
      const key="s-"+(crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));
      for(const {node,from,to} of parts){
        if(to<node.length)node.splitText(to);
        const piece=from?node.splitText(from):node;
        const span=document.createElement("span");span.dataset.cvSpan=key;
        piece.replaceWith(span);span.append(piece);
      }
      for(const el of blocks)capture(el);
      ink.schedule();persist();return key;
    }
    function written(el,previous,group){
      if(JSON.stringify(contents(el))===previous)return;
      checkpoint(group);capture(el);prune();ink.schedule();persist();
    }
    function unwrap(key){
      if(!newSpan.test(key))return;
      const pieces=nodes(key),blocks=new Set(pieces.map(owner));
      if(!pieces.length)return;
      for(const block of blocks)remember(block);
      checkpoint();
      for(const piece of pieces)piece.replaceWith(...piece.childNodes);
      for(const block of blocks){block.normalize();capture(block);}
      prune();ink.schedule();persist();
    }
    function history(back){
      const from=back?undo:redo,to=back?redo:undo;
      if(!from.length)return;
      to.push(copy(state));restore(validate({version:1,edition,...from.pop()}));previousGroup="";persist();
    }
    function arrange(command,group) {
      composition.check([command]);
      checkpoint(group);
      // L’insertion et le nom appartiennent au contenu commun. Les autres gestes sont locaux.
      if(command.kind==="insert"||command.kind==="name"){
        if(limit && command.kind==="insert" && command.cell){
          const {cell,...insert}=command;
          state.layout.push(insert);
          local().layout.push({kind:"set",id:command.id,props:{col:cell.col,row:cell.row}});
        }else state.layout.push(command);
      }else local().layout.push(command);
      reflow(true);
      ink.schedule();persist();
    }
    return {nodes,keyOf,owner,area,remember,contents,restoreContents,wrap,unwrap,partsOf,written,set,preview,blendModes,arrange,composition,
      inkSource:ink.source,
      setView,widths,transfer,validWidth,
      session(){return {state:copy(state),undo:undo.slice(),redo:redo.slice(),persistent};},
      get limit(){return limit;},
      keepWidth(width){
        if(!validWidth(width)||state.breakpoints[width])return;
        state.breakpoints[width]=layer();persist();
      },
      clearWidth(width){if(!state.breakpoints[width])return;checkpoint();delete state.breakpoints[width];reflow(true);persist();},
      refresh(){reflow(true);},
      get settings(){return rendered;}, get persistent(){return persistent;},
      get canUndo(){return !!undo.length;},get canRedo(){return !!redo.length;},history,
      export(){return JSON.stringify({version:1,edition,...state},null,2);},
      import(data){const next=validate(data);checkpoint();restore(next);persist();},
      reset(){checkpoint();restore(neutral());persist();}
    };
  }
  window.creerModeleCoverView=createModel;
})();
