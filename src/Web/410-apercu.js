/* ============================================================
   JELLYFLIX INTERFACE - aperçu au survol façon Netflix
   carte agrandie au survol d'une affiche Film / Série, avec bande-annonce
   (repris de l'ancien jellyflix-extras.js)
   ============================================================ */
(function () {
  "use strict";

  var STYLE_ID = "nf-extras-style";

  /* ---------- Styles ---------- */
  var css = `
  /* ===== Aperçu au survol ===== */
  .nf-pop { position: fixed; z-index: 99999; background: #181818; border-radius: 8px; overflow: hidden; color: #fff;
    box-shadow: 0 16px 48px rgba(0,0,0,.9); opacity: 0; transform: scale(.92); transition: opacity .2s ease, transform .2s ease;
    font-family: "Inter", "Helvetica Neue", Arial, sans-serif; }
  .nf-pop.in { opacity: 1; transform: scale(1); }
  .nf-pop-media { position: relative; width: 100%; aspect-ratio: 16 / 9; background: #000; overflow: hidden; }
  .nf-pop-media > img.bd, .nf-pop-media video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .nf-pop-media video { opacity: 0; transition: opacity .6s; }
  .nf-pop-media video.on { opacity: 1; }
  .nf-pop-media iframe.nfy { position: absolute; left: 50%; top: 50%; width: 100%; height: 100%; border: 0; pointer-events: none;
    opacity: 0; transition: opacity .8s; transform: translate(-50%, -50%); }
  .nf-pop-media iframe.nfy.on { opacity: 1; }
  .nf-pop-media::after { content: ""; position: absolute; inset: auto 0 0 0; height: 48%; pointer-events: none;
    background: linear-gradient(to top, #181818 0%, rgba(24,24,24,0) 100%); }
  .nf-pop-brand { position: absolute; top: 10px; right: 13px; z-index: 3; font: 400 1.8rem/1 "Bebas Neue", Impact, sans-serif;
    color: var(--nf-red, #e50914); text-shadow: 0 2px 8px rgba(0,0,0,.7); pointer-events: none; }
  .nf-pop-logo { position: absolute; left: 16px; bottom: 14px; z-index: 3; max-width: 58%; max-height: 64px; pointer-events: none;
    filter: drop-shadow(0 2px 8px rgba(0,0,0,.8)); }
  .nf-pop-title { position: absolute; left: 16px; bottom: 12px; z-index: 3; max-width: 72%; font-weight: 800; font-size: 1.3rem;
    line-height: 1.1; text-shadow: 0 2px 10px rgba(0,0,0,.9); pointer-events: none; }
  .nf-pop-vol { position: absolute; right: 14px; bottom: 14px; z-index: 3; width: 34px; height: 34px; padding: 0; border-radius: 50%;
    border: 2px solid rgba(255,255,255,.5); background: rgba(20,20,20,.55); color: #fff; display: none; align-items: center;
    justify-content: center; cursor: pointer; }
  .nf-pop-vol:hover { border-color: #fff; }
  .nf-pop-vol .material-icons { font-size: 1.2rem; }
  .nf-pop-media.tplay .nf-pop-vol { display: flex; }

  .nf-pop-body { padding: .9rem 1rem 1.1rem; }
  .nf-pop-actions { display: flex; align-items: center; gap: .5rem; margin-bottom: .9rem; }
  .nf-circ { width: 40px; height: 40px; padding: 0; border-radius: 50%; border: 2px solid rgba(255,255,255,.45); background: rgba(42,42,42,.6);
    color: #fff; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: border-color .15s, background .15s; }
  .nf-circ .material-icons { font-size: 1.35rem; }
  .nf-circ:hover { border-color: #fff; background: rgba(70,70,70,.85); }
  .nf-circ.on { border-color: #fff; }
  .nf-circ.play { background: #fff; color: #000; border-color: #fff; }
  .nf-circ.play .material-icons { font-size: 1.8rem; }
  .nf-circ.play:hover { background: rgba(255,255,255,.8); }
  .nf-circ.last { margin-left: auto; }

  .nf-pop-ep { font-weight: 700; font-size: .95rem; margin-bottom: .75rem; }
  .nf-pop-ep span { font-weight: 400; }
  .nf-pop-prog { display: flex; align-items: center; gap: .8rem; }
  .nf-pop-bar { position: relative; flex: 1; height: 3px; border-radius: 2px; background: #5a5a5a; }
  .nf-pop-bar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 2px; background: var(--nf-red, #e50914); }
  .nf-pop-prog small { color: #bbb; font-size: .85rem; white-space: nowrap; }
  .nf-pop-meta { display: flex; flex-wrap: wrap; gap: .6rem; align-items: center; font-size: .85rem; font-weight: 600; margin-bottom: .5rem; }
  .nf-pop-meta .match { color: #46d369; }
  .nf-pop-meta .age { border: 1px solid #aaa; padding: 0 .3rem; color: #ddd; font-size: .75rem; }
  .nf-pop-genres { font-size: .85rem; color: #ddd; }
  .nf-pop-genres span + span::before { content: "\\2022"; color: #666; margin: 0 .4rem; }
  `;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = css;
    document.head.appendChild(s);
  }


  /* ---------- Bandes-annonces : YouTube (moteur partagé de Jellyflix Core) ---------- */
  var ytId = Jellyflix.yt.id, ytFrame = Jellyflix.yt.frame, ytCmd = Jellyflix.yt.cmd, ytSize = Jellyflix.yt.size;   // moteur partagé (Jellyflix Core)

  /* ---------- Utilitaires ---------- */
  function api() { return window.ApiClient; }
  function esc(t) { var d = document.createElement("div"); d.textContent = t || ""; return d.innerHTML; }
  function goTo(id) { window.location.hash = "#/details?id=" + id + "&serverId=" + api().serverId(); }
  function isHome() { return /^#\/home/.test(location.hash) || location.hash === "" || location.hash === "#/"; }
  function visibleHome() {
    var found = null;
    document.querySelectorAll(".homeSectionsContainer").forEach(function (el) {
      if (!found && el.offsetParent !== null) found = el;
    });
    return found;
  }

  /* ============================================================
     APERÇU AU SURVOL (carte agrandie + bande-annonce locale si dispo)
     ============================================================ */
  var pop = null, showT = null, hideT = null, curCard = null, cache = {};
  var noHover = window.matchMedia && window.matchMedia("(hover: none)").matches;

  function getItem(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    var a = api();
    return a.getItem(a.getCurrentUserId(), id).then(function (it) { cache[id] = it; return it; });
  }

  function closePop() {
    clearTimeout(showT);
    curCard = null;
    if (!pop) return;
    var p = pop;
    pop = null;
    p.classList.remove("in");
    var v = p.querySelector("video");
    if (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} }
    setTimeout(function () { p.remove(); }, 200);
  }

  function openPop(card) {
    var id = card.getAttribute("data-id");
    getItem(id).then(function (it) {
      if (curCard !== card) return; // la souris est déjà partie
      if (pop) { pop.remove(); pop = null; }
      var a = api();
      var uid = a.getCurrentUserId();

      var imgUrl = (it.BackdropImageTags && it.BackdropImageTags.length)
        ? a.getImageUrl(it.Id, { type: "Backdrop", maxWidth: 800, tag: it.BackdropImageTags[0] })
        : (it.ImageTags && it.ImageTags.Primary ? a.getImageUrl(it.Id, { type: "Primary", maxWidth: 600, tag: it.ImageTags.Primary }) : "");
      var logo = it.ImageTags && it.ImageTags.Logo ? a.getImageUrl(it.Id, { type: "Logo", maxWidth: 500, tag: it.ImageTags.Logo }) : "";
      var fav = !!(it.UserData && it.UserData.IsFavorite);
      var liked = !!(it.UserData && it.UserData.Likes === true);
      var muted = true;

      var el = document.createElement("div");
      el.className = "nf-pop";
      el.setAttribute("data-id", it.Id);
      el.setAttribute("data-type", it.Type);
      el.innerHTML =
        '<div class="nf-pop-media">' + (imgUrl ? '<img class="bd" src="' + imgUrl + '" alt="">' : "") +
          '<span class="nf-pop-brand">J</span>' +
          (logo ? '<img class="nf-pop-logo" src="' + logo + '" alt="' + esc(it.Name) + '">' : '<div class="nf-pop-title">' + esc(it.Name) + "</div>") +
          '<button class="nf-pop-vol" title="Son"><span class="material-icons">volume_off</span></button></div>' +
        '<div class="nf-pop-body">' +
          '<div class="nf-pop-actions">' +
            '<button class="nf-circ play" title="Lecture"><span class="material-icons">play_arrow</span></button>' +
            '<button class="nf-circ fav' + (fav ? " on" : "") + '" title="Ma liste"><span class="material-icons">' + (fav ? "check" : "add") + "</span></button>" +
            '<button class="nf-circ like' + (liked ? " on" : "") + '" title="J\'aime"><span class="material-icons">thumb_up</span></button>' +
            '<button class="nf-circ last more" title="G\u00e9rer (clic droit)"><span class="material-icons">more_horiz</span></button>' +
            '<button class="nf-circ info" title="Plus d\'infos"><span class="material-icons">expand_more</span></button>' +
          '</div><div class="nf-pop-info"></div></div>';

      // ----- infos : reprise en cours (S2:E7 « titre » + barre) ou note / durée / genres -----
      function infoHtml(src) {
        var ud = src.UserData || {}, total = src.RunTimeTicks || 0, pos = ud.PlaybackPositionTicks || 0;
        if (pos > 0 && total > 0) {
          var line = src.Type === "Episode"
            ? '<div class="nf-pop-ep">S' + (src.ParentIndexNumber != null ? src.ParentIndexNumber : "?") + ":E" + (src.IndexNumber != null ? src.IndexNumber : "?") +
              ' <span>\u00ab ' + esc(src.Name) + " \u00bb</span></div>" : "";
          return line + '<div class="nf-pop-prog"><div class="nf-pop-bar"><i style="width:' + Math.min(100, Math.round(pos / total * 100)) + '%"></i></div>' +
            "<small>" + Math.round(pos / 600000000) + " sur " + Math.round(total / 600000000) + " min</small></div>";
        }
        var meta = "";
        if (it.CommunityRating) meta += '<span class="match">' + Math.round(it.CommunityRating * 10) + "% pertinent</span>";
        if (it.OfficialRating) meta += '<span class="age">' + esc(it.OfficialRating) + "</span>";
        if (it.ProductionYear) meta += "<span>" + it.ProductionYear + "</span>";
        if (it.RunTimeTicks) {
          var m = Math.round(it.RunTimeTicks / 600000000);
          meta += "<span>" + (m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min") + "</span>";
        } else if (it.ChildCount) {
          meta += "<span>" + it.ChildCount + " saison" + (it.ChildCount > 1 ? "s" : "") + "</span>";
        }
        var genres = (it.Genres || []).slice(0, 3).map(function (g) { return "<span>" + esc(g) + "</span>"; }).join("");
        return '<div class="nf-pop-meta">' + meta + '</div><div class="nf-pop-genres">' + genres + "</div>";
      }
      el.querySelector(".nf-pop-info").innerHTML = infoHtml(it);

      // ----- boutons -----
      var media = el.querySelector(".nf-pop-media");
      el.querySelector(".play").addEventListener("click", function () { closePop(); if (window.nfPlay) window.nfPlay(it.Id); else goTo(it.Id); });
      el.querySelector(".info").addEventListener("click", function () { closePop(); if (!(window.nfOpenModal && window.nfOpenModal(it.Id))) goTo(it.Id); });
      el.querySelector(".more").addEventListener("click", function (ev) {
        var r = ev.currentTarget.getBoundingClientRect();
        closePop();
        if (window.nfItemMenu) window.nfItemMenu(it.Id, it.Type, r);
      });
      el.querySelector(".fav").addEventListener("click", function (ev) {
        var btn = ev.currentTarget, want = !btn.classList.contains("on");
        a.updateFavoriteStatus(uid, it.Id, want).then(function () {
          if (it.UserData) it.UserData.IsFavorite = want;
          btn.classList.toggle("on", want);
          btn.firstChild.textContent = want ? "check" : "add";
        }).catch(function () {});
      });
      el.querySelector(".like").addEventListener("click", function (ev) {
        var btn = ev.currentTarget, want = !btn.classList.contains("on");
        try {
          var pr = want ? a.updateUserItemRating(uid, it.Id, true) : a.clearUserItemRating(uid, it.Id);
          Promise.resolve(pr).then(function () { btn.classList.toggle("on", want); }).catch(function () {});
        } catch (x) {}
      });
      el.querySelector(".nf-pop-vol").addEventListener("click", function (ev) {
        muted = !muted;
        var f = media.querySelector("iframe.nfy"), v = media.querySelector("video");
        if (f) ytCmd(f, muted ? "mute" : "unMute");
        if (v) v.muted = muted;
        ev.currentTarget.firstChild.textContent = muted ? "volume_off" : "volume_up";
      });

      document.body.appendChild(el);
      pop = el;

      // ----- position : centrée sur la carte, plus large, dans l'écran -----
      var r = card.getBoundingClientRect();
      var w = Math.max(r.width * 1.5, 340);
      el.style.width = w + "px";
      el.style.left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8) + "px";
      function placeY() {
        el.style.top = Math.min(Math.max(8, r.top + r.height / 2 - el.offsetHeight / 2), window.innerHeight - el.offsetHeight - 8) + "px";
      }
      placeY();
      requestAnimationFrame(function () { el.classList.add("in"); });

      // ----- séries : si un épisode est en cours, on l'affiche comme sur Netflix -----
      if (it.Type === "Series") {
        a.getJSON(a.getUrl("Shows/NextUp", { SeriesId: it.Id, UserId: uid, Limit: 1 })).then(function (r2) {
          var ep = r2.Items && r2.Items[0];
          if (pop !== el || !ep || !ep.UserData || !(ep.UserData.PlaybackPositionTicks > 0)) return;
          el.querySelector(".nf-pop-info").innerHTML = infoHtml(ep);
          placeY();
        }).catch(function () {});
      }

      // ----- bande-annonce : fichier local en priorité, sinon YouTube -----
      setTimeout(function () {
        if (pop !== el || localStorage.getItem("nf_trailers") === "0") return;
        var anchor = media.querySelector(".nf-pop-brand");
        a.getJSON(a.getUrl("Users/" + uid + "/Items/" + it.Id + "/LocalTrailers")).catch(function () { return []; }).then(function (tr) {
          if (pop !== el) return;
          if (tr && tr.length) {
            var v = document.createElement("video");
            v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
            v.src = a.getUrl("Videos/" + tr[0].Id + "/stream", { static: true, api_key: a.accessToken(), ApiKey: a.accessToken() });
            v.addEventListener("playing", function () { v.classList.add("on"); });
            media.insertBefore(v, anchor);
          } else {
            var yid = ytId(it);
            if (!yid) return;
            var yf = ytFrame(yid);
            media.insertBefore(yf, anchor);
            ytSize(yf, media);
          }
          // le bouton son n'apparaît que quand la vidéo joue vraiment
          var n = 0, chk = setInterval(function () {
            if (pop !== el || ++n > 40) { clearInterval(chk); return; }
            if (media.querySelector(".on")) { media.classList.add("tplay"); clearInterval(chk); }
          }, 400);
        });
      }, 0);
    }).catch(function () {});
  }

  var lastTouch = 0;
  document.addEventListener("touchstart", function () { lastTouch = Date.now(); }, { capture: true, passive: true });

  function onMouseOver(e) {
    if (noHover || !api()) return;
    if (Date.now() - lastTouch < 1200) return;   // « survol » simulé par un toucher : on ignore
    if (localStorage.getItem("nf_pop") === "0") return;
    var t = e.target;
    if (!t || !t.closest) return;

    if (t.closest(".nf-pop")) { clearTimeout(hideT); return; }

    var card = t.closest(".card[data-id], .nf-card[data-id]");
    var type = card && card.getAttribute("data-type");
    if (card && (type === "Movie" || type === "Series") && !card.closest(".dashboardPage")) {
      clearTimeout(hideT);
      if (card === curCard) return;
      clearTimeout(showT);
      curCard = card;
      showT = setTimeout(function () { openPop(card); }, 600);
    } else {
      clearTimeout(showT);
      clearTimeout(hideT);
      hideT = setTimeout(closePop, 250);
    }
  }

  /* ---------- Démarrage ---------- */
  window.nfClosePop = function () { clearTimeout(showT); closePop(); };
  injectStyle();
  document.addEventListener("mouseover", onMouseOver, true);
  window.addEventListener("hashchange", function () { closePop(); });
  window.addEventListener("scroll", closePop, true);
})();
