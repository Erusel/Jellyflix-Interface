using System;
using Jellyflix.Interface.Configuration;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyflix.Interface;

/// <summary>
/// Jellyflix Interface : Accueil, fiches, navigation, intro et animations façon Netflix.
/// Ses scripts (dossier Web) sont chargés dans le client web par Jellyflix Core.
/// </summary>
public sealed class Plugin : BasePlugin<PluginConfiguration>
{
    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
    }

    public override string Name => "Jellyflix Interface";

    public override Guid Id => Guid.Parse("c165cad8-29d6-458a-97c2-51d8ec92174c");

    public override string Description => "L'interface Jellyflix : barre de navigation et « Surprends-moi », bandeau d'accueil avec bandes-annonces, Top 10, pages Films / Séries, fiche en fenêtre, aperçu au survol, pastilles qualité, intro animée et animations fluides. Nécessite Jellyflix Core.";

    /// <summary>
    /// Anciens plugins remplacés par celui-ci : s'ils sont encore installés,
    /// Jellyflix Core ignore leurs scripts (sinon tout tournerait deux fois).
    /// </summary>
    public string[] JellyflixReplaces => ["intro", "navigation", "accueil", "fiches", "animations"];
}
