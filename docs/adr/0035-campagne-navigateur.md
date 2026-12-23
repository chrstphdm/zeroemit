# 0035 — Terminer la v1 dans le navigateur

Décision du propriétaire le 23 décembre 2026. Acceptée. Elle modifie le parcours de l’[ADR 0001](0001-architecture-hybride.md). La séparation entre le simulateur et le vrai Nextflow reste en vigueur.

## Contexte

Après le moulin, le joueur pouvait rejoindre le centre régional. La dernière mission du centre le renvoyait ensuite vers un terminal pour résoudre l’enquête. Ouvrir ce terminal sur une machine distante imposerait encore de quitter le jeu.

## Décision

La v1 comprend 37 missions jouables sur ordinateur. Après 5.6, le bouton de niveau suivant conduit à 8.1. La certification de 8.5 ouvre un épilogue bilingue relisible. Les identifiants des missions et des sauvegardes restent stables. Les actes 6, 7, 9 et 10 figurent en chantier. Les 14 exercices en ligne de commande restent dans le dépôt, hors du développement et de la recette joueur de la v1. Le test Codespaces qui avait été décalé à la bêta privée est reporté avec eux.

L’[ADR 0036](0036-enquete-du-pont.md) a remplacé les profils de calcul de l’acte 8 par une enquête dans `main.nf`. Les exercices de configuration restent des cas de test du moteur.

## Ce que le joueur apprend

| Dans la campagne | Pratique différée |
| --- | --- |
| Suivre un fichier d’une tâche à l’autre, lire une erreur en 4.7 | Retrouver la tâche réelle dans les journaux et vérifier les reprises par le cache en 6.1 à 6.3 |
| Paramétrer un traitement et réutiliser un processus fourni | Vérifier une révision Git, la syntaxe stricte et les chemins d’un projet avec une table fournie en 6.4 à 6.7 |
| Comprendre l’effet des programmes des stations sur un relevé | Construire un kit Apptainer et diagnostiquer son absence dans une tâche en 7.1 et 7.2 |
| Lire les contrôles du jeu et corriger un pipeline | Écrire des tests de processus et de workflows puis arbitrer un changement de référence en 7.3 à 7.5 |
| Rapprocher des relevés, vérifier les reçus du moulin et comparer les flacons du pont | Refaire l’enquête des deux ruisseaux et contrôler le bilan des filtres avec ses propres tests en 10.1 et 10.3 |

Les flacons de 8.5 situent la recherche en amont. L’intervention des techniciens et le relevé ultérieur du drone appartiennent au récit. Le jeu ne crédite aucune exécution supplémentaire. Le score aidé et les meilleurs scores restent inchangés.

## Reprise ultérieure

Avant de rouvrir les ateliers, proposer un accès depuis le jeu et montrer comment le joueur conserve son code et récupère les résultats. Distinguer une trace enregistrée, une simulation et une exécution réelle. Toute extension du langage ou infrastructure distante demande une décision distincte. Les contrôles natifs de conformité du simulateur restent nécessaires pour la v1.
