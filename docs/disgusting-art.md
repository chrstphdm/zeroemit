# Variante artistique disgusting — prototype

Décision du propriétaire le 14 décembre 2026 (#75) : proposer une direction artistique optionnelle beaucoup plus viscérale, pour rendre le résultat d'une restauration perceptible. Le mode normal reste disponible et par défaut. Ce premier essai ne modifie pas le jeu ni la maquette de la parcelle en cours de validation.

| Couche | Signature |
| --- | --- |
| Hydrocarbures | Goudron sombre, bulles épaisses, coulures irisées. |
| Métaux | Croûte minérale, éclats argentés agressifs, oxydation stylisée. |
| Microplastiques | Fragments roses et fibres synthétiques emmêlées. |
| Solvants | Boue violette, cloques, gouttelettes et auréoles. |
| Polluants éternels | Pellicule pâle, réseau de filaments et mousse. |

Les cinq silhouettes gardent les familles chromatiques du Flux, sans faire de la couleur le seul indice. Les images sont des conventions fictionnelles : notamment les PFAS et les microplastiques ne sont pas nécessairement visibles dans un sol réel. Une tache spectaculaire ne signifie pas un danger supérieur. Pas de corps, de gore, de culpabilisation ni de lumière clignotante. Le contraste entre les états doit venir des valeurs réellement fournies au moteur, jamais de la certification ou d'une ligne de console. Le terrain propre garde son identité (pas de verdissement artificiel du béton ou du sable).

## Première livraison

15 sprites (cinq familles, trois variantes chacune), atlas PNG transparent, 48×32 avec ancre 24×19, génération Node déterministe, zéro image tierce. Override des slots symbol du catalogue existant, combinaison avec les 400 frames du pack de terrains. Ni modification des moteurs ni nouveau catalogue de données. Les autres ressources restent celles du mode standard : nappes, effets, styles map/stacks inchangés à ce stade. Pas de nouvelle animation. Il s'agit d'une première exploration à juger graphiquement, pas de la direction finale.

```sh
node packages/game/artwork/build-substrates.mjs .zeroemit/disgusting
node packages/game/artwork/build-disgusting.mjs .zeroemit/disgusting
```

Ouvrir `.zeroemit/disgusting/disgusting-preview.html` : planche autonome, sprites réels sur les terrains existants, trois états d'exemple et trois variantes par signature. Les facteurs d'échelle 1 et 0,48 servent uniquement à la comparaison artistique ; ils ne sont pas des concentrations ni un seuil. La CI construit et contrôle deux générations identiques puis vérifie la résolution des ressources et la conservation des données contre BiomeRenderer 0569c4f6. Les fichiers sont disponibles dans l'artefact de la CI.

## Suite après revue artistique

- Comparer standard et disgusting sur les mêmes scènes, valeurs et LOD dans Chrome réel. Demander si les formes restent identifiables, si le contraste rend le nettoyage satisfaisant sans masquer le code et sans dégoûter de jouer.
- Examiner lisibilité à petite échelle, superpositions, daltonisme, clavier et légende exacte ; conserver l'alternative HTML.
- Si l'essai est retenu, choix de thème réversible et optionnel côté Zero Emit, conservation de la préférence, reconstruction d'instance avec le pack, sans changement de données/certification. Le texte du jeu restera bilingue.
- Les mouvements organiques et autres styles ne seront envisagés qu'après cette revue. Ne pas inventer une dépollution à partir du rejeu. Ne pas toucher à la branche de maquette de Claude, attendre la version du moteur publiée et verrouillée avant dépendance de production.

La validation de la lisibilité et l'effet sur la motivation ne sont pas encore démontrés. Tester avec de vrais utilisateurs avant de faire de cette direction le thème principal.
