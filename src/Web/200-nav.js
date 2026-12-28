/* ============================================================
   JELLYFLIX NAV - nouvelle barre de navigation façon Netflix
   Logo + liens vers tes bibliothèques + recherche extensible + avatar et menu du compte.
   La même barre sur toutes les pages de l'utilisateur (accueil, bibliothèques, recherche,
   réglages, profil…), en mode Legacy comme en mode Modern.
   Plugin Jellyflix Interface. Jellyfin 10.11 et 12.x, client web.
   (le style est dans le thème Jellyflix, addons/navbar.css et addons/modern.css)
   ============================================================ */
(function () {
  "use strict";

  var views = null, loadingViews = false, searchTimer = null;

  var st = document.createElement("style");
  st.id = "nf-nav-style";
  st.textContent = "html.nf-own-user .skinHeader .headerUserButton{display:none!important}";
  document.head.appendChild(st);

  function api() { return window.ApiClient; }

  /* ---------- Liens ---------- */
  function viewHref(v) {
    var a = api();
    var ct = (v.CollectionType || "").toLowerCase();
    var q = "topParentId=" + v.Id + "&collectionType=" + ct;
    if (ct === "movies") return "#/movies?" + q;
    if (ct === "tvshows") return "#/tv?" + q;
    if (ct === "music") return "#/music?" + q;
    if (ct === "livetv") return "#/livetv";
    return "#/list?parentId=" + v.Id + "&serverId=" + a.serverId();
  }

  function esc(t) { var d = document.createElement("div"); d.textContent = t || ""; return d.innerHTML; }

  function linksHtml() {
    var h = '<a class="nf-link" data-kind="home" href="#/home">Accueil</a>';
    (views || []).slice(0, 6).forEach(function (v) {
      h += '<a class="nf-link" data-kind="view" data-id="' + v.Id + '" href="' + viewHref(v) + '">' + esc(v.Name) + "</a>";
    });
    h += '<a class="nf-link" data-kind="fav" href="#/home?tab=1">Favoris</a>';
    if (window.nfPlanning) h += '<a class="nf-link" data-kind="planning" href="#/home?nfp=planning">Planning</a>';   // plugin Jellyflix Planning
    return h;
  }

  function loadViews() {
    var a = api();
    if (views || loadingViews || !a || !a.getCurrentUserId || !a.getCurrentUserId()) return;
    loadingViews = true;
    a.getJSON(a.getUrl("Users/" + a.getCurrentUserId() + "/Views")).then(function (res) {
      views = res.Items || [];
      var box = document.querySelector(".nf-links");
      if (box) { box.innerHTML = linksHtml(); setActive(); }
    }).catch(function () {}).then(function () { loadingViews = false; });
  }

  /* ---------- Construction ---------- */
  function modern() { return document.documentElement.classList.contains("nf-modern"); }

  /* ---------- Mode Modern (Jellyfin 12) : notre propre barre, la barre MUI est masquée ---------- */
  function flag(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }

  /* ---------- Compte : avatar + menu, dans les deux modes ----------
     Les infos du compte sont relues sur le serveur : le cache de Jellyfin peut dater d'avant
     le changement de photo (la photo n'apparaissait alors qu'après un passage par le profil). */
  var me = null, meAt = 0, meLoading = false;
  function loadMe(force) {
    var a = api(), id = a && a.getCurrentUserId && a.getCurrentUserId();
    if (!id || meLoading) return;
    if (!force && me && me.Id === id && Date.now() - meAt < 300000) return;
    meLoading = true;
    a.getJSON(a.getUrl("Users/" + id)).then(function (u) {
      me = u; meAt = Date.now();
      paintUsers();
    }).catch(function () {}).then(function () { meLoading = false; });
  }

  function umItem(act, icon, label) {
    return '<button type="button" class="nf-um-item" data-a="' + act + '"><span class="material-icons" aria-hidden="true">' + icon + "</span>" + label + "</button>";
  }
  function paintUser(wrap) {
    var a = api(), btn = wrap.querySelector(".nf-avatar"), menu = wrap.querySelector(".nf-umenu");
    var admin = !!(me && me.Policy && me.Policy.IsAdministrator);
    var key = me ? [me.Id, me.Name, me.PrimaryImageTag || "", admin, !!window.nfStudio, modern()].join("|") : "";
    if (wrap.getAttribute("data-key") === key) return;
    wrap.setAttribute("data-key", key);
    if (!me) { btn.innerHTML = '<span class="material-icons" aria-hidden="true" style="font-size:1.4rem">person</span>'; return; }
    var name = me.Name || "", url = "";
    if (me.PrimaryImageTag && a) url = a.getUrl("Users/" + me.Id + "/Images/Primary", { tag: me.PrimaryImageTag, maxHeight: 128 });
    btn.textContent = url ? "" : (name.charAt(0) || "?").toUpperCase();
    btn.style.backgroundImage = url ? 'url("' + url + '")' : "";
    btn.title = name;
    menu.innerHTML = '<div class="nf-um-head"><span class="nf-um-av" style="' + (url ? "background-image:url(&quot;" + url + "&quot;)" : "") + '">' +
      (url ? "" : esc((name.charAt(0) || "?").toUpperCase())) + '</span><span class="nf-um-name">' + esc(name) + "</span></div>" +
      umItem("settings", "settings", "R\u00e9glages") + umItem("profile", "person", "Profil") +
      (admin ? umItem("dash", "dashboard", "Tableau de bord") + (window.nfStudio ? umItem("studio", "edit_note", "Studio m\u00e9tadonn\u00e9es") : "") : "") +
      (modern() ? umItem("native", "swap_horiz", "Barre Jellyfin d'origine") : "") +
      '<div class="nf-um-sep"></div>' + umItem("logout", "exit_to_app", "Se d\u00e9connecter");
  }
  function paintUsers() { document.querySelectorAll(".nf-user").forEach(paintUser); }

  function userMenu(target) {
    var wrap = document.createElement("div");
    wrap.className = "nf-user";
    wrap.innerHTML = '<button type="button" class="nf-avatar" aria-haspopup="true" title="Compte"></button><div class="nf-umenu" role="menu"></div>';
    target.appendChild(wrap);
    var btn = wrap.querySelector(".nf-avatar"), menu = wrap.querySelector(".nf-umenu");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      document.querySelectorAll(".nf-user.open").forEach(function (x) { if (x !== wrap) x.classList.remove("open"); });
      wrap.classList.toggle("open");
    });
    menu.addEventListener("click", function (e) {
      var b = e.target.closest(".nf-um-item");
      if (!b) return;
      wrap.classList.remove("open");
      var a = api(), act = b.getAttribute("data-a"), id = a && a.getCurrentUserId && a.getCurrentUserId();
      if (act === "settings") window.location.hash = "#/mypreferencesmenu?userId=" + id;
      else if (act === "profile") window.location.hash = "#/userprofile?userId=" + id;
      else if (act === "dash") window.location.hash = "#/dashboard";
      else if (act === "studio") { if (window.nfStudio) window.nfStudio.open(); }
      else if (act === "native") { try { localStorage.setItem("nf_mnav", "0"); } catch (x) {} location.reload(); }
      else if (act === "logout") {
        if (window.Dashboard && window.Dashboard.logout) window.Dashboard.logout();
        else if (a && a.logout) a.logout().then(function () { location.reload(); });
      }
    });
    paintUser(wrap);
    loadMe(false);
  }
  document.addEventListener("click", function () { document.querySelectorAll(".nf-user.open").forEach(function (x) { x.classList.remove("open"); }); });

  // Mode Legacy : notre avatar remplace le bouton du compte de Jellyfin
  function buildLegacyUser() {
    var right = document.querySelector(".skinHeader .headerRight");
    if (!right) return;
    var mine = right.querySelector(":scope > .nf-user");
    if (!mine) userMenu(right);
    else if (mine !== right.lastElementChild) right.appendChild(mine);
    document.documentElement.classList.add("nf-own-user");
  }

  function modernBar() {
    var stale = document.getElementById("nf-nav");
    if (stale) stale.remove();
    var oldBrand = document.getElementById("nf-brand");
    if (oldBrand) oldBrand.remove();

    var bar = document.getElementById("nf-top");
    if (flag("nf_mnav", "1") === "0") {
      if (bar) bar.remove();
      document.documentElement.classList.remove("nf-modern-nav");
      return;
    }
    if (bar) {
      var r0 = bar.querySelector(".nf-top-right");
      if (r0 && !r0.querySelector("#nf-search")) makeSearch(r0);
      document.documentElement.classList.add("nf-modern-nav");
      return;
    }

    bar = document.createElement("header");
    bar.id = "nf-top";
    bar.innerHTML = '<a class="nf-logo" href="#/home">JELLYFLIX</a><button type="button" class="nf-menu-btn" aria-label="Menu">Parcourir<span class="material-icons" aria-hidden="true">arrow_drop_down</span></button><nav class="nf-links">' + linksHtml() + '</nav><div class="nf-top-right"></div>';
    document.body.appendChild(bar);
    var right = bar.querySelector(".nf-top-right");
    makeSearch(right);

    var dice = document.createElement("button");
    dice.id = "nf-rand-top";
    dice.className = "nf-dice";
    dice.title = "Surprends-moi (R)";
    dice.innerHTML = '<span class="material-icons" aria-hidden="true">casino</span>';
    dice.addEventListener("click", function () { if (window.nfRandom) window.nfRandom(); });
    right.appendChild(dice);

    userMenu(right);
    // On ne masque la barre de Jellyfin qu'une fois la nôtre en place
    document.documentElement.classList.add("nf-modern-nav");
    setActive();
  }

  function modernCleanup() {
    ["nf-top", "nf-brand"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.remove();
    });
    document.documentElement.classList.remove("nf-modern-nav");
    document.querySelectorAll("[data-nf-hidden]").forEach(function (x) {
      x.style.display = "";
      x.removeAttribute("data-nf-hidden");
    });
  }

  function buildLeft() {
    if (modern()) { modernBar(); return; }
    modernCleanup();
    buildLegacyUser();
    if (document.getElementById("nf-nav")) return;
    var left = document.querySelector(".skinHeader .headerLeft");
    if (!left) return;
    var nav = document.createElement("div");
    nav.id = "nf-nav";
    nav.innerHTML = '<a class="nf-logo" href="#/home">JELLYFLIX</a><button type="button" class="nf-menu-btn" aria-label="Menu">Parcourir<span class="material-icons" aria-hidden="true">arrow_drop_down</span></button><nav class="nf-links">' + linksHtml() + "</nav>";
    left.appendChild(nav);
  }

  function buildSearch() {
    if (modern()) return;   // en mode Modern, la recherche est dans #nf-top
    makeSearch(document.querySelector(".skinHeader .headerRight"));
  }

  function makeSearch(right) {
    if (!right) return;
    var ex = document.getElementById("nf-search");
    if (ex) { if (ex.parentNode === right) return; ex.remove(); }   // reste dans l'ancien en-tête caché : on le remplace
    var box = document.createElement("div");
    box.id = "nf-search";
    box.className = "nf-search";
    box.innerHTML =
      '<button type="button" class="nf-search-btn" title="Rechercher (/)"><span class="material-icons" aria-hidden="true">search</span></button>' +
      '<input type="text" placeholder="Titres, personnes, genres" autocomplete="off" spellcheck="false">';
    right.insertBefore(box, right.firstChild);

    var inp = box.querySelector("input");
    var btn = box.querySelector("button");

    function open() { box.classList.add("open"); setTimeout(function () { inp.focus(); }, 50); }
    function close() { if (!inp.value) box.classList.remove("open"); }

    btn.addEventListener("click", function () {
      if (box.classList.contains("open") && inp.value) go(inp.value); else open();
    });
    inp.addEventListener("blur", function () { setTimeout(close, 150); });
    inp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Escape") { inp.value = ""; inp.blur(); box.classList.remove("open"); }
      if (e.key === "Enter") go(inp.value);
    });
    inp.addEventListener("input", function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { if (inp.value.trim().length > 1) go(inp.value); }, 450);
    });
  }

  function go(v) {
    v = (v || "").trim();
    if (!v) return;
    window.location.hash = "#/search?query=" + encodeURIComponent(v);
  }

  /* ---------- État (lien actif + classes de page) ---------- */
  function setActive() {
    var h = location.hash;
    var isPlan = /[?&]nfp=planning/.test(h);
    var isHome = (/^#\/home/.test(h) || h === "" || h === "#/") && !isPlan;
    var isFav = isHome && /tab=1/.test(h);
    document.querySelectorAll(".nf-link").forEach(function (l) {
      var kind = l.getAttribute("data-kind"), on = false;
      if (kind === "home") on = isHome && !isFav;
      else if (kind === "fav") on = isFav;
      else if (kind === "planning") on = isPlan;
      else on = h.indexOf(l.getAttribute("data-id")) >= 0;
      l.classList.toggle("active", on);
    });
  }

  function setBodyClasses() {
    var h = location.hash;
    var browse = h === "" || h === "#/" || /^#\/(home|movies|tv|music|list|details|search|livetv|video)/.test(h);
    document.body.classList.toggle("nf-browse", browse);
    document.body.classList.toggle("nf-home", h === "" || h === "#/" || /^#\/home/.test(h));
    document.body.classList.toggle("nf-library", /^#\/(movies|tv|music|list|livetv)/.test(h));
    var app = !/^#!?\/(video|login|selectserver|addserver|forgotpassword|wizard|start|dashboard|configurationpage)/.test(h) &&
      !document.body.classList.contains("dashboardDocument");
    document.body.classList.toggle("nf-app", app);
    // Pages hors connexion (choix du profil, mot de passe oublié…) : pas de barre Jellyflix
    document.body.classList.toggle("nf-standalone", /^#!?\/(login|selectserver|addserver|forgotpassword|wizard|start)/.test(h));
  }

  /* ---------- Menu « Parcourir » (mobile / petits écrans : les liens passent dans un menu) ---------- */
  function closeMenus() { document.querySelectorAll(".nf-menu-open").forEach(function (x) { x.classList.remove("nf-menu-open"); }); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".nf-menu-btn");
    if (b) {
      e.preventDefault();
      var host = b.parentNode, was = host.classList.contains("nf-menu-open");
      closeMenus();
      if (!was) host.classList.add("nf-menu-open");
      return;
    }
    closeMenus();
  });
  window.addEventListener("hashchange", closeMenus);

  /* ---------- Raccourci « / » : ouvre la recherche de la barre ---------- */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if (/^#\/video/.test(location.hash)) return;
    var box = document.getElementById("nf-search");
    if (!box) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    box.classList.add("open");
    box.querySelector("input").focus();
  }, true);

  /* ---------- Une seule barre de recherche : la nôtre ---------- */
  // La page de résultats de Jellyfin a son propre champ : on le repère et on le rend INVISIBLE (visibility:hidden,
  // donc la mise en page ne bouge pas et on ne risque pas de cacher les résultats). Il garde sa place et continue de
  // fonctionner : c'est notre barre qui change l'adresse (#/search?query=...), et la page affiche les résultats.
  function nativeSearchInput() {
    if (!/^#\/search/.test(location.hash)) return null;
    var list = document.querySelectorAll("input"), cand = [];
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.closest("#nf-top, #nf-search, #nfm, #nf-mroot, .skinHeader")) continue;
      if (!el.getClientRects().length) continue;
      if (el.type === "checkbox" || el.type === "radio" || el.type === "range" || el.type === "hidden") continue;
      cand.push(el);
    }
    // 1) un champ dont le type / texte d'aide / classe parle de recherche
    for (var j = 0; j < cand.length; j++) {
      var c = cand[j];
      var hint = c.type + " " + (c.getAttribute("placeholder") || "") + " " + (c.getAttribute("aria-label") || "") + " " + c.id + " " + c.className;
      if (/search|recherch/i.test(hint)) return c;
    }
    // 2) sinon : le premier champ texte large, tout en haut de la page
    for (var k = 0; k < cand.length; k++) {
      var r = cand[k].getBoundingClientRect();
      if (r.top < 220 && r.width > 200) return cand[k];
    }
    return null;
  }

  function markHidden(n) { n.style.visibility = "hidden"; n.setAttribute("data-nf-nsearch", "1"); }
  function restoreNative() {
    document.querySelectorAll("[data-nf-nsearch]").forEach(function (n) {
      n.style.visibility = "";
      n.removeAttribute("data-nf-nsearch");
    });
  }
  function hideNative(inp) {
    var el = inp.closest(".MuiFormControl-root, .MuiTextField-root, .MuiInputBase-root, .searchFields, .inputContainer, .emby-input-container") || inp;
    markHidden(el);
    // l'icône loupe voisine : on masque le parent seulement s'il est petit et ne contient aucun résultat
    var p = el.parentElement;
    if (p && p !== document.body) {
      var r = p.getBoundingClientRect();
      if (r.height > 0 && r.height <= 110 && p.children.length <= 3 && !p.querySelector("a, img, .card, .nf-card, .itemsContainer")) markHidden(p);
    }
  }

  function syncSearch() {
    var box = document.getElementById("nf-search");
    var onSearch = /^#\/search/.test(location.hash);
    if (!onSearch) restoreNative();
    if (!box) return;
    box.style.display = "";
    var inp = box.querySelector("input");
    if (onSearch) {
      var nat = nativeSearchInput();
      if (nat) hideNative(nat);
      var q = "", h = location.hash, qi = h.indexOf("?");
      if (qi >= 0) q = new URLSearchParams(h.slice(qi + 1)).get("query") || "";
      if (inp && document.activeElement !== inp && inp.value !== q) inp.value = q;   // notre barre affiche la requête en cours
      box.classList.add("open");
    } else if (inp && inp.value && document.activeElement !== inp) {                  // on a quitté la recherche : on vide
      inp.value = "";
      box.classList.remove("open");
    }
  }

  /* ---------- Boucle ---------- */
  var pending = false;
  function tick() {
    pending = false;
    setBodyClasses();
    buildLeft();
    buildSearch();
    syncSearch();
    loadViews();
    loadMe(false);
    setActive();
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(tick); } }

  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  var lastHash = location.hash;
  window.addEventListener("hashchange", function () {
    if (/^#!?\/userprofile/.test(lastHash)) loadMe(true);
    lastHash = location.hash;
    setTimeout(schedule, 150);
  });
  setTimeout(tick, 800);
})();
