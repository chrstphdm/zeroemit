# Revue Chrome du pack HD de la Release Candidate (#98)

Revue en lecture seule de la PR #98 (`a4e232f`), demandée sur #97. Aucune modification de la branche.

## Conditions

- Pack reconstruit en local comme dans `rc-hd.yml` : masters de #95, terrains HD de main `9d065f2`, `build-rc-hd.mjs`. `verify-rc-hd.mjs` passe en local.
- BiomeRenderer `973d4cb` (6.7.0-alpha.0), API publique uniquement.
- Chrome, WebGL réel : ANGLE Metal, Apple M5, `deviceScaleFactor` 2. Aucune erreur de console (hors favicon).
- Les 19 niveaux navigateur de `loadPack`, projetés par l'adaptateur du jeu (`projectPlot`, `PLOT_OPTIONS`, décor compact), avec `surfaceTint: "material"`, `materialSides` et `materialCorners`. Plus deux fixtures : blocs d'un seul polluant avec un trou intérieur, et les huit objets du pack.

## Constats

1. **Rouille : réussie** (`03-rouille-raccords.png`). La recoloration garde le relief et la matière ; les raccords entre tuiles et les coins autour du trou intérieur (#95) sont fermés ; les coulures des faces suivent. Elle se distingue nettement des hydrocarbures.
2. **Confettis : à reprendre** (`04-confettis-raccords.png`, `02-niveau-4x-zoom.png`).
   - Les éclats sont des tirets presque tous horizontaux, alignés sur une trame régulière : à l'échelle du jeu (`01-niveau-2x.png`) la nappe se lit comme un grillage ou un bruit d'image, pas comme des confettis.
   - Des éclats opaques sont posés sur les pixels presque transparents de la matière d'origine : ils débordent du bloc (au-dessus du bord haut, sur le fond) et flottent entre les coulures des faces. Le contrôle de la PR garde l'alpha identique, mais pas la couleur des pixels à faible alpha.
   - Pistes : orientations et tailles variées, répartition non tramée, et pas de confetti là où l'alpha d'origine est faible (ou alpha multiplié).
3. **Bidon chimique : en rupture de style** (`05-objets-4x.png`). Le bidon redessiné est un volume vert à aplats, sans matière ni salissure, à côté d'objets illustrés. Il faut un bidon illustré dans le style du pack, toujours sans pictogramme imité.
4. **Les sept autres objets** s'intègrent bien, ne débordent pas de leur tuile et restent lisibles à ×2 (`06-objets-2x.png`). À noter : le propriétaire ne veut plus exclure d'objet (#99) ; la liste fermée de #98 est à élargir.
5. **Assemblage** : les terrains HD de main et l'art de #98 se composent sans rupture d'échelle ; les nappes passent bien au-dessus du décor (biomerenderer#30).
6. **Intégration (pour #97)** : l'adaptateur de main pointe encore vers les terrains du moteur (`sol`, `lac`) et non vers ceux du pack (`ze-sand`…) ; il n'active ni `material`, ni `materialSides`, ni `materialCorners`, et garde `surfaceTint: "off"`. Ce sera le travail de l'intégration ; la revue force ces réglages.

## Captures

| Fichier | Vue |
|---|---|
| `01-niveau-2x.png` | Niveau « Une tuile, puis toutes » (8 tuiles), vue d'ensemble, pack ×2 |
| `02-niveau-4x-zoom.png` | Niveau « Deux équipes, un seul flux » (6 tuiles), zoom ×2,5, pack ×4 |
| `03-rouille-raccords.png` | Bloc de métaux, trou intérieur, zoom, pack ×4 |
| `04-confettis-raccords.png` | Même bloc en microplastiques |
| `05-objets-4x.png`, `06-objets-2x.png` | Les huit objets, zoom ×4 et vue d'ensemble ×2 |
