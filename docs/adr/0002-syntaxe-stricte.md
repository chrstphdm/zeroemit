# 0002 — Cibler uniquement la syntaxe stricte

- Statut : accepté
- Date : 2026-12-08

## Contexte

Nextflow propose une syntaxe stricte (parser v2), sous-ensemble de DSL2 qui n'admet qu'une partie de Groovy. Elle est activée par défaut depuis Nextflow 26.04, et les nouvelles fonctionnalités du langage n'y sont ajoutées que là.

## Décision

- Le simulateur et tous les niveaux ciblent la syntaxe stricte.
- Tout extrait Nextflow du dépôt passe `nextflow lint` à la version épinglée.
- Les constructions absentes de la syntaxe stricte (`for`, `while`, `switch`, classes, `import`, `x++`) sont refusées avec un message pédagogique ; `it` implicite et `Channel` majuscule déclenchent un avertissement de dépréciation.

## Conséquences

- Le simulateur a un langage plus petit et mieux spécifié à implémenter.
- Le jeu enseigne la syntaxe que les joueurs utiliseront dans les versions actuelles et futures.
- Les pipelines anciens (DSL2 permissif) ne sont pas couverts ; un niveau « répare » de l'acte 1 montre comment les migrer.

## Options écartées

- DSL2 complet : Groovy arbitraire, impossible à simuler fidèlement.
