/* ============================================================
   JELLYFLIX HERO - bandeau d'accueil façon Netflix
   Plugin Jellyflix Interface. Jellyfin 10.11 à 12.3 (mode Legacy), client web.
   ============================================================ */
(function () {
  "use strict";

  var ITEM_COUNT = 6;        // nombre de titres dans le bandeau
  var ROTATE_MS = 9000;      // changement automatique (ms)
  var timer = null;
  var TRAILER_MS = 45000;   // durée max d'une bande-annonce avant de repasser au titre suivant

  /* ---------- Bandes-annonces : YouTube (RemoteTrailers) ---------- */
  var ytId = Jellyflix.yt.id, ytFrame = Jellyflix.yt.frame, ytCmd = Jellyflix.yt.cmd, ytSize = Jellyflix.yt.size;   // moteur partagé (Jellyflix Core)

  function localTrailer(it) {
    var a = window.ApiClient;
    return a.getJSON(a.getUrl("Users/" + a.getCurrentUserId() + "/Items/" + it.Id + "/LocalTrailers")).then(function (tr) {
      return (tr && tr.length) ? a.getUrl("Videos/" + tr[0].Id + "/stream", { static: true, api_key: a.accessToken(), ApiKey: a.accessToken() }) : null;
    }).catch(function () { return null; });
  }

  function trailerStop(hero) {
    clearTimeout(hero._tT);
    clearTimeout(hero._tE);
    hero._playing = false;
    hero.classList.remove("tplay");
    hero.querySelectorAll(".nf-trailer").forEach(function (t) {
      var v = t.querySelector("video");
      if (v) { try { v.pause(); } catch (e) {} }
      t.innerHTML = "";
    });
  }

  function scheduleTrailer(hero, idx) {
    clearTimeout(hero._tT);
    if (localStorage.getItem("nf_trailers") === "0" || document.hidden) return;
    hero._tT = setTimeout(function () { startTrailer(hero, idx); }, 900);
  }

  function startTrailer(hero, idx) {
    var item = hero._items && hero._items[idx];
    var slide = hero.querySelectorAll(".nf-slide")[idx];
    if (!item || !slide || !document.body.contains(hero) || hero.getClientRects().length === 0) return;
    if (parseInt(hero.dataset.idx || "0", 10) !== idx) return;
    var box = slide.querySelector(".nf-trailer");
    if (!box) return;

    function begin() {
      hero._playing = true;
      clearTimeout(hero._tE);
      hero._tE = setTimeout(function () {
        trailerStop(hero);
        if (hero.getClientRects().length) restart(hero);
      }, TRAILER_MS);
      // bouton son : seulement quand la vidéo joue vraiment
      var chk = setInterval(function () {
        if (!document.body.contains(hero) || parseInt(hero.dataset.idx || "0", 10) !== idx) { clearInterval(chk); return; }
        if (box.querySelector(".on")) { hero.classList.add("tplay"); clearInterval(chk); }
      }, 500);
      setTimeout(function () { clearInterval(chk); }, 9000);
    }

    localTrailer(item).then(function (url) {
      if (parseInt(hero.dataset.idx || "0", 10) !== idx) return;
      if (url) {
        var v = document.createElement("video");
        v.muted = hero._muted !== false;
        v.loop = true; v.autoplay = true; v.playsInline = true;
        v.src = url;
        v.addEventListener("playing", function () { v.classList.add("on"); });
        box.appendChild(v);
        begin();
        return;
      }
      var id = ytId(item);
      if (!id) return;
      var f = ytFrame(id);
      box.appendChild(f);
      ytSize(f, box);
      begin();
    });
  }

  /* ---------- Styles ---------- */
  var css = `
  .nf-hero { position: relative; width: 100%; height: 72vh; min-height: 420px; max-height: 760px;
    margin: -6rem 0 -4rem 0; overflow: hidden; background: #141414; }
  .nf-hero-ph { background: transparent; animation: none !important; pointer-events: none; }
  .nf-slide { position: absolute; inset: 0; opacity: 0; transition: opacity 1.2s ease; pointer-events: none; }
  .nf-slide.active { opacity: 1; pointer-events: auto; }
  .nf-bg { position: absolute; inset: 0; background-size: cover; background-position: center 20%; }
  .nf-slide::after { content: ""; position: absolute; inset: 0;
    background:
      linear-gradient(to right, rgba(20,20,20,.92) 0%, rgba(20,20,20,.55) 40%, rgba(20,20,20,0) 70%),
      linear-gradient(to top, #141414 0%, rgba(20,20,20,0) 35%),
      linear-gradient(to bottom, rgba(20,20,20,.7) 0%, rgba(20,20,20,0) 20%); }
  .nf-content { position: absolute; z-index: 2; left: 4%; bottom: 24%; max-width: 560px; color: #fff; }
  .nf-logo { max-width: 380px; max-height: 140px; margin-bottom: 1rem; filter: drop-shadow(2px 2px 8px rgba(0,0,0,.7)); }
  .nf-title { font-size: 3rem; font-weight: 800; line-height: 1.05; margin: 0 0 1rem;
    text-shadow: 2px 2px 10px rgba(0,0,0,.8); }
  .nf-meta { display: flex; gap: .8rem; align-items: center; font-size: 1rem; font-weight: 600; margin-bottom: .8rem; }
  .nf-match { color: #46d369; }
  .nf-rating { border: 1px solid #aaa; padding: 0 .4rem; font-size: .85rem; color: #ddd; }
  .nf-overview { font-size: 1.15rem; line-height: 1.4; color: #fff; margin: 0 0 1.4rem;
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
    text-shadow: 1px 1px 4px rgba(0,0,0,.8); }
  .nf-buttons { display: flex; gap: .8rem; }
  .nf-btn { display: inline-flex; align-items: center; gap: .5rem; border: 0; border-radius: 4px; cursor: pointer;
    padding: .7rem 1.8rem; font-size: 1.15rem; font-weight: 700; font-family: inherit; transition: background .2s; }
  .nf-btn-play { background: #fff; color: #000; }
  .nf-btn-play:hover { background: rgba(255,255,255,.75); }
  .nf-btn-info { background: rgba(109,109,110,.7); color: #fff; }
  .nf-btn-info:hover { background: rgba(109,109,110,.45); }
  .nf-dots { position: absolute; z-index: 3; right: 4%; bottom: 26%; display: flex; gap: .4rem; }
  .nf-dot { width: 22px; height: 3px; background: rgba(255,255,255,.35); cursor: pointer; border: 0; padding: 0; }
  .nf-dot.active { background: var(--nf-red, #e50914); }
  .nf-hero + .homeSectionsContainer, .nf-hero ~ .homeSectionsContainer { position: relative; z-index: 5; }
  .nf-trailer { position: absolute; inset: 0; overflow: hidden; }
  .nfy { position: absolute; left: 50%; top: 50%; border: 0; pointer-events: none; opacity: 0; transition: opacity 1.2s;
    transform: translate(-50%, -50%); }
  .nfy.on { opacity: 1; }
  .nf-trailer video { position: absolute; left: 50%; top: 50%; min-width: 100%; min-height: 100%; object-fit: cover;
    transform: translate(-50%, -50%); opacity: 0; transition: opacity 1.2s; }
  .nf-trailer video.on { opacity: 1; }
  .nf-vol { position: absolute; z-index: 3; right: 4%; bottom: 32%; width: 42px; height: 42px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,.5); background: rgba(20,20,20,.6); color: #fff; cursor: pointer; display: none;
    align-items: center; justify-content: center; }
  .nf-hero.tplay .nf-vol { display: flex; }
  .nf-vol:hover { border-color: #fff; }
  @media (max-width: 800px) {
    .nf-hero { height: 60vh; margin-top: -4rem; }
    .nf-title { font-size: 2rem; }
    .nf-content { bottom: 16%; }
    .nf-overview { font-size: 1rem; }
    .nf-dots { display: none; }
  }`;

  function injectStyle() {
    if (document.getElementById("nf-hero-style")) return;
    var s = document.createElement("style");
    s.id = "nf-hero-style";
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- Données ---------- */
  function fetchItems() {
    var api = window.ApiClient;
    if (!api) return Promise.reject("ApiClient indisponible");
    var url = api.getUrl("Users/" + api.getCurrentUserId() + "/Items", {
      IncludeItemTypes: "Movie,Series",
      Recursive: true,
      SortBy: "Random",
      Limit: ITEM_COUNT * 3,
      ImageTypeLimit: 1,
      EnableImageTypes: "Backdrop,Logo",
      Fields: "Overview,CommunityRating,OfficialRating,ProductionYear,RunTimeTicks,RemoteTrailers",
      HasOverview: true
    });
    return api.getJSON(url).then(function (res) {
      return (res.Items || [])
        .filter(function (i) { return i.BackdropImageTags && i.BackdropImageTags.length; })
        .slice(0, ITEM_COUNT);
    });
  }

  function esc(t) {
    var d = document.createElement("div");
    d.textContent = t || "";
    return d.innerHTML;
  }

  function goToItem(item) {
    var api = window.ApiClient;
    window.location.hash = "#/details?id=" + item.Id + "&serverId=" + api.serverId();
  }

  /* ---------- Construction ---------- */
  function buildHero(items) {
    var api = window.ApiClient;
    var hero = document.createElement("div");
    hero.className = "nf-hero";
    hero._items = items;
    hero._muted = true;

    var dots = document.createElement("div");
    dots.className = "nf-dots";

    items.forEach(function (item, idx) {
      var bg = api.getImageUrl(item.Id, {
        type: "Backdrop", maxWidth: 1920, tag: item.BackdropImageTags[0]
      });
      var logo = item.ImageTags && item.ImageTags.Logo
        ? api.getImageUrl(item.Id, { type: "Logo", maxWidth: 500, tag: item.ImageTags.Logo })
        : null;

      var meta = [];
      if (item.CommunityRating) {
        meta.push('<span class="nf-match">' + Math.round(item.CommunityRating * 10) + "% pertinent</span>");
      }
      if (item.ProductionYear) meta.push("<span>" + item.ProductionYear + "</span>");
      if (item.OfficialRating) meta.push('<span class="nf-rating">' + esc(item.OfficialRating) + "</span>");
      if (item.RunTimeTicks) {
        var min = Math.round(item.RunTimeTicks / 600000000);
        meta.push("<span>" + Math.floor(min / 60) + " h " + (min % 60) + " min</span>");
      }

      var slide = document.createElement("div");
      slide.className = "nf-slide" + (idx === 0 ? " active" : "");
      slide.innerHTML =
        '<div class="nf-bg" style="background-image:url(\'' + bg + '\')"></div>' +
        '<div class="nf-trailer"></div>' +
        '<div class="nf-content">' +
          (logo
            ? '<img class="nf-logo" src="' + logo + '" alt="' + esc(item.Name) + '">'
            : '<h1 class="nf-title">' + esc(item.Name) + "</h1>") +
          '<div class="nf-meta">' + meta.join("") + "</div>" +
          '<p class="nf-overview">' + esc(item.Overview) + "</p>" +
          '<div class="nf-buttons">' +
            '<button class="nf-btn nf-btn-play">&#9654; Lecture</button>' +
            '<button class="nf-btn nf-btn-info">&#9432; Plus d\'infos</button>' +
          "</div>" +
        "</div>";

      slide.querySelector(".nf-btn-play").addEventListener("click", function () { if (window.nfPlay) window.nfPlay(item.Id); else goToItem(item); });
      slide.querySelector(".nf-btn-info").addEventListener("click", function () { if (!(window.nfOpenModal && window.nfOpenModal(item.Id))) goToItem(item); });
      hero.appendChild(slide);

      var dot = document.createElement("button");
      dot.className = "nf-dot" + (idx === 0 ? " active" : "");
      dot.addEventListener("click", function () { show(hero, idx); restart(hero); });
      dots.appendChild(dot);
    });

    var vol = document.createElement("button");
    vol.className = "nf-vol";
    vol.title = "Son";
    vol.innerHTML = '<span class="material-icons">volume_off</span>';
    vol.addEventListener("click", function () {
      hero._muted = !hero._muted;
      var f = hero.querySelector(".nf-slide.active iframe.nfy");
      var v = hero.querySelector(".nf-slide.active video");
      if (f) ytCmd(f, hero._muted ? "mute" : "unMute");
      if (v) v.muted = hero._muted;
      vol.firstChild.textContent = hero._muted ? "volume_off" : "volume_up";
    });
    hero.appendChild(vol);

    hero.appendChild(dots);
    return hero;
  }

  function show(hero, idx) {
    var slides = hero.querySelectorAll(".nf-slide");
    var dots = hero.querySelectorAll(".nf-dot");
    slides.forEach(function (s, i) { s.classList.toggle("active", i === idx); });
    dots.forEach(function (d, i) { d.classList.toggle("active", i === idx); });
    hero.dataset.idx = idx;
    trailerStop(hero);
    scheduleTrailer(hero, idx);
  }

  function restart(hero) {
    clearInterval(timer);
    if (!hero._init) { hero._init = true; scheduleTrailer(hero, parseInt(hero.dataset.idx || "0", 10)); }
    timer = setInterval(function () {
      if (!document.body.contains(hero)) { clearInterval(timer); return; }
      if (hero._playing) return;   // pas de rotation pendant une bande-annonce
      var total = hero.querySelectorAll(".nf-slide").length;
      show(hero, ((parseInt(hero.dataset.idx || "0", 10)) + 1) % total);
    }, ROTATE_MS);
  }

  /* ---------- Insertion sur la page d'accueil ---------- */
  var loading = false;

  function isHome() {
    return /^#\/home/.test(window.location.hash) || window.location.hash === "" || window.location.hash === "#/";
  }

  function tryInsert() {
    if (!isHome() || loading) return;
    if (localStorage.getItem("nf_hero") === "0") return;
    if (document.documentElement.classList.contains("nf-modern")) return;   // géré par jellyflix-library.js
    var container = null;
    document.querySelectorAll(".homeSectionsContainer").forEach(function (el) {
      if (!container && el.offsetParent !== null) container = el; // celui qui est visible
    });
    if (!container || container.parentElement.querySelector(".nf-hero")) return;

    loading = true;
    injectStyle();
    console.info("[Jellyflix hero] conteneur trouvé, chargement des titres...");
    fetchItems()
      .then(function (items) {
        console.info("[Jellyflix hero] " + items.length + " titre(s) avec backdrop");
        if (!items.length) return;
        if (container.parentElement.querySelector(".nf-hero")) return;
        var hero = buildHero(items);
        container.parentElement.insertBefore(hero, container);
        restart(hero);
      })
      .catch(function (e) { console.warn("[Jellyflix hero]", e); })
      .then(function () { loading = false; });
  }

  new MutationObserver(tryInsert).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", function () { setTimeout(tryInsert, 300); });
  setTimeout(tryInsert, 1000);

  // utilisé par jellyflix-library.js
  window.nfHero = { build: buildHero, style: injectStyle, restart: restart };

  // Quand on quitte la page, on coupe les bandes-annonces ; quand on revient, on les relance
  window.addEventListener("hashchange", function () {
    setTimeout(function () {
      document.querySelectorAll(".nf-hero:not(.nf-hero-ph)").forEach(function (h) {
        if (h.getClientRects().length === 0) trailerStop(h);
        else if (!h._playing) { scheduleTrailer(h, parseInt(h.dataset.idx || "0", 10)); restart(h); }
      });
    }, 500);
  });
})();
