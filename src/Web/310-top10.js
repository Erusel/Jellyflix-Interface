/* ============================================================
   JELLYFLIX INTERFACE - rangée « Top 10 du moment » (mode Legacy)
   classée par nombre de lectures puis par note
   (repris de l'ancien jellyflix-extras.js ; en mode Modern, c'est 320-library.js qui s'en charge)
   ============================================================ */
(function () {
  "use strict";

  var STYLE_ID = "nf-top10-style";

  /* ---------- Styles ---------- */
  var css = `
  /* ===== Top 10 ===== */
  .nf-top10 { position: relative; z-index: 5; padding: 0 3.3% 1rem; }
  .nf-top10 h2 { font-size: 1.4rem; font-weight: 600; color: #e5e5e5; margin: 0 0 .4rem; }
  .nf-top10-row { display: flex; gap: .6rem; overflow-x: auto; padding: .5rem 0 1rem; scrollbar-width: none; }
  .nf-top10-row::-webkit-scrollbar { display: none; }
  .nf-t10-item { position: relative; flex: 0 0 auto; display: flex; align-items: flex-end; cursor: pointer; height: 210px; }
  .nf-t10-num { font-family: "Bebas Neue", Impact, sans-serif; font-size: 13rem; line-height: .78; color: #141414;
    -webkit-text-stroke: 4px #595959; letter-spacing: -.6rem; margin-right: -1.2rem; user-select: none; z-index: 0; }
  .nf-t10-poster { width: 140px; height: 210px; object-fit: cover; border-radius: 4px; z-index: 1;
    transition: transform .3s; background: #222; }
  .nf-t10-item:hover .nf-t10-poster { transform: scale(1.06); }

  `;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = css;
    document.head.appendChild(s);
  }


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
     TOP 10
     (classé par nombre de lectures puis par note ; sans historique,
      ce sont simplement les mieux notés)
     ============================================================ */
  var top10Loading = false;

  function insertTop10() {
    if (!isHome() || top10Loading || !api()) return;
    if (localStorage.getItem("nf_top10") === "0") return;
    if (document.documentElement.classList.contains("nf-modern")) return;   // géré par jellyflix-library.js
    var container = visibleHome();
    if (!container) return;
    var parent = container.parentElement;
    var existing = parent.querySelector(".nf-top10");
    var hero = parent.querySelector(".nf-hero");

    if (existing) {
      if (hero && hero.nextElementSibling !== existing) hero.after(existing); // garder l'ordre hero → top10
      return;
    }

    top10Loading = true;
    var a = api();
    var url = a.getUrl("Users/" + a.getCurrentUserId() + "/Items", {
      IncludeItemTypes: "Movie,Series",
      Recursive: true,
      SortBy: "PlayCount,CommunityRating",
      SortOrder: "Descending",
      Limit: 10,
      ImageTypeLimit: 1,
      EnableImageTypes: "Primary"
    });

    a.getJSON(url).then(function (res) {
      var items = (res.Items || []).filter(function (i) { return i.ImageTags && i.ImageTags.Primary; });
      if (!items.length || parent.querySelector(".nf-top10")) return;

      var sec = document.createElement("div");
      sec.className = "nf-top10";
      var html = '<h2>Top 10 du moment</h2><div class="nf-top10-row">';
      items.forEach(function (it, i) {
        var img = a.getImageUrl(it.Id, { type: "Primary", maxHeight: 420, tag: it.ImageTags.Primary });
        html += '<div class="nf-t10-item card" data-id="' + it.Id + '" data-type="' + it.Type + '">' +
          '<span class="nf-t10-num">' + (i + 1) + "</span>" +
          '<img class="nf-t10-poster" loading="lazy" src="' + img + '" alt="' + esc(it.Name) + '"></div>';
      });
      html += "</div>";
      sec.innerHTML = html;
      sec.querySelectorAll(".nf-t10-item").forEach(function (el) {
        el.addEventListener("click", function () { goTo(el.getAttribute("data-id")); });
      });

      var h = parent.querySelector(".nf-hero");
      if (h) h.after(sec); else parent.insertBefore(sec, container);
    }).catch(function (e) {
      console.warn("[Jellyflix top10]", e);
    }).then(function () { top10Loading = false; });
  }

  /* ---------- Démarrage ---------- */
  injectStyle();
  window.addEventListener("hashchange", function () { setTimeout(insertTop10, 400); });
  new MutationObserver(insertTop10).observe(document.body, { childList: true, subtree: true });
  setTimeout(insertTop10, 1200);
})();
