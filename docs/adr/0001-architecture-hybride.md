# 0001 — Architecture hybride navigateur + local

- Statut : accepté
- Date : 2026-12-08

## Contexte

On veut un jeu aussi immédiat que Gitvana (dans le navigateur, sans installation) pour apprendre Nextflow. Gitvana exécute un vrai git grâce à isomorphic-git ; Nextflow n'a pas d'équivalent dans le navigateur (JVM, shell, outils externes).

## Décision

- Les actes d'apprentissage du langage, du dataflow, et les actes HPC et cloud se jouent dans le navigateur, sur un simulateur TypeScript d'un sous-ensemble de la syntaxe stricte et sur un ordonnanceur simulé.
- Les actes qui demandent une exécution réelle (work/, conteneurs, configuration, tests) se jouent en local avec le vrai Nextflow, via une CLI façon rustlings.
- Un seul format de niveau pour les deux modes.
- Une conformité automatique compare simulateur et vrai Nextflow sur chaque solution de référence.

## Conséquences

- Aucune infrastructure serveur ; jeu hébergeable en statique et utilisable hors ligne. Le classement reste sans serveur (ADR 0008).
- Le simulateur est un coût de développement important et un risque de divergence, compensé par la conformité.
- Le joueur doit installer un environnement (ou ouvrir Codespaces) à partir de l'acte 6.

## Options écartées

- Tout en local : fidèle mais moins ludique, barrière d'entrée dès le premier niveau.
- Tout dans le navigateur : impossible d'enseigner fidèlement work/, conteneurs et nf-test.
- Serveur exécutant le code des joueurs : coût et sécurité.
- JVM en WebAssembly : trop lourd, et il resterait à émuler shell et outils.
