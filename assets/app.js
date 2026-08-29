(function(){
  "use strict";
  var racine=document.documentElement;
  var doux=matchMedia("(prefers-reduced-motion: reduce)");

  // --- Bilingue : servi en français, bascule seulement sur choix explicite ---
  var boutons=document.querySelectorAll("[data-set-lang]");
  function poserLangue(code,memoriser){
    racine.setAttribute("data-lang",code);
    racine.setAttribute("lang",code==="en"?"en":"fr");
    Array.prototype.forEach.call(boutons,function(b){
      b.setAttribute("aria-pressed",String(b.getAttribute("data-set-lang")===code));
    });
    majDispo();
    if(memoriser){try{localStorage.setItem("langue",code);}catch(e){}}
  }
  Array.prototype.forEach.call(boutons,function(b){
    b.addEventListener("click",function(){poserLangue(b.getAttribute("data-set-lang"),true);});
  });
  try{var memo=localStorage.getItem("langue");if(memo==="en"||memo==="fr")poserLangue(memo,false);}catch(e){}

  var an=document.getElementById("annee");if(an)an.textContent=new Date().getFullYear();

  // --- Ouvert / Fermé en heure de Montréal, calculé sur les heures réelles ---
  var HEURES={0:null,1:[510,1140],2:[510,1140],3:[510,1140],4:[510,1140],5:[510,1140],6:[600,1080]};
  function montrealNow(){
    var parts=new Date().toLocaleString("en-US",{timeZone:"America/Toronto",hour:"2-digit",minute:"2-digit",hour12:false}).split(":");
    var jourTxt=new Date().toLocaleString("en-US",{timeZone:"America/Toronto",weekday:"short"});
    var map={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
    return {j:map[jourTxt],min:parseInt(parts[0],10)*60+parseInt(parts[1],10)};
  }
  function heureFr(m){var h=Math.floor(m/60),mm=m%60;return h+" h"+(mm?(" "+(mm<10?"0":"")+mm):"");}
  function heureEn(m){var h=Math.floor(m/60),mm=m%60;var ap=h>=12?"p.m.":"a.m.";var h12=((h+11)%12)+1;return h12+(mm?":"+(mm<10?"0":"")+mm:"")+" "+ap;}
  var JOURS_FR=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
  var JOURS_EN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  function prochaineOuverture(now){
    for(var i=0;i<8;i++){
      var j=(now.j+i)%7;var plage=HEURES[j];if(!plage)continue;
      if(i===0){
        if(now.min<plage[0]) return {fr:"à "+heureFr(plage[0]),en:"at "+heureEn(plage[0])};
        continue;
      }
      if(i===1) return {fr:"demain à "+heureFr(plage[0]),en:"tomorrow at "+heureEn(plage[0])};
      return {fr:JOURS_FR[j]+" à "+heureFr(plage[0]),en:JOURS_EN[j]+" at "+heureEn(plage[0])};
    }
    return {fr:"bientôt",en:"soon"};
  }
  function majDispo(){
    var el=document.getElementById("dispo");if(!el)return;
    var now=montrealNow();var plage=HEURES[now.j];
    var ouvert=!!(plage&&now.min>=plage[0]&&now.min<plage[1]);
    var en=racine.getAttribute("data-lang")==="en";
    var txt=document.getElementById("dispo-txt");
    el.classList.remove("ouvert","ferme");el.classList.add(ouvert?"ouvert":"ferme");
    if(ouvert){
      txt.textContent=en?("Open now · until "+heureEn(plage[1])):("Ouvert · jusqu'à "+heureFr(plage[1]));
    }else{
      var pk=prochaineOuverture(now);
      txt.textContent=en?("Closed · opens "+pk.en):("Fermé · ouvre "+pk.fr);
    }
  }
  // marquer le jour courant dans le tableau des heures
  (function(){
    var now=montrealNow();
    var lignes=document.querySelectorAll("#heures .ligne");
    Array.prototype.forEach.call(lignes,function(l){
      if(parseInt(l.getAttribute("data-j"),10)===now.j){
        l.classList.add("actif");
        var plage=HEURES[now.j];
        if(plage&&now.min>=plage[0]&&now.min<plage[1]){
          var h=l.querySelector(".h");
          if(h){var b=document.createElement("span");b.className="maintenant";
            b.textContent=(racine.getAttribute("data-lang")==="en"?"Open":"Ouvert");h.appendChild(b);}
        }
      }
    });
  })();
  majDispo();
  setInterval(majDispo,60000);

  // --- Révélations : filet ciblé pour ne jamais laisser la page vide ---
  var cibles=document.querySelectorAll(".reveler");
  function revelerVisible(){
    var h=window.innerHeight||document.documentElement.clientHeight;
    Array.prototype.forEach.call(cibles,function(el){
      if(el.classList.contains("vu"))return;
      var r=el.getBoundingClientRect();
      if(r.top<h&&r.bottom>0)el.classList.add("vu");
    });
  }
  if(doux.matches||!("IntersectionObserver" in window)){
    Array.prototype.forEach.call(cibles,function(el){el.classList.add("vu");});
  }else{
    var obs=new IntersectionObserver(function(entrees){
      entrees.forEach(function(e){if(e.isIntersecting){e.target.classList.add("vu");obs.unobserve(e.target);}});
    },{rootMargin:"0px 0px -10% 0px",threshold:.08});
    Array.prototype.forEach.call(cibles,function(el){obs.observe(el);});
    setTimeout(revelerVisible,1200);
    setTimeout(revelerVisible,3000);
    addEventListener("beforeprint",function(){Array.prototype.forEach.call(cibles,function(el){el.classList.add("vu");});});
  }

  // --- Vidéo du hero : le poster JPEG est le LCP ; preload=none, donc on
  // charge explicitement puis on ne dévoile qu'au 1er "playing" (sinon cadre noir).
  // Pas de téléchargement en mouvement réduit ni en économiseur de données. ---
  var video=document.getElementById("video-hero");
  function brancherVideo(){
    if(!video||doux.matches) return;
    var co=navigator.connection;
    if(co&&(co.saveData||/(^|-)2g$/.test(co.effectiveType||""))) return;
    video.src=video.getAttribute("data-src");
    video.preload="auto";
    video.load();
    video.addEventListener("playing",function(){video.classList.add("visible");},{once:true});
    var p=video.play();
    if(p&&p.catch)p.catch(function(){video.classList.remove("visible");});
  }
  if(document.readyState==="complete")brancherVideo();
  else addEventListener("load",brancherVideo,{once:true});
})();

/* ---- Navigation multi-pages : barre au défilement + menu mobile ---- */
(function(){
  "use strict";
  var entete=document.querySelector(".entete");
  if(entete){
    var onScroll=function(){entete.classList.toggle("scrolled",(window.scrollY||window.pageYOffset)>32);};
    onScroll(); addEventListener("scroll",onScroll,{passive:true});
  }
  var toggle=document.querySelector(".nav-toggle");
  var nav=document.getElementById("nav");
  if(toggle&&nav){
    toggle.addEventListener("click",function(){
      var open=nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded",String(open));
    });
    nav.addEventListener("click",function(e){
      if(e.target.closest("a")){nav.classList.remove("open");toggle.setAttribute("aria-expanded","false");}
    });
  }
})();
