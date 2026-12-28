# Jellyflix Interface

Accueil, fiches, navigation, intro et animations façon Netflix. Module de **Jellyflix** pour Jellyfin, chargé par [Jellyflix Core](https://github.com/Erusel/Jellyflix-Core).

- **Navigation** : barre du haut façon Netflix (logo, bibliothèques, Favoris, recherche extensible, photo de profil et menu du compte), la même sur toutes les pages, réglages et profil compris ; « Surprends-moi » ouvre un film au hasard, non vu en priorité (bouton dé, page Réglages ou touche **R**)
- **Accueil** : bandeau avec bandes-annonces (YouTube sans interface ou bande-annonce locale), rangée « Top 10 du moment », pages Films / Séries façon Netflix (rangées par genre, vue grille avec tri et filtre), accueil Jellyflix en mode Modern
- **Fiches** : fiche d'un film / d'une série en fenêtre par-dessus la page (bande-annonce, épisodes par saison, similaires…), aperçu agrandi au survol des affiches, pastilles qualité (4K, HDR, Dolby Vision, Atmos, langues…) sur les pages de détails
- **Intro** : animation d'ouverture façon Netflix (~1,7 s), à l'ouverture du site et au lancement d'un film (lecteur de Jellyflix Core)
- **Animations** : apparitions échelonnées, fondus, squelettes de chargement, menus qui glissent, retour tactile ; respecte « réduire les animations » du système
- Les liens vers les autres modules n'apparaissent que s'ils sont installés : « Planning » (**Jellyflix Planning**), « Studio métadonnées » et crayon de la fiche (**Jellyflix Studio**)

## Prérequis

- Jellyfin **10.11** ou **12.x**, client web (navigateur, Jellyfin Media Player…)
- [**Jellyflix Core**](https://github.com/Erusel/Jellyflix-Core) **1.3.0 ou plus** : c'est lui qui charge les scripts de ce module
- le [thème CSS Jellyflix](https://github.com/Erusel/Jellyflix) (une ligne dans *Tableau de bord → Général → CSS personnalisé*)

## Installation

1. *Tableau de bord → Extensions → Dépôts* : ajouter le dépôt Jellyflix

   ```
   https://raw.githubusercontent.com/Erusel/Jellyflix-Repository/main/manifest.json
   ```

2. *Catalogue* : installer **Jellyflix Core** et **Jellyflix Interface**.
3. Redémarrer Jellyfin, puis recharger la page du navigateur (Ctrl + F5).

Installation à la main : prendre le zip de la [dernière release](https://github.com/Erusel/Jellyflix-Interface/releases/latest) (le fichier en `.11.zip` pour Jellyfin 10.11, en `.12.zip` pour 12.x), le décompresser dans un dossier du répertoire `plugins` du serveur, redémarrer.

## Réglages

Dans la page Réglages du site (menu du compte → Réglages, ou touche **?**), pour chaque navigateur :

| Carte | Options |
|---|---|
| Accueil | Bandeau d'accueil, Rangée Top 10, Bandes-annonces automatiques, Pages Films / Séries façon Netflix, Accueil Jellyflix (mode Modern) |
| Fiches | Aperçu au survol, Fiche en fenêtre |
| Navigation | Barre Jellyflix (mode Modern) |
| Intro | Intro à l'ouverture du site, Intro au lancement d'un film, Son de l'intro |
| Animations | Animations fluides |

et, dans « Raccourcis », le bouton « Rejouer l'intro ».

## Vous aviez Jellyflix Intro, Navigation, Accueil, Fiches ou Animations ?

Ces cinq plugins sont réunis ici. Installez **Jellyflix Interface**, mettez **Jellyflix Core** à jour, puis désinstallez les cinq anciens et redémarrez. Tant qu'ils sont encore là, Jellyflix Core ignore leurs scripts : rien ne tourne en double. Les réglages de chacun sont gardés.

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/Web/100-reglages.js` | options et bouton de la page Réglages |
| `src/Web/110-intro.js` | l'intro animée (`window.nfPlayIntro`, `window.nfStopIntro`) |
| `src/Web/200-nav.js` | la barre de navigation, la photo de profil et le menu du compte |
| `src/Web/210-surprise.js` | « Surprends-moi » (`window.nfRandom`) et la touche R |
| `src/Web/300-hero.js` | le bandeau d'accueil (`window.nfHero`) |
| `src/Web/310-top10.js` | la rangée Top 10 (mode Legacy) |
| `src/Web/320-library.js` | pages Films / Séries et accueil Modern |
| `src/Web/400-modal.js` | la fiche en fenêtre (`window.nfOpenModal`, `window.nfCloseModal`, `window.nfPlay`) |
| `src/Web/410-apercu.js` | l'aperçu au survol (`window.nfClosePop`) |
| `src/Web/420-pastilles.js` | les pastilles qualité |
| `src/Web/900-motion.js` | les animations (en dernier, pour s'appliquer à tous les modules) |

Les scripts de `src/Web/` sont intégrés à la DLL ; Jellyflix Core les assemble avec ceux des autres modules, dans l'ordre du numéro qui commence leur nom (tous modules confondus : Core 0xx, 350 pour le lecteur et 8xx pour les notifications, Interface 1xx à 4xx et 900, Studio 600, Planning 700).

## Compiler

```sh
dotnet build src/Jellyflix.Interface.csproj -p:JellyfinVersion=12.0.0    # Jellyfin 12.x  (net10.0)
dotnet build src/Jellyflix.Interface.csproj -p:JellyfinVersion=10.11.0   # Jellyfin 10.11 (net9.0)
./scripts/package.sh 1.0.0                                   # les deux zips dans dist/
```

Publier une version : compléter `CHANGELOG.md`, puis `git tag v1.0.1 && git push --tags`. GitHub Actions compile les deux variantes et crée la release ; le catalogue [Jellyflix-Repository](https://github.com/Erusel/Jellyflix-Repository) la reprend automatiquement.

## Licence

MIT
