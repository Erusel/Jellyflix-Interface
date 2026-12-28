# Changelog

## [1.0.0] - 2026-12-28

- Première version en vrai plugin Jellyfin, reprise de jellyflix-intro.js, jellyflix-nav.js, jellyflix-hero.js, jellyflix-extras.js, jellyflix-library.js, jellyflix-modal.js, jellyflix-motion.js et une partie de jellyflix-plus.js (ancien bundle collé dans JS Injector).
- Les options et boutons s'ajoutent au panneau ⚙ via `Jellyflix.settings` (Jellyflix Core).
- Réunit les plugins Jellyflix Intro, Navigation, Accueil, Fiches et Animations, qui ne sont plus publiés. S'ils sont encore installés, Jellyflix Core 1.1.0 ignore leurs scripts.
- Les liens « Planning » et « Studio métadonnées » n’apparaissent que si les modules correspondants sont installés.
- Les bandes-annonces YouTube utilisent le moteur partagé de Jellyflix Core (un seul écouteur au lieu de trois).
