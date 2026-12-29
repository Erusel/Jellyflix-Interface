/* ============================================================
   JELLYFLIX LIBRARY - pages Films / Séries façon Netflix
   - Bandeau « hero » + rangées horizontales (reprendre, ajoutés
     récemment, mieux notés, sorties récentes, à découvrir, favoris)
   - Une rangée par genre (chargée au fur et à mesure du scroll)
   - Vue grille : tous les titres / un genre / favoris, avec tri,
     filtre par titre et défilement infini
   - Les cartes des rangées affichent le LOGO du film / de la série
     (logo de la série pour les épisodes), avec repli sur le titre en texte
   - Les sous-onglets natifs de Jellyfin (qui s'affichaient mal dans la
     barre du haut) sont remplacés par une barre propre
   - « Vue classique » pour revenir à l'interface d'origine
   Plugin Jellyflix Interface. Jellyfin 10.11 à 12.3 (mode Legacy), client web.
   Le bandeau vient de 300-hero.js (même plugin).
   ============================================================ */
(function () {
  "use strict";

  var SORTS = [
    ["SortName|Ascending", "Titre (A\u2013Z)"],
    ["DateCreated|Descending", "Ajout\u00e9s r\u00e9cemment"],
    ["CommunityRating|Descending", "Meilleures notes"],
    ["PremiereDate|Descending", "Date de sortie"],
    ["Random|Ascending", "Al\u00e9atoire"]
  ];

  var S = {
    route: null, lib: null, info: null, classic: false,
    view: "browse", genre: null, sort: "SortName|Ascending", term: "",
    token: 0, gtoken: 0
  };
  var cache = { genres: {}, order: {} };
  var rowIO = null, gridIO = null, filterT = null;

  // Sans bandeau, l'en-tête (Films / Séries) et les rangées ne doivent pas passer sous la barre du haut
  function noHeroStyle() {
    if (document.getElementById("nfl-nohero-style")) return;
    var s = document.createElement("style");
    s.id = "nfl-nohero-style";
    s.textContent =
      "#nf-lib.nfl-nohero:not(.mode-grid) .nfl-head{position:relative;top:auto;right:auto;left:auto;padding:6rem var(--nf-gutter,3.3%) 1.2rem}" +
      "#nf-mhome.nfl-nohero>.nfl-body{padding-top:calc(var(--nf-header-height,68px) + 1.5rem)}" +
      // pages Films / Séries : sur un écran peu haut, un grand logo remontait sous le titre et les pastilles
      "#nf-lib .nf-hero .nf-logo{max-height:min(140px,13vh)}" +
      "@media (max-width:800px){#nf-lib.nfl-nohero:not(.mode-grid) .nfl-head{padding-top:4.8rem}}";
    document.head.appendChild(s);
  }
  function flag(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function api() { return window.ApiClient; }
  function esc(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : t; return d.innerHTML; }
  function escA(t) { return esc(t).replace(/"/g, "&quot;"); }
  function goTo(id, type) {
    if (window.nfOpenModal && /^(Movie|Series|Episode|Season)$/.test(type || "") && window.nfOpenModal(id)) return;
    window.location.hash = "#/details?id=" + id + "&serverId=" + api().serverId();
  }

  /* ---------- Route courante ---------- */
  function parse() {
    var h = location.hash, m = /^#\/(movies|tv)(\.html)?(\?|$)/.exec(h);
    if (!m) return null;
    var q = new URLSearchParams(h.indexOf("?") >= 0 ? h.slice(h.indexOf("?") + 1) : "");
    var lib = q.get("topParentId") || q.get("parentId");
    if (!lib) return null;
    return { route: m[1], lib: lib, type: m[1] === "movies" ? "Movie" : "Series" };
  }

  /* ---------- Requêtes ---------- */
  function baseQ(info, extra) {
    var q = {
      ParentId: info.lib, IncludeItemTypes: info.type, Recursive: true, ImageTypeLimit: 1,
      EnableImageTypes: "Backdrop,Primary,Logo", Fields: "ProductionYear,CommunityRating,OfficialRating"
    };
    for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) q[k] = extra[k];
    if (!info.lib) delete q.ParentId;
    return q;
  }
  function items(q) {
    var a = api();
    return a.getJSON(a.getUrl("Users/" + a.getCurrentUserId() + "/Items", q));
  }
  function L(info, extra) {
    return function () { return items(baseQ(info, extra)).then(function (r) { return r.Items || []; }); };
  }
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function getGenres(info) {
    var key = info.lib;
    if (cache.genres[key]) return Promise.resolve(cache.genres[key]);
    var a = api();
    return a.getJSON(a.getUrl("Genres", {
      UserId: a.getCurrentUserId(), ParentId: info.lib, IncludeItemTypes: info.type, SortBy: "SortName", Recursive: true
    })).then(function (r) {
      var g = (r.Items || []).map(function (x) { return x.Name; });
      cache.genres[key] = g;
      cache.order[key] = shuffled(g);
      return g;
    });
  }

  /* ---------- Cartes ---------- */
  function imgUrl(it, land) {
    var a = api();
    if (land) {
      if (it.Type !== "Episode" && it.BackdropImageTags && it.BackdropImageTags.length)
        return a.getImageUrl(it.Id, { type: "Backdrop", maxWidth: 520, tag: it.BackdropImageTags[0] });
      if (it.ImageTags && it.ImageTags.Primary)
        return a.getImageUrl(it.Id, { type: "Primary", maxWidth: 520, tag: it.ImageTags.Primary });
      if (it.ParentBackdropItemId && it.ParentBackdropImageTags && it.ParentBackdropImageTags.length)
        return a.getImageUrl(it.ParentBackdropItemId, { type: "Backdrop", maxWidth: 520, tag: it.ParentBackdropImageTags[0] });
      return "";
    }
    if (it.ImageTags && it.ImageTags.Primary)
      return a.getImageUrl(it.Id, { type: "Primary", maxWidth: 380, tag: it.ImageTags.Primary });
    if (it.SeriesId && it.SeriesPrimaryImageTag)
      return a.getImageUrl(it.SeriesId, { type: "Primary", maxWidth: 380, tag: it.SeriesPrimaryImageTag });
    return "";
  }

  // Logo du film / de la série (pour un épisode ou une saison : logo de la série)
  function logoUrl(it) {
    var a = api();
    var child = it.Type === "Episode" || it.Type === "Season";
    if (!child && it.ImageTags && it.ImageTags.Logo)
      return a.getImageUrl(it.Id, { type: "Logo", maxWidth: 400, tag: it.ImageTags.Logo });
    if (child && it.ParentLogoItemId && it.ParentLogoImageTag)
      return a.getImageUrl(it.ParentLogoItemId, { type: "Logo", maxWidth: 400, tag: it.ParentLogoImageTag });
    return "";
  }

  function cardLand(it) {
    var isEp = it.Type === "Episode";
    var title = isEp ? (it.SeriesName || it.Name) : it.Name;
    // Films / séries : uniquement le logo. Épisodes : on garde « S1:E3 · titre de l'épisode » sous le logo.
    var sub = isEp
      ? "S" + (it.ParentIndexNumber != null ? it.ParentIndexNumber : "?") + ":E" + (it.IndexNumber != null ? it.IndexNumber : "?") + " \u00b7 " + (it.Name || "")
      : "";
    var pct = it.UserData && it.UserData.PlayedPercentage;
    var url = imgUrl(it, true);
    var logo = logoUrl(it);
    var head = logo
      ? '<img class="nfl-clogo" loading="lazy" src="' + logo + '" alt="' + escA(title) + '"><b class="nfl-ctitle" style="display:none">' + esc(title) + "</b>"
      : "<b>" + esc(title) + "</b>";
    return '<div class="nf-card nfl-land" data-id="' + it.Id + '" data-type="' + it.Type + '">' +
      (url ? '<img loading="lazy" src="' + url + '" alt="">' : '<div class="nfl-noimg">' + esc(title) + "</div>") +
      '<div class="nfl-cap' + (logo ? " has-logo" : "") + '">' + head + (sub ? "<span>" + esc(sub) + "</span>" : "") + "</div>" +
      (pct > 0 && pct < 100 ? '<div class="nfl-prog"><i style="width:' + pct + '%"></i></div>' : "") + "</div>";
  }

  // Si un logo ne se charge pas, on le retire et on remet le titre en texte
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (!t || !t.classList || !t.classList.contains("nfl-clogo")) return;
    var b = t.parentNode && t.parentNode.querySelector(".nfl-ctitle");
    if (b) b.style.display = "";
    if (t.parentNode) t.parentNode.classList.remove("has-logo");
    t.remove();
  }, true);

  function cardPoster(it) {
    var url = imgUrl(it, false);
    return '<div class="nf-card nfl-poster" data-id="' + it.Id + '" data-type="' + it.Type + '">' +
      '<div class="nfl-pimg">' + (url ? '<img loading="lazy" src="' + url + '" alt="">' : '<div class="nfl-noimg">' + esc(it.Name) + "</div>") + "</div>" +
      '<div class="nfl-ptitle">' + esc(it.Name) + "</div>" +
      '<div class="nfl-psub">' + esc([it.ProductionYear, it.CommunityRating ? "\u2605 " + it.CommunityRating.toFixed(1) : ""].filter(Boolean).join(" \u00b7 ")) + "</div></div>";
  }

  /* ---------- Rangées ---------- */
  function makeRow(title, loader, all) {
    var sec = document.createElement("section");
    sec.className = "nfl-row";
    sec.innerHTML =
      '<div class="nfl-rh"><h3>' + esc(title) + "</h3>" + (all ? '<a class="nfl-all">Voir tout \u203a</a>' : "") + "</div>" +
      '<div class="nfl-rw"><button class="nfl-arrow l" aria-label="Pr\u00e9c\u00e9dent">\u2039</button>' +
      '<div class="nfl-scroll"></div><button class="nfl-arrow r" aria-label="Suivant">\u203a</button></div>';
    if (all) sec.querySelector(".nfl-all")._all = all;
    var done = false;
    sec._load = function () {
      if (done) return;
      done = true;
      loader().then(function (list) {
        if (!list || !list.length) { sec.remove(); return; }
        sec.querySelector(".nfl-scroll").innerHTML = list.map(cardLand).join("");
      }).catch(function () { sec.remove(); });
    };
    if (rowIO) rowIO.observe(sec);
    return sec;
  }

  function rowDefs(info) {
    var a = api(), uid = a.getCurrentUserId(), d = [];
    if (info.route === "movies") {
      d.push({ t: "Reprendre la lecture", f: function () {
        return a.getJSON(a.getUrl("Users/" + uid + "/Items/Resume", {
          ParentId: info.lib, MediaTypes: "Video", Limit: 12, ImageTypeLimit: 1, EnableImageTypes: "Backdrop,Primary,Logo", Recursive: true
        })).then(function (r) { return r.Items || []; });
      } });
    } else {
      d.push({ t: "Prochains \u00e9pisodes", f: function () {
        return a.getJSON(a.getUrl("Shows/NextUp", {
          UserId: uid, ParentId: info.lib, Limit: 12, ImageTypeLimit: 1, EnableImageTypes: "Backdrop,Primary,Logo"
        })).then(function (r) { return r.Items || []; });
      } });
    }
    d.push({ t: "Ajout\u00e9s r\u00e9cemment", f: L(info, { SortBy: "DateCreated", SortOrder: "Descending", Limit: 20 }),
             all: { view: "all", sort: "DateCreated|Descending" } });
    d.push({ t: "Les mieux not\u00e9s", f: L(info, { SortBy: "CommunityRating,SortName", SortOrder: "Descending", Limit: 20 }),
             all: { view: "all", sort: "CommunityRating|Descending" } });
    d.push({ t: "Sorties r\u00e9centes", f: L(info, { SortBy: "PremiereDate", SortOrder: "Descending", Limit: 20 }),
             all: { view: "all", sort: "PremiereDate|Descending" } });
    d.push({ t: "\u00c0 d\u00e9couvrir", f: L(info, { SortBy: "Random", Limit: 20, Filters: "IsUnplayed" }),
             all: { view: "all", sort: "Random|Ascending" } });
    d.push({ t: "Mes favoris", f: L(info, { Filters: "IsFavorite", Limit: 20 }), all: { view: "fav" } });
    return d;
  }

  /* ---------- Vue « Parcourir » ---------- */
  function renderBrowse(info, body) {
    var token = ++S.token;
    if (rowIO) rowIO.disconnect();
    rowIO = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { rowIO.unobserve(en.target); if (en.target._load) en.target._load(); }
      });
    }, { rootMargin: "600px 0px" });
    body.innerHTML = "";
    noHeroStyle();
    // Réglages : « Bandeau d'accueil » (nf_hero) et « Rangée Top 10 » (nf_top10)
    var heroOn = flag("nf_hero", "1") !== "0";
    var host = body.closest("#nf-lib, #nf-mhome") || body;
    host.classList.toggle("nfl-nohero", !heroOn);

    // le bandeau arrive après les rangées (sa requête est plus lente) : on lui garde sa place, sinon tout
    // ce qui est en dessous sauterait vers le bas à son arrivée
    var ph = null;
    if (heroOn && window.nfHero) {
      window.nfHero.style();
      ph = document.createElement("div");
      ph.className = "nf-hero nf-hero-ph";
      ph.setAttribute("aria-hidden", "true");
      body.appendChild(ph);
    }
    function dropPh() { if (ph && ph.parentNode) ph.remove(); ph = null; }

    var wrap = document.createElement("div");
    wrap.className = "nfl-rows";
    body.appendChild(wrap);

    if (heroOn) items(baseQ(info, {
      SortBy: "Random", Limit: 18, HasOverview: true, EnableImageTypes: "Backdrop,Logo,Primary",
      Fields: "Overview,CommunityRating,OfficialRating,ProductionYear,RunTimeTicks,RemoteTrailers"
    })).then(function (r) {
      var list = (r.Items || []).filter(function (i) { return i.BackdropImageTags && i.BackdropImageTags.length; }).slice(0, 6);
      if (token !== S.token) return;
      if (!list.length || !window.nfHero) { dropPh(); return; }
      window.nfHero.style();
      var hero = window.nfHero.build(list);
      if (ph && ph.parentNode === body) body.replaceChild(hero, ph); else body.insertBefore(hero, body.firstChild);
      ph = null;
      window.nfHero.restart(hero);
    }).catch(function () { if (token === S.token) dropPh(); });

    if (info.home) { if (flag("nf_top10", "1") !== "0") top10(info, body, token); buildHomeRows(info, wrap, token); return; }

    rowDefs(info).forEach(function (def) { wrap.appendChild(makeRow(def.t, def.f, def.all)); });

    getGenres(info).then(function () {
      if (token !== S.token) return;
      (cache.order[info.lib] || []).slice(0, 12).forEach(function (g) {
        wrap.appendChild(makeRow(g, L(info, { Genres: g, SortBy: "Random", Limit: 20 }), { view: "genre", genre: g }));
      });
    }).catch(function () {});
  }

  /* ---------- Vue grille ---------- */
  function renderGrid(info, body) {
    if (gridIO) gridIO.disconnect();
    S.gtoken++;
    var isM = info.route === "movies";
    var title = S.view === "fav" ? "Mes favoris" : S.view === "collections" ? "Collections" : S.view === "genre" ? S.genre : (isM ? "Tous les films" : "Toutes les s\u00e9ries");

    body.innerHTML =
      '<div class="nfl-gridwrap"><div class="nfl-gtools"><h2 class="nfl-gtitle">' + esc(title) + "</h2>" +
      '<div class="nfl-gctl"><input type="search" class="nfl-filter" placeholder="Filtrer par titre" value="' + escA(S.term) + '">' +
      '<select class="nfl-sort">' + SORTS.map(function (s) {
        return '<option value="' + s[0] + '"' + (s[0] === S.sort ? " selected" : "") + ">" + s[1] + "</option>";
      }).join("") + "</select></div></div>" +
      '<div class="nfl-grid"></div><div class="nfl-sentinel"></div></div>';

    var grid = body.querySelector(".nfl-grid");
    var sentinel = body.querySelector(".nfl-sentinel");
    var loaded = 0, total = null, loading = false;

    function loadMore() {
      if (loading || (total !== null && loaded >= total)) return;
      loading = true;
      var my = S.gtoken;
      var parts = S.sort.split("|"), key = parts[0], rnd = key === "Random";
      var q = {
        SortBy: rnd ? "Random" : (key === "SortName" ? "SortName" : key + ",SortName"), SortOrder: parts[1],
        StartIndex: rnd ? 0 : loaded, Limit: rnd ? 120 : 48, EnableTotalRecordCount: true
      };
      if (S.view === "genre") q.Genres = S.genre;
      if (S.view === "fav") q.Filters = "IsFavorite";
      if (S.view === "collections") q.IncludeItemTypes = "BoxSet";
      if (S.term) q.SearchTerm = S.term;

      items(baseQ(info, q)).then(function (r) {
        if (my !== S.gtoken) return;
        var list = r.Items || [];
        grid.insertAdjacentHTML("beforeend", list.map(cardPoster).join(""));
        loaded += list.length;
        total = (rnd || !list.length) ? loaded : (r.TotalRecordCount != null ? r.TotalRecordCount : loaded);
        loading = false;
        if (loaded === 0) grid.innerHTML = '<div class="nfl-empty">Aucun r\u00e9sultat</div>';
        else if (sentinel.getBoundingClientRect().top < window.innerHeight + 800) loadMore();
      }).catch(function () { if (my === S.gtoken) { loading = false; total = loaded; } });
    }

    function reset() {
      S.gtoken++;
      loaded = 0; total = null; loading = false;
      grid.innerHTML = "";
      loadMore();
    }

    body.querySelector(".nfl-sort").addEventListener("change", function (e) { S.sort = e.target.value; reset(); });
    body.querySelector(".nfl-filter").addEventListener("input", function (e) {
      clearTimeout(filterT);
      var v = e.target.value.trim();
      filterT = setTimeout(function () { S.term = v; reset(); }, 350);
    });
    body.querySelector(".nfl-filter").addEventListener("keydown", function (e) { e.stopPropagation(); });

    gridIO = new IntersectionObserver(function (es) { if (es[0].isIntersecting) loadMore(); }, { rootMargin: "800px" });
    gridIO.observe(sentinel);
    loadMore();
  }

  /* ---------- Rendu global + en-tête ---------- */
  function render() {
    var c = document.getElementById("nf-lib");
    if (!c || !S.info) return;
    var info = S.info, body = c.querySelector(".nfl-body");
    c.className = S.view === "browse" ? "mode-browse" : "mode-grid";
    c.querySelectorAll(".nfl-chip").forEach(function (b) {
      var a = b.getAttribute("data-act");
      b.classList.toggle("on", (a === "browse" && S.view === "browse") || (a === "all" && S.view === "all") ||
        (a === "fav" && S.view === "fav") || (a === "genres" && S.view === "genre") ||
        (a === "collections" && S.view === "collections"));
    });
    c.querySelector("[data-act=genres]").innerHTML = (S.view === "genre" ? esc(S.genre) : "Genres") + " &#9662;";
    if (S.view === "browse") {
      if (gridIO) gridIO.disconnect();
      renderBrowse(info, body);
    } else {
      renderGrid(info, body);
    }
  }

  function setView(v, o) {
    o = o || {};
    S.view = v;
    S.genre = v === "genre" ? o.genre : null;
    if (o.sort) S.sort = o.sort;
    else if (v === "all") S.sort = "SortName|Ascending";
    S.term = "";
    closeMenu();
    render();
    var mr = document.getElementById("nf-mroot");
    if (mr) mr.scrollTop = 0; else window.scrollTo(0, 0);
  }

  function closeMenu() {
    var m = document.querySelector("#nf-lib .nfl-gmenu");
    if (m) m.classList.remove("open");
  }

  function toggleGenres() {
    var m = document.querySelector("#nf-lib .nfl-gmenu");
    if (!m) return;
    if (m.classList.contains("open")) { m.classList.remove("open"); return; }
    getGenres(S.info).then(function (g) {
      m.innerHTML = g.map(function (x) { return '<button class="nfl-g" data-g="' + escA(x) + '">' + esc(x) + "</button>"; }).join("") ||
        '<div class="nfl-empty">Aucun genre</div>';
      m.classList.add("open");
    });
  }

  function goClassic(label) {
    S.classic = true;
    unmount();
    main();
    setTimeout(function () {
      if (!label) return;
      var btns = [].slice.call(document.querySelectorAll(".headerTabs .emby-tab-button"));
      var t = btns.filter(function (b) { return new RegExp(label, "i").test(b.textContent); })[0];
      if (t) t.click();
    }, 250);
  }

  function act(a) {
    if (a === "browse") setView("browse");
    else if (a === "all") setView("all");
    else if (a === "fav") setView("fav");
    else if (a === "genres") toggleGenres();
    else if (a === "collections") setView("collections");
    else if (a === "classic") goClassic(null);
  }

  function chip(a, label) { return '<button class="nfl-chip" data-act="' + a + '">' + label + "</button>"; }

  function mountInto(page, info) {
    var isM = info.route === "movies";
    var c = document.createElement("div");
    c.id = "nf-lib";
    c.setAttribute("data-lib", info.lib);
    c.setAttribute("data-route", info.route);
    c.innerHTML =
      '<div class="nfl-head"><h1 class="nfl-title">' + (isM ? "Films" : "S\u00e9ries") + "</h1>" +
      '<div class="nfl-chips">' + chip("browse", "Parcourir") + chip("all", isM ? "Tous les films" : "Toutes les s\u00e9ries") +
      chip("genres", "Genres &#9662;") + chip("fav", "Favoris") + chip("collections", "Collections") + chip("classic", "Vue classique") +
      '</div><div class="nfl-gmenu"></div></div><div class="nfl-body"></div>';
    page.insertBefore(c, page.firstChild);

    c.addEventListener("click", function (e) {
      var ch = e.target.closest("[data-act]");
      if (ch) { act(ch.getAttribute("data-act")); return; }
      var g = e.target.closest(".nfl-g");
      if (g) { setView("genre", { genre: g.getAttribute("data-g") }); return; }
      var all = e.target.closest(".nfl-all");
      if (all && all._all) { setView(all._all.view, all._all); return; }
      var ar = e.target.closest(".nfl-arrow");
      if (ar) {
        var sc = ar.parentNode.querySelector(".nfl-scroll");
        sc.scrollBy({ left: (ar.classList.contains("l") ? -1 : 1) * sc.clientWidth * 0.85, behavior: "smooth" });
        return;
      }
      var card = e.target.closest(".nf-card[data-id]");
      if (card) goTo(card.getAttribute("data-id"), card.getAttribute("data-type"));
    });

    var a = api();
    a.getItem(a.getCurrentUserId(), info.lib).then(function (it) {
      var h = c.querySelector(".nfl-title");
      if (h && it && it.Name) h.textContent = it.Name;
    }).catch(function () {});

    render();
  }

  function unmount() {
    var c = document.getElementById("nf-lib");
    if (c) c.remove();
    if (rowIO) rowIO.disconnect();
    if (gridIO) gridIO.disconnect();
    document.body.classList.remove("nf-lib-on");
  }

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".nfl-gmenu") && !e.target.closest("[data-act=genres]")) closeMenu();
  });

  /* ---------- Barre de sous-onglets (remplace celle de Jellyfin) ---------- */
  function mirror(show) {
    var bar = document.getElementById("nf-subnav");
    var hdr = document.querySelector(".skinHeader");
    var tabs = document.querySelector(".headerTabs");
    if (!show || !hdr || !tabs || tabs.classList.contains("hide")) { if (bar) bar.remove(); return; }
    var btns = [].slice.call(tabs.querySelectorAll(".emby-tab-button"));
    if (!btns.length) { if (bar) bar.remove(); return; }

    var info = S.info;
    var back = S.classic && info && flag("nf_lib", "1") !== "0";
    var sig = btns.map(function (b) { return b.textContent.trim(); }).join("|") + (back ? "|back" : "");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "nf-subnav";
      hdr.appendChild(bar);
      bar.addEventListener("click", function (e) {
        var b = e.target.closest(".nfs-chip");
        if (!b) return;
        if (b.hasAttribute("data-back")) { S.classic = false; S.view = "browse"; main(); return; }
        var list = [].slice.call(document.querySelectorAll(".headerTabs .emby-tab-button"));
        var t = list[parseInt(b.getAttribute("data-i"), 10)];
        if (t) t.click();
      });
    }
    if (bar.getAttribute("data-sig") !== sig) {
      bar.setAttribute("data-sig", sig);
      bar.innerHTML = (back ? '<button class="nfs-chip nfs-back" data-back="1">\u2726 Vue Jellyflix</button>' : "") +
        btns.map(function (b, i) { return '<button class="nfs-chip" data-i="' + i + '">' + esc(b.textContent.trim()) + "</button>"; }).join("");
    }
    var chips = bar.querySelectorAll(".nfs-chip[data-i]");
    btns.forEach(function (b, i) {
      if (chips[i]) chips[i].classList.toggle("on", b.classList.contains("emby-tab-button-active"));
    });
  }


  /* ============================================================
     MODE MODERN (Jellyfin 12) : accueil Jellyflix en surcouche
     On ne dépend d'aucune structure de la page React : on pose notre propre
     écran (bandeau, Top 10, rangées) par-dessus l'accueil, sous la barre du haut.
     ============================================================ */
  function onContainerClick(e) {
    var ar = e.target.closest(".nfl-arrow");
    if (ar) {
      var sc = ar.parentNode.querySelector(".nfl-scroll");
      sc.scrollBy({ left: (ar.classList.contains("l") ? -1 : 1) * sc.clientWidth * 0.85, behavior: "smooth" });
      return;
    }
    var card = e.target.closest(".nf-card[data-id], .nf-t10-item[data-id]");
    if (card) goTo(card.getAttribute("data-id"), card.getAttribute("data-type"));
  }

  function modernOffset() {
    var p = document.querySelector(".MuiDrawer-docked .MuiDrawer-paper");
    if (!p) return 0;
    var r = p.getBoundingClientRect();
    return (r.width > 0 && r.left < 5) ? Math.round(r.right) : 0;
  }

  function top10(info, body, token) {
    var a = api();
    items(baseQ(info, { SortBy: "PlayCount,CommunityRating", SortOrder: "Descending", Limit: 10, EnableImageTypes: "Primary" })).then(function (r) {
      var list = (r.Items || []).filter(function (i) { return i.ImageTags && i.ImageTags.Primary; });
      if (token !== S.token || !list.length) return;
      var sec = document.createElement("div");
      sec.className = "nf-top10";
      var h = '<h2>Top 10 du moment</h2><div class="nf-top10-row">';
      list.forEach(function (it, i) {
        var img = a.getImageUrl(it.Id, { type: "Primary", maxHeight: 420, tag: it.ImageTags.Primary });
        h += '<div class="nf-t10-item card" data-id="' + it.Id + '" data-type="' + it.Type + '"><span class="nf-t10-num">' +
          (i + 1) + '</span><img class="nf-t10-poster" loading="lazy" src="' + img + '" alt=""></div>';
      });
      sec.innerHTML = h + "</div>";
      body.insertBefore(sec, body.querySelector(".nfl-rows"));
    }).catch(function () {});
  }

  function buildHomeRows(info, wrap, token) {
    var a = api(), uid = a.getCurrentUserId();
    wrap.appendChild(makeRow("Reprendre la lecture", function () {
      return a.getJSON(a.getUrl("Users/" + uid + "/Items/Resume", {
        MediaTypes: "Video", Limit: 12, ImageTypeLimit: 1, EnableImageTypes: "Backdrop,Primary,Logo", Recursive: true
      })).then(function (r) { return r.Items || []; });
    }));
    wrap.appendChild(makeRow("Prochains \u00e9pisodes", function () {
      return a.getJSON(a.getUrl("Shows/NextUp", {
        UserId: uid, Limit: 12, ImageTypeLimit: 1, EnableImageTypes: "Backdrop,Primary,Logo"
      })).then(function (r) { return r.Items || []; });
    }));
    a.getJSON(a.getUrl("Users/" + uid + "/Views")).then(function (res) {
      if (token !== S.token) return;
      (res.Items || []).forEach(function (v) {
        var ct = (v.CollectionType || "").toLowerCase();
        if (ct !== "movies" && ct !== "tvshows") return;
        var vi = { lib: v.Id, type: ct === "movies" ? "Movie" : "Series" };
        wrap.appendChild(makeRow("Ajout\u00e9s r\u00e9cemment : " + v.Name, L(vi, { SortBy: "DateCreated", SortOrder: "Descending", Limit: 20 })));
      });
      wrap.appendChild(makeRow("Mes favoris", L(info, { Filters: "IsFavorite", Limit: 20 })));
    }).catch(function () {});
  }

  function removeOverlay() {
    var r = document.getElementById("nf-mroot");
    if (r) r.remove();
    document.body.classList.remove("nf-mhome-on");
    if (rowIO) rowIO.disconnect();
    if (gridIO) gridIO.disconnect();
  }

  function setBackPill(on) {
    var p = document.getElementById("nf-back");
    if (!on) { if (p) p.remove(); return; }
    if (p) return;
    p = document.createElement("button");
    p.id = "nf-back";
    p.textContent = "\u2726 Vue Jellyflix";
    p.addEventListener("click", function () { S.classic = false; main(); });
    document.body.appendChild(p);
  }

  function modernRoute() {
    var a = api(), h = location.hash;
    var info = parse();
    var homeRoute = !info && (h === "" || h === "#/" || /^#\/home(\.html)?(\?|$)/.test(h)) && !/[?&]tab=[1-9]/.test(h);
    var key = info ? info.route + ":" + info.lib : (homeRoute ? "home" : "");
    if (S.mkey !== key) {
      S.mkey = key; S.classic = false; S.view = "browse"; S.genre = null; S.sort = "SortName|Ascending"; S.term = "";
    }
    var ready = a && a.getCurrentUserId && a.getCurrentUserId();
    var wantOverlay = ready && !S.classic &&
      ((homeRoute && flag("nf_mhome", "1") !== "0") || (info && flag("nf_lib", "1") !== "0"));
    // « Vue classique » : on montre la barre native de Jellyfin + la page native
    document.documentElement.classList.toggle("nf-native-bar", !!(info && S.classic && ready));
    setBackPill(!!(info && S.classic && ready));
    if (!wantOverlay) { removeOverlay(); return; }

    var root = document.getElementById("nf-mroot");
    if (root && root.getAttribute("data-key") === key) { root.style.left = modernOffset() + "px"; return; }
    removeOverlay();
    root = document.createElement("div");
    root.id = "nf-mroot";
    root.setAttribute("data-key", key);
    root.style.left = modernOffset() + "px";
    document.body.appendChild(root);
    if (info) {
      S.info = info; S.lib = info.lib; S.route = info.route;
      mountInto(root, info);
    } else {
      root.innerHTML = '<div id="nf-mhome"><div class="nfl-body"></div></div>';
      root.addEventListener("click", onContainerClick);
      document.body.classList.add("nf-mhome-on");
      renderBrowse({ route: "home", lib: null, type: "Movie,Series", home: true }, root.querySelector(".nfl-body"));
    }
  }

  /* ---------- Boucle principale ---------- */
  function visiblePage() {
    return [].slice.call(document.querySelectorAll(".libraryPage")).filter(function (p) {
      return !p.classList.contains("hide") && !p.classList.contains("homePage") && p.getClientRects().length > 0;
    })[0];
  }

  function main() {
    if (document.documentElement.classList.contains("nf-modern")) {
      var lc = document.getElementById("nf-lib");     // reste éventuel du mode Legacy
      if (lc && !lc.closest("#nf-mroot")) lc.remove();
      document.body.classList.remove("nf-lib-on");
      mirror(false);
      modernRoute();
      return;
    }
    removeOverlay();
    document.documentElement.classList.remove("nf-native-bar");
    setBackPill(false);
    var info = parse();
    var a = api();
    var tabRoute = !!info || /^#\/(music|livetv)/.test(location.hash);

    if (!info) {
      S.classic = false;
      S.info = null; S.lib = null; S.route = null;
      unmount();
      mirror(tabRoute);
      return;
    }
    if (!a || !a.getCurrentUserId || !a.getCurrentUserId()) return;

    if (S.lib !== info.lib || S.route !== info.route) {
      S.lib = info.lib; S.route = info.route;
      S.view = "browse"; S.genre = null; S.sort = "SortName|Ascending"; S.term = "";
      S.classic = false;
    }
    S.info = info;

    if (flag("nf_lib", "1") === "0" || S.classic) {
      unmount();
      mirror(true);
      return;
    }
    mirror(false);

    var page = visiblePage();
    if (!page) return;
    var c = page.querySelector(":scope > #nf-lib");
    if (c && c.getAttribute("data-lib") === info.lib && c.getAttribute("data-route") === info.route) {
      document.body.classList.add("nf-lib-on");
      return;
    }
    var old = document.getElementById("nf-lib");
    if (old) old.remove();
    mountInto(page, info);
    document.body.classList.add("nf-lib-on");
  }

  var pending = false;
  function tick() {
    pending = false;
    try { main(); } catch (e) { console.warn("[Jellyflix library]", e); }
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(tick); } }

  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", function () { setTimeout(schedule, 150); });
  setTimeout(tick, 900);
})();
