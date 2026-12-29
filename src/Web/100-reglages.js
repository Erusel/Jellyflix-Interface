/* Options de Jellyflix Interface dans Réglages → Jellyflix (Jellyflix Core) */
(function () {
  var s = window.Jellyflix.settings;
  s.toggle({ key: "nf_hero", group: "Accueil", label: "Bandeau d'accueil", desc: "Grand visuel en haut de l'accueil et des pages Films / Séries, avec bande-annonce", order: 10 });
  s.toggle({ key: "nf_top10", group: "Accueil", label: "Rangée Top 10", desc: "Les titres les plus regardés du moment, sur l'accueil", order: 20 });
  s.toggle({ key: "nf_trailers", group: "Accueil", label: "Bandes-annonces automatiques", desc: "Dans le bandeau, l'aperçu au survol et la fiche", order: 70, reload: false });
  s.toggle({ key: "nf_lib", group: "Accueil", label: "Pages Films / Séries façon Netflix", desc: "Rangées par genre, vue grille avec tri et filtre", order: 80 });
  s.toggle({ key: "nf_mhome", group: "Accueil", label: "Accueil Jellyflix (mode Modern)", desc: "Remplace l'accueil de Jellyfin quand l'affichage est en mode Modern", order: 90 });
  s.toggle({ key: "nf_pop", group: "Fiches", label: "Aperçu au survol", desc: "Affiche agrandie avec infos et boutons au passage de la souris", order: 30, reload: false });
  s.toggle({ key: "nf_modal", group: "Fiches", label: "Fiche en fenêtre", desc: "La fiche d'un film ou d'une série s'ouvre par-dessus la page", order: 40, reload: false });
  s.toggle({ key: "nf_mnav", group: "Navigation", label: "Barre Jellyflix (mode Modern)", desc: "Remplace la barre de Jellyfin quand l'affichage est en mode Modern", order: 100 });
  s.toggle({ key: "nf_intro", group: "Intro", label: "Intro à l'ouverture du site", order: 110, reload: false });
  s.toggle({ key: "nf_intro_play", group: "Intro", label: "Intro au lancement d'un film", order: 120, reload: false });
  s.toggle({ key: "nf_intro_sound", group: "Intro", label: "Son de l'intro", order: 130, reload: false });
  s.toggle({ key: "nf_motion", group: "Animations", label: "Animations fluides", desc: "Apparitions, fondus et menus qui glissent ; désactivées si le système demande moins d'animations", order: 140 });
  s.button({ id: "nf-replay", label: "&#9654; Rejouer l'intro", order: 10, onClick: function () { if (window.nfPlayIntro) window.nfPlayIntro(); } });
})();
