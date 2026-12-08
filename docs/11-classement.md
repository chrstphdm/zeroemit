# 11 — Compétition et classement

> Décidé : ADR 0008.

Les joueurs se mesurent sur les niveaux ouverts au classement (`leaderboard: true`) et sur la carte de la semaine. Aucun serveur : tout passe par GitHub.

## Principe

Le simulateur est déterministe (graine) : un score se **recalcule** à partir de la solution. On ne fait donc jamais confiance à un score envoyé par un joueur ; on rejoue sa solution.

1. **Soumission** : depuis le jeu, le joueur exporte sa solution (script et configuration) et l'envoie par un formulaire d'issue GitHub prérempli, ou par une pull request dans un dossier `submissions/` (choix à faire au jalon concerné).
2. **Rejeu** : une GitHub Action rejoue la solution dans le simulateur (paquet `packages/sim`, exécuté dans Node) sur **la carte publique et N variantes cachées** de même structure. Les graines des variantes sont des secrets du dépôt.
3. **Validation** : la solution doit réussir toutes les vérifications du niveau sur chaque variante. Sinon, elle est rejetée avec un message (sans révéler les variantes).
4. **Score** : moyenne des scores sur les variantes, pour chacun des quatre axes (dépollution, durée, coût, résidus).
5. **Publication** : l'Action met à jour un fichier JSON du classement et le publie sur GitHub Pages ; le jeu l'affiche (histogrammes enrichis des scores réels, podium par axe).

## Pourquoi des variantes cachées

Les données des niveaux sont publiques. Sans variantes, une solution pourrait écrire les résultats en dur. Avec des cartes cachées de même structure, seul un vrai pipeline réussit.

## Règles

- Pseudonyme GitHub uniquement ; aucune donnée personnelle collectée par le jeu.
- Une soumission par joueur et par niveau compte (la meilleure sur chaque axe).
- Limites d'exécution dans l'Action (durée simulée, nombre de tâches, temps réel) pour éviter les abus.
- Le code soumis n'est **jamais exécuté hors du simulateur** : le simulateur n'exécute que le sous-ensemble Nextflow et les stations virtuelles, sans accès au système. Toute construction hors sous-ensemble est refusée.
- La carte de la semaine est générée par graine publique le lundi ; ses variantes cachées sont tirées à la clôture.

## Classements privés

Une équipe peut forker le dépôt (ou utiliser un dépôt de classement dédié) pour un classement interne, par exemple pour l'intégration de nouveaux arrivants. Même mécanique, autre dépôt.

## Hors périmètre de la v1

- Comptes, authentification propre au jeu, serveur.
- Rejouer en direct la solution d'un autre joueur (prévu plus tard : le classement publie les solutions des meilleurs après la clôture d'une carte de la semaine).
