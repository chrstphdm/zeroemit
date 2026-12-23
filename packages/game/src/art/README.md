# La vallée de Zero Emit

Les trois panoramas ont été générés avec OpenAI ImageGen le 23 décembre 2026 pour la version de développement de Zero Emit, puis encodés en WebP. La vallée, le poste de relevés et le tamis illustrent le récit. Aucun texte, relevé ou état de progression du joueur ne dépend de ces images. La dernière page présente une tuile dessinée en SVG dans `FirstTile.svelte`.

Le jeu fournit les illustrations. Les auteurs écrivent les pages dans `levels/pack.yaml`. Les passages sur le tamis et l’écrémeur évoquent des principes réels décrits par [l’EPA sur le dégrillage](https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P1000S7N.TXT) et [la NOAA sur la récupération des huiles flottantes](https://response.restoration.noaa.gov/oil-and-chemical-spills/oil-spills/spill-containment-methods.html). Les quantités et rendements appartiennent à la simulation.

## Carte de campagne

`river.svg` est une illustration vectorielle originale dessinée dans le dépôt. Le fond de 800 × 500 reste identique entre les actes. Les lieux bilingues et les étapes de `lib/routes.ts` utilisent ce repère. Les états des étapes proviennent de la progression locale.
