# Disgusting — nappes connectées, étude expérimentale

Suite de #75/#77/#80/#81 et #82. BiomeRenderer V6.5 alpha (#24), SHA `ec66c0668da9b983bfa4e00d5fea114d440e5b83`.

Les cinq textures proviennent de rectangles opaques du master V2 commité. Motifs réfléchis sur les axes, irrégularités du contour, extensions vers les quatre voisins, profils opposés concordants. Pas de nouvelle image tierce. 16 masques par matière, 80 frames aux densités ×2 et ×4. Les frames sont des losanges logiques 64×32, ancre (32,16) ; aucun pixel hors du losange. Le rendu peut encore présenter des motifs répétitifs et des jointures visibles selon le zoom et la rasterisation. Les textures ne sont pas un modèle scientifique de contamination.

```sh
node packages/game/artwork/build-substrates.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-v2.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-materials.mjs .zeroemit/disgusting-v2
node packages/game/artwork/verify-disgusting-materials.mjs .zeroemit/disgusting-v2 .zeroemit/biomerenderer
```

Deux manifestes combinés de 506 frames : 400 terrains, 26 symboles/objets, 80 matériaux. Le catalogue du consommateur associe explicitement les cinq couches aux identifiants `ze-<id>`. Le mode `surfaceTint: "material"` de V6.5 utilise ces ressources, avec opacité locale configurable ; aucune propagation, aucune matière sur une cellule absente ou sans la couche. Les objets contextuels restent indépendants et explicites.

La planche autonome `disgusting-materials-preview.html` compare une nappe contiguë, la rupture d'un raccord et l'absence de couche, avec un trou et une case propre. Composition Canvas 2D à partir des vrais PNG, non le moteur PixiJS. Le rendu matériel réel, la qualité des transitions et les performances GPU restent à vérifier. Pas de coulure latérale, pas de mouvement, pas de nouvelle signalétique, pas de changement de simulation ou de dépendance de production.

La CI vérifie une double génération identique, la géométrie des frames et les pixels, le raccord attendu des cellules, les filtres, les trois styles et quatre LOD, la préservation des données et l'équivalence logique des densités. Elle ne prétend pas prouver l'absence de jointures perceptibles dans Chrome. La galerie et les atlas sont disponibles dans l'artefact de CI.
