/* ============================================================
   JELLYFLIX INTRO v2 - animation d'ouverture façon Netflix (canvas)
   - ~1,7 s (2x plus rapide que la v1)
   - jouée à l'ouverture du site (une fois par session, après connexion)
   - jouée aussi au démarrage d'un film / épisode (lecteur de Jellyflix Core)
   - rendu 100 % canvas : ne dépend d'aucun CSS de Jellyfin
   Plugin Jellyflix Interface. Jellyfin 10.11 à 12.3 (mode Legacy), client web.
   ============================================================ */
(function () {
  "use strict";

  var SESSION_KEY = "nf_intro_done";
  var WORD = "JELLYFLIX";
  var SPEED = 2;      // vitesse de lecture (2 = deux fois plus rapide que la v1)
  var TOTAL = 3.3;    // durée de la timeline d'origine, en secondes
  var audioCtx = null;
  var running = false;
  var stopCurrent = null;

  function flag(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  function accent() {
    var c = "";
    try { c = getComputedStyle(document.documentElement).getPropertyValue("--nf-red").trim(); } catch (e) {}
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
    if (!m) return [229, 9, 20];
    var h = m[1];
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  /* ---------- Son (WebAudio, tout est généré) ---------- */
  function playSound() {
    if (flag("nf_intro_sound", "1") === "0") return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      audioCtx = ctx;
      if (ctx.resume) ctx.resume();
      var K = 1 / SPEED;
      var t = ctx.currentTime + 0.03;

      var master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);

      var tone = function (type, f0, f1, start, dur, vol) {
        var s = start * K, d = dur * K;
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t + s);
        o.frequency.exponentialRampToValueAtTime(f1, t + s + d);
        g.gain.setValueAtTime(0.0001, t + s);
        g.gain.exponentialRampToValueAtTime(vol, t + s + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + s + d);
        o.connect(g); g.connect(master);
        o.start(t + s); o.stop(t + s + d + 0.05);
      };

      tone("sine", 90, 38, 0.35, 1.3, 1);
      tone("triangle", 180, 90, 0.35, 0.9, 0.35);

      var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(110, t + 0.6 * K);
      o.frequency.exponentialRampToValueAtTime(440, t + 2.2 * K);
      f.type = "lowpass";
      f.frequency.setValueAtTime(200, t + 0.6 * K);
      f.frequency.exponentialRampToValueAtTime(5000, t + 2.2 * K);
      g.gain.setValueAtTime(0.0001, t + 0.6 * K);
      g.gain.exponentialRampToValueAtTime(0.22, t + 2.0 * K);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.45 * K);
      o.connect(f); f.connect(g); g.connect(master);
      o.start(t + 0.6 * K); o.stop(t + 2.5 * K);

      tone("sine", 110, 46, 2.25, 1.2, 1);
      tone("triangle", 220, 110, 2.25, 0.8, 0.4);
      tone("sine", 165, 82, 2.3, 0.9, 0.4);

      var len = Math.floor(ctx.sampleRate * 1.2 * K);
      var buf = ctx.createBuffer(1, Math.max(len, 1), ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
      src.buffer = buf;
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(400, t + 2.1 * K);
      bp.frequency.exponentialRampToValueAtTime(3500, t + 3.2 * K);
      ng.gain.setValueAtTime(0.0001, t + 2.1 * K);
      ng.gain.exponentialRampToValueAtTime(0.5, t + 2.6 * K);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 3.3 * K);
      src.connect(bp); bp.connect(ng); ng.connect(master);
      src.start(t + 2.1 * K);
    } catch (e) { /* le son est facultatif */ }
  }

  function stopSound() {
    try { if (audioCtx && audioCtx.close) audioCtx.close(); } catch (e) {}
    audioCtx = null;
  }

  /* ---------- Animation (canvas) ---------- */
  function play(opts) {
    opts = opts || {};
    if (running) return;
    if (!opts.force && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (opts.onDone) opts.onDone();
      return;
    }
    running = true;

    // Mode lecteur : l'intro est jouée DANS le conteneur de la vidéo (sous les contrôles), pas en plein écran par-dessus
    var cont = (opts.container && opts.container.clientWidth > 80 && opts.container.clientHeight > 80) ? opts.container : null;
    var restorePos = false;
    if (cont && getComputedStyle(cont).position === "static") { cont.style.position = "relative"; restorePos = true; }

    // intro plein écran : les apparitions de la page attendent qu'elle s'efface (voir 900-motion)
    if (!cont) document.documentElement.classList.add("nf-intro-on");

    var host = document.createElement("div");
    host.id = "nf-intro";
    host.style.cssText = cont
      ? "position:absolute!important;left:0!important;top:0!important;width:100%!important;height:100%!important;" +
        "z-index:1!important;background:#000!important;opacity:1;transition:opacity .35s ease;"
      : "position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;" +
        "z-index:2147483647!important;background:#000!important;opacity:1;transition:opacity .35s ease;cursor:pointer;";

    var W = cont ? cont.clientWidth : window.innerWidth;
    var H = cont ? cont.clientHeight : window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cv = document.createElement("canvas");
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.cssText = "display:block;width:100%;height:100%;";
    host.appendChild(cv);

    var skip = document.createElement("div");
    skip.textContent = "Passer \u00b7 \u00c9chap";
    skip.style.cssText = "position:absolute;right:24px;bottom:20px;color:#777;font:13px sans-serif;";
    host.appendChild(skip);
    (cont || document.body).appendChild(host);

    var g = cv.getContext("2d");
    g.scale(dpr, dpr);

    var ac = accent();
    var pink = [255, 61, 139], blue = [91, 43, 255];
    var palette = [ac, ac, pink, blue];
    var streaks = [];
    for (var i = 0; i < 46; i++) {
      streaks.push({
        x: Math.random() * W,
        w: 2 + Math.random() * 7,
        d: 0.7 + Math.random() * 1.1,
        c: palette[Math.floor(Math.random() * palette.length)]
      });
    }
    var size = Math.min(W * 0.15, 190);
    var finished = false, raf = 0, t0 = 0;

    function easeOut(k) { return 1 - Math.pow(1 - k, 3); }

    function frame(T) {
      var cx = W / 2, cy = H * 0.55;
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.shadowBlur = 0;
      g.fillStyle = "#000";
      g.fillRect(0, 0, W, H);

      // Halo
      var ga = (T < 0.6 || T > 3.0) ? 0 : Math.sin((T - 0.6) / 2.4 * Math.PI);
      if (ga > 0) {
        var rg = g.createRadialGradient(0, 0, 0, 0, 0, W * 0.4);
        rg.addColorStop(0, rgba(ac, 0.35 * ga));
        rg.addColorStop(1, rgba(ac, 0));
        g.save();
        g.translate(cx, cy);
        g.scale(1, 0.5);
        g.fillStyle = rg;
        g.fillRect(-W, -W, W * 2, W * 2);
        g.restore();
      }

      // Rubans de lumière
      g.globalCompositeOperation = "lighter";
      streaks.forEach(function (s) {
        var p = (T - s.d) / 1.5;
        if (p <= 0 || p >= 1) return;
        var a = p < 0.3 ? (p / 0.3) * 0.85 : 0.85 * (1 - (p - 0.3) / 0.7);
        var ht = H * 1.2 * (0.4 + 0.8 * p);
        var sy = H * 0.5 + H * (0.6 - 1.3 * p);
        var gr = g.createLinearGradient(0, sy - ht / 2, 0, sy + ht / 2);
        gr.addColorStop(0, rgba(s.c, 0));
        gr.addColorStop(0.5, rgba(s.c, a));
        gr.addColorStop(1, rgba(s.c, 0));
        g.fillStyle = gr;
        g.fillRect(s.x, sy - ht / 2, s.w, ht);
        var gr2 = g.createLinearGradient(0, sy - ht / 2, 0, sy + ht / 2);
        gr2.addColorStop(0, rgba(s.c, 0));
        gr2.addColorStop(0.5, rgba(s.c, a * 0.25));
        gr2.addColorStop(1, rgba(s.c, 0));
        g.fillStyle = gr2;
        g.fillRect(s.x - s.w, sy - ht / 2, s.w * 3, ht);
      });
      g.globalCompositeOperation = "source-over";

      // Mot
      var z = T > 2.25 ? clamp((T - 2.25) / 1.0, 0, 1) : 0;
      var sc = 1 + 17 * z * z * z;
      var wa = 1 - z;
      if (wa <= 0) return;

      g.save();
      g.translate(cx, cy);
      g.scale(sc, sc);
      g.font = "400 " + size + "px 'Bebas Neue', Impact, 'Arial Narrow', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "alphabetic";

      var spacing = size * 0.04, widths = [], total = 0;
      WORD.split("").forEach(function (ch) {
        var w = g.measureText(ch).width + spacing;
        widths.push(w);
        total += w;
      });

      g.fillStyle = rgba(ac, 1);
      g.shadowColor = rgba(ac, 0.9);
      g.shadowBlur = 40;
      var base = size * 0.35, off = -total / 2;
      WORD.split("").forEach(function (ch, idx) {
        var lt = clamp((T - (0.35 + idx * 0.07)) / 0.75, 0, 1);
        var x = off + widths[idx] / 2;
        off += widths[idx];
        if (lt <= 0) return;
        var sy2, ty;
        if (lt < 0.6) {
          var k = lt / 0.6;
          sy2 = 0.05 + (1.12 - 0.05) * easeOut(k);
          ty = (1 - easeOut(k)) * 0.4 * size;
        } else {
          sy2 = 1.12 - 0.12 * ((lt - 0.6) / 0.4);
          ty = 0;
        }
        g.save();
        g.globalAlpha = wa * Math.min(1, lt * 3);
        g.translate(x, base + ty);
        g.scale(1, sy2);
        g.fillText(ch, 0, 0);
        g.restore();
      });
      g.restore();
    }

    function onKey(e) {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") { e.preventDefault(); finish(); }
    }

    function finish() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      stopSound();
      document.removeEventListener("keydown", onKey, true);
      document.documentElement.classList.remove("nf-intro-on");   // la page s'anime pendant que l'intro s'efface
      host.style.opacity = "0";
      setTimeout(function () {
        host.remove();
        if (restorePos && cont) cont.style.position = "";
        stopCurrent = null;
        running = false;
        if (opts.onDone) opts.onDone();
      }, 360);
    }

    function loop(now) {
      if (finished) return;
      var T = (now - t0) / 1000 * SPEED;
      if (T >= TOTAL) { finish(); return; }
      frame(T);
      raf = requestAnimationFrame(loop);
    }

    host.addEventListener("click", finish);
    stopCurrent = finish;
    document.addEventListener("keydown", onKey, true);

    // Police prête avant de démarrer (1,2 s max), sinon repli sur Impact
    var started = false;
    function go() {
      if (started || finished) return;
      started = true;
      t0 = performance.now();
      playSound();
      raf = requestAnimationFrame(loop);
    }
    frame(0);
    var cap = setTimeout(go, 1200);
    if (document.fonts && document.fonts.load) {
      document.fonts.load("120px 'Bebas Neue'").then(function () { clearTimeout(cap); go(); }).catch(go);
    } else { clearTimeout(cap); go(); }
  }

  window.nfStopIntro = function () { if (stopCurrent) stopCurrent(); };

  // Appel manuel (panneau ⚙) : forcé. Appel automatique (mode:"play") : respecte « réduire les animations ».
  window.nfPlayIntro = function (o) {
    o = o || {};
    if (o.mode === undefined) o.force = true;
    play(o);
  };

  /* ---------- Ouverture du site : une fois par session, après connexion ---------- */
  // une session déjà ouverte sur cet appareil (Jellyfin garde ses identifiants dans localStorage)
  function hasSession() {
    try {
      var c = JSON.parse(localStorage.getItem("jellyfin_credentials") || "{}");
      return (c.Servers || []).some(function (s) { return s && s.AccessToken && s.UserId; });
    } catch (e) { return false; }
  }
  function start() {
    if (flag("nf_intro", "1") === "0") return;
    try { if (sessionStorage.getItem(SESSION_KEY)) return; } catch (e) {}
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var outside = /login|selectserver|startup|wizard|video/i.test(location.hash);
    // l'intro va jouer : écran noir tout de suite, sinon l'accueil s'affiche une fraction de seconde avant elle
    var cover = null;
    if (!reduced && !outside && hasSession()) {
      cover = document.createElement("div");
      cover.id = "nf-intro-cover";
      cover.style.cssText = "position:fixed!important;inset:0!important;z-index:2147483647!important;background:#000!important;";
      document.body.appendChild(cover);
      document.documentElement.classList.add("nf-intro-on");
      setTimeout(dropCover, 5000);   // filet de sécurité
    }
    function dropCover() {
      if (!cover) return;
      cover.remove();
      cover = null;
      if (!running) document.documentElement.classList.remove("nf-intro-on");
    }
    var tries = 0;
    (function wait() {
      var a = window.ApiClient;
      var uid = a && a.getCurrentUserId && a.getCurrentUserId();
      var onLogin = /login|selectserver|startup|wizard/i.test(location.hash);
      if (uid && !onLogin) {
        try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) {}
        if (/^#\/video/.test(location.hash)) { dropCover(); return; } // le lecteur gère son propre lancement
        play({ mode: "site" });
        dropCover();   // l'intro est maintenant par-dessus
        return;
      }
      if (onLogin) dropCover();
      // les premières secondes : on vérifie souvent (l'intro doit partir dès que la session est prête)
      if (++tries < 300) setTimeout(wait, tries < 60 ? 100 : 500);
    })();
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
