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
  st.textContent = [
    "html.nf-own-user .skinHeader .headerUserButton{display:none!important}",
    // démarrage (mode Modern) : barre et accueil de Jellyfin invisibles le temps que ceux de Jellyflix arrivent ;
    // ensuite, l'accueil natif reste caché sous l'accueil Jellyflix (il se voyait à travers pendant son fondu)
    "html.nf-cloak-bar:not(.nf-modern-nav) .MuiAppBar-root{opacity:0!important}",
    "html.nf-cloak-home .homePage,body.nf-mhome-on .homePage{visibility:hidden!important}",
    // la barre de Jellyfin 10.11 a « contain: content », qui couperait le menu sous ses 84 px
    "html .skinHeader:has(.nf-user.open){contain:none!important}",
    // bouton : avatar + petite flèche
    "html .nf-user{position:relative;display:flex;align-items:center;margin-left:.35rem}",
    "html .nf-user-btn{display:inline-flex;align-items:center;gap:.15rem;margin:0;padding:3px;border:0;border-radius:8px;background:none;color:#fff;cursor:pointer;font:inherit}",
    "html .nf-user-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}",
    "html .nf-avatar{display:inline-flex;flex:none;align-items:center;justify-content:center;width:32px;height:32px;margin:0;padding:0;border:0;border-radius:6px;" +
      "background:var(--nf-red,#e50914) center/cover no-repeat;color:#fff;font:700 .95rem/1 var(--nf-font,inherit);box-shadow:none;transition:box-shadow .2s}",
    "html .nf-user-btn:hover .nf-avatar,html .nf-user.open .nf-avatar{box-shadow:0 0 0 2px rgba(255,255,255,.85)}",
    "html .nf-caret{font-size:20px!important;line-height:1;color:var(--nf-text-soft,#e5e5e5);transition:transform .2s}",
    "html .nf-user.open .nf-caret{transform:rotate(180deg)}",
    // panneau
    "html .nf-umenu{position:absolute;top:calc(100% + 10px);right:0;z-index:1002;box-sizing:border-box;width:264px;padding:6px;" +
      "border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(16,16,16,.97);box-shadow:0 18px 50px rgba(0,0,0,.75);" +
      "-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);text-align:left;color:#fff;font-family:var(--nf-font,inherit);" +
      "visibility:hidden;opacity:0;transform:translateY(-6px);pointer-events:none;transition:opacity .16s ease,transform .16s ease,visibility 0s linear .16s}",
    "html .nf-user.open .nf-umenu{visibility:visible;opacity:1;transform:none;pointer-events:auto;transition:opacity .16s ease,transform .16s ease}",
    "html:not(.nf-motion) .nf-umenu{transition:none!important;transform:none}",
    "html .nf-umenu::before{content:'';position:absolute;top:-6px;right:28px;width:10px;height:10px;border-top:1px solid rgba(255,255,255,.1);" +
      "border-left:1px solid rgba(255,255,255,.1);border-bottom:0;border-right:0;background:rgb(16,16,16);transform:rotate(45deg)}",
    // en-tête : avatar + nom + rôle (cliquable : ouvre le profil)
    "html .nf-um-head{display:flex;align-items:center;gap:.75rem;width:100%;box-sizing:border-box;margin:0 0 4px;padding:10px 10px 12px;border:0;" +
      "border-bottom:1px solid rgba(255,255,255,.08);border-radius:6px 6px 0 0;background:none;color:#fff;cursor:pointer;font:inherit;text-align:left}",
    "html .nf-um-head:hover .nf-um-name{text-decoration:underline}",
    "html .nf-um-av{display:inline-flex;flex:none;align-items:center;justify-content:center;width:42px;height:42px;border-radius:6px;" +
      "background:var(--nf-red,#e50914) center/cover no-repeat;color:#fff;font-weight:700;font-size:1.1rem}",
    "html .nf-um-who{display:flex;flex-direction:column;min-width:0;gap:2px}",
    "html .nf-um-name{overflow:hidden;color:#fff;font-size:1rem;font-weight:700;line-height:1.2;text-overflow:ellipsis;white-space:nowrap}",
    "html .nf-um-role{color:var(--nf-text-muted,#808080);font-size:.78rem;line-height:1.2}",
    // éléments : icône (colonne fixe) + libellé, alignés sur une ligne
    "html .nf-um-item{display:flex!important;flex-direction:row!important;align-items:center;gap:.8rem;width:100%;box-sizing:border-box;min-height:40px;margin:0;" +
      "padding:.5rem .7rem;border:0;border-radius:6px;background:none;color:var(--nf-text-soft,#e5e5e5);cursor:pointer;" +
      "font:500 .9rem/1.2 var(--nf-font,inherit);text-align:left;white-space:nowrap}",
    "html .nf-um-item .material-icons{display:inline-block!important;flex:none;width:20px;margin:0;font-size:20px!important;line-height:1;text-align:center;color:var(--nf-text-dim,#b3b3b3)}",
    "html .nf-um-item:hover,html .nf-um-item:focus-visible{background:rgba(255,255,255,.08);color:#fff;outline:none}",
    "html .nf-um-item:hover .material-icons,html .nf-um-item:focus-visible .material-icons{color:#fff}",
    "html .nf-um-item.danger:hover,html .nf-um-item.danger:focus-visible{background:rgba(229,9,20,.14)}",
    "html .nf-um-item.danger:hover .material-icons{color:var(--nf-red,#e50914)}",
    "html .nf-um-sep{height:1px;margin:4px 6px;background:rgba(255,255,255,.08)}",
    // téléphones : le menu se cale sous la barre, sur toute la largeur utile
    "@media (max-width:700px){html .nf-umenu{position:fixed;top:calc(env(safe-area-inset-top,0px) + 60px);right:3vw;width:min(300px,94vw)}html .nf-umenu::before{display:none}html .nf-caret{display:none}}",
    "@media (pointer:coarse){html .nf-um-item{min-height:46px}}"
  ].join("\n");
  document.head.appendChild(st);

  /* ---------- Démarrage propre (mode Modern) ----------
     Jellyfin affiche d'abord sa propre barre et son accueil, puis Jellyflix les remplace : on voyait passer les
     deux, l'un à travers l'autre. Si le dernier démarrage était en mode Modern, on les garde invisibles le temps
     que les nôtres arrivent (3 s au plus, au cas où). */
  var docEl = document.documentElement;
  function isHomeHash() {
    var h = location.hash;
    return (h === "" || h === "#/" || /^#!?\/home(\.html)?(\?|$)/.test(h)) && !/[?&]tab=[1-9]/.test(h);
  }
  function standaloneHash() { return /^#!?\/(login|selectserver|addserver|forgotpassword|wizard|start|video|dashboard)/.test(location.hash); }
  if (flag("nf_layout", "") === "modern" && !standaloneHash()) {
    if (flag("nf_mnav", "1") !== "0") docEl.classList.add("nf-cloak-bar");
    if (flag("nf_mhome", "1") !== "0" && isHomeHash()) docEl.classList.add("nf-cloak-home");
    setTimeout(function () { docEl.classList.remove("nf-cloak-bar", "nf-cloak-home"); }, 3000);
  }
  function uncloak() {
    var legacy = docEl.classList.contains("nf-legacy"), off = standaloneHash() || document.body.classList.contains("nf-standalone");
    var mode = docEl.classList.contains("nf-modern") ? "modern" : (legacy ? "legacy" : "");
    if (mode && flag("nf_layout", "") !== mode) { try { localStorage.setItem("nf_layout", mode); } catch (e) {} }
    if (docEl.classList.contains("nf-cloak-bar") && (docEl.classList.contains("nf-modern-nav") || legacy || off)) docEl.classList.remove("nf-cloak-bar");
    if (docEl.classList.contains("nf-cloak-home") && (document.body.classList.contains("nf-mhome-on") || legacy || off || !isHomeHash())) docEl.classList.remove("nf-cloak-home");
  }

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

  function umItem(act, icon, label, cls) {
    return '<button type="button" role="menuitem" class="nf-um-item' + (cls ? " " + cls : "") + '" data-a="' + act + '"><span class="material-icons" aria-hidden="true">' + icon + "</span><span>" + label + "</span></button>";
  }
  function paintUser(wrap) {
    var a = api(), btn = wrap.querySelector(".nf-avatar"), menu = wrap.querySelector(".nf-umenu");
    if (!btn || !menu) return;
    var admin = !!(me && me.Policy && me.Policy.IsAdministrator);
    var key = me ? [me.Id, me.Name, me.PrimaryImageTag || "", admin, !!window.nfStudio, modern()].join("|") : "";
    if (wrap.getAttribute("data-key") === key) return;
    wrap.setAttribute("data-key", key);
    if (!me) { btn.innerHTML = '<span class="material-icons" aria-hidden="true" style="font-size:1.3rem">person</span>'; return; }
    var name = me.Name || "", url = "";
    if (me.PrimaryImageTag && a) url = a.getUrl("Users/" + me.Id + "/Images/Primary", { tag: me.PrimaryImageTag, maxHeight: 128 });
    btn.textContent = url ? "" : (name.charAt(0) || "?").toUpperCase();
    btn.style.backgroundImage = url ? 'url("' + url + '")' : "";
    wrap.querySelector(".nf-user-btn").title = name;
    menu.innerHTML = '<button type="button" role="menuitem" class="nf-um-head" data-a="profile"><span class="nf-um-av" style="' + (url ? "background-image:url(&quot;" + url + "&quot;)" : "") + '">' +
      (url ? "" : esc((name.charAt(0) || "?").toUpperCase())) + '</span><span class="nf-um-who"><span class="nf-um-name">' + esc(name) + '</span><span class="nf-um-role">' +
      (admin ? "Administrateur" : "Utilisateur") + "</span></span></button>" +
      umItem("settings", "tune", "R\u00e9glages") + umItem("profile", "account_circle", "Profil") +
      (admin ? '<div class="nf-um-sep"></div>' + umItem("dash", "dashboard", "Tableau de bord") + (window.nfStudio ? umItem("studio", "edit_note", "Studio m\u00e9tadonn\u00e9es") : "") : "") +
      (modern() ? umItem("native", "swap_horiz", "Barre Jellyfin d'origine") : "") +
      '<div class="nf-um-sep"></div>' + umItem("logout", "logout", "Se d\u00e9connecter", "danger");
  }
  function paintUsers() { document.querySelectorAll(".nf-user").forEach(paintUser); }

  function userMenu(target) {
    var wrap = document.createElement("div");
    wrap.className = "nf-user";
    wrap.innerHTML = '<button type="button" class="nf-user-btn" aria-haspopup="menu" aria-expanded="false" title="Compte"><span class="nf-avatar"></span>' +
      '<span class="material-icons nf-caret" aria-hidden="true">arrow_drop_down</span></button><div class="nf-umenu" role="menu"></div>';
    target.appendChild(wrap);
    var btn = wrap.querySelector(".nf-user-btn"), menu = wrap.querySelector(".nf-umenu");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(wrap, !wrap.classList.contains("open"));
    });
    wrap.addEventListener("keydown", function (e) {
      if (!wrap.classList.contains("open")) return;
      if (e.key === "Escape") { e.stopPropagation(); setOpen(wrap, false); btn.focus(); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      var its = [].slice.call(menu.querySelectorAll("button")), i = its.indexOf(document.activeElement);
      i = e.key === "ArrowDown" ? (i + 1) % its.length : (i <= 0 ? its.length - 1 : i - 1);
      if (its[i]) its[i].focus();
    });
    menu.addEventListener("click", function (e) {
      e.stopPropagation();
      var b = e.target.closest(".nf-um-item, .nf-um-head");
      if (!b) return;
      setOpen(wrap, false);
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
  function setOpen(wrap, on) {
    document.querySelectorAll(".nf-user.open").forEach(function (x) { if (x !== wrap) setOpen(x, false); });
    wrap.classList.toggle("open", on);
    var b = wrap.querySelector(".nf-user-btn");
    if (b) b.setAttribute("aria-expanded", on ? "true" : "false");
  }
  document.addEventListener("click", function () { document.querySelectorAll(".nf-user.open").forEach(function (x) { setOpen(x, false); }); });
  window.addEventListener("hashchange", function () { document.querySelectorAll(".nf-user.open").forEach(function (x) { setOpen(x, false); }); });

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
      if (box.classList.contains("open") && inp.value) { clearTimeout(searchTimer); go(inp.value, inp); } else open();
    });
    inp.addEventListener("blur", function () { setTimeout(close, 150); });
    inp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Escape") {
        clearTimeout(searchTimer);
        if (inp.value && onSearchPage()) go("", inp);
        inp.value = ""; inp.blur(); box.classList.remove("open");
      }
      if (e.key === "Enter") { clearTimeout(searchTimer); go(inp.value, inp); }
    });
    inp.addEventListener("input", function () {
      clearTimeout(searchTimer);
      // une courte pause dans la frappe suffit ; dès la première lettre
      searchTimer = setTimeout(function () { go(inp.value, inp); }, 280);
    });
  }

  /* ---------- Recherche sans coupure ----------
     Avant : chaque pause dans la frappe changeait l'adresse (#/search?query=…), la page de résultats se reconstruisait
     et son propre champ prenait le focus : la saisie était coupée.
     Maintenant : on ne change d'adresse qu'UNE fois (pour ouvrir la page de résultats) ; ensuite on écrit dans le champ
     natif de la page (caché), qui met à jour les résultats tout seul. Le focus reste dans notre barre. */
  var pushed = null, guardUntil = 0, guardInp = null;
  function onSearchPage() { return /^#!?\/search/.test(location.hash); }
  function hashQuery() {
    var h = location.hash, qi = h.indexOf("?");
    return qi >= 0 ? (new URLSearchParams(h.slice(qi + 1)).get("query") || "") : "";
  }
  function setNativeValue(el, v) {
    var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    if (d && d.set) d.set.call(el, v); else el.value = v;   // passe aussi par React (sinon il ignore la valeur)
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function keepFocus(inp, ms) { guardInp = inp; guardUntil = Date.now() + ms; }
  function go(v, inp) {
    v = (v || "").trim();
    if (!onSearchPage()) {
      if (!v) return;
      pushed = v;
      if (inp) keepFocus(inp, 3000);
      window.location.hash = "#/search?query=" + encodeURIComponent(v);
      return;
    }
    pushed = v;
    var tries = 0;
    (function put() {
      if (!onSearchPage() || pushed !== v) return;
      var nat = nativeSearchInput();
      if (!nat) { if (++tries < 30) setTimeout(put, 100); return; }   // page de résultats encore en chargement
      if (nat.value !== v) setNativeValue(nat, v);
    })();
  }
  // La page de résultats donne le focus à son champ en s'affichant : on le rend à notre barre, curseur en fin de texte
  document.addEventListener("focusin", function (e) {
    var inp = guardInp, el = e.target;
    if (!inp || Date.now() > guardUntil || el === inp || !el || el.tagName !== "INPUT" || el.closest("#nf-search")) return;
    if (!inp.isConnected) return;
    setTimeout(function () {
      inp.focus();
      var n = inp.value.length;
      try { inp.setSelectionRange(n, n); } catch (x) {}
    }, 0);
  }, true);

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
    if (!onSearchPage()) return null;
    var known = document.querySelector("#searchPage #searchTextInput, #searchTextInput");
    if (known && known.getClientRects().length) return known;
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
    var onSearch = onSearchPage();
    if (!onSearch) { restoreNative(); pushed = null; }
    if (!box) return;
    box.style.display = "";
    var inp = box.querySelector("input");
    if (onSearch) {
      var nat = nativeSearchInput();
      if (nat) hideNative(nat);
      if (nat && pushed !== null && nat.value !== pushed && Date.now() < guardUntil) go(pushed);   // tapé pendant le chargement
      var q = pushed !== null ? pushed : hashQuery();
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
    uncloak();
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
    // adresse de recherche changée par quelqu'un d'autre (précédent / suivant, lien) : elle redevient la référence
    if (onSearchPage() && pushed !== null && hashQuery() !== pushed && Date.now() > guardUntil) {
      var nat = nativeSearchInput();
      if (!nat || nat.value !== pushed) pushed = null;
    }
    lastHash = location.hash;
    setTimeout(schedule, 150);
  });
  setTimeout(tick, 800);
})();
