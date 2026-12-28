# Changelog

## [1.1.0] - 2026-12-28

- Nécessite **Jellyflix Core 1.3.0** : les options passent dans la nouvelle page Réglages, rangées en cartes (Accueil, Fiches, Navigation, Intro, Animations) avec une description pour chacune.
- **Barre de navigation** : la même partout, y compris sur les pages de réglages et le profil (avant, ces pages gardaient la barre de Jellyfin, avec le titre « Paramètres » et le menu).
- **Photo de profil** : elle s'affiche tout de suite en haut à droite. Avant, elle ne venait qu'après un passage par la page Profil, car la barre lisait un cache de Jellyfin parfois périmé ; elle est maintenant relue sur le serveur.
- Menu du compte refait, le même en Legacy et en Modern : Réglages, Profil, et pour les administrateurs Tableau de bord et Studio métadonnées, puis Se déconnecter.
- Pages hors connexion (« Qui regarde ? », mot de passe oublié…) : plus de barre Jellyflix, juste le logo (classe `body.nf-standalone`).

## [1.0.0] - 2026-12-28

- Première version en vrai plugin Jellyfin, reprise de jellyflix-intro.js, jellyflix-nav.js, jellyflix-hero.js, jellyflix-extras.js, jellyflix-library.js, jellyflix-modal.js, jellyflix-motion.js et une partie de jellyflix-plus.js (ancien bundle collé dans JS Injector).
- Les options et boutons s'ajoutent au panneau ⚙ via `Jellyflix.settings` (Jellyflix Core).
- Réunit les plugins Jellyflix Intro, Navigation, Accueil, Fiches et Animations, qui ne sont plus publiés. S'ils sont encore installés, Jellyflix Core 1.1.0 ignore leurs scripts.
- Les liens « Planning » et « Studio métadonnées » n’apparaissent que si les modules correspondants sont installés.
- Les bandes-annonces YouTube utilisent le moteur partagé de Jellyflix Core (un seul écouteur au lieu de trois).
