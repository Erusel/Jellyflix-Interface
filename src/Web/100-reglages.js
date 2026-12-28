/* Options de Jellyflix Interface dans le panneau ⚙ (Jellyflix Core) */
(function () {
  var s = window.Jellyflix.settings;
  s.toggle({ key: "nf_hero", label: "Bandeau d'accueil", order: 10 });
  s.toggle({ key: "nf_top10", label: "Rangée Top 10", order: 20 });
  s.toggle({ key: "nf_pop", label: "Aperçu au survol", order: 30, reload: false });
  s.toggle({ key: "nf_modal", label: "Fiche en fenêtre (façon Netflix)", order: 40, reload: false });
  s.toggle({ key: "nf_motion", label: "Animations fluides", order: 50 });
  s.toggle({ key: "nf_trailers", label: "Bandes-annonces automatiques", order: 70, reload: false });
  s.toggle({ key: "nf_lib", label: "Pages Films / Séries façon Netflix (Legacy)", order: 80 });
  s.toggle({ key: "nf_mhome", label: "Accueil Jellyflix (mode Modern)", order: 90 });
  s.toggle({ key: "nf_mnav", label: "Barre Jellyflix (mode Modern)", order: 100 });
  s.toggle({ key: "nf_intro", label: "Intro à l'ouverture du site", order: 110, reload: false });
  s.toggle({ key: "nf_intro_play", label: "Intro au lancement d'un film", order: 120, reload: false });
  s.toggle({ key: "nf_intro_sound", label: "Son de l'intro", order: 130, reload: false });
  s.button({ id: "nf-replay", label: "&#9654; Rejouer l'intro", order: 10, onClick: function () { if (window.nfPlayIntro) window.nfPlayIntro(); } });
})();
