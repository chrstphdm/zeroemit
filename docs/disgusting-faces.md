# Disgusting — coulures sur les faces exposées

Suite de #82/#84, #86 et BiomeRenderer #25/#26 (V6.6 alpha, SHA `73d74c3503ef24e923e99a70b2ef8f5a261f561d`).

Cinq matières, deux faces par matière, deux densités natives ×2/×4. Le dessin part des mêmes rectangles opaques du master V2 que les nappes : bord supérieur irrégulier, trois langues de longueurs différentes, plis verticaux, reflets étroits et assombrissement de la face. Aucun pixel hors du demi-losange supérieur et de la face de 15 unités. Les sprites sont statiques ; pas de goutte détachée, de coulée calculée ou de nouvelle géométrie. Le raccord de couleur avec les nappes est une approximation artistique, pas une parité pixel à pixel.

```sh
node packages/game/artwork/build-substrates.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-v2.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-materials.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-faces.mjs .zeroemit/disgusting-v2
node packages/game/artwork/verify-disgusting-faces.mjs .zeroemit/disgusting-v2 .zeroemit/biomerenderer
```

Deux manifestes combinés de 516 frames : les 506 précédentes inchangées plus 10 overlays de face. Le catalogue associe les cinq matières et `materialSides: true` ; le moteur dessine seulement les faces +x/+y d'une cellule positive qui n'a pas de voisine présente dans cette direction. Un voisin propre n'est pas un trou. La galerie autonome `disgusting-faces-preview.html` compare nappes seules, nappes avec coulures, et couche absente sur la même forme. Canvas 2D indépendant, pas PixiJS. Le rendu peut présenter des jointures ou motifs répétitifs ; revue visuelle WebGL et coût GPU à établir.

CI : double génération identique, 20 frames de face contrôlées pixel par pixel, conservation des ressources précédentes, vérification des plans pour les trous, cellules propres, filtres, couches multiples, quatre LOD et trois styles. Aucune modification du modèle de données, scénarios, production ou autres branches. Les animations personnalisables, débris et dangers supplémentaires restent des chantiers séparés.
