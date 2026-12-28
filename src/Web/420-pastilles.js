/* ============================================================
   JELLYFLIX INTERFACE - pastilles qualité sur les pages de détails
   4K, HDR, Dolby Vision, Atmos, codecs, langues audio et sous-titres
   (repris de l'ancien jellyflix-plus.js ; le style est dans le thème, addons/plus.css)
   ============================================================ */
(function () {
  "use strict";

  function api() { return window.ApiClient; }
  function parseId() {
    var h = location.hash, q = h.indexOf("?");
    return q < 0 ? null : new URLSearchParams(h.slice(q + 1)).get("id");
  }

  /* ============================================================
     PASTILLES QUALITÉ (page de détails)
     ============================================================ */
  var LANG = { fre: "FR", fra: "FR", eng: "EN", jpn: "JP", ger: "DE", deu: "DE", spa: "ES", ita: "IT",
               kor: "KO", por: "PT", rus: "RU", chi: "ZH", zho: "ZH", ara: "AR", dut: "NL", nld: "NL" };
  var ACODEC = { eac3: "Dolby Digital+", ac3: "Dolby Digital", truehd: "Dolby TrueHD", dts: "DTS",
                 aac: "AAC", flac: "FLAC", opus: "Opus", mp3: "MP3" };
  var VCODEC = { h264: "H.264", hevc: "HEVC", av1: "AV1", vp9: "VP9", mpeg4: "MPEG-4" };
  var cache = {}, badgeBusy = null;

  function getItem(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    var a = api();
    return a.getItem(a.getCurrentUserId(), id).then(function (it) { cache[id] = it; return it; });
  }
  function langs(streams) {
    var seen = {}, out = [];
    streams.forEach(function (s) {
      var l = (s.Language || "").toLowerCase();
      if (!l || l === "und") return;
      var c = LANG[l] || l.toUpperCase();
      if (!seen[c]) { seen[c] = 1; out.push(c); }
    });
    return out;
  }

  function buildChips(it) {
    var src = it.MediaSources && it.MediaSources[0];
    var streams = (src && src.MediaStreams) || it.MediaStreams || [];
    var v = streams.filter(function (s) { return s.Type === "Video"; })[0];
    if (!v) return [];
    var chips = [];

    // Résolution
    var h = v.Height || 0, w = v.Width || 0;
    var res = (h >= 2000 || w >= 3800) ? "4K" : (h >= 1400 || w >= 2500) ? "1440p"
            : (h >= 1000 || w >= 1900) ? "1080p" : (h >= 700 || w >= 1200) ? "720p" : "SD";
    chips.push([res, res === "4K" ? "hl" : ""]);

    // HDR
    var vr = ((v.VideoRangeType || "") + "").toUpperCase();
    if (vr.indexOf("DOVI") >= 0) chips.push(["Dolby Vision", "hl"]);
    else if (vr.indexOf("HDR10PLUS") >= 0) chips.push(["HDR10+", "hl"]);
    else if (vr.indexOf("HDR10") >= 0) chips.push(["HDR10", "hl"]);
    else if (vr.indexOf("HLG") >= 0) chips.push(["HLG", "hl"]);
    else if ((v.VideoRange || "").toUpperCase() === "HDR") chips.push(["HDR", "hl"]);

    // Audio principal (le plus de canaux)
    var audio = streams.filter(function (s) { return s.Type === "Audio"; });
    var best = audio.slice().sort(function (a, b) { return (b.Channels || 0) - (a.Channels || 0); })[0];
    if (best) {
      var txt = ((best.DisplayTitle || "") + " " + (best.Profile || "")).toLowerCase();
      var ch = best.Channels === 8 ? "7.1" : best.Channels === 6 ? "5.1" : best.Channels === 2 ? "2.0" : best.Channels ? best.Channels + "ch" : "";
      if (txt.indexOf("atmos") >= 0) chips.push(["Dolby Atmos", "hl"]);
      else chips.push([(ACODEC[(best.Codec || "").toLowerCase()] || (best.Codec || "").toUpperCase()) + (ch ? " " + ch : ""), ""]);
      if (txt.indexOf("atmos") >= 0 && ch) chips.push([ch, ""]);
    }

    // Codec vidéo + taille
    chips.push([VCODEC[(v.Codec || "").toLowerCase()] || (v.Codec || "").toUpperCase(), "dim"]);
    if (src && src.Size) chips.push([(src.Size / 1073741824).toFixed(1).replace(".", ",") + " Go", "dim"]);

    // Langues
    var al = langs(audio);
    if (al.length) chips.push(["Audio : " + al.join(" · "), "dim"]);
    var sl = langs(streams.filter(function (s) { return s.Type === "Subtitle"; }));
    if (sl.length) chips.push(["ST : " + sl.join(" · "), "dim"]);

    return chips;
  }

  function qualityBadges() {
    if (!/^#\/details/.test(location.hash) || !api()) return;
    var page = document.querySelector("#itemDetailPage:not(.hide)");
    if (!page) return;
    var id = parseId();
    if (!id) return;
    var anchor = page.querySelector(".itemMiscInfo-primary") || page.querySelector(".itemMiscInfo");
    if (!anchor) return;

    var ex = page.querySelector(".nf-badges");
    if (ex) {
      if (ex.getAttribute("data-for") === id) return;
      ex.remove();
    }
    if (badgeBusy === id) return;
    badgeBusy = id;

    getItem(id).then(function (it) {
      if (parseId() !== id) return;
      var chips = buildChips(it);
      if (!chips.length) return;
      var pg = document.querySelector("#itemDetailPage:not(.hide)");
      var anc = pg && (pg.querySelector(".itemMiscInfo-primary") || pg.querySelector(".itemMiscInfo"));
      if (!anc || pg.querySelector(".nf-badges")) return;
      var box = document.createElement("div");
      box.className = "nf-badges";
      box.setAttribute("data-for", id);
      box.innerHTML = chips.map(function (c) {
        return "<span class='nf-chip " + c[1] + "'>" + c[0].replace(/</g, "&lt;") + "</span>";
      }).join("");
      anc.after(box);
    }).catch(function () {}).then(function () { badgeBusy = null; });
  }

  /* ---------- Boucle ---------- */
  var pending = false;
  function tick() { pending = false; qualityBadges(); }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(tick);
  }
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", function () { setTimeout(schedule, 300); });
  setTimeout(tick, 1000);
})();
