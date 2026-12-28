/* ============================================================
   JELLYFLIX MODAL - fiche d'un film / d'une série en fenêtre, façon Netflix
   - s'ouvre PAR-DESSUS la page (la page reste derrière, atténuée)
   - bande-annonce muette en haut (sans interface YouTube), logo/titre, boutons
     Lecture / Ma liste / J'aime / son
   - synopsis, distribution, genres, qualité ; épisodes avec choix de la saison ;
     titres similaires ; section « À propos »
   - s'ouvre au clic sur n'importe quelle carte Film / Série (cartes Jellyflix
     et cartes natives), et depuis le bandeau « Plus d'infos »
   - un clic sur un épisode (ou une saison) ouvre la fiche de la série, sur la bonne
     saison, avec l'épisode mis en évidence ; « Lecture » lance alors cet épisode
   - fermeture : croix, clic à côté, Échap
   Plugin Jellyflix Interface. Jellyfin 10.11 à 12.3.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Utilitaires ---------- */
  function flag(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function api() { return window.ApiClient; }
  function esc(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : t; return d.innerHTML; }
  function mins(ticks) {
    var m = Math.round((ticks || 0) / 600000000);
    return m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min";
  }
  function goDetails(id) { window.location.hash = "#/details?id=" + id + "&serverId=" + api().serverId(); }

  /* ---------- Bandes-annonces YouTube sans interface ---------- */
  var ytId = Jellyflix.yt.id, ytFrame = Jellyflix.yt.frame, ytCmd = Jellyflix.yt.cmd, ytSize = Jellyflix.yt.size;   // moteur partagé (Jellyflix Core)

  /* ---------- Styles ---------- */
  var css = `
  html.nf-modal-open { overflow: hidden !important; }
  #nfm { position: fixed; inset: 0; z-index: 100000; overflow-y: auto; background: rgba(0,0,0,.72); overscroll-behavior: contain;
    opacity: 0; transition: opacity .25s ease; color: #fff; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; }
  #nfm.in { opacity: 1; }
  .nfm-card { position: relative; width: min(880px, 94vw); margin: 2rem auto 4rem; background: #181818; border-radius: 10px; overflow: hidden;
    box-shadow: 0 20px 80px rgba(0,0,0,.9); transform: translateY(26px) scale(.97); transition: transform .3s cubic-bezier(.2,.8,.2,1); }
  #nfm.in .nfm-card { transform: none; }
  .nfm-loading { padding: 8rem 0; text-align: center; color: #aaa; }
  .nfm-x { position: absolute; top: 14px; right: 14px; z-index: 6; width: 38px; height: 38px; border-radius: 50%; border: 0; background: #181818;
    color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; }
  .nfm-x:hover { background: #333; }

  .nfm-media { position: relative; aspect-ratio: 16 / 9; background: #000; overflow: hidden; }
  .nfm-bd { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .nfm-tr { position: absolute; inset: 0; overflow: hidden; }
  .nfm-tr iframe.nfy { position: absolute; left: 50%; top: 50%; border: 0; pointer-events: none; opacity: 0; transition: opacity 1s;
    transform: translate(-50%, -50%); }
  .nfm-tr iframe.nfy.on { opacity: 1; }
  .nfm-tr video { position: absolute; left: 50%; top: 50%; min-width: 100%; min-height: 100%; object-fit: cover; opacity: 0; transition: opacity 1s;
    transform: translate(-50%, -50%) scale(1.02); }
  .nfm-tr video.on { opacity: 1; }
  .nfm-grad { position: absolute; inset: 0; background: linear-gradient(to top, #181818 0%, rgba(24,24,24,0) 48%); pointer-events: none; }
  .nfm-hero { position: absolute; left: 3rem; right: 3rem; bottom: 2rem; z-index: 2; }
  .nfm-logo { display: block; max-width: 55%; max-height: 120px; margin-bottom: 1rem; filter: drop-shadow(2px 2px 8px rgba(0,0,0,.7)); }
  .nfm-title { font-size: 2.6rem; font-weight: 800; line-height: 1.05; margin: 0 0 1rem; text-shadow: 2px 2px 10px rgba(0,0,0,.8); }
  .nfm-btns { display: flex; align-items: center; gap: .7rem; }
  .nfm-play { display: inline-flex; align-items: center; gap: .4rem; background: #fff; color: #000; border: 0; border-radius: 4px;
    padding: .65rem 1.8rem .65rem 1.4rem; font: inherit; font-size: 1.1rem; font-weight: 700; cursor: pointer; }
  .nfm-play:hover { background: rgba(255,255,255,.75); }
  .nfm-ic { width: 42px; height: 42px; border-radius: 50%; border: 2px solid rgba(255,255,255,.5); background: rgba(42,42,42,.7); color: #fff;
    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: border-color .2s; }
  .nfm-ic:hover { border-color: #fff; }
  .nfm-ic.on { background: #fff; color: #000; border-color: #fff; }
  .nfm-sp { flex: 1; }
  .nfm-vol { display: none; }
  .nfm-media.tplay .nfm-vol { display: inline-flex; }

  .nfm-info { display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; padding: 1rem 3rem 1.6rem; }
  .nfm-meta { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; font-size: 1rem; margin-bottom: .8rem; color: #ccc; }
  .nfm-match { color: #46d369; font-weight: 700; }
  .nfm-chip { border: 1px solid rgba(255,255,255,.4); border-radius: 3px; padding: 0 .4rem; font-size: .8rem; color: #ddd; }
  .nfm-tag { font-size: 1.1rem; font-weight: 700; margin: 0 0 .7rem; }
  .nfm-ov { font-size: 1rem; line-height: 1.6; margin: 0; color: #eee; }
  .nfm-r { font-size: .9rem; line-height: 1.7; color: #ddd; }
  .nfm-r div { margin-bottom: .8rem; }
  .nfm-r span.k { color: #777; }

  .nfm-sec { padding: 0 3rem 2rem; }
  .nfm-sec h3 { font-size: 1.5rem; font-weight: 700; margin: 0 0 1rem; }
  .nfm-eh { display: flex; justify-content: space-between; align-items: center; margin-bottom: .8rem; }
  .nfm-eh h3 { margin: 0; }
  .nfm-season { background: #242424; color: #fff; border: 1px solid #444; border-radius: 4px; padding: .5rem .8rem; font: inherit; }
  .nfm-ep { display: flex; align-items: center; gap: 1rem; padding: 1rem .8rem; border-bottom: 1px solid #333; border-radius: 6px; cursor: pointer; }
  .nfm-ep:hover { background: #2a2a2a; }
  .nfm-ep.nfm-ep-focus { background: #2a2a2a; box-shadow: inset 3px 0 0 var(--nf-red, #e50914); }
  .nfm-epn { width: 2rem; text-align: center; font-size: 1.5rem; color: #d2d2d2; flex: none; }
  .nfm-epimg { position: relative; width: 130px; aspect-ratio: 16 / 9; border-radius: 4px; overflow: hidden; background: #2a2a2a; flex: none; }
  .nfm-epimg img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .nfm-prog { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgba(255,255,255,.3); }
  .nfm-prog i { display: block; height: 100%; background: var(--nf-red, #e50914); }
  .nfm-epb { flex: 1; min-width: 0; }
  .nfm-eph { display: flex; justify-content: space-between; gap: 1rem; font-weight: 600; margin-bottom: .3rem; }
  .nfm-eph span { color: #aaa; font-weight: 400; white-space: nowrap; }
  .nfm-epb p { margin: 0; color: #aaa; font-size: .88rem; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }

  .nfm-simgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
  .nfm-sc { background: #2f2f2f; border-radius: 6px; overflow: hidden; cursor: pointer; transition: transform .2s; }
  .nfm-sc:hover { transform: scale(1.03); }
  .nfm-scimg { position: relative; aspect-ratio: 16 / 9; background: #222; }
  .nfm-scimg img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .nfm-dur { position: absolute; top: .6rem; right: .6rem; font-size: .85rem; text-shadow: 0 1px 4px #000; }
  .nfm-scb { padding: .8rem; }
  .nfm-scb b { display: block; font-size: .95rem; margin-bottom: .1rem; }
  .nfm-scb small { color: #999; }
  .nfm-scb p { margin: .5rem 0 0; font-size: .82rem; color: #bbb; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }

  .nfm-about p { margin: .4rem 0; font-size: .95rem; line-height: 1.6; color: #ddd; }
  .nfm-about .k { color: #777; }
  .nfm-chips { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .6rem; }
  @media (max-width: 760px) {
    .nfm-info { grid-template-columns: 1fr; padding: 1rem 1.4rem; }
    .nfm-sec { padding: 0 1.4rem 1.6rem; }
    .nfm-hero { left: 1.4rem; right: 1.4rem; bottom: 1.2rem; }
    .nfm-title { font-size: 1.7rem; }
    .nfm-simgrid { grid-template-columns: repeat(2, 1fr); }
    .nfm-epimg { width: 96px; }
  }
  `;
  var st = document.createElement("style");
  st.id = "nfm-style";
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- Lecture ---------- */
  function fallbackPlay(id) {
    try { sessionStorage.setItem("nf_autoplay", id + "|" + Date.now()); } catch (e) {}
    goDetails(id);
  }

  // 1) on demande à notre propre session de lire l'élément (comme « lire sur cet appareil »)
  // 2) sinon on ouvre la page de détails et on clique sur Lecture
  function play(id, ticks) {
    var a = api();
    close(true);
    a.getJSON(a.getUrl("Sessions", { DeviceId: a.deviceId() })).then(function (list) {
      var s = (list || [])[0];
      if (!s) throw new Error("no session");
      var url = a.getUrl("Sessions/" + s.Id + "/Playing", { playCommand: "PlayNow", itemIds: id, startPositionTicks: ticks || 0 });
      return a.ajax({ type: "POST", url: url });
    }).catch(function () { fallbackPlay(id); });
    setTimeout(function () { if (!/^#\/video/.test(location.hash)) fallbackPlay(id); }, 4000);
  }

  function resolveSeries(sid) {
    var a = api(), uid = a.getCurrentUserId();
    return a.getJSON(a.getUrl("Shows/NextUp", { SeriesId: sid, UserId: uid, Limit: 1 })).then(function (r) {
      var e = r.Items && r.Items[0];
      if (e) return { id: e.Id, ticks: (e.UserData && e.UserData.PlaybackPositionTicks) || 0 };
      return a.getJSON(a.getUrl("Shows/" + sid + "/Episodes", { UserId: uid, Limit: 1 })).then(function (r2) {
        return { id: (r2.Items && r2.Items[0]) ? r2.Items[0].Id : sid, ticks: 0 };
      });
    });
  }

  function playItem(it) {
    if (it.Type === "Series") { resolveSeries(it.Id).then(function (t) { play(t.id, t.ticks); }); return; }
    play(it.Id, (it.UserData && it.UserData.PlaybackPositionTicks) || 0);
  }

  // Filet de sécurité : après le repli, on clique sur « Lecture » dans la page de détails
  setInterval(function () {
    var v;
    try { v = sessionStorage.getItem("nf_autoplay"); } catch (e) { return; }
    if (!v) return;
    var p = v.split("|");
    if (Date.now() - parseInt(p[1], 10) > 12000) { try { sessionStorage.removeItem("nf_autoplay"); } catch (e) {} return; }
    if (location.hash.indexOf("#/details") !== 0 || location.hash.indexOf(p[0]) < 0) return;
    var btn = document.querySelector("#itemDetailPage:not(.hide) .btnResume:not(.hide), #itemDetailPage:not(.hide) .btnPlay:not(.hide)");
    if (btn && btn.getClientRects().length) {
      try { sessionStorage.removeItem("nf_autoplay"); } catch (e) {}
      btn.click();
    }
  }, 500);

  /* ---------- Fenêtre ---------- */
  var root = null, cur = { id: null, token: 0, item: null }, muted = true, chk = null;
  var pushed = false, ignorePop = false;

  window.addEventListener("popstate", function (e) {
    if (ignorePop) { ignorePop = false; e.stopImmediatePropagation(); return; }   // retour lancé par close()
    if (root && pushed) { pushed = false; e.stopImmediatePropagation(); close(true); }  // bouton retour : on ferme la fiche
  }, true);

  function ensureRoot() {
    if (root) return;
    root = document.createElement("div");
    root.id = "nfm";
    root.addEventListener("click", function (e) { if (e.target === root) close(); });
    document.body.appendChild(root);
    document.documentElement.classList.add("nf-modal-open");
    // une entrée d'historique : le bouton « retour » (Android / navigateur) ferme la fiche au lieu de quitter la page
    try { history.pushState(Object.assign({}, history.state || {}, { nfm: 1 }), "", location.href); pushed = true; } catch (x) { pushed = false; }
    requestAnimationFrame(function () { if (root) root.classList.add("in"); });
  }

  // nav = true : la fiche se ferme parce qu'on change de page (on ne touche pas à l'historique)
  function close(nav) {
    cur.token++;
    cur.id = null;
    clearInterval(chk);
    if (!root) return;
    if (pushed) {
      pushed = false;
      if (nav !== true) { ignorePop = true; try { history.back(); } catch (x) { ignorePop = false; } }
    }
    var r = root;
    root = null;
    r.classList.remove("in");
    document.documentElement.classList.remove("nf-modal-open");
    setTimeout(function () { r.remove(); }, 260);
  }

  function open(id) {
    var a = api();
    if (!a || !a.getCurrentUserId || !a.getCurrentUserId() || flag("nf_modal", "1") === "0") return false;
    if (window.nfClosePop) window.nfClosePop();
    ensureRoot();
    var tk = ++cur.token;
    cur.id = id;
    muted = true;
    clearInterval(chk);
    root.innerHTML = '<div class="nfm-card"><div class="nfm-loading">Chargement\u2026</div></div>';
    root.scrollTop = 0;
    var uid = a.getCurrentUserId();
    a.getItem(uid, id).then(function (it) {
      if (tk !== cur.token || !root) return;
      if ((it.Type === "Episode" || it.Type === "Season") && it.SeriesId) {
        var focus = { season: it.Type === "Season" ? it.Id : it.SeasonId, ep: it.Type === "Episode" ? it : null };
        return a.getItem(uid, it.SeriesId).then(function (series) {
          if (tk !== cur.token || !root) return;
          cur.item = series;
          render(series, tk, focus);
        });
      }
      cur.item = it;
      render(it, tk, null);
    }).catch(function () { if (tk === cur.token) close(); });
    return true;
  }

  function qualityChips(it) {
    var src = it.MediaSources && it.MediaSources[0];
    var streams = (src && src.MediaStreams) || it.MediaStreams || [];
    var v = streams.filter(function (s) { return s.Type === "Video"; })[0];
    if (!v) return [];
    var h = v.Height || 0, w = v.Width || 0;
    var res = (h >= 2000 || w >= 3800) ? "4K" : (h >= 1000 || w >= 1900) ? "HD" : "";
    var out = [];
    if (res) out.push(res);
    var vr = ((v.VideoRangeType || "") + "").toUpperCase();
    if (vr.indexOf("DOVI") >= 0) out.push("Dolby Vision");
    else if (vr.indexOf("HDR") >= 0) out.push("HDR");
    var audio = streams.filter(function (s) { return s.Type === "Audio"; });
    var best = audio.slice().sort(function (x, y) { return (y.Channels || 0) - (x.Channels || 0); })[0];
    if (best && (((best.DisplayTitle || "") + (best.Profile || "")).toLowerCase().indexOf("atmos") >= 0)) out.push("Dolby Atmos");
    else if (best && best.Channels >= 6) out.push(best.Channels === 8 ? "7.1" : "5.1");
    return out;
  }

  function people(it, type, max) {
    return (it.People || []).filter(function (p) { return p.Type === type; }).slice(0, max || 50).map(function (p) { return p.Name; });
  }

  function render(it, tk, focus) {
    var a = api(), uid = a.getCurrentUserId();
    var card = root.querySelector(".nfm-card");
    var isSeries = it.Type === "Series";

    var bd = (it.BackdropImageTags && it.BackdropImageTags.length)
      ? a.getImageUrl(it.Id, { type: "Backdrop", maxWidth: 1280, tag: it.BackdropImageTags[0] })
      : (it.ImageTags && it.ImageTags.Primary ? a.getImageUrl(it.Id, { type: "Primary", maxWidth: 800, tag: it.ImageTags.Primary }) : "");
    var logo = it.ImageTags && it.ImageTags.Logo ? a.getImageUrl(it.Id, { type: "Logo", maxWidth: 600, tag: it.ImageTags.Logo }) : "";

    var fav = it.UserData && it.UserData.IsFavorite;
    var liked = it.UserData && it.UserData.Likes === true;
    var resume = !isSeries && it.UserData && it.UserData.PlaybackPositionTicks > 0;
    // Ouverte depuis un épisode : le bouton Lecture lance CET épisode
    var fe = focus && focus.ep;
    var feTicks = (fe && fe.UserData && fe.UserData.PlaybackPositionTicks) || 0;
    var playLabel = fe
      ? (feTicks > 0 ? "Reprendre" : "Lecture") +
        (fe.ParentIndexNumber != null && fe.IndexNumber != null ? " S" + fe.ParentIndexNumber + ":E" + fe.IndexNumber : "")
      : (resume ? "Reprendre" : "Lecture");

    var meta = "";
    if (it.CommunityRating) meta += '<span class="nfm-match">' + Math.round(it.CommunityRating * 10) + "% pertinent</span>";
    if (it.ProductionYear) meta += "<span>" + it.ProductionYear + "</span>";
    if (isSeries && it.ChildCount) meta += "<span>" + it.ChildCount + " saison" + (it.ChildCount > 1 ? "s" : "") + "</span>";
    else if (it.RunTimeTicks) meta += "<span>" + mins(it.RunTimeTicks) + "</span>";
    if (it.OfficialRating) meta += '<span class="nfm-chip">' + esc(it.OfficialRating) + "</span>";
    var q = qualityChips(it);
    q.slice(0, 2).forEach(function (c) { meta += '<span class="nfm-chip">' + esc(c) + "</span>"; });

    var cast = people(it, "Actor", 4), dirs = people(it, "Director", 3);
    var right = "";
    if (cast.length) right += '<div><span class="k">Distribution : </span>' + esc(cast.join(", ")) + "</div>";
    if (it.Genres && it.Genres.length) right += '<div><span class="k">Genres : </span>' + esc(it.Genres.slice(0, 4).join(", ")) + "</div>";
    if (dirs.length) right += '<div><span class="k">R\u00e9alisation : </span>' + esc(dirs.join(", ")) + "</div>";

    card.innerHTML =
      '<button class="nfm-x" aria-label="Fermer"><span class="material-icons">close</span></button>' +
      '<div class="nfm-media">' + (bd ? '<img class="nfm-bd" src="' + bd + '" alt="">' : "") + '<div class="nfm-tr"></div><div class="nfm-grad"></div>' +
        '<div class="nfm-hero">' +
          (logo ? '<img class="nfm-logo" src="' + logo + '" alt="' + esc(it.Name) + '">' : '<h2 class="nfm-title">' + esc(it.Name) + "</h2>") +
          '<div class="nfm-btns">' +
            '<button class="nfm-play"><span class="material-icons">play_arrow</span>' + esc(playLabel) + "</button>" +
            '<button class="nfm-ic nfm-fav' + (fav ? " on" : "") + '" title="Ma liste"><span class="material-icons">' + (fav ? "check" : "add") + "</span></button>" +
            '<button class="nfm-ic nfm-like' + (liked ? " on" : "") + '" title="J\'aime"><span class="material-icons">thumb_up</span></button>' +
            '<button class="nfm-ic nfm-more" title="G\u00e9rer (clic droit)"><span class="material-icons">more_horiz</span></button>' +
            (window.nfStudio && window.nfStudio.isAdmin() ? '<button class="nfm-ic nfm-edit" title="Modifier les m\u00e9tadonn\u00e9es (Studio)"><span class="material-icons">edit</span></button>' : "") +
            '<span class="nfm-sp"></span>' +
            '<button class="nfm-ic nfm-vol" title="Son"><span class="material-icons">volume_off</span></button>' +
          "</div></div></div>" +
      '<div class="nfm-info"><div class="nfm-l"><div class="nfm-meta">' + meta + "</div>" +
        (it.Taglines && it.Taglines[0] ? '<p class="nfm-tag">' + esc(it.Taglines[0]) + "</p>" : "") +
        '<p class="nfm-ov">' + esc(it.Overview || "") + '</p></div><div class="nfm-r">' + right + "</div></div>" +
      (isSeries ? '<div class="nfm-sec nfm-eps"></div>' : "") +
      '<div class="nfm-sec nfm-sim"></div>' +
      '<div class="nfm-sec nfm-about"></div>';

    var media = card.querySelector(".nfm-media");
    card.setAttribute("data-id", it.Id);
    card.setAttribute("data-type", it.Type);
    var edBtn = card.querySelector(".nfm-edit");
    if (edBtn) edBtn.addEventListener("click", function () {
      var tid = (focus && focus.ep) ? focus.ep.Id : it.Id;
      close();
      window.nfStudio.edit(tid);
    });
    card.querySelector(".nfm-more").addEventListener("click", function (e) {
      if (window.nfItemMenu) window.nfItemMenu(it.Id, it.Type, e.currentTarget.getBoundingClientRect());
    });
    card.querySelector(".nfm-x").addEventListener("click", function () { close(); });
    card.querySelector(".nfm-play").addEventListener("click", function () { if (fe) play(fe.Id, feTicks); else playItem(it); });
    card.querySelector(".nfm-fav").addEventListener("click", function (e) {
      var b = e.currentTarget, want = !b.classList.contains("on");
      a.updateFavoriteStatus(uid, it.Id, want).then(function () {
        b.classList.toggle("on", want);
        b.firstChild.textContent = want ? "check" : "add";
      }).catch(function () {});
    });
    card.querySelector(".nfm-like").addEventListener("click", function (e) {
      var b = e.currentTarget, want = !b.classList.contains("on");
      try {
        var p = want ? a.updateUserItemRating(uid, it.Id, true) : a.clearUserItemRating(uid, it.Id);
        Promise.resolve(p).then(function () { b.classList.toggle("on", want); }).catch(function () {});
      } catch (x) {}
    });
    card.querySelector(".nfm-vol").addEventListener("click", function (e) {
      muted = !muted;
      var f = media.querySelector("iframe.nfy"), v = media.querySelector("video");
      if (f) ytCmd(f, muted ? "mute" : "unMute");
      if (v) v.muted = muted;
      e.currentTarget.firstChild.textContent = muted ? "volume_off" : "volume_up";
    });

    startTrailer(it, tk, media);
    if (isSeries) loadEpisodes(it, tk, card.querySelector(".nfm-eps"), focus);
    loadSimilar(it, tk, card.querySelector(".nfm-sim"));
    renderAbout(it, card.querySelector(".nfm-about"), q);
  }

  /* ---------- Bande-annonce ---------- */
  function startTrailer(it, tk, media) {
    if (flag("nf_trailers", "1") === "0") return;
    var a = api(), uid = a.getCurrentUserId(), box = media.querySelector(".nfm-tr");
    setTimeout(function () {
      if (tk !== cur.token) return;
      a.getJSON(a.getUrl("Users/" + uid + "/Items/" + it.Id + "/LocalTrailers")).catch(function () { return []; }).then(function (list) {
        if (tk !== cur.token) return;
        if (list && list.length) {
          var v = document.createElement("video");
          v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
          v.src = a.getUrl("Videos/" + list[0].Id + "/stream", { static: true, api_key: a.accessToken(), ApiKey: a.accessToken() });
          v.addEventListener("playing", function () { v.classList.add("on"); });
          box.appendChild(v);
        } else {
          var id = ytId(it);
          if (!id) return;
          var f = ytFrame(id);
          box.appendChild(f);
          ytSize(f, box);
        }
        clearInterval(chk);
        var n = 0;
        chk = setInterval(function () {
          if (tk !== cur.token || ++n > 30) { clearInterval(chk); return; }
          if (box.querySelector(".on")) { media.classList.add("tplay"); clearInterval(chk); }
        }, 500);
      });
    }, 0);
  }

  /* ---------- Épisodes ---------- */
  function loadEpisodes(it, tk, box, focus) {
    var a = api(), uid = a.getCurrentUserId();
    a.getJSON(a.getUrl("Shows/" + it.Id + "/Seasons", { UserId: uid })).then(function (r) {
      if (tk !== cur.token) return;
      var seasons = r.Items || [];
      if (!seasons.length) { box.remove(); return; }
      box.innerHTML = '<div class="nfm-eh"><h3>\u00c9pisodes</h3><select class="nfm-season">' +
        seasons.map(function (s) {
          return '<option value="' + s.Id + '"' + (focus && focus.season === s.Id ? " selected" : "") + ">" + esc(s.Name) + "</option>";
        }).join("") +
        '</select></div><div class="nfm-elist"></div>';
      var list = box.querySelector(".nfm-elist");
      function loadSeason(sid) {
        list.innerHTML = '<div class="nfm-loading" style="padding:2rem 0">Chargement\u2026</div>';
        a.getJSON(a.getUrl("Shows/" + it.Id + "/Episodes", {
          UserId: uid, SeasonId: sid, Fields: "Overview,RunTimeTicks", ImageTypeLimit: 1, EnableImageTypes: "Primary"
        })).then(function (res) {
          if (tk !== cur.token) return;
          list.innerHTML = (res.Items || []).map(function (e, i) {
            var img = e.ImageTags && e.ImageTags.Primary ? a.getImageUrl(e.Id, { type: "Primary", maxWidth: 300, tag: e.ImageTags.Primary }) : "";
            var pct = e.UserData && e.UserData.PlayedPercentage;
            return '<div class="nfm-ep" data-id="' + e.Id + '" data-type="Episode" data-t="' + ((e.UserData && e.UserData.PlaybackPositionTicks) || 0) + '">' +
              '<span class="nfm-epn">' + (e.IndexNumber != null ? e.IndexNumber : i + 1) + "</span>" +
              '<div class="nfm-epimg">' + (img ? '<img loading="lazy" src="' + img + '" alt="">' : "") +
                (pct > 0 && pct < 100 ? '<div class="nfm-prog"><i style="width:' + pct + '%"></i></div>' : "") + "</div>" +
              '<div class="nfm-epb"><div class="nfm-eph"><b>' + esc(e.Name) + "</b><span>" + (e.RunTimeTicks ? mins(e.RunTimeTicks) : "") + "</span></div>" +
              "<p>" + esc(e.Overview || "") + "</p></div></div>";
          }).join("") || '<div class="nfm-loading" style="padding:2rem 0">Aucun \u00e9pisode</div>';
          if (focus && focus.ep && !focus.done) {
            var row = list.querySelector('.nfm-ep[data-id="' + focus.ep.Id + '"]');
            if (row) {
              focus.done = true;
              row.classList.add("nfm-ep-focus");
              setTimeout(function () {
                if (tk === cur.token && row.isConnected) row.scrollIntoView({ block: "center", behavior: "smooth" });
              }, 450);
            }
          }
        }).catch(function () {});
      }
      box.querySelector(".nfm-season").addEventListener("change", function (e) { loadSeason(e.target.value); });
      list.addEventListener("click", function (e) {
        var row = e.target.closest(".nfm-ep");
        if (row) play(row.getAttribute("data-id"), parseInt(row.getAttribute("data-t"), 10) || 0);
      });
      var first = seasons[0].Id;
      if (focus && focus.season && seasons.some(function (s) { return s.Id === focus.season; })) first = focus.season;
      loadSeason(first);
    }).catch(function () { box.remove(); });
  }

  /* ---------- Titres similaires ---------- */
  function loadSimilar(it, tk, box) {
    var a = api(), uid = a.getCurrentUserId();
    a.getJSON(a.getUrl("Items/" + it.Id + "/Similar", {
      UserId: uid, Limit: 12, Fields: "Overview,RunTimeTicks,ProductionYear", ImageTypeLimit: 1, EnableImageTypes: "Backdrop,Primary"
    })).then(function (r) {
      if (tk !== cur.token) return;
      var list = r.Items || [];
      if (!list.length) { box.remove(); return; }
      box.innerHTML = "<h3>Titres similaires</h3><div class=\"nfm-simgrid\">" + list.map(function (s) {
        var img = (s.BackdropImageTags && s.BackdropImageTags.length)
          ? a.getImageUrl(s.Id, { type: "Backdrop", maxWidth: 480, tag: s.BackdropImageTags[0] })
          : (s.ImageTags && s.ImageTags.Primary ? a.getImageUrl(s.Id, { type: "Primary", maxWidth: 480, tag: s.ImageTags.Primary }) : "");
        return '<div class="nfm-sc" data-id="' + s.Id + '" data-type="' + s.Type + '"><div class="nfm-scimg">' +
          (img ? '<img loading="lazy" src="' + img + '" alt="">' : "") +
          (s.RunTimeTicks ? '<span class="nfm-dur">' + mins(s.RunTimeTicks) + "</span>" : "") + "</div>" +
          '<div class="nfm-scb"><b>' + esc(s.Name) + "</b><small>" + (s.ProductionYear || "") + "</small><p>" + esc(s.Overview || "") + "</p></div></div>";
      }).join("") + "</div>";
      box.addEventListener("click", function (e) {
        var c = e.target.closest(".nfm-sc");
        if (!c) return;
        var t = c.getAttribute("data-type"), id = c.getAttribute("data-id");
        if (t === "Movie" || t === "Series") open(id); else { close(true); goDetails(id); }
      });
    }).catch(function () { box.remove(); });
  }

  /* ---------- À propos ---------- */
  function renderAbout(it, box, q) {
    var lines = "";
    function line(k, arr) { if (arr && arr.length) lines += '<p><span class="k">' + k + " : </span>" + esc(arr.join(", ")) + "</p>"; }
    line("R\u00e9alisation", people(it, "Director", 5));
    line("Distribution", people(it, "Actor", 15));
    line("Sc\u00e9nario", people(it, "Writer", 5));
    line("Genres", it.Genres);
    line("Studios", (it.Studios || []).map(function (s) { return s.Name; }).slice(0, 5));
    if (it.OfficialRating) lines += '<p><span class="k">Classification : </span>' + esc(it.OfficialRating) + "</p>";
    box.innerHTML = "<h3>\u00c0 propos de <b>" + esc(it.Name) + "</b></h3><div class=\"nfm-about\">" + lines + "</div>" +
      (q.length ? '<div class="nfm-chips">' + q.map(function (c) { return '<span class="nfm-chip">' + esc(c) + "</span>"; }).join("") + "</div>" : "");
  }

  /* ---------- Ouverture au clic sur une carte Film / Série ---------- */
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (flag("nf_modal", "1") === "0" || /^#\/video/.test(location.hash)) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#nfm, .nf-pop, button, input, select, textarea, .paper-icon-button-light, .cardOverlayButton, .cardOverlayFab-primary, .nfl-arrow, .nfl-all, [data-act]")) return;
    var card = t.closest(".card[data-id][data-type], .nf-card[data-id][data-type], .nf-t10-item[data-id][data-type]");
    if (!card) return;
    var type = card.getAttribute("data-type");
    if (!/^(Movie|Series|Episode|Season)$/.test(type || "")) return;
    if (!open(card.getAttribute("data-id"))) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && root && !document.querySelector(".dialogContainer .dialog, .actionSheet")) { e.preventDefault(); e.stopPropagation(); close(); }
  }, true);
  window.addEventListener("hashchange", function () { if (root) close(true); });

  window.nfOpenModal = open;
  window.nfCloseModal = function (nav) { close(nav === true); };
  window.nfPlay = function (id) {
    var a = api();
    a.getItem(a.getCurrentUserId(), id).then(playItem).catch(function () { fallbackPlay(id); });
  };
})();
