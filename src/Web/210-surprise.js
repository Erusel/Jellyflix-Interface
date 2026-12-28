/* ============================================================
   JELLYFLIX INTERFACE - « Surprends-moi »
   - choisit un film au hasard (non vu en priorité) et ouvre sa page
   - bouton dé dans la barre du haut (mode Legacy), bouton de Réglages → Jellyflix, touche R
   - window.nfRandom() : utilisé par la barre Jellyflix (200-nav.js)
   (repris de l'ancien jellyflix-plus.js)
   ============================================================ */
(function () {
  "use strict";

  var J = window.Jellyflix;
  function api() { return window.ApiClient; }
  function goTo(id) { window.location.hash = "#/details?id=" + id + "&serverId=" + api().serverId(); }
  function toast(msg) { J.toast(msg); }

  /* ============================================================
     SURPRENDS-MOI
     ============================================================ */
  function randomPick() {
    var a = api();
    if (!a) return;
    toast("Je cherche quelque chose pour toi…");
    var base = { IncludeItemTypes: "Movie", Recursive: true, SortBy: "Random", Limit: 1 };
    var uid = a.getCurrentUserId();
    var q1 = Object.assign({ Filters: "IsUnplayed" }, base);
    a.getJSON(a.getUrl("Users/" + uid + "/Items", q1)).then(function (res) {
      if (res.Items && res.Items.length) return goTo(res.Items[0].Id);
      return a.getJSON(a.getUrl("Users/" + uid + "/Items", base)).then(function (r2) {
        if (r2.Items && r2.Items.length) goTo(r2.Items[0].Id);
        else toast("Aucun film trouvé");
      });
    }).catch(function () { toast("Impossible de choisir un film"); });
  }

  function addHeaderButton() {
    if (document.getElementById("nf-rand")) return;
    var right = document.querySelector(".headerRight");
    if (!right) return;
    var b = document.createElement("button");
    b.id = "nf-rand";
    b.className = "headerButton headerButtonRight paper-icon-button-light";
    b.title = "Surprends-moi (R)";
    b.innerHTML = '<span class="material-icons" aria-hidden="true">casino</span>';
    b.addEventListener("click", randomPick);
    right.insertBefore(b, right.firstChild);
  }

  /* ---------- Boucle ---------- */
  var pending = false;
  function tick() { pending = false; addHeaderButton(); }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(tick);
  }
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", function () { setTimeout(schedule, 300); });
  setTimeout(tick, 1000);

  window.nfRandom = randomPick;
  J.settings.button({ id: "nf-rand2", label: "\ud83c\udfb2 Surprends-moi", order: 20, onClick: randomPick });
  J.settings.shortcut({ key: "R", label: "Surprends-moi", order: 20, run: function () { randomPick(); } });
})();
