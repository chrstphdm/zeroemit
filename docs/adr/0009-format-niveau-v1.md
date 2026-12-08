# 0009 — Format de niveau, version 1

- Statut : accepté
- Date : 2026-12-08

## Contexte

Le jalon 0 doit figer le format des niveaux (`07-format-niveau.md`) et produire `schemas/level.schema.json`. Le brouillon décrit une vingtaine de champs, mais une partie n'a pas de forme précise (générateur de carte, variantes, stations, exécuteur, scores, tests, environnement, plusieurs types de vérification), et un seul niveau d'exemple existe. Figer ces champs maintenant obligerait à inventer leur forme sans niveau qui s'en serve, ce que `CLAUDE.md` interdit.

## Décision

- **Version 1** : on fige les champs spécifiés et utilisés (identité, textes, `concepts`, `nextflow`, `map.threshold` et `map.tiles`, `files`, `starter`, `config`, `checks` de type `view`, `uses_operator`, `not_uses` et `exit`, `hints`, `solution`, `docs`).
- **Champs réservés** : les autres restent décrits dans la doc mais sont refusés par le validateur, avec un message qui dit qu'ils ne sont pas encore spécifiés. Tout champ inconnu est refusé.
- **Une seule source** : le schéma est écrit en TypeScript avec TypeBox (`packages/levels/src/schema.ts`), qui donne à la fois les types et le JSON Schema ; `schemas/level.schema.json` est généré, et un test vérifie qu'il est à jour et qu'un validateur standard (ajv, JSON Schema 2020-12) l'accepte.
- **Règles hors schéma**, vérifiées par `parseLevel` : tuiles uniques, zone égale à la première lettre de la tuile, chemins relatifs sûrs, pas de recouvrement avec les fichiers générés.
- **Fichiers générés** : `map/tiles/<tile>.json` en JSON indenté de deux espaces, clés dans un ordre fixe ; les octets exacts font partie du format.
- **Évolution** : spécifier un champ réservé est un ajout compatible, fait dans une PR avec le premier niveau qui en a besoin ; tout changement incompatible demande un ADR.

## Conséquences

- On peut écrire les niveaux des actes 1 à 3 tout de suite ; les process, stations, scores et tests arriveront avec leurs jalons.
- Les messages d'erreur donnent fichier, ligne, colonne et chemin JSON, pour les auteurs de niveaux.
- Le cœur de `@zeroemit/levels` reste sans Node ni DOM (le jeu l'utilisera dans le navigateur) ; la lecture et l'écriture sur disque sont dans `@zeroemit/levels/node`.
- Dépendances : `yaml` (ISC) et `typebox` (MIT), compatibles avec Apache-2.0 ; `ajv` (MIT) en dépendance de développement.

## Options écartées

- **Tout figer d'après le brouillon** : il faudrait inventer la forme de champs qu'aucun niveau n'utilise, puis la changer par ADR quand le premier niveau en aurait besoin.
- **Schéma JSON écrit à la main, avec des types TypeScript à part** : deux sources à garder d'accord.
- **Accepter les champs inconnus** : une faute de frappe dans un nom de champ passerait sans bruit.
