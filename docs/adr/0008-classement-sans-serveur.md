# 0008 — Classement sans serveur

- Statut : accepté
- Date : 2026-12-08

## Contexte

On veut une compétition entre joueurs (mieux dépolluer, plus vite, moins cher, avec moins de résidus), sans ajouter de serveur (ADR 0001 : jeu statique).

## Décision

- Le simulateur est déterministe : un score se recalcule à partir de la solution.
- Les solutions sont soumises via GitHub (formulaire d'issue ou pull request).
- Une GitHub Action rejoue chaque solution sur la carte publique et sur des variantes cachées (graines secrètes), calcule les quatre scores, et publie un JSON de classement sur GitHub Pages.
- Aucun score envoyé par un joueur n'est accepté sans rejeu.

Détails : `docs/11-classement.md`.

## Conséquences

- Il faut un compte GitHub pour figurer au classement (acceptable pour le public visé).
- Le simulateur doit être exécutable dans Node (déjà requis par l'ADR 0003) et borné (temps, tâches).
- Les niveaux ouverts au classement ont besoin d'un générateur de variantes.

## Options écartées

- Serveur dédié avec base de données : coût, maintenance, sécurité.
- Classement fondé sur les scores déclarés par le jeu : trivial à falsifier.
