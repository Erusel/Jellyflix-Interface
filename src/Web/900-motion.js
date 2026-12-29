/* ============================================================
   JELLYFLIX MOTION - animations fluides partout
   - apparition échelonnée des cartes, rangées, épisodes, similaires, notifications, au moment où elles
     arrivent à l'écran (et pas avant : une rangée plus bas s'anime quand on y descend)
   - pendant l'intro JELLYFLIX, les apparitions attendent : elles se jouent quand l'intro s'efface
   - fondu des images au chargement, squelettes brillants pendant le chargement des rangées
   - menus / panneaux (compte, cloche, genres, réglages, lecteur) qui glissent et se fondent
   - barre du haut qui descend, soulignement animé des liens, dé qui tourne, pastille qui rebondit
   - bandeau : zoom lent sur l'image, texte qui monte à chaque changement de titre
   - fenêtre de fiche : sections qui apparaissent l'une après l'autre
   - retour tactile (léger rétrécissement) sur tous les boutons
   - respecte « réduire les animations » du système ; interrupteur dans la page Réglages
   Plugin Jellyflix Interface (chargé en dernier : fichier 900). Jellyfin 10.11 à 12.3.
   ============================================================ */
(function () {
  "use strict";

  function flag(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  if (flag("nf_motion", "1") === "0") return;

  var html = document.documentElement;
  html.classList.add("nf-motion");

  /* ---------- CSS ---------- */
  var css = `
  html.nf-motion {
    --nf-ease: cubic-bezier(.22, .8, .2, 1);
    --nf-spring: cubic-bezier(.34, 1.45, .64, 1);
  }
  @keyframes nfRise    { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
  @keyframes nfFadeIn  { from { opacity: 0; } to { opacity: 1; } }
  @keyframes nfDrop    { from { opacity: 0; transform: translateY(-100%); } to { opacity: 1; transform: none; } }
  @keyframes nfPopIn   { 0% { opacity: 0; transform: scale(.4); } 60% { transform: scale(1.25); } 100% { opacity: 1; transform: scale(1); } }
  @keyframes nfShimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

  /* ----- apparition échelonnée : nf-wait = en attente (pas encore à l'écran), nf-reveal = s'anime ;
     le script pose les classes et le délai (--d), puis retire nf-reveal à la fin (un déplacement ne la rejoue pas) ----- */
  html.nf-motion .nf-wait { opacity: 0; }
  html.nf-motion .nf-reveal { animation: nfRise .6s var(--nf-ease) var(--d, 0ms) backwards; }
  html.nf-motion .nfl-row.nf-reveal, html.nf-motion .nfpl-home.nf-reveal { animation-name: nfFadeIn; animation-duration: .5s; }

  /* ----- intro JELLYFLIX à l'ouverture du site : tout attend qu'elle s'efface ----- */
  html.nf-intro-on .nf-reveal, html.nf-intro-on #nf-mroot > *, html.nf-intro-on #nf-top, html.nf-intro-on .skinHeader .headerTop,
  html.nf-intro-on .nf-hero, html.nf-intro-on .nf-slide.active .nf-content > *, html.nf-intro-on .nf-top10 > h2,
  html.nf-intro-on .nfl-head, html.nf-intro-on .page:not(.hide) { animation-play-state: paused !important; }

  /* ----- fondu des images ----- */
  html.nf-motion img.nf-fadeimg { opacity: 0; transition: opacity .6s var(--nf-ease); }
  html.nf-motion img.nf-fadeimg[data-nfl] { opacity: 1; }

  /* ----- squelettes pendant le chargement d'une rangée ----- */
  html.nf-motion .nfl-scroll:empty { min-height: clamp(112px, 9.6vw, 163px); }
  html.nf-motion .nfl-scroll:empty::before {
    content: ""; flex: 1 0 100%; height: clamp(112px, 9.6vw, 163px);
    background: linear-gradient(90deg, #222 0%, #303030 50%, #222 100%); background-size: 200% 100%;
    animation: nfShimmer 1.6s linear infinite;
    -webkit-mask: repeating-linear-gradient(90deg, #000 0, #000 clamp(200px, 17vw, 290px), transparent clamp(200px, 17vw, 290px), transparent calc(clamp(200px, 17vw, 290px) + .45rem));
            mask: repeating-linear-gradient(90deg, #000 0, #000 clamp(200px, 17vw, 290px), transparent clamp(200px, 17vw, 290px), transparent calc(clamp(200px, 17vw, 290px) + .45rem));
    border-radius: 4px;
  }

  /* ----- défilements doux ----- */
  html.nf-motion .nfl-scroll, html.nf-motion #nf-mroot, html.nf-motion #nfm { scroll-behavior: smooth; }

  /* ----- pages et surcouches ----- */
  /* surcouche (mode Modern) : le fond sombre est là tout de suite (la page native de Jellyfin, dessous, ne
     transparaît pas), seul le contenu fait le fondu */
  html.nf-motion #nf-mroot > * { animation: nfFadeIn .5s var(--nf-ease) backwards; }
  html.nf-motion .nfl-head { animation: nfFadeIn .7s var(--nf-ease) .15s backwards; }
  html.nf-motion .nf-top10 > h2 { animation: nfFadeIn .6s var(--nf-ease) backwards; }
  html.nf-motion #itemDetailPage:not(.hide) .detailImageContainer   { animation: nfRise .7s var(--nf-ease) backwards; }
  html.nf-motion #itemDetailPage:not(.hide) .nameContainer          { animation: nfRise .7s var(--nf-ease) .08s backwards; }
  html.nf-motion #itemDetailPage:not(.hide) .itemMiscInfo           { animation: nfRise .7s var(--nf-ease) .14s backwards; }
  html.nf-motion #itemDetailPage:not(.hide) .mainDetailButtons      { animation: nfRise .7s var(--nf-ease) .2s backwards; }
  html.nf-motion #itemDetailPage:not(.hide) .overview               { animation: nfRise .7s var(--nf-ease) .26s backwards; }
  html.nf-motion #itemDetailPage:not(.hide) .detailSection          { animation: nfRise .7s var(--nf-ease) .32s backwards; }

  /* ----- barre du haut ----- */
  html.nf-motion #nf-top, html.nf-motion .skinHeader .headerTop { animation: nfDrop .7s var(--nf-ease) backwards; }
  html.nf-motion .nf-link { transition: color .3s var(--nf-ease); }
  html.nf-motion .nf-link::after {
    content: ""; position: absolute; left: 0; right: 0; bottom: -3px; height: 2px; border-radius: 2px; background: var(--nf-red);
    transform: scaleX(0); transform-origin: left; opacity: .55; transition: transform .35s var(--nf-ease), opacity .3s;
  }
  html.nf-motion .nf-link:hover::after { transform: scaleX(1); }
  html.nf-motion .nf-link.active::after { transform: scaleX(1); opacity: 1; }
  html.nf-motion .nf-logo { transition: transform .35s var(--nf-spring), filter .3s; }
  html.nf-motion .nf-dice .material-icons { transition: transform .6s var(--nf-spring); }
  html.nf-motion .nf-dice:hover .material-icons { transform: rotate(180deg) scale(1.1); }
  html.nf-motion .nf-avatar { transition: transform .3s var(--nf-spring), box-shadow .3s; }
  html.nf-motion .nf-avatar:hover { transform: scale(1.08); box-shadow: 0 0 0 2px #fff; }
  html.nf-motion .nf-bell .material-icons { transition: transform .35s var(--nf-spring); transform-origin: 50% 0; }
  html.nf-motion .nf-bell:hover .material-icons { transform: rotate(14deg); }
  html.nf-motion .nf-badge:not([hidden]) { animation: nfPopIn .5s var(--nf-spring); }

  /* ----- menus et panneaux : ils glissent et se fondent au lieu d'apparaître d'un coup
     (le menu du compte a sa propre animation, courte, dans 200-nav) ----- */
  html.nf-motion .nf-bellwrap .nf-npanel {
    display: block !important; opacity: 0; visibility: hidden; transform: translateY(-10px) scale(.97); transform-origin: top right;
    transition: opacity .22s var(--nf-ease), transform .3s var(--nf-ease), visibility 0s linear .3s;
  }
  html.nf-motion .nf-bellwrap.open .nf-npanel {
    opacity: 1; visibility: visible; transform: none; transition-delay: 0s;
  }
  html.nf-motion .nfl-gmenu {
    display: grid !important; opacity: 0; visibility: hidden; transform: translateY(-10px); transform-origin: top left;
    transition: opacity .22s var(--nf-ease), transform .3s var(--nf-ease), visibility 0s linear .3s;
  }
  html.nf-motion .nfl-gmenu.open { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
  html.nf-motion #nf-panel, html.nf-motion #nfp-panel {
    display: block !important; opacity: 0; visibility: hidden; transform: translateY(14px) scale(.97); transform-origin: bottom right;
    transition: opacity .22s var(--nf-ease), transform .3s var(--nf-ease), visibility 0s linear .3s;
  }
  html.nf-motion #nfp-panel { transform-origin: top right; transform: translateY(-10px) scale(.97); }
  html.nf-motion #nf-panel.open, html.nf-motion #nfp-panel.open { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
  html.nf-motion .nfl-gmenu.open .nfl-g { animation: nfRise .35s var(--nf-ease) backwards; }
  html.nf-motion .nfl-gmenu.open .nfl-g:nth-child(-n+18) { animation-delay: calc(var(--gi, 0) * 14ms); }

  /* ----- aperçu au survol, fiche, alertes ----- */
  html.nf-motion .nf-pop { transform: scale(.9); transition: opacity .22s var(--nf-ease), transform .34s var(--nf-spring); }
  html.nf-motion .nf-pop.in { transform: scale(1); }
  html.nf-motion #nfm { transition: opacity .3s var(--nf-ease); }
  html.nf-motion .nfm-card { transform: translateY(34px) scale(.96); transition: transform .45s var(--nf-spring); }
  html.nf-motion #nfm.in .nfm-card { transform: none; }
  html.nf-motion #nfm.in .nfm-info  { animation: nfRise .6s var(--nf-ease) .12s backwards; }
  html.nf-motion #nfm.in .nfm-eps   { animation: nfRise .6s var(--nf-ease) .2s backwards; }
  html.nf-motion #nfm.in .nfm-sim   { animation: nfRise .6s var(--nf-ease) .28s backwards; }
  html.nf-motion #nfm.in .nfm-about { animation: nfRise .6s var(--nf-ease) .36s backwards; }
  html.nf-motion .nfm-x { transition: transform .3s var(--nf-spring), background .2s; }
  html.nf-motion .nfm-x:hover { transform: rotate(90deg) scale(1.08); }
  html.nf-motion .nfm-sc, html.nf-motion .nfm-ep { transition: transform .3s var(--nf-ease), background .25s; }
  html.nf-motion #nf-ntoast { transition: transform .45s var(--nf-spring), opacity .3s var(--nf-ease); }

  /* ----- cartes ----- */
  html.nf-motion .nfl-arrow { transition: opacity .25s var(--nf-ease), background .25s; }
  html.nf-motion .nfl-chip, html.nf-motion .nfs-chip { transition: background .25s var(--nf-ease), color .25s, border-color .25s, transform .25s var(--nf-ease); }
  html.nf-motion .nfl-chip:hover, html.nf-motion .nfs-chip:hover { transform: translateY(-1px); }

  /* ----- bandeau : zoom lent + texte qui monte à chaque nouveau titre ----- */
  html.nf-motion .nf-hero { animation: nfFadeIn .9s var(--nf-ease) backwards; }
  html.nf-motion .nf-slide .nf-bg { transform: scale(1); transition: transform 18s cubic-bezier(.2, .6, .2, 1); }
  html.nf-motion .nf-slide.active .nf-bg { transform: scale(1.09); }
  html.nf-motion .nf-slide.active .nf-content > * { animation: nfRise .8s var(--nf-ease) backwards; }
  html.nf-motion .nf-slide.active .nf-content > :nth-child(2) { animation-delay: .1s; }
  html.nf-motion .nf-slide.active .nf-content > :nth-child(3) { animation-delay: .2s; }
  html.nf-motion .nf-slide.active .nf-content > :nth-child(4) { animation-delay: .3s; }
  html.nf-motion .nf-dot { transition: width .4s var(--nf-ease), background .3s; }
  html.nf-motion .nf-dot.active { width: 34px; }
  html.nf-motion .nf-vol { transition: transform .25s var(--nf-spring), border-color .2s; }
  html.nf-motion .nf-vol:hover { transform: scale(1.1); }

  /* ----- retour tactile sur tous les boutons ----- */
  html.nf-motion .nf-btn, html.nf-motion .nfm-play, html.nf-motion .nfm-ic, html.nf-motion .nf-circ, html.nf-motion .nf-dice,
  html.nf-motion .nf-bell, html.nf-motion .nf-avatar, html.nf-motion .nf-pop-vol, html.nf-motion .nfp-btn, html.nf-motion .nfp-skip,
  html.nf-motion .nfm-x, html.nf-motion .nfl-chip, html.nf-motion .nfs-chip, html.nf-motion .nf-um-item, html.nf-motion #nf-fab,
  html.nf-motion #nf-back, html.nf-motion .nf-segbtn, html.nf-motion .nfp-sb {
    transition: transform .22s var(--nf-ease), background-color .22s, border-color .22s, color .22s, box-shadow .22s;
  }
  html.nf-motion .nf-btn:hover, html.nf-motion .nfm-play:hover, html.nf-motion .nf-circ:hover, html.nf-motion .nfm-ic:hover { transform: scale(1.06); }
  html.nf-motion .nf-btn:active, html.nf-motion .nfm-play:active, html.nf-motion .nfm-ic:active, html.nf-motion .nf-circ:active,
  html.nf-motion .nf-dice:active, html.nf-motion .nf-bell:active, html.nf-motion .nf-avatar:active, html.nf-motion .nf-pop-vol:active,
  html.nf-motion .nfp-btn:active, html.nf-motion .nfp-skip:active, html.nf-motion .nfm-x:active, html.nf-motion .nfl-chip:active,
  html.nf-motion .nfs-chip:active, html.nf-motion .nf-um-item:active, html.nf-motion #nf-fab:active, html.nf-motion #nf-back:active {
    transform: scale(.94);
  }

  /* ----- si le système demande moins d'animations ----- */
  @media (prefers-reduced-motion: reduce) {
    html.nf-motion *, html.nf-motion *::before, html.nf-motion *::after {
      animation-duration: .01ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important;
      transition-duration: .01ms !important; transition-delay: 0ms !important; scroll-behavior: auto !important;
    }
  }
  `;
  var st = document.createElement("style");
  st.id = "nf-motion-style";
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- Apparitions échelonnées + fondu des images ---------- */
  var REVEAL = ".nf-card, .nfl-poster, .nf-t10-item, .nfl-row, .nfm-ep, .nfm-sc, .nf-nitem, .nfpl-home";
  // groupe : les cartes d'une rangée apparaissent ensemble quand la RANGÉE arrive à l'écran
  // (une carte cachée à droite dans le défilement horizontal ne serait jamais « visible » toute seule)
  var GROUP = ".nfl-row, .nf-top10";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = !reduced && "IntersectionObserver" in window ? new IntersectionObserver(onSeen, { rootMargin: "0px 0px -4% 0px" }) : null;
  var batch = [];

  function track(el) {
    if (el._nfr) return;
    el._nfr = 1;
    if (reduced) return;
    var g = el.matches(GROUP) ? el : ((el.parentElement && el.parentElement.closest(GROUP)) || el);
    if (!io || g._nfSeen) { batch.push(el); return; }       // déjà à l'écran : tout de suite
    el.classList.add("nf-wait");
    (g._nfPend = g._nfPend || []).push(el);
    if (!g._nfObs) { g._nfObs = 1; io.observe(g); }
  }
  function onSeen(entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var g = en.target;
      io.unobserve(g);
      g._nfSeen = 1;
      (g._nfPend || []).forEach(function (el) { batch.push(el); });
      g._nfPend = null;
    });
    reveal();
  }
  // délais échelonnés dans l'ordre d'arrivée (rangées d'un côté, cartes de l'autre)
  function reveal() {
    var nRow = 0, nItem = 0, list = batch;
    batch = [];
    list.forEach(function (el) {
      var row = el.classList.contains("nfl-row") || el.classList.contains("nfpl-home");
      var i = row ? nRow++ : nItem++;
      el.style.setProperty("--d", Math.min(i, 12) * (row ? 90 : 45) + "ms");
      el.classList.remove("nf-wait");
      el.classList.add("nf-reveal");
    });
  }
  // fin de l'apparition : on retire la classe (un élément déplacé plus tard ne rejoue pas son animation)
  document.addEventListener("animationend", function (e) {
    var el = e.target;
    if (el.classList && el.classList.contains("nf-reveal") && /^nf(Rise|FadeIn)$/.test(e.animationName)) {
      el.classList.remove("nf-reveal");
      el.style.removeProperty("--d");
    }
  }, true);
  var IMGS = ".nf-card img, .nfl-pimg img, .nf-t10-poster, .nfm-bd, .nfm-epimg img, .nfm-scimg img, .nf-pop-media img.bd, .nf-nimg, .nfl-land img";

  function seen(img) { img.setAttribute("data-nfl", "1"); }

  function prep(img) {
    if (img._nfi) return;
    img._nfi = 1;
    if (img.complete && img.naturalWidth) { seen(img); return; }
    img.classList.add("nf-fadeimg");
    setTimeout(function () { seen(img); }, 3500);      // filet de sécurité : jamais d'image qui reste invisible
  }

  // une image qui finit de charger apparaît en fondu
  document.addEventListener("load", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG") seen(t);
  }, true);
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG") seen(t);
  }, true);

  function collect(root) {
    var list = [], imgs = [];
    if (root.matches) {
      if (root.matches(REVEAL)) list.push(root);
      if (root.matches(IMGS)) imgs.push(root);
    }
    if (root.querySelectorAll) {
      root.querySelectorAll(REVEAL).forEach(function (x) { list.push(x); });
      root.querySelectorAll(IMGS).forEach(function (x) { imgs.push(x); });
    }
    imgs.forEach(prep);
    if (root.querySelectorAll) root.querySelectorAll(".nfl-g").forEach(function (g, i) { g.style.setProperty("--gi", String(i)); });
    list.forEach(track);
  }

  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.isConnected) collect(n); });
    });
    if (batch.length) reveal();
  }).observe(document.body, { childList: true, subtree: true });

  collect(document.body);
  if (batch.length) reveal();
})();
