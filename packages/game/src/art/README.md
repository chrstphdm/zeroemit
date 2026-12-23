# La vallée de Zero Emit

Les trois panoramas WebP ont été générés avec OpenAI ImageGen le 23 décembre 2026 pour la version de développement de Zero Emit, puis encodés en WebP. La vallée, le poste de relevés et le tamis illustrent le récit. Aucun texte, relevé ou état de progression du joueur ne dépend de ces images. Le prologue recadre la vallée sur la rivière puis sur l’usine. Le pont vient de `jetty.png`. La dernière scène reprend la table du poste de relevés avec une tuile dessinée en SVG dans `FirstTile.svelte`. Le voilier de l’accueil est dessiné dans `Welcome.svelte`.

Le jeu fournit les illustrations. Les auteurs écrivent les pages dans `levels/pack.yaml`. Les passages sur le tamis et l’écrémeur évoquent des principes réels décrits par [l’EPA sur le dégrillage](https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P1000S7N.TXT) et [la NOAA sur la récupération des huiles flottantes](https://response.restoration.noaa.gov/oil-and-chemical-spills/oil-spills/spill-containment-methods.html). Les quantités et rendements appartiennent à la simulation.

## Le PC de l’association

Les deux vues de 512 × 192 pixels sont dessinées par le [script du décor](../../art/workshop.mjs). Depuis la racine, `node packages/game/art/workshop.mjs` produit les deux PNG avec Node 24 sans outil graphique externe. La page 6 et la mission 1.1 utilisent `workshop.png`. À la certification de 4.2, `dispatched.png` reprend le même bureau avec la destination A02, le trait rétabli et le drone allumé. Le débrief de 4.2 donne la même information dans les deux langues.

## Le quai et le drone

Depuis la racine, `node packages/game/art/jetty.mjs` dessine le pont et les berges (`jetty.png`), puis le drone à quai (`moored.png`) et en marche (`skimming.png`). Le [dessin du quai](../../art/jetty.mjs) et celui du bureau partagent les mêmes outils de dessin et d’écriture PNG dans `canvas.mjs`. Les couleurs et les positions sont reproductibles sans accès réseau.

Dans les briefings 4.2 et 4.3, [Jetty.svelte](../components/Jetty.svelte) cadre la même arche. Le drone et la bouteille suivent chacun leur trajectoire jusqu’au ramassage. Les textes voisins portent le récit dans les deux langues. Le trajet est indépendant du rejeu du programme.

Le même script produit `willow.png` pour la mission 8.4. Un cadrage plus serré montre le drone revenu sous le saule avec la petite botte jaune. La scène est fixe. En 8.5, `survey-racks.png` reprend le pont du premier départ. Deux portoirs de trois flacons correspondent aux prélèvements en aval et en amont.

## Carte de campagne

`river.svg` est une illustration vectorielle originale dessinée dans le dépôt. Le fond de 800 × 500 reste identique entre les actes. Les lieux bilingues et les étapes de `lib/routes.ts` utilisent ce repère. Les états des étapes proviennent de la progression locale.
