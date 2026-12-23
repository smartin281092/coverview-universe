/* Tailles de travail de l’éditeur local. Le document source est celui de la
   maquette avant initialisation. Aucune copie des styles ni des media queries. */
(() => {
  "use strict";
  const presets=[[390,"Mobile"],[480,"Grand mobile"],[768,"Tablette"],[1024,"Tablette paysage"],[1280,"Portable"],[1440,"Bureau"]];
  const label=w=>presets.find(([n])=>n===w)?.[1]||"Personnalisé";
  const customForm=w=>'<form class="bp-form"><label>Largeur personnalisée<div><input aria-label="Largeur personnalisée" type="number" inputmode="numeric" min="280" max="3840" required step="1" value="'+w+'"><span>px</span></div></label><button type="submit" class="action">Appliquer</button></form>';
  const option=(w,active,used)=>{
    const index=presets.findIndex(([n])=>n===w)+1;
    const keys=index?'aria-keyshortcuts="Alt+'+index+'" ':'';
    return '<button type="button" '+keys+'data-width="'+w+'" aria-pressed="'+(active===w)+'" title="'+label(w)+' · jusqu’à '+w+' px'+(used?' · modifié':'')+(index?' · Alt+'+index:'')+'"><span>'+label(w)+'</span><b>'+w+' px</b>'+(used?'<i aria-label="Modifié"></i>':'')+'</button>';
  };
  const shortcuts=(active,used=[])=>presets.map(([w])=>option(w,active,used.includes(w))).join("");
  window.cvBreakpoints=({shadow,pane,model,canvas,flash,pause,resume,change,selection})=>{
    // Dans srcdoc, les fragments relatifs seraient résolus sur le fichier de la
    // fenêtre principale. Garder la navigation de section dans le canvas.
    if(canvas)document.addEventListener("click",event=>{
      const link=event.target.closest("a[href]");
      if(!link||event.defaultPrevented)return;
      const path=link.getAttribute("href");
      if(path.startsWith("#")){
        event.preventDefault();
        const section=path==="#"?document.body:document.getElementById(decodeURIComponent(path.slice(1)));
        section?.scrollIntoView({block:"start"});
      }else if(["http:","https:","file:"].includes(link.protocol)&&!link.hasAttribute("download")){
        link.target="_blank";link.relList.add("noopener");
      }
    });
    let workspace;
    const remember=w=>{if(w&&!presets.some(([n])=>n===w))model.keepWidth(w)};
    function draw(){
      const active=model.limit,used=model.widths();
      const others=used.filter(w=>!presets.some(([n])=>n===w));
      if(active && !presets.some(([n])=>n===active)&&!others.includes(active))others.push(active);
      pane.innerHTML='<div class="bp-options">'+
        '<button class="bp-base" type="button" data-width="0" aria-pressed="'+!active+'"><span>Toutes les tailles</span><b>Base</b></button>'+
        shortcuts(active,used)+others.map(w=>option(w,active,used.includes(w))).join("")+'</div>'+
        customForm(active||Math.min(3840,Math.max(280,innerWidth)))+
        '<p class="bp-note">Alt + 1 à 6 pour les formats prédéfinis · Alt + 0 pour la base.</p>'+
        '<p class="bp-note">'+(active?'Les réglages s’appliquent jusqu’à <strong>'+active+' px</strong>.':'La base s’applique à toutes les largeurs.')+' À taille plus petite, les réglages les plus précis prennent le dessus.</p>'+
        '<p class="bp-note">Espacements, styles, grilles et positions suivent la largeur choisie. Les textes, les noms et les ajouts de composants restent communs.</p>'+
        (used.includes(active)?'<button type="button" class="action bp-clear" data-clear-width>'+(others.includes(active)?'Supprimer le breakpoint de '+active+' px':'Effacer les réglages ≤ '+active+' px')+'</button>':'');
    }
    function choose(width){
      if(!width){canvas?.close();return}
      if(!model.validWidth(width)){flash("Indiquez une largeur de 280 à 3 840 px.");return}
      if(canvas)canvas.switchTo(width);
      else if(!workspace)open(width);
    }
    function shortcut(e){
      if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!/^Digit[0-6]$/.test(e.code))return false;
      e.preventDefault();
      const n=Number(e.code.slice(-1));
      choose(n?presets[n-1][0]:0);
      return true;
    }
    function controls(el){
      el.addEventListener("click",e=>{
        const btn=e.target.closest("[data-width]");
        if(btn)choose(+btn.dataset.width);
        if(e.target.closest("[data-clear-width]")){
          model.clearWidth(model.limit);change(model.limit,true);flash("Réglages effacés · Ctrl+Z pour annuler");
        }
      });
      el.addEventListener("submit",e=>{
        if(!e.target.matches(".bp-form"))return;
        e.preventDefault();choose(e.target.querySelector("input").valueAsNumber);
      });
    }
    controls(pane);
    function open(width){
      if(!window.cvSourceMaquette){flash("Rechargez la maquette pour activer les breakpoints.");return}
      const saved=pause();
      const bench=document.createElement("dialog");
      bench.className="bp-bench";bench.setAttribute("aria-label","Aperçu responsive");
      bench.innerHTML='<header class="bp-bar"><button class="bp-back" type="button" title="Revenir à toutes les tailles"><span aria-hidden="true">‹</span> Toutes les tailles</button><div class="bp-shortcuts"></div>'+customForm(width)+'<output aria-label="Zoom du canvas"></output></header>'+
        '<div class="bp-desk"><iframe title="Maquette à la largeur choisie"></iframe><span class="bp-loading">Ouverture de la maquette…</span></div><aside class="bp-portal"></aside>';
      const $=q=>bench.querySelector(q), frame=$("iframe"),desk=$(".bp-desk"),bar=$(".bp-bar");
      const portal=$(".bp-portal"), controller=new AbortController();
      let api,timer;
      workspace=bench;shadow.append(bench);
      const overflow=document.documentElement.style.overflow;
      document.documentElement.style.overflow="hidden";
      bench.showModal();
      const fit=()=>{
        // Le zoom ne change jamais la largeur CSS du viewport dans le cadre.
        const side=portal.shadowRoot?.querySelector(".panel:not([hidden])");
        const reserved=side&&desk.clientWidth>=980?side.offsetWidth+Math.max(60,desk.clientWidth*.03+24):0;
        const left=side?.classList.contains("left-side")&&side.classList.contains("components")?reserved:0;
        const available=desk.clientWidth-reserved;
        const scale=Math.min(1,Math.max(1,available-28)/width);
        const height=Math.max(1,desk.clientHeight-16);
        Object.assign(frame.style,{width:width+"px",height:Math.floor(height/scale)+"px",left:(left+(available-width*scale)/2)+"px",transform:"scale("+scale+")"});
        $("output").textContent=Math.round(scale*100)+" %";
      };
      const observer=new ResizeObserver(fit);
      observer.observe(desk);
      const placement=new MutationObserver(fit);
      const switchTo=w=>{
        if(!api)return;
        width=w;frame.cvCanvas.width=w;
        $(".bp-form input").value=w;
        $(".bp-shortcuts").innerHTML=shortcuts(w);
        fit();api.change(w,false);api.remember(w);
      };
      const close=()=>{
        if(!workspace)return;
        clearTimeout(timer);controller.abort();observer.disconnect();placement.disconnect();
        const result=api?.selection()||saved;
        bench.close();bench.remove();workspace=null;
        document.documentElement.style.overflow=overflow;
        resume(result);
      };
      bar.addEventListener("click",e=>{
        if(e.target.closest(".bp-back"))close();
        const preset=e.target.closest("[data-width]");
        if(preset)switchTo(+preset.dataset.width);
      });
      bar.addEventListener("submit",e=>{e.preventDefault();switchTo(e.target.querySelector("input").valueAsNumber)});
      bench.addEventListener("cancel",e=>{e.preventDefault();close()});
      $(".bp-shortcuts").innerHTML=shortcuts(width);
      fit();
      // srcdoc hérite de l’origine et des chemins relatifs de la maquette sous file://.
      // Le panneau reste à taille réelle même si le canvas est réduit.
      frame.cvCanvas={...saved,pathname:location.pathname,width,portal,switchTo,close,
        ready(child){
          api=child;clearTimeout(timer);
          $(".bp-loading").remove();frame.style.visibility="visible";
          const panel=portal.shadowRoot.querySelector(".panel");
          observer.observe(panel);
          placement.observe(panel,{attributeFilter:["class","hidden"]});
          document.addEventListener("keydown",child.keys,{capture:true,signal:controller.signal});
          fit();frame.focus();
        }
      };
      timer=setTimeout(()=>{if(!api){close();flash("Le chargement de l’aperçu a échoué. Votre brouillon est conservé.");}},12000);
      frame.srcdoc=window.cvSourceMaquette;
    }
    return {draw,shortcut,get open(){return !!workspace;},attach(keys){
      if(canvas){remember(model.limit);canvas.ready({change,selection,keys,remember})}
    }};
  };
})();
